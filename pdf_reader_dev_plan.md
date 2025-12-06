# KẾ HOẠCH PHÁT TRIỂN ỨNG DỤNG PDF READER CHUYÊN NGHIỆP

## 1. TỔNG QUAN Dự án

### 1.1 Mô tả sản phẩm
Ứng dụng desktop đa nền tảng (Windows, macOS, Linux) cho phép đọc, quản lý và ghi chú PDF với khả năng lưu trữ dữ liệu cục bộ, không phụ thuộc cloud.

### 1.2 Mục tiêu phát triển
- Tạo trải nghiệm đọc PDF mượt mà, hiệu suất cao
- Quản lý thư viện PDF với giao diện trực quan (list/grid view)
- Lưu trạng thái đọc (bookmarks) tự động
- Hệ thống ghi chú liên kết với từng trang PDF
- Tìm kiếm nhanh trong ghi chú
- Hiệu suất tối ưu với file PDF lớn

---

## 2. PHÂN TÍCH TECH STACK

### 2.1 Framework chính: **Electron + React**

**LÝ DO CHỌN:**
- **Electron**: Cross-platform, cộng đồng lớn, ecosystem phong phú, tích hợp Node.js cho file system access
- **React**: Component-based, reusable UI, state management mạnh, ecosystem thư viện UI phong phú
- **Thay thế đã xem xét**: Tauri (nhẹ hơn nhưng ecosystem nhỏ hơn, Rust learning curve cao)

### 2.2 PDF Rendering Engine: **PDF.js (Mozilla)**

**LÝ DO CHỌN:**
- Open-source, miễn phí, không license phức tạp
- Rendering chất lượng cao, hỗ trợ đầy đủ PDF spec
- Canvas-based rendering, hỗ trợ text selection
- Community lớn, tài liệu đầy đủ
- Tích hợp tốt với React qua wrapper libraries

**WRAPPER LIBRARY**: `react-pdf` (860K+ weekly downloads)
- API React-native, component-based
- Performance tốt với lazy loading
- Hỗ trợ text layer, annotation layer

**THAY THẾ ĐÃ XEM XÉT:**
- PSPDFKit: Commercial, $$$, enterprise-grade nhưng overkill cho MVP
- ComPDFKit: Cần license, phức tạp setup
- Syncfusion: Expensive license model

### 2.3 Database: **SQLite (better-sqlite3)**

**LÝ DO CHỌN:**
- Serverless, embedded, không cần setup
- File-based storage, dễ backup
- ACID transactions, reliable
- Hiệu suất cao cho desktop app
- Node.js binding tốt (better-sqlite3)

**SCHEMA DESIGN:**
```sql
-- Lưu metadata PDF, không lưu binary PDF
-- Binary PDF được lưu trong filesystem

-- Table 1: PDFs
CREATE TABLE pdfs (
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
CREATE TABLE bookmarks (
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
CREATE TABLE notes (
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
CREATE INDEX idx_bookmarks_pdf ON bookmarks(pdf_id);
CREATE INDEX idx_notes_pdf ON notes(pdf_id);
CREATE INDEX idx_notes_page ON notes(pdf_id, page_number);
CREATE INDEX idx_notes_search ON notes(content);
```

**LƯU Ý:**
- KHÔNG lưu PDF binary trong BLOB (performance issue với file lớn)
- Lưu file_path trong DB, binary PDF trong filesystem
- Sử dụng FOREIGN KEY với CASCADE để đảm bảo data integrity

### 2.4 State Management: **Redux Toolkit**

**LÝ DO CHỌN:**
- Centralized state cho app phức tạp
- Redux DevTools để debug
- Middleware support (redux-thunk cho async)
- Best practice patterns built-in

**STATE STRUCTURE:**
```javascript
{
  library: {
    pdfs: [],           // Array of PDF metadata
    viewMode: 'grid',   // 'grid' | 'list'
    sortBy: 'recent',   // 'recent' | 'name' | 'author'
    filterText: '',
    loading: false,
    error: null
  },
  reader: {
    currentPdf: null,
    currentPage: 1,
    totalPages: 0,
    zoomLevel: 1.0,
    scrollPosition: 0,
    notes: [],
    bookmarks: {}
  },
  notes: {
    searchQuery: '',
    filteredNotes: [],
    activeNoteId: null
  }
}
```

### 2.5 UI Framework: **Material-UI (MUI)**

**LÝ DO CHỌN:**
- Component library đầy đủ, production-ready
- Theming system mạnh mẽ
- Accessible by default (a11y)
- Grid system responsive
- Icon library comprehensive

**COMPONENT USAGE:**
- Grid, Card cho library view
- AppBar, Drawer cho navigation
- TextField cho search
- Dialog cho note editor
- IconButton, Tooltip cho actions

### 2.6 Build Tool: **Electron Forge**

**LÝ DO CHỌN:**
- Official Electron packaging tool
- Webpack integration built-in
- Auto-update support
- Multi-platform build configuration
- Development workflow streamlined

---

## 3. KIẾN TRÚC HỆ THỐNG

### 3.1 Electron Process Architecture

```
┌─────────────────────────────────────────┐
│          MAIN PROCESS (Node.js)         │
│  - App Lifecycle Management             │
│  - Window Creation/Management           │
│  - File System Operations               │
│  - SQLite Database Operations           │
│  - IPC Main Handler                     │
└────────────┬────────────────────────────┘
             │ IPC Communication
             ├──────────────┬──────────────┐
             │              │              │
    ┌────────▼───────┐ ┌───▼────────┐ ┌───▼────────┐
    │  RENDERER 1    │ │ RENDERER 2 │ │ RENDERER N │
    │ (Library View) │ │ (PDF View) │ │   (...)    │
    │  - React UI    │ │ - React UI │ │            │
    │  - PDF List    │ │ - PDF.js   │ │            │
    │  - Grid/List   │ │ - Notes UI │ │            │
    └────────────────┘ └────────────┘ └────────────┘
```

### 3.2 Project Structure

