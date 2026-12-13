import assert from 'node:assert/strict';
import test from 'node:test';
import { canRestore, createSessionTokens } from './session-tokens.ts';

const past = new Date(0).toISOString();
const future = new Date(Date.now() + 600_000).toISOString();
const initial = { accessToken: 'a', refreshToken: 'r1', expiresAt: past, refreshExpiresAt: future };
const rotated = { ...initial, accessToken: 'b', refreshToken: 'r2', expiresAt: future };
const unexpected = () => assert.fail('Unexpected session operation');

test('restore an expired JWT with a valid refresh token, discard legacy and expired sessions', () => {
  assert.equal(canRestore(initial), true);
  assert.equal(canRestore(null), false);
  assert.equal(canRestore({ ...initial, refreshToken: undefined }), false);
  assert.equal(canRestore({ ...initial, refreshExpiresAt: past }), false);
});

test('concurrent expired requests rotate only once and a late 401 reuses the new token', async () => {
  const sent = [];
  const saved = [];
  const session = createSessionTokens(initial, async token => {
    sent.push(token);
    return rotated;
  }, async value => saved.push(value), unexpected);
  assert.deepEqual(await Promise.all([session.access(), session.access(), session.access()]), ['b', 'b', 'b']);
  assert.equal(await session.access('a'), 'b');
  assert.deepEqual(sent, ['r1']);
  assert.deepEqual(saved, [rotated]);
});

test('401 on a still-valid access token requests a fresh one', async () => {
  const session = createSessionTokens({ ...initial, expiresAt: future }, async () => rotated, async () => {}, unexpected);
  assert.equal(await session.access(), 'a');
  assert.equal(await session.access('a'), 'b');
});

test('transient failures keep local credentials and a later request can renew', async () => {
  let online = false;
  const session = createSessionTokens(initial, async () => {
    if (!online) throw new Error('offline');
    return rotated;
  }, async () => {}, unexpected);
  await assert.rejects(session.access(), /offline/);
  online = true;
  assert.equal(await session.access(), 'b');
});

test('rejected refresh clears the session once and refuses further access', async () => {
  let expired = 0;
  const session = createSessionTokens(initial, async () => {
    throw Object.assign(new Error('revoked'), { status: 401 });
  }, unexpected, () => expired++);
  await assert.rejects(session.access(), /revoked/);
  await assert.rejects(session.access());
  assert.equal(expired, 1);
});

test('logout waits for rotation and revokes the latest token without persisting it', async () => {
  const session = createSessionTokens(initial, async () => rotated, unexpected, unexpected);
  const access = session.access();
  assert.equal(await session.close(), 'r2');
  await access;
  await assert.rejects(session.access());
});
