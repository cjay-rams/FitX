import mysql from 'mysql2/promise';
import { readFileSync } from 'node:fs';

let pool;
export function getDatabase() {
  if (pool) return pool;
  const { DB_HOST, DB_PORT, DB_USER, DB_PASSWORD, DB_NAME, DB_CA_CERT } = process.env;
  const port = Number(DB_PORT);
  if (!DB_HOST || !DB_PORT || !Number.isInteger(port) || port < 1 || port > 65535 ||
      !DB_USER || !DB_PASSWORD || !DB_NAME) {
    throw new Error('Database environment variables are incomplete.');
  }
  let ca = DB_CA_CERT?.trim().replace(/\\n/g, '\n');
  // Local development only: read ca.pem from the project root.
  if (!ca && !process.env.VERCEL) ca = readFileSync(new URL('../ca.pem', import.meta.url), 'utf8');
  if (!ca || !ca.includes('-----BEGIN CERTIFICATE-----') || !ca.includes('-----END CERTIFICATE-----')) {
    throw new Error('Database CA certificate is missing or invalid.');
  }
  pool = mysql.createPool({
    host: DB_HOST,
    port,
    user: DB_USER,
    password: DB_PASSWORD,
    database: DB_NAME,
    ssl: { ca, rejectUnauthorized: true, verifyIdentity: true },
    connectTimeout: 8000,
    connectionLimit: 2,
    waitForConnections: true,
    queueLimit: 8,
    enableKeepAlive: true
  });
  return pool;
}
