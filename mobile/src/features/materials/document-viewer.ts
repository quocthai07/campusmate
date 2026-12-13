import { createMaterialUrl, releaseMaterialUrl } from '@/api/material-cache';
import { downloadDocumentBytes, type DocumentItem } from '@/api/materials';
import { isImageDocument } from './material-rules';

export function localFileSize(_uri: string) { return undefined; }

export type CachedDocument = {
  uri: string;
  isImage: boolean;
};

export async function fetchAndCacheDocument(doc: DocumentItem): Promise<CachedDocument> {
  const bytes = await downloadDocumentBytes(doc.id);
  const blob = new Blob([bytes], { type: doc.contentType || 'application/octet-stream' });
  const uri = createMaterialUrl(blob);
  return { uri, isImage: isImageDocument(doc) };
}

export async function openLocalDocument(localUri: string, doc: DocumentItem): Promise<void> {
  if (typeof window === 'undefined') return;
  const link = document.createElement('a');
  link.href = localUri;
  if (doc.contentType === 'application/pdf' || isImageDocument(doc)) {
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
  } else {
    link.download = doc.fileName;
  }
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export const releaseDocumentUri = releaseMaterialUrl;
