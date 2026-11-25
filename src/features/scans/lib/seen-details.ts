// src/features/scans/lib/seen-details.ts
// Which findings' technical details the user has opened, remembered in this browser so the "new" dot on a card stays gone
// after a reload. Stores finding ids only, capped to the most recent entries.

const KEY = 'ptk-seen-finding-details';
const MAX_ENTRIES = 2000;

let cache: Set<string> | null = null;
const listeners = new Set<() => void>();

function load(): Set<string> {
    if (!cache) {
        try {
            const parsed: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]');
            cache = new Set(Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === 'string') : []);
        } catch {
            cache = new Set();
        }
    }
    return cache;
}

export function hasSeenDetails(id: string): boolean {
    return load().has(id);
}

export function markDetailsSeen(id: string): void {
    const seen = load();
    if (seen.has(id)) return;
    cache = new Set([...seen, id].slice(-MAX_ENTRIES));
    try {
        localStorage.setItem(KEY, JSON.stringify([...cache]));
    } catch {
        // Storage full or blocked: the dot is still hidden for this session.
    }
    listeners.forEach(listener => listener());
}

export function subscribeSeenDetails(listener: () => void): () => void {
    listeners.add(listener);
    return () => {
        listeners.delete(listener);
    };
}
