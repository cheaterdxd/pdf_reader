import { default as pdfService } from '../../src/main/services/pdfMetadataService';
import path from 'path';

(async () => {
    try {
        const pdfPath = path.resolve(__dirname, '../dummy.pdf');
        const meta = await pdfService.extractMetadata(pdfPath);
        console.log('Metadata:', meta);
    } catch (err) {
        console.error('Error:', err);
    }
})();
