import initSqlJs from 'sql.js';
import bcrypt from 'bcryptjs';
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import { config } from '../config/index.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const DATA_DIR = join(__dirname, '../../data');
const DB_PATH = join(DATA_DIR, 'app.db');

export const DEMO_USER = { name: 'Demo User', email: 'demo@example.com', password: 'demo1234' };

let db = null;

export async function initDb() {
  const SQL = await initSqlJs();
  mkdirSync(DATA_DIR, { recursive: true });

  db = existsSync(DB_PATH) ? new SQL.Database(readFileSync(DB_PATH)) : new SQL.Database();
  db.run('PRAGMA foreign_keys = ON');

  createTables();
  if (config.seedDemoUser) await seedDemoUser();
  saveDb();
  console.log('Database ready');
  return db;
}

function saveDb() {
  writeFileSync(DB_PATH, Buffer.from(db.export()));
}

function createTables() {
  db.run(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS history (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      action_type TEXT NOT NULL,
      language TEXT,
      prompt TEXT,
      response TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS snippets (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      title TEXT NOT NULL,
      language TEXT NOT NULL,
      code TEXT NOT NULL,
      tags TEXT DEFAULT '[]',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    )
  `);

  db.run('CREATE INDEX IF NOT EXISTS idx_history_user ON history(user_id, created_at)');
  db.run('CREATE INDEX IF NOT EXISTS idx_snippets_user ON snippets(user_id, created_at)');

  // The old schema had an unused sessions table; drop it.
  db.run('DROP TABLE IF EXISTS sessions');
}

async function seedDemoUser() {
  const existing = queryOne('SELECT id FROM users WHERE email = ?', [DEMO_USER.email]);
  if (existing) return;
  const hash = await bcrypt.hash(DEMO_USER.password, config.bcryptRounds);
  db.run('INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)', [DEMO_USER.name, DEMO_USER.email, hash]);
}

export function queryAll(sql, params = []) {
  const stmt = db.prepare(sql);
  stmt.bind(params);
  const rows = [];
  while (stmt.step()) rows.push(stmt.getAsObject());
  stmt.free();
  return rows;
}

export function queryOne(sql, params = []) {
  return queryAll(sql, params)[0] || null;
}

/**
 * Run a write statement and persist to disk.
 * Returns { changes, lastId }. Both are read *before* exporting, because
 * sql.js resets last_insert_rowid() to 0 once db.export() runs.
 */
export function run(sql, params = []) {
  db.run(sql, params);
  const changes = db.getRowsModified();
  const lastId = db.exec('SELECT last_insert_rowid()')[0]?.values[0][0] ?? null;
  saveDb();
  return { changes, lastId };
}
