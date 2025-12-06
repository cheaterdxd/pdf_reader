import { configureStore } from '@reduxjs/toolkit';
import libraryReducer from './librarySlice';
import readerReducer from './readerSlice';
import notesReducer from './notesSlice';

export const store = configureStore({
    reducer: {
        library: libraryReducer,
        reader: readerReducer,
        notes: notesReducer,
    },
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
