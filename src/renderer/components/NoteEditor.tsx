import React, { useState } from 'react';
import { Box, TextField, Button, Paper } from '@mui/material';

interface NoteEditorProps {
    currentPage: number;
    onSave: (content: string) => void;
    onCancel: () => void;
}

const NoteEditor: React.FC<NoteEditorProps> = ({ currentPage, onSave, onCancel }) => {
    const [content, setContent] = useState('');

    const handleSave = () => {
        if (content.trim()) {
            onSave(content);
            setContent('');
        }
    };

    return (
        <Paper sx={{ p: 2, mb: 2 }}>
            <TextField
                fullWidth
                multiline
                rows={4}
                placeholder={`Add note for page ${currentPage}...`}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                sx={{ mb: 2 }}
            />
            <Box sx={{ display: 'flex', gap: 1, justifyContent: 'flex-end' }}>
                <Button size="small" onClick={onCancel}>
                    Cancel
                </Button>
                <Button size="small" variant="contained" onClick={handleSave} disabled={!content.trim()}>
                    Save Note
                </Button>
            </Box>
        </Paper>
    );
};

export default NoteEditor;