```
pdf-reader-app/
├── src/
│   ├── main/                      # Main Process
│   │   ├── index.js              # Entry point
│   │   ├── database/
│   │   │   ├── connection.js     # SQLite setup
│   │   │   ├── migrations.js     # Schema migrations
│   │   │   └── queries/
│   │   │       ├── pdfs.js       # PDF CRUD operations
│   │   │       ├── bookmarks.js  # Bookmark operations
│   │   │       └── notes.js      # Note operations
│   │   ├── services/
│   │   │   ├── fileService.js    # File operations
│   │   │   └── pdfService.js     # PDF metadata extraction
│   │   ├── ipc/
│   │   │   ├── pdfHandlers.js    # IPC handlers for PDF ops
│   │   │   ├── noteHandlers.js   # IPC handlers for notes
│   │   │   └── bookmarkHandlers.js
│   │   └── windows/
│   │       ├── mainWindow.js     # Library window
│   │       └── readerWindow.js   # Reader window
│   │
│   ├── renderer/                  # Renderer Process
│   │   ├── App.jsx               # Root component
│   │   ├── index.jsx             # Entry point
│   │   ├── store/                # Redux store
│   │   │   ├── index.js
│   │   │   ├── slices/
│   │   │   │   ├── librarySlice.js
│   │   │   │   ├── readerSlice.js
│   │   │   │   └── notesSlice.js
│   │   │   └── middleware/
│   │   ├── pages/
│   │   │   ├── Library/
│   │   │   │   ├── Library.jsx
│   │   │   │   ├── PdfGrid.jsx
│   │   │   │   ├── PdfList.jsx
│   │   │   │   └── PdfCard.jsx
│   │   │   └── Reader/
│   │   │       ├── Reader.jsx
│   │   │       ├── PdfViewer.jsx
│   │   │       ├── NotesPanel.jsx
│   │   │       ├── NoteEditor.jsx
│   │   │       └── Toolbar.jsx
│   │   ├── components/
│   │   │   ├── common/
│   │   │   │   ├── SearchBar.jsx
│   │   │   │   ├── ViewToggle.jsx
│   │   │   │   └── LoadingSpinner.jsx
│   │   │   └── dialogs/
│   │   │       ├── ImportDialog.jsx
│   │   │       └── NoteDialog.jsx
│   │   ├── hooks/
│   │   │   ├── usePdfOperations.js
│   │   │   ├── useNotes.js
│   │   │   └── useBookmarks.js
│   │   ├── utils/
│   │   │   ├── pdfUtils.js
│   │   │   └── dateUtils.js
│   │   └── styles/
│   │       └── theme.js           # MUI theme
│   │
│   ├── preload/                   # Preload Scripts
│   │   └── preload.js            # Expose safe APIs to renderer
│   │
│   └── shared/                    # Shared code
│       ├── constants.js
│       └── types.js
│
├── assets/                        # Static assets
│   ├── icons/
│   └── images/
│
├── public/                        # Public files
│   └── index.html
│
├── database/                      # SQLite database file location
│
├── forge.config.js               # Electron Forge config
├── webpack.config.js             # Webpack config
├── package.json
└── README.md
```

### 3.3 IPC Communication Pattern

**SECURITY-FIRST APPROACH:**
- Sử dụng Context Isolation
- Disable nodeIntegration trong renderer
- Expose only safe APIs qua preload script

**preload.js:**
```javascript
const { contextBridge, ipcRenderer } = require('electron');

// Expose safe APIs to renderer
contextBridge.exposeInMainWorld('electronAPI', {
  // PDF operations
  importPdfsFromFiles: () => ipcRenderer.invoke('import-pdfs-files'),
  importPdfsFromFolder: () => ipcRenderer.invoke('import-pdfs-folder'),
  openPdf: (pdfId) => ipcRenderer.invoke('open-pdf', pdfId),
  deletePdf: (pdfId) => ipcRenderer.invoke('delete-pdf', pdfId),
  getAllPdfs: () => ipcRenderer.invoke('get-all-pdfs'),
  
  // Bookmark operations
  getBookmark: (pdfId) => ipcRenderer.invoke('get-bookmark', pdfId),
  saveBookmark: (data) => ipcRenderer.invoke('save-bookmark', data),
  
  // Note operations
  getNotes: (pdfId) => ipcRenderer.invoke('get-notes', pdfId),
  createNote: (data) => ipcRenderer.invoke('create-note', data),
  updateNote: (data) => ipcRenderer.invoke('update-note', data),
  deleteNote: (noteId) => ipcRenderer.invoke('delete-note', noteId),
  searchNotes: (query) => ipcRenderer.invoke('search-notes', query),
});
```

**Renderer Usage:**
```javascript
// In React component
const loadPdfs = async () => {
  const pdfs = await window.electronAPI.getAllPdfs();
  dispatch(setPdfs(pdfs));
};
```

---

## 4. CHI TIẾT CHỨC NĂNG

### 4.1 Thư viện PDF (Library View)

**FEATURES:**
1. **Grid View**:
   - Hiển thị thumbnail PDF
   - Title, author, page count
   - Last opened date
   - Hover actions (open, delete)

2. **List View**:
   - Table format
   - Sortable columns (name, date, size)
   - Quick actions column

3. **Import Operations**:
   - Import single file: File picker dialog
   - Import folder: Folder picker, scan recursive
   - Duplicate detection: Check file_path unique
   - Metadata extraction: PDF title, author, page count

4. **Search & Filter**:
   - Search by filename, title, author
   - Filter by date added
   - Sort options

