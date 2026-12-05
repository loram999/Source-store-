import { isSafeHttpsUrl, isSafePreviewImageUrl, sanitizeFileName } from './security';
import type { NewSourceInput } from '../context/StoreContext';
import type { SourceDocument } from '../types';

export const GALLERY_IMAGE_DOC_MARKER = '__ss_gallery_image__';
export const MAX_SOURCE_GALLERY_IMAGES = 6;

export interface GalleryImageEntry {
  docId?: string;
  url: string;
  name: string;
}

type DocLike = Pick<
  SourceDocument,
  'summary' | 'contentMarkdown' | 'attachmentName' | 'attachmentBase64'
> & { id?: string };

export function isGalleryImageDocument(docItem: Pick<DocLike, 'summary' | 'attachmentName'>): boolean {
  return (
    docItem.summary === GALLERY_IMAGE_DOC_MARKER ||
    docItem.attachmentName.startsWith('ss-gallery-')
  );
}

export function extractGalleryImageUrl(docItem: DocLike): string {
  const md = (docItem.contentMarkdown || '').trim();
  if (isSafeHttpsUrl(md)) {
    return md;
  }
  const b64 = (docItem.attachmentBase64 || '').trim();
  if (b64 && /^[A-Za-z0-9+/=]+$/.test(b64)) {
    const mimeMatch = md.match(/^image\/(png|jpeg|jpg|webp|gif)$/i);
    const mime = mimeMatch ? `image/${mimeMatch[1].toLowerCase()}` : 'image/jpeg';
    const dataUrl = `data:${mime};base64,${b64}`;
    if (isSafePreviewImageUrl(dataUrl)) {
      return dataUrl;
    }
  }
  return '';
}

export function partitionSourceDocuments(
  docs: SourceDocument[]
): { galleryDocs: GalleryImageEntry[]; sellingDocs: SourceDocument[] } {
  const galleryDocs: GalleryImageEntry[] = [];
  const sellingDocs: SourceDocument[] = [];

  for (const docItem of docs) {
    if (isGalleryImageDocument(docItem)) {
      const url = extractGalleryImageUrl(docItem);
      if (url) {
        galleryDocs.push({
          docId: docItem.id,
          url,
          name: docItem.attachmentName.replace(/^ss-gallery-/, '') || docItem.title,
        });
      }
    } else {
      sellingDocs.push(docItem);
    }
  }

  return { galleryDocs, sellingDocs };
}

export function buildSourceGalleryList(
  primaryPreviewUrl: string,
  galleryDocs: GalleryImageEntry[]
): GalleryImageEntry[] {
  const list: GalleryImageEntry[] = [];
  const seen = new Set<string>();

  const cleanPrimary = primaryPreviewUrl.trim();
  if (cleanPrimary && isSafePreviewImageUrl(cleanPrimary)) {
    list.push({ url: cleanPrimary, name: 'Cover Image' });
    seen.add(cleanPrimary);
  }

  for (const item of galleryDocs) {
    if (item.url && !seen.has(item.url) && isSafePreviewImageUrl(item.url)) {
      list.push(item);
      seen.add(item.url);
    }
  }

  return list.slice(0, MAX_SOURCE_GALLERY_IMAGES);
}

export function serializeGalleryImagesToDocs(
  extraImages: GalleryImageEntry[]
): NewSourceInput['documents'] {
  const out: NewSourceInput['documents'] = [];

  extraImages.slice(0, MAX_SOURCE_GALLERY_IMAGES - 1).forEach((img, index) => {
    const cleanUrl = img.url.trim();
    if (!isSafePreviewImageUrl(cleanUrl)) return;

    const safeName = sanitizeFileName(
      img.name || `showcase-${index + 2}.jpg`,
      `showcase-${index + 2}.jpg`
    );
    const prefixedName = safeName.startsWith('ss-gallery-')
      ? safeName.slice(0, 200)
      : `ss-gallery-${safeName}`.slice(0, 200);

    if (cleanUrl.startsWith('data:image/')) {
      const match = cleanUrl.match(/^data:(image\/(?:png|jpeg|jpg|webp|gif));base64,([A-Za-z0-9+/=]+)$/i);
      if (!match) return;
      const mime = match[1].toLowerCase();
      const base64 = match[2];
      out.push({
        id: img.docId,
        title: `Showcase Image ${index + 2}`,
        docType: 'other',
        summary: GALLERY_IMAGE_DOC_MARKER,
        contentMarkdown: mime,
        attachmentName: prefixedName,
        attachmentBase64: base64.slice(0, 400000),
        isPublicPreview: true,
      });
    } else if (isSafeHttpsUrl(cleanUrl)) {
      out.push({
        id: img.docId,
        title: `Showcase Image ${index + 2}`,
        docType: 'other',
        summary: GALLERY_IMAGE_DOC_MARKER,
        contentMarkdown: cleanUrl.slice(0, 1000),
        attachmentName: prefixedName,
        attachmentBase64: '',
        isPublicPreview: true,
      });
    }
  });

  return out;
}
