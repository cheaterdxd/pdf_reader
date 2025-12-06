import React from 'react';
import { Box, Typography, TextField, InputAdornment } from '@mui/material';
import { Search } from '@mui/icons-material';
import { Note } from '../store/notesSlice';
import NoteItem from './NoteItem';

interface NotesListProps {
    notes: Note[];
    searchQuery: string;
    onSearchChange: (query: string) => void;
    onEditNote: (id: number, content: string) => void;
    onDeleteNote: (id: number) => void;
    onJumpToPage: (page: number) => void;
}

const NotesList: React.FC<NotesListProps> = ({
    notes,
    searchQuery,
    onSearchChange,
    onEditNote,
    onDeleteNote,
    onJumpToPage,
}) => {
    return (
        <Box>
            <TextField
                fullWidth
                size="small"
                placeholder="Search notes..."
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                InputProps={{
                    startAdornment: (
                        <InputAdornment position="start">
                            <Search />
                        </InputAdornment>
                    ),
                }}
                sx={{ mb: 2 }}
            />

            {notes.length === 0 ? (
                <Typography variant="body2" color="text.secondary" align="center" sx={{ mt: 4 }}>
                    {searchQuery ? 'No notes found' : 'No notes yet. Add your first note!'}
                </Typography>
            ) : (
                notes.map((note) => (
                    <NoteItem
                        key={note.id}
                        note={note}
                        onEdit={onEditNote}
                        onDelete={onDeleteNote}
                        onJumpToPage={onJumpToPage}
                    />
                ))
            )}
        </Box>
    );
};

export default NotesList;
