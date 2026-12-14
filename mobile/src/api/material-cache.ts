import type { UploadFileAsset } from '@/features/materials/material-rules';

export function openPickedFile(asset: UploadFileAsset) {
  if (!asset.file) throw new Error('Không đọc được tệp. Vui lòng chọn lại.');
  return asset.file;
}

// Browser File objects belong to the user, not to the app's cache.
export function releasePickedFile(_uri: string) {}

const urls = new Set<string>();

export function createMaterialUrl(blob: Blob) {
  const url = URL.createObjectURL(blob);
  urls.add(url);
  return url;
}

export function releaseMaterialUrl(url: string) {
  if (urls.delete(url)) URL.revokeObjectURL(url);
}

export function clearMaterialFiles() {
  urls.forEach(releaseMaterialUrl);
}
