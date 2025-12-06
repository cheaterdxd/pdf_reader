import fs from 'fs';
import path from 'path';

export interface PdfMetadata {
    filePath: string;
    fileName: string;
    fileSize: number;
    pageCount: number;
    title: string;
    author: string;
    createdDate: string;
    modifiedDate: string;
}

export class PdfMetadataService {
    /**
     * Extract metadata from a single PDF file.
     */
    async extractMetadata(filePath: string): Promise<PdfMetadata> {
        if (!fs.existsSync(filePath)) {
            throw new Error(`File does not exist: ${filePath}`);
        }

        const stats = fs.statSync(filePath);
        const fileName = path.basename(filePath);
        const dataBuffer = fs.readFileSync(filePath);

        // Require the CJS export and instantiate the parser
        // eslint-disable-next-line @typescript-eslint/no-var-requires
        const { PDFParse } = require('pdf-parse');
        const parser = new PDFParse();
        const pdfData = await parser.load(dataBuffer);
        const info = pdfData.info || {};

        return {
            filePath,
            fileName,
            fileSize: stats.size,
            pageCount: pdfData.numpages ?? 0,
            title: info.Title || fileName.replace(/\.pdf$/i, ''),
            author: info.Author || 'Unknown',
            createdDate: info.CreationDate || stats.birthtime.toISOString(),
            modifiedDate: stats.mtime.toISOString(),
        };
    }

    /**
     * Extract metadata from multiple PDF files.
     */
    async extractMetadataBatch(filePaths: string[]): Promise<PdfMetadata[]> {
        const results: PdfMetadata[] = [];
        for (const fp of filePaths) {
            try {
                const meta = await this.extractMetadata(fp);
                results.push(meta);
            } catch (err: any) {
                console.error(`Failed to extract metadata for ${fp}: ${err.message}`);
            }
        }
        return results;
    }

    /**
     * Simple helper to check if a file has a .pdf extension.
     */
    isPdfFile(filePath: string): boolean {
        return path.extname(filePath).toLowerCase() === '.pdf';
    }
}

export default new PdfMetadataService();
