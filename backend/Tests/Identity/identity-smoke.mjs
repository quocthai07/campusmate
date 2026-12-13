// Run against the local Compose dev-mail profile. No credentials are printed.
import { randomBytes, randomUUID } from 'node:crypto';
import { setTimeout as delay } from 'node:timers/promises';

const api = 'http://127.0.0.1:8080/api/v1';
const inbox = 'http://127.0.0.1:8025/api/v1';
const email = 'identity-' + randomUUID() + '@example.test';
const password = randomBytes(20).toString('hex');
const newPassword = randomBytes(20).toString('hex');

function check(condition, message) {
  if (!condition) throw new Error(message);
}

async function request(path, expected, body, bearer) {
  const headers = {};
  if (body) headers['Content-Type'] = 'application/json';
  if (bearer) headers.Authorization = 'Bearer ' + bearer;
  const response = await fetch(api + path, {
    method: body ? 'POST' : 'GET',
    headers,
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(15000),
  });
  check(response.status === expected, path + ' expected ' + expected + ', got ' + response.status);
  console.log('OK', path, expected);
  if (expected !== 204) return response.json();
}

async function getCode(previousId) {
  for (let attempt = 0; attempt < 15; attempt++) {
    const response = await fetch(inbox + '/messages', { signal: AbortSignal.timeout(5000) });
    const { messages } = await response.json();
    const match = messages.find(message => message.ID !== previousId &&
      message.To.some(recipient => recipient.Address === email));
    if (match) {
      const mail = await fetch(inbox + '/message/' + match.ID, { signal: AbortSignal.timeout(5000) });
      const code = (await mail.json()).Text.match(/\b[0-9]{6}\b/)?.[0];
      check(code, 'The message is missing the six-digit code.');
      return { id: match.ID, code };
    }
    await delay(300);
  }
  throw new Error('Mailpit did not receive the message. Check the dev-mail profile and SMTP settings.');
}

const registration = await request('/auth/register', 201, { fullName: 'CampusMate API Test', email, password });
check(registration.requiresEmailVerification && !registration.accessToken, 'Registration must require email verification.');
await request('/auth/login', 403, { email, password });
const verification = await getCode();
const first = await request('/auth/verify-email', 200, { email, code: verification.code });
await request('/auth/verify-email', 400, { email, code: verification.code });
const user = await request('/me', 200, undefined, first.accessToken);
check(user.email === email, 'Wrong account.');
const second = await request('/auth/login', 200, { email, password });
const rotated = await request('/auth/refresh', 200, { refreshToken: first.refreshToken });
check(rotated.refreshToken && rotated.refreshToken !== first.refreshToken, 'Refresh token did not rotate.');
await request('/auth/refresh', 401, { refreshToken: first.refreshToken });
await request('/auth/logout', 204, { refreshToken: rotated.refreshToken });
await request('/me', 401, undefined, rotated.accessToken);
await request('/me', 200, undefined, second.accessToken);
await request('/auth/forgot-password', 204, { email });
const reset = await getCode(verification.id);
await request('/auth/reset-password', 204, { email, code: reset.code, newPassword });
await request('/me', 401, undefined, second.accessToken);
await request('/auth/refresh', 401, { refreshToken: second.refreshToken });
await request('/auth/login', 401, { email, password });
const last = await request('/auth/login', 200, { email, password: newPassword });
await request('/auth/logout', 204, { refreshToken: last.refreshToken });
console.log('PASS: email verification, login, token rotation, logout and password reset.');
