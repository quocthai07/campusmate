import { Directory, File, Paths } from 'expo-file-system';
import { nameUploadFile } from '@/features/materials/document-upload';
import type { UploadFileAsset } from '@/features/materials/material-rules';

function pickerDirectory() {
  return new Directory(Paths.cache, 'DocumentPicker');
}

export function openPickedFile(asset: UploadFileAsset) {
  return nameUploadFile(new File(asset.uri), asset);
}

export function releasePickedFile(uri: string) {
  try {
    const file = new File(uri);
    if (file.parentDirectory.uri === pickerDirectory().uri && file.exists) file.delete();
  } catch {
    // Logout also sweeps interrupted uploads. Never turn a successful POST into a retry.
  }
}

export function materialsDirectory() {
  return new Directory(Paths.cache, 'materials');
}

export function clearMaterialFiles() {
  for (const directory of [materialsDirectory(), pickerDirectory()]) {
    if (directory.exists) directory.delete();
  }
}