**IMPLEMENTATION:**
```javascript
// Component: Library.jsx
const Library = () => {
  const dispatch = useDispatch();
  const { pdfs, viewMode, loading } = useSelector(state => state.library);

  useEffect(() => {
    loadLibrary();
  }, []);

  const loadLibrary = async () => {
    dispatch(setLoading(true));
    const pdfs = await window.electronAPI.getAllPdfs();
    dispatch(setPdfs(pdfs));
    dispatch(setLoading(false));
  };

  const handleImportFiles = async () => {
    const importedPdfs = await window.electronAPI.importPdfsFromFiles();
    if (importedPdfs) dispatch(addPdfs(importedPdfs));
  };

  const handleImportFolder = async () => {
    const importedPdfs = await window.electronAPI.importPdfsFromFolder();
    if (importedPdfs) dispatch(addPdfs(importedPdfs));
  };

  return (
    <Box>
      <AppBar>
        <Toolbar>
          <SearchBar />
          <ViewToggle viewMode={viewMode} onChange={setViewMode} />
          <Button onClick={handleImportFiles}>Import Files</Button>
          <Button onClick={handleImportFolder}>Import Folder</Button>
        </Toolbar>
      </AppBar>
      {loading ? (
        <LoadingSpinner />
      ) : viewMode === 'grid' ? (
        <PdfGrid pdfs={pdfs} />
      ) : (
        <PdfList pdfs={pdfs} />
      )}
    </Box>
  );
};
```

### 4.2 PDF Reader View

**FEATURES:**
1. **PDF Rendering**:
   - Page-by-page rendering với lazy loading
   - Zoom controls (fit-width, fit-page, custom %)
   - Smooth scrolling
   - Text selection support

2. **Navigation**:
   - Page thumbnails sidebar
   - Page number input
   - Previous/Next buttons
   - Keyboard shortcuts (arrows, Page Up/Down)

3. **Auto-save Bookmark**:
   - Lưu position mỗi 2 giây
   - Lưu khi đóng window
   - Restore position khi mở lại

4. **Toolbar**:
   - Zoom in/out/fit
   - Page navigation
   - Note toggle
   - Search in PDF (future)

**IMPLEMENTATION:**
```javascript
// Component: Reader.jsx
const Reader = () => {
  const { currentPdf, currentPage, zoomLevel } = useSelector(state => state.reader);
  const [numPages, setNumPages] = useState(0);
  
  // Auto-save bookmark every 2 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      saveCurrentPosition();
    }, 2000);
    
    return () => clearInterval(interval);
  }, [currentPage, zoomLevel]);

  // Save on unmount (window close)
  useEffect(() => {
    return () => {
      saveCurrentPosition();
    };
  }, []);

  const saveCurrentPosition = async () => {
    if (!currentPdf) return;
    await window.electronAPI.saveBookmark({
      pdfId: currentPdf.id,
      pageNumber: currentPage,
      zoomLevel: zoomLevel,
      scrollPosition: window.scrollY
    });
  };

  const onDocumentLoadSuccess = ({ numPages }) => {
    setNumPages(numPages);
    dispatch(setTotalPages(numPages));
    
    // Restore bookmark
    loadBookmark();
  };

  const loadBookmark = async () => {
    const bookmark = await window.electronAPI.getBookmark(currentPdf.id);
    if (bookmark) {
      dispatch(setCurrentPage(bookmark.pageNumber));
      dispatch(setZoomLevel(bookmark.zoomLevel));
      // Scroll to saved position after render
      setTimeout(() => window.scrollTo(0, bookmark.scrollPosition), 100);
    }
  };

  return (
    <Box display="flex">
      <Sidebar>
        <ThumbnailList />
      </Sidebar>
      <MainContent>
        <Toolbar>
          <ZoomControls />
          <PageNavigation currentPage={currentPage} numPages={numPages} />
          <NoteToggle />
        </Toolbar>
        <Document
          file={currentPdf.filePath}
          onLoadSuccess={onDocumentLoadSuccess}
        >
          {Array.from(new Array(numPages), (el, index) => (
            <Page
              key={`page_${index + 1}`}
              pageNumber={index + 1}
              scale={zoomLevel}
              renderTextLayer={true}
              renderAnnotationLayer={false}
            />
          ))}
        </Document>
      </MainContent>
      <NotesPanel />
    </Box>
  );
};
```

### 4.3 Notes System

**FEATURES:**
1. **Create Note**:
   - Click icon trên toolbar
   - Auto-link với current page
   - Rich text input (textarea với formatting)
   - Color picker cho note marker

2. **Display Notes**:
   - Panel bên phải reader
   - List notes của PDF hiện tại
   - Group by page number
   - Click note → jump to page

3. **Edit/Delete**:
   - Inline edit trong panel
   - Delete với confirmation
   - Auto-save on blur

4. **Search Notes**:
   - Search box trong notes panel
   - Full-text search trong DB
   - Highlight matches
   - Jump to page from result

**IMPLEMENTATION:**
```javascript
// Component: NotesPanel.jsx
const NotesPanel = () => {
  const { currentPdf } = useSelector(state => state.reader);
  const { searchQuery } = useSelector(state => state.notes);
  const [notes, setNotes] = useState([]);
  const [filteredNotes, setFilteredNotes] = useState([]);

  useEffect(() => {
    loadNotes();
  }, [currentPdf]);

  useEffect(() => {
    if (searchQuery) {
      searchNotesHandler(searchQuery);
    } else {
      setFilteredNotes(notes);
    }
  }, [searchQuery, notes]);

  const loadNotes = async () => {
    const data = await window.electronAPI.getNotes(currentPdf.id);
    setNotes(data);
    setFilteredNotes(data);
  };

  const searchNotesHandler = async (query) => {
    const results = await window.electronAPI.searchNotes(query);
    setFilteredNotes(results);
  };

  const handleCreateNote = async (content, pageNumber) => {
    const newNote = await window.electronAPI.createNote({
      pdfId: currentPdf.id,
      pageNumber,
      content,
      color: '#FFEB3B'
    });
    setNotes([...notes, newNote]);
  };

  const handleUpdateNote = async (noteId, content) => {
    await window.electronAPI.updateNote({ noteId, content });
    setNotes(notes.map(n => n.id === noteId ? { ...n, content } : n));
  };

  const handleDeleteNote = async (noteId) => {
    await window.electronAPI.deleteNote(noteId);
    setNotes(notes.filter(n => n.id !== noteId));
  };

  const handleJumpToPage = (pageNumber) => {
    dispatch(setCurrentPage(pageNumber));
    // Scroll to page
  };

  return (
    <Paper sx={{ width: 300, p: 2 }}>
      <TextField
        placeholder="Search notes..."
        value={searchQuery}
        onChange={(e) => dispatch(setSearchQuery(e.target.value))}
        fullWidth
        InputProps={{
          startAdornment: <SearchIcon />
        }}
      />
      <List>
        {filteredNotes.map(note => (
          <NoteItem
            key={note.id}
            note={note}
            onEdit={handleUpdateNote}
            onDelete={handleDeleteNote}
            onJumpToPage={handleJumpToPage}
          />
        ))}
      </List>
      <Button onClick={() => handleCreateNote('', currentPage)}>
        Add Note
      </Button>
    </Paper>
  );
};
```

