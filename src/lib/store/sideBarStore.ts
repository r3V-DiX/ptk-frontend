import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface SidebarState {
  collapsed:         boolean;
  adminCollapsed:    boolean;
  toggle:            () => void;
  setCollapsed:      (v: boolean) => void;
  setAdminCollapsed: (v: boolean) => void;
}

export const useSidebarStore = create<SidebarState>()(
  persist(
    (set) => ({
      collapsed:         false,
      adminCollapsed:    false,
      toggle:            () => set((s) => ({ collapsed: !s.collapsed })),
      setCollapsed:      (v) => set({ collapsed: v }),
      setAdminCollapsed: (v) => set({ adminCollapsed: v }),
    }),
    { name: 'sidebar-state' }
  )
);
