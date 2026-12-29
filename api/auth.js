import { getDatabase } from '../config/database.js';
import { digest, newToken, hashPassword, verifyPassword, normalizeEmail, publicUser, sessionCookie, getToken } from '../config/auth.js';

function send(res, status, body) {
  res.statusCode = status;
  return res.end(JSON.stringify(body));
}
function fail(res, status, message) { return send(res, status, { ok: false, message }); }
function sameOrigin(req, secure) {
  if (req.headers['sec-fetch-site'] === 'cross-site') return false;
  const origin = req.headers.origin;
  if (!origin) return true; // CLI/native clients; browser JSON requests still require same origin.
  return origin === (secure ? 'https://' : 'http://') + req.headers.host;
}
async function bodyJson(req) {
  if (!(req.headers['content-type'] || '').toLowerCase().startsWith('application/json')) throw Object.assign(new Error(), { status: 415 });
  if (req.body !== undefined) {
    const parsed = typeof req.body === 'string' ? JSON.parse(req.body) : Buffer.isBuffer(req.body) ? JSON.parse(req.body.toString('utf8')) : req.body;
    if (Buffer.byteLength(JSON.stringify(parsed) || '') > 8192) throw Object.assign(new Error(), { status: 413 });
    return parsed;
  }
  const chunks = []; let size = 0;
  for await (const chunk of req) {
    size += Buffer.byteLength(chunk);
    if (size > 8192) throw Object.assign(new Error(), { status: 413 });
    chunks.push(Buffer.from(chunk));
  }
  return JSON.parse(Buffer.concat(chunks).toString('utf8'));
}
async function permit(db, bucket, limit) {
  const key = digest(bucket);
  await db.execute(`INSERT INTO fitx_auth_limits (bucket_key, attempts, expires_at)
    VALUES (?, 1, DATE_ADD(UTC_TIMESTAMP(), INTERVAL 15 MINUTE))
    ON DUPLICATE KEY UPDATE attempts = IF(expires_at <= UTC_TIMESTAMP(), 1, LEAST(attempts + 1, 100000)),
    expires_at = IF(expires_at <= UTC_TIMESTAMP(), DATE_ADD(UTC_TIMESTAMP(), INTERVAL 15 MINUTE), expires_at)`, [key]);
  const [[result]] = await db.execute('SELECT attempts FROM fitx_auth_limits WHERE bucket_key = ?', [key]);
  return result.attempts <= limit;
}
function clientKey(req) {
  // On Vercel use its forwarded client IP. Locally ignore user-supplied forwarding headers.
  return process.env.VERCEL ? String(req.headers['x-vercel-forwarded-for'] || req.headers['x-forwarded-for'] || 'unknown').split(',')[0].trim() : req.socket?.remoteAddress || 'local';
}
export function createAuthHandler(database = getDatabase) {
  return async function handler(req, res) {
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    const action = new URL(req.url, 'http://localhost').searchParams.get('action');
    const secure = Boolean(process.env.VERCEL || process.env.NODE_ENV === 'production');
    if (!['register','login','me','logout'].includes(action)) return fail(res, 404, 'Unknown endpoint.');
    const method = action === 'me' ? 'GET' : 'POST';
    if (req.method !== method) { res.setHeader('Allow', method); return fail(res, 405, 'Method not allowed.'); }
    if (!sameOrigin(req, secure)) return fail(res, 403, 'Request not allowed.');
    try {
      const token = getToken(req, secure);
      if (action === 'me') {
        if (!token) return fail(res, 401, 'Please sign in.');
        const db = database();
        const [rows] = await db.execute(`SELECT u.id, u.full_name, u.email, u.role FROM fitx_sessions s
          JOIN fitx_users u ON u.id = s.user_id WHERE s.token_hash = ?
          AND s.expires_at > UTC_TIMESTAMP() AND u.status = 'active' LIMIT 1`, [digest(token)]);
        if (!rows.length) { res.setHeader('Set-Cookie', sessionCookie('', secure, 0)); return fail(res, 401, 'Please sign in.'); }
        return send(res, 200, { ok: true, user: publicUser(rows[0]) });
      }
      let body;
      try { body = await bodyJson(req); }
      catch (e) { return fail(res, e.status || 400, 'Invalid request body.'); }
      if (!body || typeof body !== 'object' || Array.isArray(body)) return fail(res, 400, 'Invalid request body.');
      if (action === 'logout') {
        if (token) await database().execute('DELETE FROM fitx_sessions WHERE token_hash = ?', [digest(token)]);
        res.setHeader('Set-Cookie', sessionCookie('', secure, 0));
        return send(res, 200, { ok: true });
      }
      const email = normalizeEmail(body.email);
      const password = body.password;
      if (!email || typeof password !== 'string' || password.length > 128 || password.length < 1) return fail(res, 400, 'Enter a valid email and password.');
      const fullName = typeof body.full_name === 'string' ? body.full_name.trim() : '';
      if (action === 'register' && (fullName.length < 2 || fullName.length > 100 || password.length < 15)) return fail(res, 400, 'Enter your name and a password of 15–128 characters.');
      const db = database();
      const ip = clientKey(req);
      if (!await permit(db, action + ':ip:' + ip, action === 'register' ? 8 : 25) ||
          !await permit(db, action + ':email:' + email, action === 'register' ? 4 : 10)) {
        res.setHeader('Retry-After', '900');
        return fail(res, 429, 'Too many attempts. Please try again later.');
      }
      if (action === 'register') {
        const hash = await hashPassword(password);
        try {
          // Role and status are server-controlled. Never accept them from the client.
          await db.execute("INSERT INTO fitx_users (full_name, email, password_hash, role, status) VALUES (?, ?, ?, 'member', 'active')", [fullName, email, hash]);
        } catch (error) {
          if (error.code === 'ER_DUP_ENTRY') return fail(res, 409, 'Unable to register with those details. Try signing in.');
          throw error;
        }
        return send(res, 201, { ok: true, message: 'Account created. Please sign in.' });
      }
      const [rows] = await db.execute('SELECT id, full_name, email, password_hash, role, status FROM fitx_users WHERE email = ? LIMIT 1', [email]);
      const user = rows[0];
      const valid = await verifyPassword(password, user?.password_hash);
      if (!valid || !user || user.status !== 'active') return fail(res, 401, 'Invalid email or password.');
      const session = newToken();
      await db.execute('INSERT INTO fitx_sessions (token_hash, user_id, expires_at) VALUES (?, ?, DATE_ADD(UTC_TIMESTAMP(), INTERVAL 1 DAY))', [digest(session), user.id]);
      if (token) await db.execute('DELETE FROM fitx_sessions WHERE token_hash = ?', [digest(token)]);
      await db.execute('UPDATE fitx_users SET last_login_at = UTC_TIMESTAMP() WHERE id = ?', [user.id]);
      res.setHeader('Set-Cookie', sessionCookie(session, secure));
      return send(res, 200, { ok: true, user: publicUser(user) });
    } catch (error) {
      console.error('FitX authentication failed', typeof error?.code === 'string' ? error.code : 'AUTH_ERROR');
      return fail(res, 503, 'Authentication is temporarily unavailable. Please try again.');
    }
  };
}
export default createAuthHandler();
