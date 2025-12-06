import { ipcMain } from 'electron';
import * as fs from 'fs';
import fileService from '../services/fileService';
import pdfMetadataService from '../services/pdfMetadataService';
import DatabaseManager from '../database/db';

export const registerFileHandlers = () => {
    const dbManager = DatabaseManager.getInstance();
    const db = dbManager.getDb();

    // Open file picker dialog
    ipcMain.handle('file:open-dialog', async () => {
        return await fileService.openFileDialog();
    });

    // Open folder picker dialog
    ipcMain.handle('file:open-folder-dialog', async () => {
        return await fileService.openFolderDialog();
    });

    // Import single PDF
    ipcMain.handle('file:import-pdf', async (_, filePath: string) => {
        try {
            // Check if already exists
            const existing = db.prepare('SELECT id FROM pdfs WHERE file_path = ?').get(filePath);
            if (existing) {
                return { success: false, error: 'PDF already exists in library' };
            }

            // Extract metadata
            const metadata = await pdfMetadataService.extractMetadata(filePath);

            // Insert into database
            const stmt = db.prepare(`
        INSERT INTO pdfs (file_path, file_name, file_size, page_count, title, author, created_date, modified_date)
        VALUES (@filePath, @fileName, @fileSize, @pageCount, @title, @author, @createdDate, @modifiedDate)
      `);

            const info = stmt.run(metadata);

            return {
                success: true,
                id: info.lastInsertRowid,
                metadata
            };
        } catch (error: any) {
            console.error('Error importing PDF:', error);
            return { success: false, error: error.message };
        }
    });

    // Import folder
    ipcMain.handle('file:import-folder', async (_, folderPath: string) => {
        try {
            // Scan folder for PDFs
            const pdfFiles = await fileService.scanFolder(folderPath, true);

            if (pdfFiles.length === 0) {
                return { success: false, error: 'No PDF files found in folder' };
            }

            // Extract metadata for all PDFs
            const metadataList = await pdfMetadataService.extractMetadataBatch(pdfFiles);

            // Import each PDF
            const results = {
                total: pdfFiles.length,
                imported: 0,
                skipped: 0,
                errors: [] as string[]
            };

            for (const metadata of metadataList) {
                try {
                    // Check if already exists
                    const existing = db.prepare('SELECT id FROM pdfs WHERE file_path = ?').get(metadata.filePath);
                    if (existing) {
                        results.skipped++;
                        continue;
                    }

                    // Insert into database
                    const stmt = db.prepare(`
            INSERT INTO pdfs (file_path, file_name, file_size, page_count, title, author, created_date, modified_date)
            VALUES (@filePath, @fileName, @fileSize, @pageCount, @title, @author, @createdDate, @modifiedDate)
          `);

                    stmt.run(metadata);
                    results.imported++;
                } catch (error: any) {
                    results.errors.push(`${metadata.fileName}: ${error.message}`);
                }
            }

            return { success: true, results };
        } catch (error: any) {
            console.error('Error importing folder:', error);
            return { success: false, error: error.message };
        }
    });

    // Get PDF file content
    ipcMain.handle('file:get-pdf-file', async (_, filePath: string) => {
        try {
            if (!fileService.fileExists(filePath)) {
                return { success: false, error: 'File not found' };
            }

            const buffer = fs.readFileSync(filePath);
            return { success: true, data: Array.from(buffer) };
        } catch (error: any) {
            console.error('Error reading PDF file:', error);
            return { success: false, error: error.message };
        }
    });
};
