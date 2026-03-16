const path = require('path');
const fs = require('fs');
const sqlite3 = require('sqlite3').verbose();

const DB_DIR = path.resolve(__dirname, '..', 'data');
const DB_PATH = path.join(DB_DIR, 'notes.db');

function ensureDatabaseDirectory() {
  if (!fs.existsSync(DB_DIR)) {
    fs.mkdirSync(DB_DIR, { recursive: true });
  }
}

function createConnection() {
  ensureDatabaseDirectory();
  return new sqlite3.Database(DB_PATH);
}

function initDatabase() {
  return new Promise((resolve, reject) => {
    const db = createConnection();

    db.serialize(() => {
      db.run('PRAGMA foreign_keys = ON;');

      db.run(
        `CREATE TABLE IF NOT EXISTS users (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          username TEXT NOT NULL UNIQUE,
          password_hash TEXT NOT NULL,
          created_at TEXT NOT NULL DEFAULT (datetime('now'))
        );`
      );

      db.run(
        `CREATE TABLE IF NOT EXISTS notes (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          user_id INTEGER NOT NULL,
          title TEXT NOT NULL,
          content TEXT NOT NULL,
          is_important INTEGER NOT NULL DEFAULT 0,
          created_at TEXT NOT NULL DEFAULT (datetime('now')),
          FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
        );`,
        (err) => {
          if (err) {
            db.close();
            reject(err);
            return;
          }

          db.close((closeErr) => {
            if (closeErr) {
              reject(closeErr);
              return;
            }
            resolve();
          });
        }
      );
    });
  });
}

function run(sql, params = []) {
  return new Promise((resolve, reject) => {
    const db = createConnection();
    db.run(sql, params, function onRun(err) {
      if (err) {
        db.close();
        reject(err);
        return;
      }

      const result = {
        id: this.lastID,
        changes: this.changes,
      };

      db.close((closeErr) => {
        if (closeErr) {
          reject(closeErr);
          return;
        }
        resolve(result);
      });
    });
  });
}

function get(sql, params = []) {
  return new Promise((resolve, reject) => {
    const db = createConnection();
    db.get(sql, params, (err, row) => {
      if (err) {
        db.close();
        reject(err);
        return;
      }

      db.close((closeErr) => {
        if (closeErr) {
          reject(closeErr);
          return;
        }
        resolve(row);
      });
    });
  });
}

function all(sql, params = []) {
  return new Promise((resolve, reject) => {
    const db = createConnection();
    db.all(sql, params, (err, rows) => {
      if (err) {
        db.close();
        reject(err);
        return;
      }

      db.close((closeErr) => {
        if (closeErr) {
          reject(closeErr);
          return;
        }
        resolve(rows);
      });
    });
  });
}

module.exports = {
  DB_PATH,
  initDatabase,
  run,
  get,
  all,
};
