import fs from 'fs';
import path from 'path';
import { dialog } from 'electron';

export class FileService {
    /**
     * Open file picker dialog for PDF files
     */
    async openFileDialog(): Promise<string[]> {
        const result = await dialog.showOpenDialog({
            properties: ['openFile', 'multiSelections'],
            filters: [
                { name: 'PDF Files', extensions: ['pdf'] },
                { name: 'All Files', extensions: ['*'] }
            ]
        });

        return result.canceled ? [] : result.filePaths;
    }

    /**
     * Open folder picker dialog
     */
    async openFolderDialog(): Promise<string | null> {
        const result = await dialog.showOpenDialog({
            properties: ['openDirectory']
        });

        return result.canceled ? null : result.filePaths[0];
    }

    /**
     * Scan folder recursively for PDF files
     */
    async scanFolder(folderPath: string, recursive: boolean = true): Promise<string[]> {
        const pdfFiles: string[] = [];

        const scanDirectory = (dirPath: string) => {
            try {
                const entries = fs.readdirSync(dirPath, { withFileTypes: true });

                for (const entry of entries) {
                    const fullPath = path.join(dirPath, entry.name);

                    if (entry.isDirectory() && recursive) {
                        scanDirectory(fullPath);
                    } else if (entry.isFile() && this.isPdfFile(entry.name)) {
                        pdfFiles.push(fullPath);
                    }
                }
            } catch (error) {
                console.error(`Error scanning directory ${dirPath}:`, error);
            }
        };

        scanDirectory(folderPath);
        return pdfFiles;
    }

    /**
     * Check if file is a PDF
     */
    isPdfFile(fileName: string): boolean {
        return path.extname(fileName).toLowerCase() === '.pdf';
    }

    /**
     * Check if file exists
     */
    fileExists(filePath: string): boolean {
        try {
            return fs.existsSync(filePath) && fs.statSync(filePath).isFile();
        } catch {
            return false;
        }
    }

    /**
     * Get file size in bytes
     */
    getFileSize(filePath: string): number {
        try {
            return fs.statSync(filePath).size;
        } catch {
            return 0;
        }
    }
}

export default new FileService();
