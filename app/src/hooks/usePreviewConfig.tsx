import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { ITheme, LyricsTheme } from '@/types';

interface PreviewConfigState {
  previewTheme: ITheme;
  previewRatio: string;
  /** Preview height as a fraction of the height that shows it whole. */
  previewScale: number;
  setPreviewTheme: (theme: ITheme) => void;
  setPreviewRatio: (ratio: string) => void;
  setPreviewScale: (scale: number) => void;
}

export const usePreviewConfig = create<PreviewConfigState>()(
  persist(
    (set) => ({
      previewTheme: LyricsTheme,
      previewRatio: '16/9',
      previewScale: 1,
      setPreviewTheme: (theme: ITheme) => set({ previewTheme: theme }),
      setPreviewRatio: (ratio: string) => set({ previewRatio: ratio }),
      setPreviewScale: (scale: number) => set({ previewScale: scale }),
    }),
    {
      name: 'previewConfig',
      partialize: (state: PreviewConfigState) => ({
        previewTheme: state.previewTheme,
        previewRatio: state.previewRatio,
        previewScale: state.previewScale,
      }),
      storage: createJSONStorage(() => localStorage),
    },
  ),
);
