import { validateUploadAsset, type UploadFileAsset } from './material-rules.ts';

// Expo reads the name and type from the part itself. The picker's cache file
// has a random name, so keep the original metadata on this handle only.
export function nameUploadFile(file: Blob, asset: UploadFileAsset): Blob {
  return Object.defineProperties(file, {
    name: { value: asset.name },
    type: { value: asset.mimeType || file.type || 'application/octet-stream' },
  });
}

export async function sendPickedFile<T>(
  asset: UploadFileAsset,
  open: (asset: UploadFileAsset) => Blob,
  release: (uri: string) => void,
  send: (form: FormData) => Promise<T>,
): Promise<T> {
  try {
    const file = open(asset);
    const error = validateUploadAsset({ name: asset.name, size: file.size ?? asset.size });
    if (error) throw new Error(error);
    const form = new FormData();
    form.append('file', file, asset.name);
    // Keep the file readable until the request (including a possible 401 retry) finishes.
    return await send(form);
  } finally {
    release(asset.uri);
  }
}
