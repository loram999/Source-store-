import { sanitizeFileName } from './security';

export function formatSSC(amount: number): string {
  const safe = Number(amount);
  if (!Number.isFinite(safe) || safe <= 0) return 'Free';
  return `${Math.round(safe).toLocaleString('en-US')} SSC`;
}

export function formatKs(amount: number): string {
  return formatSSC(amount);
}

export function computeEffectivePriceSSC(priceKs: number, discountPercent = 0): number {
  const safePrice = Math.max(0, Number(priceKs) || 0);
  const safeDiscount = Math.min(90, Math.max(0, Number(discountPercent) || 0));
  if (safeDiscount <= 0) return Math.round(safePrice);
  return Math.max(0, Math.round((safePrice * (100 - safeDiscount)) / 100));
}

export function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  const i = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  const value = bytes / Math.pow(1024, i);
  return `${value >= 10 || i === 0 ? Math.round(value) : value.toFixed(1)} ${units[i]}`;
}

function getSecureRandomInt(maxExclusive: number): number {
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    const arr = new Uint32Array(1);
    crypto.getRandomValues(arr);
    return arr[0] % maxExclusive;
  }
  return Math.floor(Math.random() * maxExclusive);
}

export function generateLicenseKey(prefix = 'SS'): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const segment = (len: number) =>
    Array.from({ length: len }, () => chars[getSecureRandomInt(chars.length)]).join('');
  return `${prefix}-${segment(4)}-${segment(4)}-${segment(4)}`;
}

export function createDocId(prefix: string): string {
  const alphabet = 'abcdefghijklmnopqrstuvwxyz0123456789';
  const rand = Array.from({ length: 8 }, () => alphabet[getSecureRandomInt(alphabet.length)]).join('');
  return `${prefix}_${Date.now().toString(36)}_${rand}`;
}

export async function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      const commaIdx = result.indexOf(',');
      resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
    };
    reader.onerror = () => reject(new Error('Failed to read selected file.'));
    reader.readAsDataURL(file);
  });
}

export async function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Failed to read image preview file.'));
    reader.readAsDataURL(file);
  });
}

export async function compressImageFileToDataUrl(
  file: File,
  options: { maxDimension?: number; maxDataUrlLength?: number } = {}
): Promise<string> {
  const maxDimension = options.maxDimension ?? 1280;
  const maxDataUrlLength = options.maxDataUrlLength ?? 210_000;

  if (!file.type.startsWith('image/')) {
    throw new Error('Please choose a valid image file (PNG, JPG, WEBP, GIF).');
  }

  // Keep small raster files directly when already compact and web-safe
  if (
    /^image\/(png|jpeg|jpg|webp|gif)$/i.test(file.type) &&
    file.size <= 120 * 1024
  ) {
    const direct = await fileToDataUrl(file);
    if (direct.length <= maxDataUrlLength) {
      return direct;
    }
  }

  const rawDataUrl = await fileToDataUrl(file);
  if (
    file.type === 'image/gif' &&
    rawDataUrl.length <= maxDataUrlLength
  ) {
    return rawDataUrl;
  }

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('Unable to decode selected image file.'));
    el.src = rawDataUrl;
  });

  const srcWidth = Math.max(1, img.naturalWidth || img.width || 800);
  const srcHeight = Math.max(1, img.naturalHeight || img.height || 600);

  const renderAt = (limitDim: number, quality: number): string => {
    const scale = Math.min(1, limitDim / Math.max(srcWidth, srcHeight));
    const targetW = Math.max(1, Math.round(srcWidth * scale));
    const targetH = Math.max(1, Math.round(srcHeight * scale));
    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Image processing canvas is unavailable.');
    }
    ctx.fillStyle = '#f5f5f5';
    ctx.fillRect(0, 0, targetW, targetH);
    ctx.drawImage(img, 0, 0, targetW, targetH);
    return canvas.toDataURL('image/jpeg', quality);
  };

  const dimensionSteps = [maxDimension, Math.min(maxDimension, 960), 720, 540];
  const qualitySteps = [0.86, 0.74, 0.62, 0.5];

  for (const dim of dimensionSteps) {
    for (const q of qualitySteps) {
      const candidate = renderAt(dim, q);
      if (candidate.length <= maxDataUrlLength) {
        return candidate;
      }
    }
  }

  const fallback = renderAt(480, 0.44);
  if (fallback.length <= 340_000) {
    return fallback;
  }
  throw new Error('Selected image is too detailed to compress cleanly. Try a smaller image.');
}

export function textToBase64(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

export async function computeSha256Hex(textOrBase64: string): Promise<string> {
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const data = new TextEncoder().encode(textOrBase64);
    const hash = await crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(hash))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  return `sha256-${textOrBase64.length.toString(16)}`;
}

export function downloadBase64File(base64: string, fileName: string, mimeType = 'application/octet-stream'): void {
  const safeName = sanitizeFileName(fileName, 'source-package.bin');
  const byteChars = atob(base64);
  const byteNumbers = new Array(byteChars.length);
  for (let i = 0; i < byteChars.length; i += 1) {
    byteNumbers[i] = byteChars.charCodeAt(i);
  }
  const blob = new Blob([new Uint8Array(byteNumbers)], { type: mimeType || 'application/octet-stream' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = safeName;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

export function downloadTextFile(content: string, fileName: string): void {
  const safeName = sanitizeFileName(fileName, 'document.md');
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = safeName;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

export function formatTimestamp(value: unknown): string {
  if (!value) return 'Just now';
  if (value instanceof Date) return value.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
  if (typeof value === 'object' && value !== null && 'toDate' in value && typeof (value as { toDate: () => Date }).toDate === 'function') {
    return (value as { toDate: () => Date }).toDate().toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
  }
  return 'Recent';
}