---

## 5. DATABASE OPERATIONS (Main Process)

### 5.1 Connection Setup

```javascript
// database/connection.js
const Database = require('better-sqlite3');
const path = require('path');
const { app } = require('electron');

const dbPath = path.join(app.getPath('userData'), 'pdf-reader.db');
const db = new Database(dbPath);

// Enable foreign keys
db.pragma('foreign_keys = ON');

// Create tables
const initDatabase = () => {
  db.exec(`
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

    CREATE INDEX IF NOT EXISTS idx_bookmarks_pdf ON bookmarks(pdf_id);
    CREATE INDEX IF NOT EXISTS idx_notes_pdf ON notes(pdf_id);
    CREATE INDEX IF NOT EXISTS idx_notes_page ON notes(pdf_id, page_number);
    CREATE INDEX IF NOT EXISTS idx_notes_search ON notes(content);
  `);
};

initDatabase();

module.exports = db;
```

### 5.2 PDF Operations

```javascript
// database/queries/pdfs.js
const db = require('../connection');

const getAllPdfs = () => {
  const stmt = db.prepare('SELECT * FROM pdfs ORDER BY last_opened DESC');
  return stmt.all();
};

const getPdfById = (id) => {
  const stmt = db.prepare('SELECT * FROM pdfs WHERE id = ?');
  return stmt.get(id);
};

const addPdf = (pdfData) => {
  const stmt = db.prepare(`
    INSERT INTO pdfs (file_path, file_name, file_size, page_count, title, author)
    VALUES (@filePath, @fileName, @fileSize, @pageCount, @title, @author)
  `);
  const info = stmt.run(pdfData);
  return info.lastInsertRowid;
};

const updateLastOpened = (id) => {
  const stmt = db.prepare(`
    UPDATE pdfs SET last_opened = datetime('now') WHERE id = ?
  `);
  stmt.run(id);
};

const deletePdf = (id) => {
  // Foreign key cascade sẽ tự động xóa bookmarks và notes
  const stmt = db.prepare('DELETE FROM pdfs WHERE id = ?');
  stmt.run(id);
};

module.exports = {
  getAllPdfs,
  getPdfById,
  addPdf,
  updateLastOpened,
  deletePdf
};
```

### 5.3 Bookmark Operations

```javascript
// database/queries/bookmarks.js
const db = require('../connection');

const getBookmark = (pdfId) => {
  const stmt = db.prepare('SELECT * FROM bookmarks WHERE pdf_id = ?');
  return stmt.get(pdfId);
};

const saveBookmark = (data) => {
  const stmt = db.prepare(`
    INSERT INTO bookmarks (pdf_id, page_number, scroll_position, zoom_level)
    VALUES (@pdfId, @pageNumber, @scrollPosition, @zoomLevel)
    ON CONFLICT(pdf_id) DO UPDATE SET
      page_number = @pageNumber,
      scroll_position = @scrollPosition,
      zoom_level = @zoomLevel,
      last_updated = datetime('now')
  `);
  stmt.run(data);
};

module.exports = { getBookmark, saveBookmark };
```

### 5.4 Note Operations

```javascript
// database/queries/notes.js
const db = require('../connection');

const getNotesByPdfId = (pdfId) => {
  const stmt = db.prepare(`
    SELECT * FROM notes WHERE pdf_id = ? ORDER BY page_number, created_date
  `);
  return stmt.all(pdfId);
};

const createNote = (data) => {
  const stmt = db.prepare(`
    INSERT INTO notes (pdf_id, page_number, content, color)
    VALUES (@pdfId, @pageNumber, @content, @color)
  `);
  const info = stmt.run(data);
  return { id: info.lastInsertRowid, ...data };
};

const updateNote = (noteId, content) => {
  const stmt = db.prepare(`
    UPDATE notes 
    SET content = ?, modified_date = datetime('now')
    WHERE id = ?
  `);
  stmt.run(content, noteId);
};

const deleteNote = (noteId) => {
  const stmt = db.prepare('DELETE FROM notes WHERE id = ?');
  stmt.run(noteId);
};

const searchNotes = (query) => {
  const stmt = db.prepare(`
    SELECT n.*, p.file_name
    FROM notes n
    JOIN pdfs p ON n.pdf_id = p.id
    WHERE n.content LIKE ?
    ORDER BY n.modified_date DESC
  `);
  return stmt.all(`%${query}%`);
};

module.exports = {
  getNotesByPdfId,
  createNote,
  updateNote,
  deleteNote,
  searchNotes
};
```

---

## 6. FILE OPERATIONS (Main Process)

### 6.1 Import PDFs

