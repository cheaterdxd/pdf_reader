import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit';

export interface PdfMetadata {
    id: number;
    file_path: string;
    file_name: string;
    file_size: number;
    page_count: number;
    title: string;
    author: string;
    created_date: string;
    modified_date: string;
    last_opened: string;
    added_date: string;
    thumbnail_path: string;
}

interface LibraryState {
    pdfs: PdfMetadata[];
    viewMode: 'grid' | 'list';
    sortBy: 'recent' | 'name' | 'author';
    filterText: string;
    loading: boolean;
    error: string | null;
}

const initialState: LibraryState = {
    pdfs: [],
    viewMode: 'grid',
    sortBy: 'recent',
    filterText: '',
    loading: false,
    error: null,
};

// Async Thunks
export const fetchLibrary = createAsyncThunk('library/fetchLibrary', async () => {
    // @ts-ignore
    const pdfs = await window.db.getLibrary();
    return pdfs;
});

export const addPdfFile = createAsyncThunk('library/addPdf', async (pdfData: any) => {
    // @ts-ignore
    const result = await window.db.addPdf(pdfData);
    if (!result.success) throw new Error(result.error);
    return { ...pdfData, id: result.id };
});

export const deletePdfFile = createAsyncThunk('library/deletePdf', async (id: number) => {
    // @ts-ignore
    const result = await window.db.deletePdf(id);
    if (!result.success) throw new Error('Failed to delete PDF');
    return id;
});

const librarySlice = createSlice({
    name: 'library',
    initialState,
    reducers: {
        setViewMode(state, action: PayloadAction<'grid' | 'list'>) {
            state.viewMode = action.payload;
        },
        setSortBy(state, action: PayloadAction<'recent' | 'name' | 'author'>) {
            state.sortBy = action.payload;
        },
        setFilterText(state, action: PayloadAction<string>) {
            state.filterText = action.payload;
        },
    },
    extraReducers: (builder) => {
        builder
            .addCase(fetchLibrary.pending, (state) => {
                state.loading = true;
                state.error = null;
            })
            .addCase(fetchLibrary.fulfilled, (state, action) => {
                state.loading = false;
                state.pdfs = action.payload;
            })
            .addCase(fetchLibrary.rejected, (state, action) => {
                state.loading = false;
                state.error = action.error.message || 'Failed to fetch library';
            })
            .addCase(addPdfFile.fulfilled, (state, action) => {
                state.pdfs.unshift(action.payload);
            })
            .addCase(deletePdfFile.fulfilled, (state, action) => {
                state.pdfs = state.pdfs.filter((pdf) => pdf.id !== action.payload);
            });
    },
});

export const { setViewMode, setSortBy, setFilterText } = librarySlice.actions;
export default librarySlice.reducer;
