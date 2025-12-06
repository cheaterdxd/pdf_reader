import React, { useEffect, useState } from 'react';
import { Typography, Container, Grid, Paper, Snackbar, Alert, Card, CardContent, CardActionArea } from '@mui/material';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { RootState, AppDispatch } from '../store';
import { fetchLibrary } from '../store/librarySlice';
import ImportButton from '../components/ImportButton';

const Library: React.FC = () => {
    const dispatch = useDispatch<AppDispatch>();
    const navigate = useNavigate();
    const { pdfs, loading } = useSelector((state: RootState) => state.library);
    const [snackbar, setSnackbar] = useState<{ open: boolean; message: string; severity: 'success' | 'error' }>({
        open: false,
        message: '',
        severity: 'success',
    });

    useEffect(() => {
        dispatch(fetchLibrary());
    }, [dispatch]);

    const handleOpenPdf = (pdfId: number) => {
        navigate(`/reader/${pdfId}`);
    };

    const handleImportFile = async () => {
        try {
            const filePaths = await window.fileApi.openFileDialog();
            if (filePaths.length === 0) return;

            let successCount = 0;
            let errorCount = 0;

            for (const filePath of filePaths) {
                const result = await window.fileApi.importPdf(filePath);
                if (result.success) {
                    successCount++;
                } else {
                    errorCount++;
                    console.error(`Failed to import ${filePath}:`, result.error);
                }
            }

            dispatch(fetchLibrary());

            setSnackbar({
                open: true,
                message: `Imported ${successCount} PDF(s)${errorCount > 0 ? `, ${errorCount} failed` : ''}`,
                severity: errorCount > 0 ? 'error' : 'success',
            });
        } catch (error: any) {
            setSnackbar({
                open: true,
                message: `Error: ${error.message}`,
                severity: 'error',
            });
        }
    };

    const handleImportFolder = async () => {
        try {
            const folderPath = await window.fileApi.openFolderDialog();
            if (!folderPath) return;

            const result = await window.fileApi.importFolder(folderPath);

            dispatch(fetchLibrary());

            if (result.success && result.results) {
                const { imported, skipped, errors } = result.results;
                setSnackbar({
                    open: true,
                    message: `Imported ${imported} PDF(s), skipped ${skipped}${errors.length > 0 ? `, ${errors.length} errors` : ''}`,
                    severity: errors.length > 0 ? 'error' : 'success',
                });
            } else {
                setSnackbar({
                    open: true,
                    message: result.error || 'Failed to import folder',
                    severity: 'error',
                });
            }
        } catch (error: any) {
            setSnackbar({
                open: true,
                message: `Error: ${error.message}`,
                severity: 'error',
            });
        }
    };

    const handleCloseSnackbar = () => {
        setSnackbar({ ...snackbar, open: false });
    };

    return (
        <Container maxWidth="xl" sx={{ mt: 4, mb: 4 }}>
            <Typography variant="h4" gutterBottom sx={{ mb: 4 }}>
                My Library
            </Typography>

            {loading ? (
                <Typography>Loading...</Typography>
            ) : (
                <Grid container spacing={3}>
                    {pdfs.length === 0 ? (
                        <Grid item xs={12}>
                            <Paper sx={{ p: 4, textAlign: 'center' }}>
                                <Typography variant="h6" color="text.secondary">
                                    No PDFs found. Click the + button to import files.
                                </Typography>
                            </Paper>
                        </Grid>
                    ) : (
                        pdfs.map((pdf) => (
                            <Grid item xs={12} sm={6} md={4} lg={3} key={pdf.id}>
                                <Card>
                                    <CardActionArea onClick={() => handleOpenPdf(pdf.id)}>
                                        <CardContent>
                                            <Typography variant="subtitle1" noWrap>{pdf.title || pdf.file_name}</Typography>
                                            <Typography variant="body2" color="text.secondary">{pdf.author || 'Unknown Author'}</Typography>
                                            <Typography variant="caption" color="text.secondary">{pdf.page_count} pages</Typography>
                                        </CardContent>
                                    </CardActionArea>
                                </Card>
                            </Grid>
                        ))
                    )}
                </Grid>
            )}

            <ImportButton onImportFile={handleImportFile} onImportFolder={handleImportFolder} />

            <Snackbar
                open={snackbar.open}
                autoHideDuration={6000}
                onClose={handleCloseSnackbar}
                anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
            >
                <Alert onClose={handleCloseSnackbar} severity={snackbar.severity} sx={{ width: '100%' }}>
                    {snackbar.message}
                </Alert>
            </Snackbar>
        </Container>
    );
};

export default Library;
