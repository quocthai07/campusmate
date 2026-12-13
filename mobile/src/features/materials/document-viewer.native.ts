import { File } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { materialsDirectory } from '@/api/material-cache.native';
import { downloadDocumentBytes, type DocumentItem } from '@/api/materials';
import { isImageDocument, safeLocalFileName } from './material-rules';

export function localFileSize(uri: string) { return new File(uri).size; }

export type CachedDocument = {
  uri: string;
  isImage: boolean;
};

export async function fetchAndCacheDocument(doc: DocumentItem): Promise<CachedDocument> {
  const bytes = await downloadDocumentBytes(doc.id);
  const dir = materialsDirectory();
  dir.create({ idempotent: true, intermediates: true });

  const file = new File(dir, safeLocalFileName(doc.id, doc.fileName));
  file.create({ intermediates: true, overwrite: true });
  await file.write(new Uint8Array(bytes));

  return { uri: file.uri, isImage: isImageDocument(doc) };
}

export async function openLocalDocument(localUri: string, doc: DocumentItem): Promise<void> {
  const file = new File(localUri);
  try {
    if (await file.canPreview({ mimeType: doc.contentType })) {
      await file.preview({ mimeType: doc.contentType, title: doc.fileName });
      return;
    }
  } catch {
    // Chuyển sang hộp thoại chia sẻ/mở bằng ứng dụng khác nếu thiết bị không hỗ trợ preview trực tiếp.
  }

  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(file.uri, {
      mimeType: doc.contentType,
      dialogTitle: doc.fileName,
    });
    return;
  }

  throw new Error('Thiết bị chưa có ứng dụng phù hợp để mở tệp này.');
}

export function releaseDocumentUri(_uri: string) {
  // Tệp lưu trong thư mục cache của hệ điều hành và sẽ được ghi đè khi mở lại.
}
