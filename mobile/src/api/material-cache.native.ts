import { Directory, Paths } from 'expo-file-system';

export function materialsDirectory() {
  return new Directory(Paths.cache, 'materials');
}

export function clearMaterialFiles() {
  const directory = materialsDirectory();
  if (directory.exists) directory.delete();
}
