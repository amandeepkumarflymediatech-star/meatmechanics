import mysql, { type Pool } from 'mysql2/promise';

declare global {
  var __mmMysqlPool: Pool | undefined;
}

export function isDatabaseConfigured(): boolean {
  return Boolean(process.env.MYSQL_HOST && process.env.MYSQL_DATABASE && process.env.MYSQL_USER);
}

export function getDbPool(): Pool {
  if (!isDatabaseConfigured()) {
    throw new Error('MySQL is not configured. Set MYSQL_HOST, MYSQL_USER, and MYSQL_DATABASE in .env.local.');
  }

  if (!globalThis.__mmMysqlPool) {
    const useSsl = process.env.MYSQL_SSL === 'true';
    globalThis.__mmMysqlPool = mysql.createPool({
      host: process.env.MYSQL_HOST,
      port: Number(process.env.MYSQL_PORT || '3306'),
      user: process.env.MYSQL_USER,
      password: process.env.MYSQL_PASSWORD || '',
      database: process.env.MYSQL_DATABASE,
      waitForConnections: true,
      connectionLimit: Number(process.env.MYSQL_CONNECTION_LIMIT || '10'),
      queueLimit: 0,
      connectTimeout: 5000,
      enableKeepAlive: true,
      charset: 'utf8mb4',
      ...(useSsl
        ? {
            ssl: {
              rejectUnauthorized: process.env.MYSQL_SSL_REJECT_UNAUTHORIZED !== 'false'
            }
          }
        : {
            allowPublicKeyRetrieval: process.env.MYSQL_ALLOW_PUBLIC_KEY_RETRIEVAL !== 'false'
          })
    });
  }

  return globalThis.__mmMysqlPool;
}
