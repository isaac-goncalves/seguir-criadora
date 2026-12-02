import 'dotenv/config';
import Database from 'better-sqlite3';

const dbPath = process.env.DB_PATH || './data.db';

export const db = new Database(dbPath);

db.pragma('foreign_keys = ON');

db.exec(`
  CREATE TABLE IF NOT EXISTS creators (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS follows (
    creator_id TEXT NOT NULL,
    user_id TEXT NOT NULL,
    created_at TEXT NOT NULL,
    PRIMARY KEY (creator_id, user_id),
    FOREIGN KEY (creator_id) REFERENCES creators(id)
  );
`);
