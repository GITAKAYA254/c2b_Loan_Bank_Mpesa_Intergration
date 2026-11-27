const Database = require('better-sqlite3');

const db = new Database('bank.db');
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

db.exec(`
  CREATE TABLE IF NOT EXISTS loans (
    id            TEXT PRIMARY KEY,
    borrower_name TEXT NOT NULL,
    phone         TEXT NOT NULL,
    principal     INTEGER NOT NULL,
    balance       INTEGER NOT NULL CHECK (balance >= 0),
    status        TEXT NOT NULL DEFAULT 'active'
                  CHECK (status IN ('active', 'cleared')),
    created_at    TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS payments (
    trans_id   TEXT PRIMARY KEY,
    loan_id    TEXT REFERENCES loans(id),
    amount     INTEGER NOT NULL,
    msisdn     TEXT,
    payer_name TEXT,
    trans_time TEXT,
    status     TEXT NOT NULL CHECK (status IN ('applied', 'unmatched')),
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
`);

module.exports = db;
