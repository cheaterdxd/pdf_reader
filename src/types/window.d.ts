export interface DbApi {
    // Library
    getLibrary: () => Promise<any[]>;
    addPdf: (pdfData: any) => Promise<{ success: boolean; id?: number; error?: string }>;
    deletePdf: (id: number) => Promise<{ success: boolean }>;

    // Bookmarks
    getBookmark: (pdfId: number) => Promise<any>;
    saveBookmark: (data: any) => Promise<{ success: boolean }>;

    // Notes
    getNotes: (pdfId: number) => Promise<any[]>;
    addNote: (noteData: any) => Promise<{ success: boolean; id: number }>;
    updateNote: (data: any) => Promise<{ success: boolean }>;
    deleteNote: (id: number) => Promise<{ success: boolean }>;
}

export interface FileApi {
    // File dialogs
    openFileDialog: () => Promise<string[]>;
    openFolderDialog: () => Promise<string | null>;

    // Import operations
    importPdf: (filePath: string) => Promise<{ success: boolean; id?: number; error?: string; metadata?: any }>;
    importFolder: (folderPath: string) => Promise<{ success: boolean; results?: any; error?: string }>;

    // File reading
    getPdfFile: (filePath: string) => Promise<{ success: boolean; data?: number[]; error?: string }>;
}

declare global {
    interface Window {
        db: DbApi;
        fileApi: FileApi;
    }
}

export { };
