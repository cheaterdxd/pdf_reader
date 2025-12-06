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
