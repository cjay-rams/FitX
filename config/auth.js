import { randomBytes, createHash, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';

const derive = promisify(scrypt);
const options = { N: 131072, r: 8, p: 1, maxmem: 192 * 1024 * 1024 };
const dummy = 'scrypt$v1$' + '0'.repeat(32) + '$' + '0'.repeat(128);
export const digest = value => createHash('sha256').update(value).digest('hex');
export function newToken() { return randomBytes(32).toString('hex'); }
export async function hashPassword(password) {
  const salt = randomBytes(16);
  const key = await derive(password, salt, 64, options);
  return 'scrypt$v1$' + salt.toString('hex') + '$' + key.toString('hex');
}
export async function verifyPassword(password, stored) {
  const valid = typeof stored === 'string' && /^scrypt\$v1\$[0-9a-f]{32}\$[0-9a-f]{128}$/.test(stored);
  const [, , salt, expected] = (valid ? stored : dummy).split('$');
  const derived = await derive(password, Buffer.from(salt, 'hex'), 64, options);
  return timingSafeEqual(derived, Buffer.from(expected, 'hex')) && valid;
}
export function normalizeEmail(value) {
  if (typeof value !== 'string') return '';
  const email = value.trim().toLowerCase();
  return email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? email : '';
}
export function publicUser(user) {
  return { id: String(user.id), full_name: user.full_name, email: user.email, role: user.role };
}
export function cookieName(secure) { return secure ? '__Host-fitx_session' : 'fitx_session'; }
export function sessionCookie(token, secure, age = 86400) {
  return cookieName(secure) + '=' + token + '; Path=/; HttpOnly; SameSite=Strict; Max-Age=' + age + (secure ? '; Secure' : '');
}
export function getToken(req, secure) {
  const name = cookieName(secure);
  const entry = (req.headers.cookie || '').split(';').map(x => x.trim()).find(x => x.startsWith(name + '='));
  const value = entry?.slice(name.length + 1);
  return /^[a-f0-9]{64}$/.test(value || '') ? value : null;
}
