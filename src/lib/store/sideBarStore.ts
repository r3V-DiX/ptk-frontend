import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface SidebarState {
  collapsed:         boolean;
  adminCollapsed:    boolean;
  /** Pinned nav hrefs (favorites) — shown as a dedicated sidebar section. */
  favorites:         string[];
  toggle:            () => void;
  setCollapsed:      (v: boolean) => void;
  setAdminCollapsed: (v: boolean) => void;
  toggleFavorite:    (href: string) => void;
  isFavorite:        (href: string) => boolean;
}

export const useSidebarStore = create<SidebarState>()(
  persist(
    (set, get) => ({
      collapsed:         false,
      adminCollapsed:    false,
      favorites:         [],
      toggle:            () => set((s) => ({ collapsed: !s.collapsed })),
      setCollapsed:      (v) => set({ collapsed: v }),
      setAdminCollapsed: (v) => set({ adminCollapsed: v }),
      toggleFavorite:    (href) =>
        set((s) => ({
          favorites: s.favorites.includes(href)
            ? s.favorites.filter((h) => h !== href)
            : [...s.favorites, href],
        })),
      isFavorite:        (href) => get().favorites.includes(href),
    }),
    { name: 'sidebar-state' }
  )
);