```javascript
// services/fileService.js
const { dialog } = require('electron');
const fs = require('fs-extra');
const path = require('path');
const pdfParse = require('pdf-parse');
const { addPdf } = require('../database/queries/pdfs');

const importPdfsFromFiles = async () => {
  const result = await dialog.showOpenDialog({
    properties: ['openFile', 'multiSelections'],
    filters: [{ name: 'PDF Files', extensions: ['pdf'] }]
  });

  if (result.canceled) return null;

  const importedPdfs = [];
  for (const filePath of result.filePaths) {
    const pdfData = await extractPdfMetadata(filePath);
    const pdfId = addPdf(pdfData);
    importedPdfs.push({ id: pdfId, ...pdfData });
  }

  return importedPdfs;
};

const importPdfsFromFolder = async () => {
  const result = await dialog.showOpenDialog({
    properties: ['openDirectory']
  });

  if (result.canceled) return null;

  const folderPath = result.filePaths[0];
  const pdfFiles = await findPdfFiles(folderPath);

  const importedPdfs = [];
  for (const filePath of pdfFiles) {
    const pdfData = await extractPdfMetadata(filePath);
    const pdfId = addPdf(pdfData);
    importedPdfs.push({ id: pdfId, ...pdfData });
  }

  return importedPdfs;
};

const findPdfFiles = async (dir) => {
  const files = await fs.readdir(dir);
  const pdfFiles = [];

  for (const file of files) {
    const filePath = path.join(dir, file);
    const stat = await fs.stat(filePath);

    if (stat.isDirectory()) {
      // Recursive scan subdirectories
      const subFiles = await findPdfFiles(filePath);
      pdfFiles.push(...subFiles);
    } else if (path.extname(file).toLowerCase() === '.pdf') {
      pdfFiles.push(filePath);
    }
  }

  return pdfFiles;
};

const extractPdfMetadata = async (filePath) => {
  const dataBuffer = await fs.readFile(filePath);
  const stats = await fs.stat(filePath);
  
  let pageCount = 0;
  let title = path.basename(filePath, '.pdf');
  let author = '';

  try {
    const pdfData = await pdfParse(dataBuffer);
    pageCount = pdfData.numpages;
    
    // Extract metadata if available
    if (pdfData.info) {
      title = pdfData.info.Title || title;
      author = pdfData.info.Author || '';
    }
  } catch (error) {
    console.error('Error parsing PDF metadata:', error);
  }

  return {
    filePath,
    fileName: path.basename(filePath),
    fileSize: stats.size,
    pageCount,
    title,
    author,
    createdDate: stats.birthtime.toISOString(),
    modifiedDate: stats.mtime.toISOString()
  };
};

module.exports = {
  importPdfsFromFiles,
  importPdfsFromFolder
};
```

### 6.2 IPC Handlers Registration

```javascript
// ipc/pdfHandlers.js
const { ipcMain } = require('electron');
const { 
  getAllPdfs, 
  getPdfById, 
  deletePdf, 
  updateLastOpened 
} = require('../database/queries/pdfs');
const { 
  importPdfsFromFiles, 
  importPdfsFromFolder 
} = require('../services/fileService');

const registerPdfHandlers = () => {
  ipcMain.handle('get-all-pdfs', async () => {
    return getAllPdfs();
  });

  ipcMain.handle('import-pdfs-files', async () => {
    return await importPdfsFromFiles();
  });

  ipcMain.handle('import-pdfs-folder', async () => {
    return await importPdfsFromFolder();
  });

  ipcMain.handle('open-pdf', async (event, pdfId) => {
    updateLastOpened(pdfId);
    return getPdfById(pdfId);
  });

  ipcMain.handle('delete-pdf', async (event, pdfId) => {
    deletePdf(pdfId);
    return { success: true };
  });
};

module.exports = { registerPdfHandlers };
```

```javascript
// ipc/bookmarkHandlers.js
const { ipcMain } = require('electron');
const { getBookmark, saveBookmark } = require('../database/queries/bookmarks');

const registerBookmarkHandlers = () => {
  ipcMain.handle('get-bookmark', async (event, pdfId) => {
    return getBookmark(pdfId);
  });

  ipcMain.handle('save-bookmark', async (event, data) => {
    saveBookmark(data);
    return { success: true };
  });
};

module.exports = { registerBookmarkHandlers };
```

```javascript
// ipc/noteHandlers.js
const { ipcMain } = require('electron');
const { 
  getNotesByPdfId,
  createNote,
  updateNote,
  deleteNote,
  searchNotes
} = require('../database/queries/notes');

const registerNoteHandlers = () => {
  ipcMain.handle('get-notes', async (event, pdfId) => {
    return getNotesByPdfId(pdfId);
  });

  ipcMain.handle('create-note', async (event, data) => {
    return createNote(data);
  });

  ipcMain.handle('update-note', async (event, { noteId, content }) => {
    updateNote(noteId, content);
    return { success: true };
  });

  ipcMain.handle('delete-note', async (event, noteId) => {
    deleteNote(noteId);
    return { success: true };
  });

  ipcMain.handle('search-notes', async (event, query) => {
    return searchNotes(query);
  });
};

module.exports = { registerNoteHandlers };
```

---

## 7. PERFORMANCE OPTIMIZATION

### 7.1 PDF Rendering Optimization

**STRATEGIES:**

1. **Lazy Loading Pages**:
```javascript
// Chỉ render pages trong viewport + buffer
const PdfViewer = ({ pdfUrl, currentPage }) => {
  const [visiblePages, setVisiblePages] = useState([currentPage]);
  
  useEffect(() => {
    // Render current page + 2 pages before + 2 pages after
    const buffer = 2;
    const start = Math.max(1, currentPage - buffer);
    const end = Math.min(totalPages, currentPage + buffer);
    
    const pages = [];
    for (let i = start; i <= end; i++) {
      pages.push(i);
    }
    setVisiblePages(pages);
  }, [currentPage, totalPages]);

  return (
    <div>
      {visiblePages.map(pageNum => (
        <Page key={pageNum} pageNumber={pageNum} />
      ))}
    </div>
  );
};
```

2. **Canvas Caching**:
- PDF.js tự động cache rendered canvases
- Không cần implement thêm

3. **Text Layer Optimization**:
- Chỉ render text layer khi cần (để selection)
- Disable annotation layer nếu không dùng

