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


### 5.2 PDF Operations


### 5.3 Bookmark Operations


### 5.4 Note Operations

---

## 6. FILE OPERATIONS (Main Process)

### 6.1 Import PDFs

## 7. PERFORMANCE OPTIMIZATION

### 7.1 PDF Rendering Optimization

**STRATEGIES:**

1. **Lazy Loading Pages**:
2. **Canvas Caching**:
- PDF.js tự động cache rendered canvases
- Không cần implement thêm

3. **Text Layer Optimization**:
- Chỉ render text layer khi cần (để selection)
- Disable annotation layer nếu không dùng

4. **Worker Thread**:


### 7.2 Database Performance

**STRATEGIES:**

1. **Prepared Statements**: Đã sử dụng trong tất cả queries
2. **Indexes**: Đã tạo indexes cho foreign keys và search columns
3. **Transactions for Bulk Operations**:

4. **Connection Pooling**: Not needed (SQLite single connection is optimal)

### 7.3 Memory Management

**STRATEGIES:**

1. **Limit Cached Pages**: Unload pages ngoài viewport
2. **Cleanup on Unmount**:


3. **Debounce Auto-save**:


### 7.4 UI Performance

**STRATEGIES:**

1. **Virtual Scrolling cho Large Lists**:
2. **Memoization**:

3. **Code Splitting**:


---

## 8. TESTING STRATEGY

### 8.1 Unit Testing

**FRAMEWORK**: Jest + React Testing Library

**TEST COVERAGE:**
1. **Database Operations**:
2. **React Components**:
### 8.2 Integration Testing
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


### 10.2 Build Commands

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


### 13.2 Development Dependencies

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