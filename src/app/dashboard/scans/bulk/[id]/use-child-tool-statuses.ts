'use client';
// src/app/dashboard/scans/bulk/[id]/use-child-tool-statuses.ts
// Per-tool status for child scans. The bulk endpoints do not return it, so it is read lazily from the existing
// scan detail endpoint: only for rows in view, never more than 4 requests in flight, once for finished children,
// again on each refresh for running ones, and aborted when the page unmounts.

import { useCallback, useEffect, useRef, useState } from 'react';
import { ptkClient } from '@/lib/api/client';
import type { ChildPhase } from './bulk-scan-model';

const MAX_CONCURRENT = 4;

export type ToolStatuses = Readonly<Record<string, string>>;
export type ToolStatusMap = Readonly<Record<string, ToolStatuses>>;

export interface VisibleChild {
    id: string;
    phase: ChildPhase;
}

interface QueuedChild {
    id: string;
    final: boolean;
}

/** Tool values are plain strings, or `{ status }` objects on the profile pipeline path. */
function readToolStatuses(raw: unknown): ToolStatuses | null {
    if (!raw || typeof raw !== 'object') return null;
    const out: Record<string, string> = {};
    for (const [tool, value] of Object.entries(raw)) {
        if (typeof value === 'string') out[tool] = value;
        else if (value && typeof value === 'object' && typeof (value as { status?: unknown }).status === 'string') {
            out[tool] = (value as { status: string }).status;
        }
    }
    return Object.keys(out).length > 0 ? out : null;
}

async function fetchToolStatuses(scanId: string, signal: AbortSignal): Promise<ToolStatuses | null> {
    const res = await ptkClient.get(`/api/v2/scans/${encodeURIComponent(scanId)}`, { signal });
    const body = res.data?.data ?? res.data;
    return readToolStatuses(body?.tool_statuses ?? body?.progress?.tool_statuses);
}

export function useChildToolStatuses(visible: readonly VisibleChild[], refreshCount: number): ToolStatusMap {
    const [statuses, setStatuses] = useState<ToolStatusMap>({});
    const controller = useRef<AbortController | null>(null);
    const queue = useRef<QueuedChild[]>([]);
    const inFlight = useRef<Set<string>>(new Set());
    /** Finished children are fetched once; running ones are fetched again on every refresh. */
    const settled = useRef<Set<string>>(new Set());
    const signature = visible.map(child => `${child.id}:${child.phase}`).join('|');

    const pumpRef = useRef<() => void>(() => {});
    const pump = useCallback(() => {
        const signal = controller.current?.signal;
        if (!signal) return;
        while (inFlight.current.size < MAX_CONCURRENT && queue.current.length > 0 && !signal.aborted) {
            const next = queue.current.shift();
            if (!next) break;
            inFlight.current.add(next.id);
            fetchToolStatuses(next.id, signal)
                .then(result => {
                    if (next.final) settled.current.add(next.id);
                    if (result) setStatuses(previous => ({ ...previous, [next.id]: result }));
                })
                .catch(() => {
                    // Aborted or unavailable: the row keeps neutral cells and is retried on the next refresh.
                })
                .finally(() => {
                    inFlight.current.delete(next.id);
                    pumpRef.current();
                });
        }
    }, []);

    useEffect(() => {
        pumpRef.current = pump;
    }, [pump]);

    useEffect(() => {
        controller.current = new AbortController();
        const inFlightNow = inFlight.current;
        return () => {
            controller.current?.abort();
            queue.current = [];
            inFlightNow.clear();
        };
    }, []);

    useEffect(() => {
        // Rows scrolled out of view drop out of the queue; requests already in flight are left to finish.
        queue.current = signature
            .split('|')
            .filter(Boolean)
            .map(entry => {
                const [id, phase] = entry.split(':');
                return { id, phase, final: phase !== 'running' };
            })
            .filter(child => child.phase !== 'queued' && !inFlight.current.has(child.id) && !(child.final && settled.current.has(child.id)))
            .map(({ id, final }) => ({ id, final }));
        pump();
    }, [signature, refreshCount, pump]);

    return statuses;
}
