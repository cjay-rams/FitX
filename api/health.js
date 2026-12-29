import { getDatabase } from '../config/database.js';

// Public diagnostic: returns only connection status, never records or credentials.
export default async function handler(req, res) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    res.statusCode = 405;
    return res.end(JSON.stringify({ ok: false, message: 'Method not allowed.' }));
  }
  try {
    await getDatabase().query({ sql: 'SELECT 1 AS connected', timeout: 8000 });
    res.statusCode = 200;
    return res.end(JSON.stringify({ ok: true, message: 'Database connection successful.' }));
  } catch (error) {
    // Avoid exposing connection details, SQL, or credentials to visitors and logs.
    console.error('FitX database health check failed.', typeof error?.code === 'string' ? error.code : 'CONFIG_OR_CONNECTION_ERROR');
    res.statusCode = 503;
    return res.end(JSON.stringify({ ok: false, message: 'Database connection unavailable.' }));
  }
}
