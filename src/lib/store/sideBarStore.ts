import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface SidebarState {
  collapsed:         boolean;
  /** Pinned nav hrefs (favorites) — shown as a dedicated sidebar section. */
  favorites:         string[];
  toggle:            () => void;
  setCollapsed:      (v: boolean) => void;
  toggleFavorite:    (href: string) => void;
  isFavorite:        (href: string) => boolean;
}

export const useSidebarStore = create<SidebarState>()(
  persist(
    (set, get) => ({
      collapsed:         false,
      favorites:         [],
      toggle:            () => set((s) => ({ collapsed: !s.collapsed })),
      setCollapsed:      (v) => set({ collapsed: v }),
      toggleFavorite:    (href) =>
        set((s) => ({
          favorites: s.favorites.includes(href)
            ? s.favorites.filter((h) => h !== href)
            : [...s.favorites, href],
        })),
      isFavorite:        (href) => get().favorites.includes(href),
    }),
    {
      name: 'sidebar-state',
      // Only UI preferences are persisted; validate the stored shape before trusting it.
      merge: (persisted, current) => {
        const stored = (persisted ?? {}) as Partial<Pick<SidebarState, 'collapsed' | 'favorites'>>;
        return {
          ...current,
          collapsed: typeof stored.collapsed === 'boolean' ? stored.collapsed : current.collapsed,
          favorites: Array.isArray(stored.favorites)
            ? stored.favorites.filter((h): h is string => typeof h === 'string')
            : current.favorites,
        };
      },
    }
  )
);
