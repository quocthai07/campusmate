import assert from 'node:assert/strict';
import test from 'node:test';
import {
  MAX_DOCUMENT_BYTES,
  fileExtensionLabel,
  formatFileSize,
  isImageDocument,
  materialProblem,
  safeLocalFileName,
  validateNoteInput,
  validateUploadAsset,
} from './material-rules.ts';

test('validateNoteInput requires content and enforces title length limit', () => {
  const content = 'Tiếng Việt: đường đến trường\nĐề cương ôn tập'.normalize('NFD');
  assert.equal(validateNoteInput('Học kỳ', content).input.content, content);
  const empty = validateNoteInput('Tuần 1', '   ');
  assert.ok(empty.fields.content?.length);
  assert.equal(empty.fields.title, undefined);

  const longTitle = validateNoteInput('A'.repeat(201), 'Nội dung hợp lệ');
  assert.ok(longTitle.fields.title?.length);
  assert.equal(longTitle.fields.content, undefined);

  const valid = validateNoteInput('  Ghi chú buổi 1  ', 'Nội dung chi tiết');
  assert.deepEqual(valid.fields, {});
  assert.deepEqual(valid.input, { title: 'Ghi chú buổi 1', content: 'Nội dung chi tiết' });

  const untitled = validateNoteInput('   ', 'Chỉ có nội dung');
  assert.deepEqual(untitled.fields, {});
  assert.equal(untitled.input.title, null);
});

test('validateUploadAsset rejects empty and oversized files above 10 MB', () => {
  assert.match(validateUploadAsset({ name: 'unknown.pdf' }) ?? '', /dung lượng/);
  assert.equal(validateUploadAsset({ name: 'slides.pdf', size: MAX_DOCUMENT_BYTES }), null);
  assert.match(validateUploadAsset({ name: 'big.pdf', size: MAX_DOCUMENT_BYTES + 1 }) ?? '', /10 MB/);
  assert.match(validateUploadAsset({ name: 'empty.pdf', size: 0 }) ?? '', /trống/i);
  assert.match(validateUploadAsset({ name: '   ', size: 100 }) ?? '', /Tên tệp/);
});

test('materialProblem handles HTTP 413 even when backend code is omitted', () => {
  const withoutCode = materialProblem(413, null);
  assert.equal(withoutCode.message, 'Tệp vượt quá giới hạn 10 MB.');

  const withCode = materialProblem(413, { code: 'file_too_large' });
  assert.equal(withCode.message, 'Tệp vượt quá giới hạn 10 MB.');

  const notFound = materialProblem(404, { code: 'document_not_found' });
  assert.equal(notFound.message, 'Tài liệu không còn tồn tại.');

  const validation = materialProblem(400, { code: 'validation_failed', errors: { content: ['required'] } });
  assert.equal(validation.fields.content?.[0], 'Vui lòng nhập nội dung ghi chú.');
});

test('formatFileSize, extension, image detection, and safeLocalFileName produce safe output', () => {
  assert.equal(formatFileSize(512), '512 B');
  assert.equal(formatFileSize(2048), '2,0 KB');
  assert.equal(formatFileSize(1.5 * 1024 * 1024), '1,50 MB');

  assert.equal(fileExtensionLabel('BaiGiang.pdf', 'application/pdf'), 'PDF');
  assert.equal(fileExtensionLabel('noext', 'application/pdf'), 'PDF');
  assert.equal(isImageDocument({ fileName: 'board.png', contentType: 'image/png' }), true);
  assert.equal(isImageDocument({ fileName: 'spec.pdf', contentType: 'application/pdf' }), false);

  const safe = safeLocalFileName('abc-123', '../../Đặc tả tuần 12.pdf');
  assert.equal(safe, 'abc-123_dac_ta_tuan_12.pdf');
  assert.ok(!safe.includes('/'));
  assert.ok(!safe.includes('..'));
});