4. **Worker Thread**:
```javascript
// Use PDF.js worker để render off main thread
import { pdfjs } from 'react-pdf';
pdfjs.GlobalWorkerOptions.workerSrc = `//cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjs.version}/pdf.worker.min.js`;
```

### 7.2 Database Performance

**STRATEGIES:**

1. **Prepared Statements**: Đã sử dụng trong tất cả queries
2. **Indexes**: Đã tạo indexes cho foreign keys và search columns
3. **Transactions for Bulk Operations**:
```javascript
const addMultiplePdfs = (pdfDataArray) => {
  const insert = db.prepare(`
    INSERT INTO pdfs (file_path, file_name, file_size, page_count, title, author)
    VALUES (@filePath, @fileName, @fileSize, @pageCount, @title, @author)
  `);

  const insertMany = db.transaction((pdfs) => {
    for (const pdf of pdfs) insert.run(pdf);
  });

  insertMany(pdfDataArray);
};
```

4. **Connection Pooling**: Not needed (SQLite single connection is optimal)

### 7.3 Memory Management

**STRATEGIES:**

1. **Limit Cached Pages**: Unload pages ngoài viewport
2. **Cleanup on Unmount**:
```javascript
useEffect(() => {
  return () => {
    // Cleanup resources
    pdfDocument?.destroy();
  };
}, []);
```

3. **Debounce Auto-save**:
```javascript
import { debounce } from 'lodash';

const saveBookmarkDebounced = debounce(async (data) => {
  await window.electronAPI.saveBookmark(data);
}, 2000);
```

### 7.4 UI Performance

**STRATEGIES:**

1. **Virtual Scrolling cho Large Lists**:
```javascript
import { FixedSizeGrid } from 'react-window';

const PdfGrid = ({ pdfs }) => {
  return (
    <FixedSizeGrid
      columnCount={4}
      columnWidth={200}
      height={600}
      rowCount={Math.ceil(pdfs.length / 4)}
      rowHeight={250}
      width={900}
    >
      {({ columnIndex, rowIndex, style }) => (
        <div style={style}>
          <PdfCard pdf={pdfs[rowIndex * 4 + columnIndex]} />
        </div>
      )}
    </FixedSizeGrid>
  );
};
```

2. **Memoization**:
```javascript
const PdfCard = memo(({ pdf }) => {
  // Component content
});
```

3. **Code Splitting**:
```javascript
const Reader = lazy(() => import('./pages/Reader/Reader'));

// In App.jsx
<Suspense fallback={<LoadingSpinner />}>
  <Reader />
</Suspense>
```

---

## 8. TESTING STRATEGY

### 8.1 Unit Testing

**FRAMEWORK**: Jest + React Testing Library

**TEST COVERAGE:**

1. **Database Operations**:
```javascript
// __tests__/database/pdfs.test.js
const { addPdf, getAllPdfs, deletePdf } = require('../../src/main/database/queries/pdfs');

describe('PDF Database Operations', () => {
  test('should add PDF to database', () => {
    const pdfData = {
      filePath: '/test/test.pdf',
      fileName: 'test.pdf',
      fileSize: 1024,
      pageCount: 10,
      title: 'Test PDF',
      author: 'Test Author'
    };
    
    const id = addPdf(pdfData);
    expect(id).toBeGreaterThan(0);
  });

  test('should retrieve all PDFs', () => {
    const pdfs = getAllPdfs();
    expect(Array.isArray(pdfs)).toBe(true);
  });

  test('should delete PDF and cascade delete bookmarks/notes', () => {
    // Test foreign key cascade
  });
});
```

2. **React Components**:
```javascript
// __tests__/components/PdfCard.test.jsx
import { render, screen, fireEvent } from '@testing-library/react';
import PdfCard from '../../src/renderer/components/PdfCard';

describe('PdfCard Component', () => {
  const mockPdf = {
    id: 1,
    fileName: 'test.pdf',
    title: 'Test PDF',
    pageCount: 10
  };

  test('renders PDF information', () => {
    render(<PdfCard pdf={mockPdf} />);
    expect(screen.getByText('Test PDF')).toBeInTheDocument();
    expect(screen.getByText('10 pages')).toBeInTheDocument();
  });

  test('calls onOpen when clicked', () => {
    const handleOpen = jest.fn();
    render(<PdfCard pdf={mockPdf} onOpen={handleOpen} />);
    
    fireEvent.click(screen.getByRole('button', { name: /open/i }));
    expect(handleOpen).toHaveBeenCalledWith(mockPdf.id);
  });
});
```

3. **Redux Slices**:
```javascript
// __tests__/store/librarySlice.test.js
import libraryReducer, { setPdfs, addPdfs } from '../../src/renderer/store/slices/librarySlice';

