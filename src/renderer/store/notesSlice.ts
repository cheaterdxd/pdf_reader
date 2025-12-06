import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit';

interface Note {
    id: number;
    pdf_id: number;
    page_number: number;
    content: string;
    created_date: string;
    modified_date: string;
    color: string;
}

interface NotesState {
    notes: Note[];
    filteredNotes: Note[];
    searchQuery: string;
    loading: boolean;
    error: string | null;
}

const initialState: NotesState = {
    notes: [],
    filteredNotes: [],
    searchQuery: '',
    loading: false,
    error: null,
};

// Async thunks
export const fetchNotes = createAsyncThunk('notes/fetchNotes', async (pdfId: number) => {
    const notes = await window.db.getNotes(pdfId);
    return notes;
});

export const addNote = createAsyncThunk(
    'notes/addNote',
    async (noteData: { pdf_id: number; page_number: number; content: string; color?: string }) => {
        const result = await window.db.addNote(noteData);
        if (!result.success) {
            throw new Error('Failed to add note');
        }

        // Fetch the newly created note
        const notes = await window.db.getNotes(noteData.pdf_id);
        const newNote = notes.find((n: Note) => n.id === result.id);
        return newNote;
    }
);

export const updateNote = createAsyncThunk(
    'notes/updateNote',
    async (noteData: { id: number; content: string; color?: string }) => {
        const result = await window.db.updateNote(noteData);
        if (!result.success) {
            throw new Error('Failed to update note');
        }
        return noteData;
    }
);

export const deleteNote = createAsyncThunk('notes/deleteNote', async (id: number) => {
    const result = await window.db.deleteNote(id);
    if (!result.success) {
        throw new Error('Failed to delete note');
    }
    return id;
});

const notesSlice = createSlice({
    name: 'notes',
    initialState,
    reducers: {
        setSearchQuery(state, action: PayloadAction<string>) {
            state.searchQuery = action.payload;

            // Filter notes based on search query
            if (action.payload.trim() === '') {
                state.filteredNotes = state.notes;
            } else {
                const query = action.payload.toLowerCase();
                state.filteredNotes = state.notes.filter((note) =>
                    note.content.toLowerCase().includes(query)
                );
            }
        },
        clearNotes(state) {
            state.notes = [];
            state.filteredNotes = [];
            state.searchQuery = '';
        },
    },
    extraReducers: (builder) => {
        builder
            .addCase(fetchNotes.pending, (state) => {
                state.loading = true;
                state.error = null;
            })
            .addCase(fetchNotes.fulfilled, (state, action) => {
                state.loading = false;
                state.notes = action.payload;
                state.filteredNotes = action.payload;
            })
            .addCase(fetchNotes.rejected, (state, action) => {
                state.loading = false;
                state.error = action.error.message || 'Failed to fetch notes';
            })
            .addCase(addNote.fulfilled, (state, action) => {
                if (action.payload) {
                    state.notes.push(action.payload);
                    state.filteredNotes = state.notes;
                }
            })
            .addCase(updateNote.fulfilled, (state, action) => {
                const index = state.notes.findIndex((n) => n.id === action.payload.id);
                if (index !== -1) {
                    state.notes[index] = { ...state.notes[index], ...action.payload };
                    state.filteredNotes = state.notes;
                }
            })
            .addCase(deleteNote.fulfilled, (state, action) => {
                state.notes = state.notes.filter((n) => n.id !== action.payload);
                state.filteredNotes = state.notes;
            });
    },
});

export const { setSearchQuery, clearNotes } = notesSlice.actions;
export default notesSlice.reducer;
export type { Note };
