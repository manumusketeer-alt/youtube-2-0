import sqlite3 from 'sqlite3';
import { open } from 'sqlite';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DB_PATH = path.join(__dirname, 'data.sqlite');

export async function getDb() {
  const db = await open({
    filename: DB_PATH,
    driver: sqlite3.Database
  });
  return db;
}

export default async function init() {
  const db = await getDb();
  await db.exec(`
    CREATE TABLE IF NOT EXISTS videos (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      description TEXT,
      createdAt INTEGER NOT NULL,
      views INTEGER NOT NULL DEFAULT 0,
      hlsPath TEXT NOT NULL,
      poster TEXT
    );
  `);
  console.log('SQLite ready at', DB_PATH);
}