describe('Library Slice', () => {
  test('should set PDFs', () => {
    const pdfs = [{ id: 1, title: 'Test' }];
    const state = libraryReducer(undefined, setPdfs(pdfs));
    expect(state.pdfs).toEqual(pdfs);
  });

  test('should add PDFs', () => {
    const initialState = { pdfs: [{ id: 1, title: 'Test 1' }] };
    const newPdfs = [{ id: 2, title: 'Test 2' }];
    const state = libraryReducer(initialState, addPdfs(newPdfs));
    expect(state.pdfs).toHaveLength(2);
  });
});
```

### 8.2 Integration Testing

**TEST SCENARIOS:**

1. **End-to-End Import Flow**:
```javascript
// __tests__/integration/import.test.js
describe('PDF Import Flow', () => {
  test('should import PDF file and add to library', async () => {
    // Mock dialog selection
    // Trigger import
    // Verify DB entry
    // Verify UI update
  });

  test('should import folder with multiple PDFs', async () => {
    // Test recursive folder scan
  });

  test('should handle duplicate imports', async () => {
    // Test unique constraint
  });
});
```

2. **Bookmark Persistence**:
```javascript
describe('Bookmark Persistence', () => {
  test('should save and restore reading position', async () => {
    // Open PDF
    // Navigate to page 5
    // Close PDF
    // Reopen PDF
    // Verify page 5 is displayed
  });
});
```

3. **Note Operations**:
```javascript
describe('Note Management', () => {
  test('should create, edit, and delete notes', async () => {
    // Create note
    // Verify in DB and UI
    // Edit note
    // Verify update
    // Delete note
    // Verify deletion
  });

  test('should search notes across PDFs', async () => {
    // Create notes in multiple PDFs
    // Search for keyword
    // Verify results
  });
});
```

### 8.3 Manual Testing Checklist

**FUNCTIONAL TESTING:**
- [ ] Import single PDF file
- [ ] Import folder with nested PDFs
- [ ] Display library in grid view
- [ ] Display library in list view
- [ ] Search PDFs by filename/title
- [ ] Open PDF in reader
- [ ] Navigate pages (keyboard, mouse, input)
- [ ] Zoom in/out/fit
- [ ] Create note on page
- [ ] Edit existing note
- [ ] Delete note
- [ ] Search notes
- [ ] Close PDF and verify bookmark saved
- [ ] Reopen PDF and verify position restored
- [ ] Delete PDF from library

**PERFORMANCE TESTING:**
- [ ] Test with 100+ PDFs in library
- [ ] Test with large PDF (500+ pages)
- [ ] Test memory usage over time
- [ ] Test app startup time
- [ ] Test PDF rendering speed

**USABILITY TESTING:**
- [ ] Test keyboard shortcuts
- [ ] Test UI responsiveness
- [ ] Test error messages clarity
- [ ] Test loading indicators

---

## 9. DEVELOPMENT ROADMAP

### PHASE 1: MVP (4-6 weeks)

**Week 1-2: Project Setup & Database**
- Initialize Electron + React project
- Setup Webpack, Babel, ESLint
- Implement SQLite database schema
- Create database query functions
- Write unit tests for database operations

**Week 3-4: Library View**
- Implement PDF import (file & folder)
- Build grid/list view components
- Implement search and filter
- Add PDF metadata extraction
- Test import functionality

**Week 5-6: Reader View**
- Integrate PDF.js with React
- Build reader UI (toolbar, navigation)
- Implement zoom controls
- Add bookmark auto-save
- Test PDF rendering and navigation

### PHASE 2: Notes Feature (2-3 weeks)

**Week 7-8: Notes Implementation**
- Build notes panel UI
- Implement note CRUD operations
- Add note-to-page linking
- Implement note search functionality
- Test notes persistence

**Week 9: Integration & Testing**
- Integration testing all features
- Performance optimization
- Bug fixes
- UI/UX refinements

### PHASE 3: Polish & Release (1-2 weeks)

**Week 10: Final Polish**
- Add keyboard shortcuts
- Implement settings/preferences
- Create app icon and branding
- Write user documentation

**Week 11: Build & Distribution**
- Configure Electron Forge for multi-platform builds
- Test builds on Windows, macOS, Linux
- Setup auto-update mechanism (optional)
- Prepare release packages

### FUTURE ENHANCEMENTS (Post-MVP)

**Version 1.1:**
- PDF text search within document
- Highlight text functionality
- Export notes to Markdown/TXT
- Dark mode theme

**Version 1.2:**
- Cloud sync for notes/bookmarks
- PDF annotation tools (draw, shapes)
- Table of contents (TOC) navigation
- Presentation mode (fullscreen)

**Version 1.3:**
- Multiple reading tabs
- PDF comparison view (side-by-side)
- OCR for scanned PDFs
- Text-to-speech integration

---

## 10. DEPLOYMENT & DISTRIBUTION

### 10.1 Build Configuration

**forge.config.js:**
```javascript
module.exports = {
  packagerConfig: {
    name: 'PDF Reader Pro',
    executableName: 'pdf-reader-pro',
    icon: './assets/icons/app-icon',
    asar: true,
    extraResource: ['./database'],
  },
  makers: [
    {
      name: '@electron-forge/maker-squirrel',
      config: {
        name: 'PDFReaderPro',
        setupIcon: './assets/icons/app-icon.ico'
      }
    },
    {
      name: '@electron-forge/maker-dmg',
      config: {
        icon: './assets/icons/app-icon.icns',
        format: 'ULFO'
      }
    },
    {
      name: '@electron-forge/maker-deb',
      config: {
        options: {
          icon: './assets/icons/app-icon.png'
        }
      }
    }
  ],
  plugins: [
    {
      name: '@electron-forge/plugin-webpack',
      config: {
        mainConfig: './webpack.main.config.js',
        renderer: {
          config: './webpack.renderer.config.js',
          entryPoints: [
            {
              name: 'main_window',
              html: './public/index.html',
              js: './src/renderer/index.jsx',
              preload: {
                js: './src/preload/preload.js'
              }
            }
          ]
        }
      }
    }
  ]
};
```

### 10.2 Build Commands

```json
// package.json scripts
{
  "scripts": {
    "start": "electron-forge start",
    "package": "electron-forge package",
    "make": "electron-forge make",
    "make-win": "electron-forge make --platform=win32",
    "make-mac": "electron-forge make --platform=darwin",
    "make-linux": "electron-forge make --platform=linux",
    "test": "jest",
    "test:watch": "jest --watch",
    "lint": "eslint src/",
    "format": "prettier --write \"src/**/*.{js,jsx}\""
  }
}
```

### 10.3 Distribution Strategy

**OPTIONS:**

1. **Direct Download** (Recommended for MVP):
   - Host installers on website/GitHub Releases
   - Users download .exe (Windows), .dmg (macOS), .deb (Linux)
   - Simple, full control

2. **App Stores** (Post-MVP):
   - Microsoft Store (Windows)
   - Mac App Store (macOS) - requires Apple Developer account ($99/year)
   - Snapcraft (Linux)

3. **Auto-Update** (Optional):
   - Use `electron-updater` package
   - Host update manifests on server
   - Check for updates on app start

---

## 11. SECURITY CONSIDERATIONS

### 11.1 Electron Security Best Practices

**IMPLEMENTED:**
1. ✅ Context Isolation enabled
2. ✅ nodeIntegration disabled in renderer
3. ✅ Preload script with contextBridge
4. ✅ No eval() or unsafe code execution

**ADDITIONAL MEASURES:**
```javascript
// main/index.js
const mainWindow = new BrowserWindow({
  width: 1200,
  height: 800,
  webPreferences: {
    preload: path.join(__dirname, 'preload.js'),
    contextIsolation: true,        // ✅ Enabled
    nodeIntegration: false,          // ✅ Disabled
    enableRemoteModule: false,       // ✅ Disabled
    sandbox: true,                   // ✅ Enabled
    webSecurity: true,               // ✅ Enabled
    allowRunningInsecureContent: false // ✅ Disabled
  }
});

