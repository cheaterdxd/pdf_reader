import React, { useState } from 'react';
import { Box, Typography, IconButton, TextField, Paper } from '@mui/material';
import { Edit, Delete, Save, Cancel } from '@mui/icons-material';
import { Note } from '../store/notesSlice';

interface NoteItemProps {
    note: Note;
    onEdit: (id: number, content: string) => void;
    onDelete: (id: number) => void;
    onJumpToPage: (page: number) => void;
}

const NoteItem: React.FC<NoteItemProps> = ({ note, onEdit, onDelete, onJumpToPage }) => {
    const [isEditing, setIsEditing] = useState(false);
    const [editContent, setEditContent] = useState(note.content);

    const handleSave = () => {
        onEdit(note.id, editContent);
        setIsEditing(false);
    };

    const handleCancel = () => {
        setEditContent(note.content);
        setIsEditing(false);
    };

    return (
        <Paper sx={{ p: 2, mb: 2, cursor: 'pointer' }} onClick={() => !isEditing && onJumpToPage(note.page_number)}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 1 }}>
                <Typography variant="caption" color="primary">
                    Page {note.page_number}
                </Typography>
                <Box onClick={(e) => e.stopPropagation()}>
                    {isEditing ? (
                        <>
                            <IconButton size="small" onClick={handleSave}>
                                <Save fontSize="small" />
                            </IconButton>
                            <IconButton size="small" onClick={handleCancel}>
                                <Cancel fontSize="small" />
                            </IconButton>
                        </>
                    ) : (
                        <>
                            <IconButton size="small" onClick={() => setIsEditing(true)}>
                                <Edit fontSize="small" />
                            </IconButton>
                            <IconButton size="small" onClick={(e) => { e.stopPropagation(); onDelete(note.id); }}>
                                <Delete fontSize="small" />
                            </IconButton>
                        </>
                    )}
                </Box>
            </Box>

            {isEditing ? (
                <TextField
                    fullWidth
                    multiline
                    rows={3}
                    value={editContent}
                    onChange={(e) => setEditContent(e.target.value)}
                    onClick={(e) => e.stopPropagation()}
                    autoFocus
                />
            ) : (
                <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap' }}>
                    {note.content}
                </Typography>
            )}

            <Typography variant="caption" color="text.secondary" sx={{ mt: 1, display: 'block' }}>
                {new Date(note.modified_date).toLocaleDateString()}
            </Typography>
        </Paper>
    );
};

export default NoteItem;
