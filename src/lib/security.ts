export function sanitizeHttpsUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') {
      throw new Error('Only secure https:// URLs are permitted.');
    }
    return parsed.toString();
  } catch (err) {
    if (err instanceof Error && err.message.includes('https://')) {
      throw err;
    }
    throw new Error('Invalid URL format. Please enter a valid https:// URL.');
  }
}

export function isSafeHttpsUrl(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

const RASTER_DATA_URL_RE = /^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/i;

export function sanitizePreviewImageUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (RASTER_DATA_URL_RE.test(trimmed)) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') {
      throw new Error('Preview image URL must use https:// or a PNG/JPEG/WEBP/GIF image upload.');
    }
    return parsed.toString();
  } catch (err) {
    if (err instanceof Error && err.message.includes('https://')) {
      throw err;
    }
    throw new Error('Preview image must be a valid https:// URL or raster image upload.');
  }
}

export function isSafePreviewImageUrl(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return false;
  if (RASTER_DATA_URL_RE.test(trimmed)) return true;
  return isSafeHttpsUrl(trimmed);
}

export function sanitizeFileName(raw: string, fallback = 'source-file.bin'): string {
  const base = raw
    .replace(/[/\\]/g, '_')
    .replace(/\.\.+/g, '.')
    .replace(/[\u0000-\u001f\u007f<>:"|?*]/g, '')
    .trim();
  const clean = base.replace(/^\.+/, '').slice(0, 180);
  return clean || fallback;
}

export function getReadableErrorMessage(err: unknown, fallback: string): string {
  if (!(err instanceof Error)) return fallback;
  const msg = err.message || '';
  if (msg.startsWith('{') && msg.includes('"error"')) {
    try {
      const parsed = JSON.parse(msg) as { error?: string };
      if (parsed.error) {
        if (parsed.error.toLowerCase().includes('permission')) {
          return 'Permission denied or validation check failed. Please verify your balance and fields.';
        }
        return parsed.error;
      }
    } catch {
      // fall through
    }
  }
  if (msg.toLowerCase().includes('permission-denied') || msg.toLowerCase().includes('missing or insufficient permissions')) {
    return 'Permission denied or validation check failed. Please verify your account status and inputs.';
  }
  return msg || fallback;
}
