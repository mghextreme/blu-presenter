import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

interface SongListConfigState {
  compact: boolean;
  setCompact: (compact: boolean) => void;
}

export const useSongListConfig = create<SongListConfigState>()(
  persist(
    (set) => ({
      compact: false,
      setCompact: (compact: boolean) => set({ compact }),
    }),
    {
      name: 'songListConfig',
      partialize: (state: SongListConfigState) => ({ compact: state.compact }),
      storage: createJSONStorage(() => localStorage),
    },
  ),
);
