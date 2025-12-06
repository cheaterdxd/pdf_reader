import React, { useEffect, useState } from 'react';
import { Box, Typography, CircularProgress, Drawer, IconButton, Badge, Fab } from '@mui/material';
import { useParams, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { RootState, AppDispatch } from '../store';
import {
    loadPdf,
    setCurrentPage,
    setTotalPages,
    zoomIn,
    zoomOut,
    resetZoom,
    nextPage,
    previousPage,
    closePdf,
    saveBookmark,
} from '../store/readerSlice';
import {
    fetchNotes,
    addNote,
    updateNote,
    deleteNote,
    setSearchQuery,
    clearNotes,
} from '../store/notesSlice';
import { Notes, Add } from '@mui/icons-material';
import PdfRenderer from '../components/PdfRenderer';
import ReaderControls from '../components/ReaderControls';
import NotesList from '../components/NotesList';
import NoteEditor from '../components/NoteEditor';

const Reader: React.FC = () => {
    const { pdfId } = useParams<{ pdfId: string }>();
    const navigate = useNavigate();
    const dispatch = useDispatch<AppDispatch>();
    const { currentPdf, currentPage, totalPages, zoomLevel, loading, error } = useSelector(
        (state: RootState) => state.reader
    );
    const { filteredNotes, searchQuery } = useSelector((state: RootState) => state.notes);

    const [notesOpen, setNotesOpen] = useState(false);
    const [showNoteEditor, setShowNoteEditor] = useState(false);

    useEffect(() => {
        if (pdfId) {
            const id = parseInt(pdfId, 10);
            dispatch(loadPdf(id));
            dispatch(fetchNotes(id));
        }

        return () => {
            dispatch(closePdf());
            dispatch(clearNotes());
        };
    }, [pdfId, dispatch]);

    // Auto-save bookmark
    useEffect(() => {
        if (currentPdf && currentPage > 0) {
            const timer = setTimeout(() => {
                dispatch(saveBookmark({
                    pdfId: currentPdf.id,
                    pageNumber: currentPage,
                    zoomLevel,
                }));
            }, 1000);

            return () => clearTimeout(timer);
        }
    }, [currentPage, zoomLevel, currentPdf, dispatch]);

    const handleClose = () => {
        navigate('/');
    };

    const handleDocumentLoad = (numPages: number) => {
        dispatch(setTotalPages(numPages));
    };

    const handleAddNote = async (content: string) => {
        if (currentPdf) {
            await dispatch(addNote({
                pdf_id: currentPdf.id,
                page_number: currentPage,
                content,
            }));
            setShowNoteEditor(false);
        }
    };

    const handleEditNote = async (id: number, content: string) => {
        await dispatch(updateNote({ id, content }));
    };

    const handleDeleteNote = async (id: number) => {
        await dispatch(deleteNote(id));
    };

    const handleJumpToPage = (page: number) => {
        dispatch(setCurrentPage(page));
        setNotesOpen(false);
    };

    if (loading) {
        return (
            <Box display="flex" justifyContent="center" alignItems="center" height="100vh">
                <CircularProgress />
            </Box>
        );
    }

    if (error) {
        return (
            <Box display="flex" justifyContent="center" alignItems="center" height="100vh">
                <Typography color="error">{error}</Typography>
            </Box>
        );
    }

    if (!currentPdf) {
        return (
            <Box display="flex" justifyContent="center" alignItems="center" height="100vh">
                <Typography>No PDF loaded</Typography>
            </Box>
        );
    }

    return (
        <Box sx={{ display: 'flex', flexDirection: 'column', height: '100vh' }}>
            <ReaderControls
                currentPage={currentPage}
                totalPages={totalPages}
                zoomLevel={zoomLevel}
                onPageChange={(page) => dispatch(setCurrentPage(page))}
                onZoomIn={() => dispatch(zoomIn())}
                onZoomOut={() => dispatch(zoomOut())}
                onResetZoom={() => dispatch(resetZoom())}
                onPreviousPage={() => dispatch(previousPage())}
                onNextPage={() => dispatch(nextPage())}
                onClose={handleClose}
            />

            <Box sx={{ flexGrow: 1, overflow: 'auto', bgcolor: '#525252', p: 2, position: 'relative' }}>
                <PdfRenderer
                    filePath={currentPdf.file_path}
                    pageNumber={currentPage}
                    scale={zoomLevel}
                    onDocumentLoad={handleDocumentLoad}
                />

                {/* Notes Toggle Button */}
                <IconButton
                    onClick={() => setNotesOpen(!notesOpen)}
                    sx={{
                        position: 'fixed',
                        top: 80,
                        right: 16,
                        bgcolor: 'background.paper',
                        '&:hover': { bgcolor: 'background.default' },
                    }}
                >
                    <Badge badgeContent={filteredNotes.length} color="primary">
                        <Notes />
                    </Badge>
                </IconButton>

                {/* Add Note FAB */}
                {!showNoteEditor && (
                    <Fab
                        color="secondary"
                        size="small"
                        onClick={() => setShowNoteEditor(true)}
                        sx={{
                            position: 'fixed',
                            bottom: 16,
                            right: 16,
                        }}
                    >
                        <Add />
                    </Fab>
                )}
            </Box>

            {/* Notes Sidebar */}
            <Drawer
                anchor="right"
                open={notesOpen}
                onClose={() => setNotesOpen(false)}
                PaperProps={{
                    sx: { width: 350, p: 2 },
                }}
            >
                <Typography variant="h6" gutterBottom>
                    Notes ({filteredNotes.length})
                </Typography>

                {showNoteEditor && (
                    <NoteEditor
                        currentPage={currentPage}
                        onSave={handleAddNote}
                        onCancel={() => setShowNoteEditor(false)}
                    />
                )}

                <NotesList
                    notes={filteredNotes}
                    searchQuery={searchQuery}
                    onSearchChange={(query) => dispatch(setSearchQuery(query))}
                    onEditNote={handleEditNote}
                    onDeleteNote={handleDeleteNote}
                    onJumpToPage={handleJumpToPage}
                />
            </Drawer>
        </Box>
    );
};

export default Reader;
