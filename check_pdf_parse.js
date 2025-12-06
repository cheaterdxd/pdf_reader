const { PDFParse } = require('pdf-parse');
const fs = require('fs');
const path = require('path');

(async () => {
    try {
        const parser = new PDFParse({});
        // I need a PDF file. I'll search for one in the workspace or create a dummy one if possible.
        // Since I can't easily create a valid PDF, I'll look for one.
        // If no PDF found, I can't really test it fully without mocking.
        // But I can check the source code of `load` via `toString()` if it's not compiled too much, 
        // or just assume based on method names.

        console.log('parser.load returns promise?', parser.load.constructor.name === 'AsyncFunction');

        // Let's try to find a PDF file in the workspace
        const files = fs.readdirSync('.');
        const pdfFile = files.find(f => f.endsWith('.pdf'));

        if (pdfFile) {
            console.log('Found PDF:', pdfFile);
            const buffer = fs.readFileSync(pdfFile);
            const loadResult = await parser.load(buffer);
            console.log('load result keys:', Object.keys(loadResult || {}));

            const info = await parser.getInfo();
            console.log('info:', info);

            // Check for numpages
            console.log('parser properties:', Object.keys(parser));
        } else {
            console.log('No PDF file found in root.');
        }

    } catch (e) {
        console.log('Error:', e.message);
    }
})();
