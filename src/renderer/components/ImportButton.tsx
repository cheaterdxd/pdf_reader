import React, { useState } from 'react';
import { Fab, Menu, MenuItem, ListItemIcon, ListItemText } from '@mui/material';
import { Add as AddIcon, InsertDriveFile, Folder } from '@mui/icons-material';

interface ImportButtonProps {
    onImportFile: () => void;
    onImportFolder: () => void;
}

const ImportButton: React.FC<ImportButtonProps> = ({ onImportFile, onImportFolder }) => {
    const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
    const open = Boolean(anchorEl);

    const handleClick = (event: React.MouseEvent<HTMLElement>) => {
        setAnchorEl(event.currentTarget);
    };

    const handleClose = () => {
        setAnchorEl(null);
    };

    const handleImportFile = () => {
        handleClose();
        onImportFile();
    };

    const handleImportFolder = () => {
        handleClose();
        onImportFolder();
    };

    return (
        <>
            <Fab
                color="primary"
                aria-label="import"
                onClick={handleClick}
                sx={{
                    position: 'fixed',
                    bottom: 32,
                    right: 32,
                }}
            >
                <AddIcon />
            </Fab>
            <Menu
                anchorEl={anchorEl}
                open={open}
                onClose={handleClose}
                anchorOrigin={{
                    vertical: 'top',
                    horizontal: 'left',
                }}
                transformOrigin={{
                    vertical: 'bottom',
                    horizontal: 'right',
                }}
            >
                <MenuItem onClick={handleImportFile}>
                    <ListItemIcon>
                        <InsertDriveFile fontSize="small" />
                    </ListItemIcon>
                    <ListItemText>Import File</ListItemText>
                </MenuItem>
                <MenuItem onClick={handleImportFolder}>
                    <ListItemIcon>
                        <Folder fontSize="small" />
                    </ListItemIcon>
                    <ListItemText>Import Folder</ListItemText>
                </MenuItem>
            </Menu>
        </>
    );
};

export default ImportButton;
