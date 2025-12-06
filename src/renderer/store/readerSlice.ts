import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit';

interface ReaderState {
    currentPdfId: number | null;
    currentPdf: any | null;
    currentPage: number;
    totalPages: number;
    zoomLevel: number;
    loading: boolean;
    error: string | null;
}

const initialState: ReaderState = {
    currentPdfId: null,
    currentPdf: null,
    currentPage: 1,
    totalPages: 0,
    zoomLevel: 1.0,
    loading: false,
    error: null,
};

// Async thunk to load PDF
export const loadPdf = createAsyncThunk('reader/loadPdf', async (pdfId: number) => {
    const pdfs = await window.db.getLibrary();
    const pdf = pdfs.find((p: any) => p.id === pdfId);

    if (!pdf) {
        throw new Error('PDF not found');
    }

    // Get bookmark to restore last page
    const bookmark = await window.db.getBookmark(pdfId);

    return { pdf, bookmark };
});

// Async thunk to save bookmark
export const saveBookmark = createAsyncThunk(
    'reader/saveBookmark',
    async ({ pdfId, pageNumber, zoomLevel }: { pdfId: number; pageNumber: number; zoomLevel: number }) => {
        await window.db.saveBookmark({
            pdf_id: pdfId,
            page_number: pageNumber,
            zoom_level: zoomLevel,
        });
    }
);

const readerSlice = createSlice({
    name: 'reader',
    initialState,
    reducers: {
        setCurrentPage(state, action: PayloadAction<number>) {
            state.currentPage = action.payload;
        },
        setTotalPages(state, action: PayloadAction<number>) {
            state.totalPages = action.payload;
        },
        setZoomLevel(state, action: PayloadAction<number>) {
            state.zoomLevel = action.payload;
        },
        nextPage(state) {
            if (state.currentPage < state.totalPages) {
                state.currentPage += 1;
            }
        },
        previousPage(state) {
            if (state.currentPage > 1) {
                state.currentPage -= 1;
            }
        },
        zoomIn(state) {
            state.zoomLevel = Math.min(state.zoomLevel + 0.25, 3.0);
        },
        zoomOut(state) {
            state.zoomLevel = Math.max(state.zoomLevel - 0.25, 0.5);
        },
        resetZoom(state) {
            state.zoomLevel = 1.0;
        },
        closePdf(state) {
            state.currentPdfId = null;
            state.currentPdf = null;
            state.currentPage = 1;
            state.totalPages = 0;
            state.zoomLevel = 1.0;
            state.error = null;
        },
    },
    extraReducers: (builder) => {
        builder
            .addCase(loadPdf.pending, (state) => {
                state.loading = true;
                state.error = null;
            })
            .addCase(loadPdf.fulfilled, (state, action) => {
                state.loading = false;
                state.currentPdf = action.payload.pdf;
                state.currentPdfId = action.payload.pdf.id;
                state.totalPages = action.payload.pdf.page_count;

                // Restore bookmark if exists
                if (action.payload.bookmark) {
                    state.currentPage = action.payload.bookmark.page_number || 1;
                    state.zoomLevel = action.payload.bookmark.zoom_level || 1.0;
                } else {
                    state.currentPage = 1;
                    state.zoomLevel = 1.0;
                }
            })
            .addCase(loadPdf.rejected, (state, action) => {
                state.loading = false;
                state.error = action.error.message || 'Failed to load PDF';
            });
    },
});

export const {
    setCurrentPage,
    setTotalPages,
    setZoomLevel,
    nextPage,
    previousPage,
    zoomIn,
    zoomOut,
    resetZoom,
    closePdf,
} = readerSlice.actions;

export default readerSlice.reducer;
