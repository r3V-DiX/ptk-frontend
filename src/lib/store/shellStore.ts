import { create } from 'zustand';

interface ShellState {
  commandPaletteOpen: boolean;
  copilotOpen:        boolean;
  openCommandPalette: () => void;
  closeCommandPalette:() => void;
  toggleCommandPalette:() => void;
  openCopilot:        () => void;
  closeCopilot:       () => void;
  toggleCopilot:      () => void;
}

export const useShellStore = create<ShellState>((set) => ({
  commandPaletteOpen:  false,
  copilotOpen:         false,
  openCommandPalette:  () => set({ commandPaletteOpen: true }),
  closeCommandPalette: () => set({ commandPaletteOpen: false }),
  toggleCommandPalette:() => set(s => ({ commandPaletteOpen: !s.commandPaletteOpen })),
  openCopilot:         () => set({ copilotOpen: true }),
  closeCopilot:        () => set({ copilotOpen: false }),
  toggleCopilot:       () => set(s => ({ copilotOpen: !s.copilotOpen })),
}));
