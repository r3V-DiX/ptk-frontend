import { create } from 'zustand';
import { persist } from 'zustand/middleware';

// Workspaces are the top-level IA modules (see SIDEBAR_NAV in components/layout/nav-config).
// Switching one re-frames the shell context — the sidebar emphasizes the
// active module. Purely frontend state: it selects among existing IA modules,
// it does not invent backend resources.

export type WorkspaceId =
  | 'overview'
  | 'assets'
  | 'vulnerabilities'
  | 'reporting'
  | 'administration';

export const WORKSPACE_IDS: WorkspaceId[] = [
  'overview',
  'assets',
  'vulnerabilities',
  'reporting',
  'administration',
];

interface WorkspaceState {
  active:   WorkspaceId;
  favorites: WorkspaceId[];
  /** Most recently used workspaces, most recent first. */
  recent:   WorkspaceId[];
  setActive: (id: WorkspaceId) => void;
  toggleFavorite: (id: WorkspaceId) => void;
  isFavorite: (id: WorkspaceId) => boolean;
}

const MAX_RECENT = 3;

export const useWorkspaceStore = create<WorkspaceState>()(
  persist(
    (set, get) => ({
      active: 'overview',
      favorites: [],
      recent: [],

      setActive: (id) =>
        set((s) => ({
          active: id,
          // Promote to front of recents (dedup), cap at MAX_RECENT.
          recent: [id, ...s.recent.filter((r) => r !== id)].slice(0, MAX_RECENT),
        })),

      toggleFavorite: (id) =>
        set((s) => ({
          favorites: s.favorites.includes(id)
            ? s.favorites.filter((f) => f !== id)
            : [...s.favorites, id],
        })),

      isFavorite: (id) => get().favorites.includes(id),
    }),
    { name: 'workspace-state' }
  )
);
