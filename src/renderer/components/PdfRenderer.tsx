import React, { useEffect, useRef, useState } from 'react';
import { Box, CircularProgress, Typography } from '@mui/material';
import * as pdfjsLib from 'pdfjs-dist';

// Configure PDF.js worker
pdfjsLib.GlobalWorkerOptions.workerSrc = `//cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.min.js`;

interface PdfRendererProps {
    filePath: string;
    pageNumber: number;
    scale: number;
    onDocumentLoad?: (numPages: number) => void;
}

const PdfRenderer: React.FC<PdfRendererProps> = ({ filePath, pageNumber, scale, onDocumentLoad }) => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [pdfDoc, setPdfDoc] = useState<any>(null);

    // Load PDF document
    useEffect(() => {
        const loadDocument = async () => {
            try {
                setLoading(true);
                setError(null);

                // Get PDF file from main process
                const result = await window.fileApi.getPdfFile(filePath);

                if (!result.success || !result.data) {
                    throw new Error(result.error || 'Failed to load PDF');
                }

                // Convert array to Uint8Array
                const data = new Uint8Array(result.data);

                // Load PDF document
                const loadingTask = pdfjsLib.getDocument({ data });
                const pdf = await loadingTask.promise;

                setPdfDoc(pdf);
                if (onDocumentLoad) {
                    onDocumentLoad(pdf.numPages);
                }
                setLoading(false);
            } catch (err: any) {
                console.error('Error loading PDF:', err);
                setError(err.message || 'Failed to load PDF');
                setLoading(false);
            }
        };

        loadDocument();
    }, [filePath, onDocumentLoad]);

    // Render page
    useEffect(() => {
        if (!pdfDoc || !canvasRef.current) return;

        const renderPage = async () => {
            try {
                setLoading(true);

                const page = await pdfDoc.getPage(pageNumber);
                const canvas = canvasRef.current;
                if (!canvas) return;

                const context = canvas.getContext('2d');
                if (!context) return;

                const viewport = page.getViewport({ scale });

                // Set canvas dimensions
                canvas.height = viewport.height;
                canvas.width = viewport.width;

                // Render PDF page
                const renderContext = {
                    canvasContext: context,
                    viewport: viewport,
                };

                await page.render(renderContext).promise;
                setLoading(false);
            } catch (err: any) {
                console.error('Error rendering page:', err);
                setError(err.message || 'Failed to render page');
                setLoading(false);
            }
        };

        renderPage();
    }, [pdfDoc, pageNumber, scale]);

    if (error) {
        return (
            <Box display="flex" justifyContent="center" alignItems="center" height="100%">
                <Typography color="error">{error}</Typography>
            </Box>
        );
    }

    return (
        <Box display="flex" justifyContent="center" alignItems="center" position="relative" height="100%">
            {loading && (
                <Box position="absolute" display="flex" justifyContent="center" alignItems="center">
                    <CircularProgress />
                </Box>
            )}
            <canvas ref={canvasRef} style={{ maxWidth: '100%', height: 'auto' }} />
        </Box>
    );
};

export default PdfRenderer;
