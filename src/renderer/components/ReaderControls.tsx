import React from 'react';
import { Box, IconButton, Typography, TextField, Tooltip } from '@mui/material';
import {
    ZoomIn,
    ZoomOut,
    NavigateBefore,
    NavigateNext,
    Close,
    FitScreen,
} from '@mui/icons-material';

interface ReaderControlsProps {
    currentPage: number;
    totalPages: number;
    zoomLevel: number;
    onPageChange: (page: number) => void;
    onZoomIn: () => void;
    onZoomOut: () => void;
    onResetZoom: () => void;
    onPreviousPage: () => void;
    onNextPage: () => void;
    onClose: () => void;
}

const ReaderControls: React.FC<ReaderControlsProps> = ({
    currentPage,
    totalPages,
    zoomLevel,
    onPageChange,
    onZoomIn,
    onZoomOut,
    onResetZoom,
    onPreviousPage,
    onNextPage,
    onClose,
}) => {
    const [pageInput, setPageInput] = React.useState(currentPage.toString());

    React.useEffect(() => {
        setPageInput(currentPage.toString());
    }, [currentPage]);

    const handlePageInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setPageInput(e.target.value);
    };

    const handlePageInputSubmit = () => {
        const page = parseInt(pageInput, 10);
        if (page >= 1 && page <= totalPages) {
            onPageChange(page);
        } else {
            setPageInput(currentPage.toString());
        }
    };

    return (
        <Box
            sx={{
                display: 'flex',
                alignItems: 'center',
                gap: 2,
                p: 2,
                borderBottom: 1,
                borderColor: 'divider',
                bgcolor: 'background.paper',
            }}
        >
            <Tooltip title="Close">
                <IconButton onClick={onClose}>
                    <Close />
                </IconButton>
            </Tooltip>

            <Box sx={{ flexGrow: 1 }} />

            <Tooltip title="Previous Page">
                <span>
                    <IconButton onClick={onPreviousPage} disabled={currentPage <= 1}>
                        <NavigateBefore />
                    </IconButton>
                </span>
            </Tooltip>

            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <TextField
                    value={pageInput}
                    onChange={handlePageInputChange}
                    onBlur={handlePageInputSubmit}
                    onKeyPress={(e) => e.key === 'Enter' && handlePageInputSubmit()}
                    size="small"
                    sx={{ width: 60 }}
                />
                <Typography variant="body2">/ {totalPages}</Typography>
            </Box>

            <Tooltip title="Next Page">
                <span>
                    <IconButton onClick={onNextPage} disabled={currentPage >= totalPages}>
                        <NavigateNext />
                    </IconButton>
                </span>
            </Tooltip>

            <Box sx={{ flexGrow: 1 }} />

            <Tooltip title="Zoom Out">
                <IconButton onClick={onZoomOut}>
                    <ZoomOut />
                </IconButton>
            </Tooltip>

            <Typography variant="body2" sx={{ minWidth: 60, textAlign: 'center' }}>
                {Math.round(zoomLevel * 100)}%
            </Typography>

            <Tooltip title="Zoom In">
                <IconButton onClick={onZoomIn}>
                    <ZoomIn />
                </IconButton>
            </Tooltip>

            <Tooltip title="Reset Zoom">
                <IconButton onClick={onResetZoom}>
                    <FitScreen />
                </IconButton>
            </Tooltip>
        </Box>
    );
};

export default ReaderControls;
