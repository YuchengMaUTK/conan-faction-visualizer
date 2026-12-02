import { create } from 'zustand';

/** UI-only state of the redesigned screen (not part of the data store). */
export interface UiState {
  view: 'graph' | 'story';
  flipped: Set<string>;
  showSupporting: boolean;
  showCoAppearance: boolean;
  drawerOpen: boolean;
  spoilerOpen: boolean;
  playing: boolean;
  speed: number;
  hoveredId: string | null;
  setView: (v: 'graph' | 'story') => void;
  flip: (entityId: string) => void;
  setFlipped: (ids: Iterable<string>) => void;
  setShowSupporting: (on: boolean) => void;
  setShowCoAppearance: (on: boolean) => void;
  setDrawerOpen: (on: boolean) => void;
  setSpoilerOpen: (on: boolean) => void;
  setPlaying: (on: boolean) => void;
  setSpeed: (s: number) => void;
  setHovered: (id: string | null) => void;
}

export const useUi = create<UiState>((set) => ({
  view: 'graph',
  flipped: new Set<string>(),
  showSupporting: false,
  showCoAppearance: false,
  drawerOpen: false,
  spoilerOpen: false,
  playing: false,
  speed: 1,
  hoveredId: null,
  setView: (view) => set({ view }),
  flip: (id) => set((s) => ({ flipped: new Set([...s.flipped, id]) })),
  setFlipped: (ids) => set({ flipped: new Set(ids) }),
  setShowSupporting: (showSupporting) => set({ showSupporting }),
  setShowCoAppearance: (showCoAppearance) => set({ showCoAppearance }),
  setDrawerOpen: (drawerOpen) => set({ drawerOpen }),
  setSpoilerOpen: (spoilerOpen) => set({ spoilerOpen }),
  setPlaying: (playing) => set({ playing }),
  setSpeed: (speed) => set({ speed }),
  setHovered: (hoveredId) => set({ hoveredId }),
}));
