import { ipcMain } from 'electron';
import DatabaseManager from '../database/db';

export const registerDbHandlers = () => {
    const dbManager = DatabaseManager.getInstance();
    const db = dbManager.getDb();

    // --- PDF Library Operations ---

    ipcMain.handle('db:get-library', () => {
        const stmt = db.prepare('SELECT * FROM pdfs ORDER BY last_opened DESC, added_date DESC');
        return stmt.all();
    });

    ipcMain.handle('db:add-pdf', (_, pdfData) => {
        const stmt = db.prepare(`
      INSERT INTO pdfs (file_path, file_name, file_size, page_count, title, author, created_date, modified_date)
      VALUES (@filePath, @fileName, @fileSize, @pageCount, @title, @author, @createdDate, @modifiedDate)
    `);
        try {
            const info = stmt.run(pdfData);
            return { success: true, id: info.lastInsertRowid };
        } catch (error: any) {
            console.error('Error adding PDF:', error);
            if (error.code === 'SQLITE_CONSTRAINT_UNIQUE') {
                return { success: false, error: 'File already exists in library' };
            }
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('db:delete-pdf', (_, id) => {
        const stmt = db.prepare('DELETE FROM pdfs WHERE id = ?');
        const info = stmt.run(id);
        return { success: info.changes > 0 };
    });

    // --- Bookmark Operations ---

    ipcMain.handle('db:get-bookmark', (_, pdfId) => {
        const stmt = db.prepare('SELECT * FROM bookmarks WHERE pdf_id = ?');
        return stmt.get(pdfId);
    });

    ipcMain.handle('db:save-bookmark', (_, data) => {
        const { pdfId, pageNumber, scrollPosition, zoomLevel } = data;
        const stmt = db.prepare(`
      INSERT INTO bookmarks (pdf_id, page_number, scroll_position, zoom_level, last_updated)
      VALUES (@pdfId, @pageNumber, @scrollPosition, @zoomLevel, CURRENT_TIMESTAMP)
      ON CONFLICT(pdf_id) DO UPDATE SET
        page_number = @pageNumber,
        scroll_position = @scrollPosition,
        zoom_level = @zoomLevel,
        last_updated = CURRENT_TIMESTAMP
    `);
        const info = stmt.run({ pdfId, pageNumber, scrollPosition, zoomLevel });
        return { success: info.changes > 0 };
    });

    // --- Note Operations ---

    ipcMain.handle('db:get-notes', (_, pdfId) => {
        const stmt = db.prepare('SELECT * FROM notes WHERE pdf_id = ? ORDER BY page_number ASC, created_date DESC');
        return stmt.all(pdfId);
    });

    ipcMain.handle('db:add-note', (_, noteData) => {
        const stmt = db.prepare(`
      INSERT INTO notes (pdf_id, page_number, content, position_x, position_y, color)
      VALUES (@pdfId, @pageNumber, @content, @positionX, @positionY, @color)
    `);
        const info = stmt.run(noteData);
        return { success: true, id: info.lastInsertRowid };
    });

    ipcMain.handle('db:update-note', (_, data) => {
        const { id, content, color } = data;
        const stmt = db.prepare(`
      UPDATE notes SET content = @content, color = @color, modified_date = CURRENT_TIMESTAMP
      WHERE id = @id
    `);
        const info = stmt.run({ id, content, color });
        return { success: info.changes > 0 };
    });

    ipcMain.handle('db:delete-note', (_, id) => {
        const stmt = db.prepare('DELETE FROM notes WHERE id = ?');
        const info = stmt.run(id);
        return { success: info.changes > 0 };
    });
};
