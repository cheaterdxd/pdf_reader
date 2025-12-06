import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';
import { app } from 'electron';
import BetterSqlite3 from 'better-sqlite3';

type Database = BetterSqlite3.Database;

class DatabaseManager {
  private db: Database | null = null;
  private static instance: DatabaseManager;

  private constructor() {
    this.init();
  }

  public static getInstance(): DatabaseManager {
    if (!DatabaseManager.instance) {
      DatabaseManager.instance = new DatabaseManager();
    }
    return DatabaseManager.instance;
  }

  private init() {
    const userDataPath = app.getPath('userData');
    const dbPath = path.join(userDataPath, 'app.db');

    console.log(`Initializing database at: ${dbPath}`);

    this.db = new BetterSqlite3(dbPath, { verbose: console.log });
    this.db.pragma('journal_mode = WAL');
    this.db.pragma('foreign_keys = ON');

    this.runMigrations();
  }

  private runMigrations() {
    if (!this.db) return;

    const schemaPath = path.join(__dirname, '../../src/main/database/schema.sql');
    // Note: In production, schema should be bundled or defined as string.
    // For now, we'll define it inline or read if possible, but reading from src in prod is tricky.
    // Let's define the schema string here to be safe for packaging.

    const schema = `
      -- Table 1: PDFs
      CREATE TABLE IF NOT EXISTS pdfs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        file_path TEXT UNIQUE NOT NULL,
        file_name TEXT NOT NULL,
        file_size INTEGER,
        page_count INTEGER,
        title TEXT,
        author TEXT,
        created_date TEXT,
        modified_date TEXT,
        last_opened TEXT,
        added_date TEXT DEFAULT CURRENT_TIMESTAMP,
        thumbnail_path TEXT
      );

      -- Table 2: Bookmarks (reading positions)
      CREATE TABLE IF NOT EXISTS bookmarks (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        pdf_id INTEGER NOT NULL,
        page_number INTEGER NOT NULL,
        scroll_position REAL DEFAULT 0,
        zoom_level REAL DEFAULT 1.0,
        last_updated TEXT DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (pdf_id) REFERENCES pdfs(id) ON DELETE CASCADE,
        UNIQUE(pdf_id)
      );

      -- Table 3: Notes
      CREATE TABLE IF NOT EXISTS notes (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        pdf_id INTEGER NOT NULL,
        page_number INTEGER NOT NULL,
        content TEXT NOT NULL,
        position_x REAL,
        position_y REAL,
        created_date TEXT DEFAULT CURRENT_TIMESTAMP,
        modified_date TEXT DEFAULT CURRENT_TIMESTAMP,
        color TEXT DEFAULT '#FFEB3B',
        FOREIGN KEY (pdf_id) REFERENCES pdfs(id) ON DELETE CASCADE
      );

      -- Indexes for performance
      CREATE INDEX IF NOT EXISTS idx_bookmarks_pdf ON bookmarks(pdf_id);
      CREATE INDEX IF NOT EXISTS idx_notes_pdf ON notes(pdf_id);
      CREATE INDEX IF NOT EXISTS idx_notes_page ON notes(pdf_id, page_number);
      CREATE INDEX IF NOT EXISTS idx_notes_search ON notes(content);
    `;

    this.db.exec(schema);
  }

  public getDb(): Database {
    if (!this.db) {
      throw new Error('Database not initialized');
    }
    return this.db;
  }
}

export default DatabaseManager;