// Only load trusted content
mainWindow.loadFile('index.html');

// Prevent navigation to external sites
mainWindow.webContents.on('will-navigate', (event) => {
  event.preventDefault();
});
```

### 11.2 Data Security

1. **Local Data Storage**:
   - Database stored in app user data directory
   - No cloud storage (user privacy)
   - No telemetry/analytics in MVP

2. **File Access**:
   - Only read PDF files user explicitly selects
   - No automatic file scanning without permission

3. **SQL Injection Prevention**:
   - Use prepared statements (already implemented)
   - Never concatenate user input into queries

---

## 12. DOCUMENTATION

### 12.1 Developer Documentation

**README.md:**
- Project overview
- Tech stack
- Setup instructions
- Build commands
- Project structure
- Contributing guidelines

**ARCHITECTURE.md:**
- System architecture diagram
- IPC communication flow
- Database schema
- Component hierarchy

**API.md:**
- IPC API reference
- Database API reference
- Utility functions

### 12.2 User Documentation

**USER_GUIDE.md:**
- Installation instructions
- Feature overview
- How-to guides:
  - Importing PDFs
  - Creating notes
  - Searching notes
  - Keyboard shortcuts

**FAQ.md:**
- Common issues
- Troubleshooting
- Performance tips

---

## 13. PACKAGE DEPENDENCIES

### 13.1 Production Dependencies

```json
{
  "dependencies": {
    "react": "^18.2.0",
    "react-dom": "^18.2.0",
    "react-redux": "^9.0.0",
    "@reduxjs/toolkit": "^2.0.0",
    "react-pdf": "^7.5.0",
    "pdfjs-dist": "^3.11.0",
    "@mui/material": "^5.15.0",
    "@mui/icons-material": "^5.15.0",
    "@emotion/react": "^11.11.0",
    "@emotion/styled": "^11.11.0",
    "better-sqlite3": "^9.2.0",
    "pdf-parse": "^1.1.1",
    "fs-extra": "^11.2.0",
    "lodash": "^4.17.21",
    "react-window": "^1.8.10"
  }
}
```

### 13.2 Development Dependencies

```json
{
  "devDependencies": {
    "@electron-forge/cli": "^7.2.0",
    "@electron-forge/maker-deb": "^7.2.0",
    "@electron-forge/maker-dmg": "^7.2.0",
    "@electron-forge/maker-squirrel": "^7.2.0",
    "@electron-forge/plugin-webpack": "^7.2.0",
    "electron": "^28.0.0",
    "@babel/core": "^7.23.0",
    "@babel/preset-react": "^7.23.0",
    "babel-loader": "^9.1.3",
    "webpack": "^5.89.0",
    "webpack-cli": "^5.1.4",
    "css-loader": "^6.8.1",
    "style-loader": "^3.3.3",
    "jest": "^29.7.0",
    "@testing-library/react": "^14.1.0",
    "@testing-library/jest-dom": "^6.1.5",
    "eslint": "^8.55.0",
    "eslint-plugin-react": "^7.33.2",
    "prettier": "^3.1.0"
  }
}
```

---

## 14. SUCCESS METRICS (Post-Launch)

### 14.1 Performance Metrics

- **App Startup Time**: < 2 seconds
- **PDF Load Time**: < 1 second (for average 50-page PDF)
- **Page Render Time**: < 200ms per page
- **Memory Usage**: < 300MB with 100 PDFs in library
- **Database Query Time**: < 10ms for common queries

### 14.2 Quality Metrics

- **Code Coverage**: > 80%
- **Bug Density**: < 1 critical bug per release
- **Crash Rate**: < 0.1%
- **User-Reported Issues**: Track and resolve within 48 hours

### 14.3 User Engagement (if analytics added later)

- **Daily Active Users (DAU)**
- **Average session duration**
- **Feature usage statistics**
- **User retention rate**

---

## 15. RISK MANAGEMENT

### 15.1 Technical Risks

| Risk | Impact | Mitigation |
|------|--------|----------|
| PDF.js performance issues with large files | High | Implement page virtualization, lazy loading |
| SQLite database corruption | High | Regular backups, ACID transactions, WAL mode |
| Memory leaks in React components | Medium | Proper cleanup in useEffect, memory profiling |
| Cross-platform compatibility issues | Medium | Test on all platforms, use Electron APIs correctly |
| Electron security vulnerabilities | High | Follow security best practices, regular updates |

### 15.2 Project Risks

| Risk | Impact | Mitigation |
|------|--------|----------|
| Scope creep | Medium | Strict MVP definition, defer non-essential features |
| Timeline delays | Medium | Buffer time in schedule, prioritize core features |
| Third-party library issues | Low | Vendor well-maintained libraries, have backup options |
| User data loss | High | Implement backup/export functionality |

---

## 16. CONCLUSION

Kế hoạch này cung cấp roadmap đầy đủ để phát triển ứng dụng PDF Reader chuyên nghiệp với các chức năng core:
- Quản lý thư viện PDF
- Đọc và điều hướng PDF
- Bookmark tự động
- Hệ thống ghi chú với tìm kiếm

**TECH STACK ĐƯỢC CHỌN:**
- **Frontend**: Electron + React + Redux Toolkit + Material-UI
- **PDF Engine**: PDF.js (react-pdf wrapper)
- **Database**: SQLite (better-sqlite3)
- **Build Tool**: Electron Forge

**TIMELINE**: 11 tuần cho MVP hoàn chỉnh

**NEXT STEPS:**
1. Initialize project với Electron Forge
2. Setup database schema và test connections
3. Implement Library View với import functionality
4. Build Reader View với PDF rendering
5. Add Notes feature
6. Testing và optimization
7. Build và distribute

Kế hoạch này có thể sử dụng làm tài liệu phát triển chuyên nghiệp. Mỗi phần có đủ chi tiết để bắt đầu implementation ngay lập tức.