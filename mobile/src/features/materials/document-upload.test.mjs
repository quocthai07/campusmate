import assert from 'node:assert/strict';
import test from 'node:test';
import { nameUploadFile, sendPickedFile } from './document-upload.ts';
import { MAX_DOCUMENT_BYTES } from './material-rules.ts';

const asset = { uri: 'file:///cache/DocumentPicker/random.pdf', name: 'Bài tập.pdf', mimeType: 'application/pdf' };

test('a picked file keeps its original name, MIME type and bytes through FormData', async () => {
  const bytes = Uint8Array.of(0x25, 0x50, 0x44, 0x46, 0, 255);
  const cacheFile = new File([bytes], 'random.pdf');
  const released = [];
  const result = await sendPickedFile(asset, a => nameUploadFile(cacheFile, a), uri => released.push(uri), async form => {
    const file = form.get('file');
    assert.equal(file.name, asset.name);
    assert.equal(file.type, asset.mimeType);
    assert.deepEqual(await file.bytes(), bytes);
    assert.deepEqual(released, []);
    return 201;
  });
  assert.equal(result, 201);
  assert.deepEqual(released, [asset.uri]);
});

test('rejects the actual oversized cache copy before sending, then releases it', async () => {
  let released;
  await assert.rejects(sendPickedFile({ ...asset, size: 12 }, () => ({ size: MAX_DOCUMENT_BYTES + 1 }),
    uri => { released = uri; }, () => assert.fail('unexpected upload')), /10 MB/);
  assert.equal(released, asset.uri);
});

test('releases the copy on read and network failures without hiding the original error', async () => {
  for (const failure of ['read', 'network']) {
    const released = [];
    const error = new Error(failure);
    await assert.rejects(sendPickedFile(asset, () => {
      if (failure === 'read') throw error;
      return new Blob(['demo']);
    }, uri => released.push(uri), async () => { throw error; }), reason => reason === error);
    assert.deepEqual(released, [asset.uri]);
  }
});
