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
