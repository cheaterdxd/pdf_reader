import { contextBridge, ipcRenderer } from 'electron';

contextBridge.exposeInMainWorld('db', {
    // Library
    getLibrary: () => ipcRenderer.invoke('db:get-library'),
    addPdf: (pdfData: any) => ipcRenderer.invoke('db:add-pdf', pdfData),
    deletePdf: (id: number) => ipcRenderer.invoke('db:delete-pdf', id),

    // Bookmarks
    getBookmark: (pdfId: number) => ipcRenderer.invoke('db:get-bookmark', pdfId),
    saveBookmark: (data: any) => ipcRenderer.invoke('db:save-bookmark', data),

    // Notes
    getNotes: (pdfId: number) => ipcRenderer.invoke('db:get-notes', pdfId),
    addNote: (noteData: any) => ipcRenderer.invoke('db:add-note', noteData),
    updateNote: (data: any) => ipcRenderer.invoke('db:update-note', data),
    deleteNote: (id: number) => ipcRenderer.invoke('db:delete-note', id),
});

contextBridge.exposeInMainWorld('fileApi', {
    // File dialogs
    openFileDialog: () => ipcRenderer.invoke('file:open-dialog'),
    openFolderDialog: () => ipcRenderer.invoke('file:open-folder-dialog'),

    // Import operations
    importPdf: (filePath: string) => ipcRenderer.invoke('file:import-pdf', filePath),
    importFolder: (folderPath: string) => ipcRenderer.invoke('file:import-folder', folderPath),

    // File reading
    getPdfFile: (filePath: string) => ipcRenderer.invoke('file:get-pdf-file', filePath),
});
