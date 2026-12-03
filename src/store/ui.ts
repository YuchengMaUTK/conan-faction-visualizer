import { create } from 'zustand';

/** UI-only state of the red/black screen (not part of the data store). */
export interface UiState {
  /** 大事记 panel on the right of the graph */
  feedOpen: boolean;
  /** highlighted group (quick-access chip), group id */
  activeGroup: string | null;
  showCoAppearance: boolean;
  drawerOpen: boolean;
  spoilerOpen: boolean;
  playing: boolean;
  speed: number;
  hoveredId: string | null;
  setFeedOpen: (on: boolean) => void;
  setActiveGroup: (id: string | null) => void;
  setShowCoAppearance: (on: boolean) => void;
  setDrawerOpen: (on: boolean) => void;
  setSpoilerOpen: (on: boolean) => void;
  setPlaying: (on: boolean) => void;
  setSpeed: (s: number) => void;
  setHovered: (id: string | null) => void;
}

export const useUi = create<UiState>((set) => ({
  feedOpen: false,
  activeGroup: null,
  showCoAppearance: false,
  drawerOpen: false,
  spoilerOpen: false,
  playing: false,
  speed: 1,
  hoveredId: null,
  setFeedOpen: (feedOpen) => set({ feedOpen }),
  setActiveGroup: (activeGroup) => set({ activeGroup }),
  setShowCoAppearance: (showCoAppearance) => set({ showCoAppearance }),
  setDrawerOpen: (drawerOpen) => set({ drawerOpen }),
  setSpoilerOpen: (spoilerOpen) => set({ spoilerOpen }),
  setPlaying: (playing) => set({ playing }),
  setSpeed: (speed) => set({ speed }),
  setHovered: (hoveredId) => set({ hoveredId }),
}));
