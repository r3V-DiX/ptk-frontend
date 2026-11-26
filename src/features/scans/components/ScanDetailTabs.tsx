'use client';
// src/features/scans/components/ScanDetailTabs.tsx
// Workspace tab bar: elastic sliding indicator, roving keyboard focus, locked tabs while a scan runs.

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react';
import { Activity, Flame, Lock, ShieldAlert, ShieldCheck, Sparkles, type LucideIcon } from 'lucide-react';
import { useReducedMotion } from '@/hooks/use-reduced-motion';
import { stagger } from './scan-report-style';

export type ScanWorkspaceTab = 'findings' | 'exploits' | 'insights' | 'compliance' | 'ops';

interface Props {
    activeTab: ScanWorkspaceTab;
    onTabChange: (tab: ScanWorkspaceTab) => void;
    /** Number of issues (notices excluded) shown on the Issues Found tab. */
    issueCount: number;
    findingsCount: number;
    isCompleted: boolean;
    isLive: boolean;
}

interface TabDef {
    id: ScanWorkspaceTab;
    label: string;
    Icon: LucideIcon;
}

const TABS: readonly TabDef[] = [
    { id: 'findings', label: 'Issues Found', Icon: ShieldAlert },
    { id: 'insights', label: 'AI Summary', Icon: Sparkles },
    { id: 'exploits', label: 'Attack Risk', Icon: Flame },
    { id: 'compliance', label: 'Compliance', Icon: ShieldCheck },
    { id: 'ops', label: 'Scan Logs', Icon: Activity },
];

export const tabElementId = (tab: ScanWorkspaceTab) => `scan-tab-${tab}`;
export const panelElementId = (tab: ScanWorkspaceTab) => `scan-panel-${tab}`;

/** Why a tab cannot be opened yet, or null when it is available. */
export function getTabLockReason(
    tab: ScanWorkspaceTab,
    p: Pick<Props, 'isCompleted' | 'isLive' | 'findingsCount'>,
): string | null {
    if (p.isLive && (tab === 'insights' || tab === 'exploits' || tab === 'compliance')) {
        return 'Available when the scan finishes';
    }
    if (tab === 'insights' && !p.isCompleted) return 'Available for completed scans';
    if (tab === 'exploits' && !p.isCompleted && p.findingsCount === 0) return 'Available when there are findings';
    if (tab === 'compliance' && (!p.isCompleted || p.findingsCount === 0)) {
        return p.isCompleted ? 'Available when there are findings' : 'Available for completed scans';
    }
    return null;
}

interface Indicator {
    left: number;
    width: number;
}

export default function ScanDetailTabs({ activeTab, onTabChange, issueCount, findingsCount, isCompleted, isLive }: Props) {
    const reduceMotion = useReducedMotion();
    const listRef = useRef<HTMLDivElement>(null);
    const tabRefs = useRef<Partial<Record<ScanWorkspaceTab, HTMLButtonElement | null>>>({});
    const [indicator, setIndicator] = useState<Indicator | null>(null);
    const previousTab = useRef<ScanWorkspaceTab | null>(null);

    const measure = useCallback((tab: ScanWorkspaceTab): Indicator | null => {
        const element = tabRefs.current[tab];
        return element ? { left: element.offsetLeft, width: element.offsetWidth } : null;
    }, []);

    // Elastic move: stretch across the old and new tab, then settle on the new one.
    useLayoutEffect(() => {
        const target = measure(activeTab);
        const from = previousTab.current ? measure(previousTab.current) : null;
        previousTab.current = activeTab;
        if (!target) return;
        if (!from || reduceMotion || from.left === target.left) {
            setIndicator(target);
            return;
        }
        const left = Math.min(from.left, target.left);
        const right = Math.max(from.left + from.width, target.left + target.width);
        setIndicator({ left, width: right - left });
        const timer = window.setTimeout(() => setIndicator(target), 170);
        return () => window.clearTimeout(timer);
    }, [activeTab, measure, reduceMotion]);

    useEffect(() => {
        const list = listRef.current;
        if (!list) return;
        const observer = new ResizeObserver(() => {
            const target = measure(activeTab);
            if (target) setIndicator(target);
        });
        observer.observe(list);
        return () => observer.disconnect();
    }, [activeTab, measure]);

    // Keep the active tab visible in the horizontally scrolling list on narrow screens.
    // Scroll only the tab list itself: Element.scrollIntoView() also scrolls every scrollable
    // ancestor (including overflow-hidden layout wrappers), which shifted the whole page sideways.
    useEffect(() => {
        const list = listRef.current;
        const tab = tabRefs.current[activeTab];
        if (!list || !tab || list.scrollWidth <= list.clientWidth) return;
        const left = Math.max(0, tab.offsetLeft - (list.clientWidth - tab.offsetWidth) / 2);
        list.scrollTo({ left, behavior: reduceMotion ? 'auto' : 'smooth' });
    }, [activeTab, reduceMotion]);

    const available = (tab: ScanWorkspaceTab) => getTabLockReason(tab, { isCompleted, isLive, findingsCount }) === null;

    const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
        const step = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
        let next: number;
        if (event.key === 'Home') next = 0;
        else if (event.key === 'End') next = TABS.length - 1;
        else if (step !== 0) next = (index + step + TABS.length) % TABS.length;
        else return;
        event.preventDefault();
        const direction = event.key === 'End' ? -1 : step || 1;
        for (let guard = 0; guard < TABS.length && !available(TABS[next].id); guard++) {
            next = (next + direction + TABS.length) % TABS.length;
        }
        tabRefs.current[TABS[next].id]?.focus();
    };

    return (
        <nav
            style={stagger(4)}
            className="sr-rv rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-[5px] shadow-xs"
            aria-label="Scan result sections"
        >
            <div ref={listRef} role="tablist" className="relative flex gap-0.5 overflow-x-auto [scrollbar-width:none] lg:overflow-visible [&::-webkit-scrollbar]:hidden">
                <i
                    aria-hidden
                    className="sr-ind pointer-events-none absolute left-0 top-0 h-10 rounded-[9px] bg-[var(--accent-subtle)] shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--accent-primary)_18%,transparent)]"
                    style={{
                        width: indicator?.width ?? 0,
                        transform: `translateX(${indicator?.left ?? 0}px)`,
                        opacity: indicator ? 1 : 0,
                    }}
                >
                    <span className="absolute inset-x-[16%] -bottom-px h-0.5 rounded-sm bg-[var(--accent-primary)] shadow-[0_0_10px_color-mix(in_srgb,var(--accent-primary)_60%,transparent)]" />
                </i>
                {TABS.map(({ id, label, Icon }, index) => {
                    const selected = id === activeTab;
                    const reason = getTabLockReason(id, { isCompleted, isLive, findingsCount });
                    const locked = reason !== null;
                    return (
                        <button
                            key={id}
                            ref={element => {
                                tabRefs.current[id] = element;
                            }}
                            id={tabElementId(id)}
                            type="button"
                            role="tab"
                            aria-selected={selected}
                            aria-controls={panelElementId(id)}
                            aria-disabled={locked}
                            aria-describedby={locked ? `${tabElementId(id)}-tip` : undefined}
                            tabIndex={selected ? 0 : -1}
                            onClick={() => {
                                if (!locked && !selected) onTabChange(id);
                            }}
                            onKeyDown={event => onKeyDown(event, index)}
                            className={`group/tab relative z-[1] flex h-10 flex-1 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-[9px] px-4 text-[13.5px] font-semibold transition-colors ${
                                locked
                                    ? 'cursor-not-allowed text-[var(--text-faint)]'
                                    : selected
                                        ? 'cursor-pointer text-[var(--accent-primary-text)]'
                                        : 'cursor-pointer text-[var(--text-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]'
                            }`}
                        >
                            <Icon
                                size={16}
                                className={`shrink-0 transition-transform duration-[350ms] [transition-timing-function:var(--sr-spring)] ${
                                    selected ? 'sr-pop' : locked ? 'opacity-60' : 'group-hover/tab:-translate-y-px group-hover/tab:scale-110'
                                }`}
                            />
                            {label}
                            {id === 'findings' && (
                                <span
                                    className={`grid h-[19px] min-w-5 place-items-center rounded-full px-1.5 font-mono text-[11px] font-bold tabular-nums ${
                                        selected ? 'sr-pop bg-[var(--accent-primary)] text-white' : 'bg-[var(--bg-elevated)] text-[var(--text-muted)]'
                                    }`}
                                >
                                    {issueCount}
                                </span>
                            )}
                            {locked && <Lock size={12} className="-ml-0.5 shrink-0 text-[var(--text-faint)]" aria-hidden />}
                            {locked && (
                                <span
                                    id={`${tabElementId(id)}-tip`}
                                    role="tooltip"
                                    className="pointer-events-none absolute bottom-[calc(100%+8px)] left-1/2 z-10 -translate-x-1/2 translate-y-1 whitespace-nowrap rounded-[7px] bg-[var(--text-primary)] px-2.5 py-1.5 text-[11.5px] font-medium text-[var(--bg-card)] opacity-0 transition-[opacity,transform] duration-200 group-hover/tab:translate-y-0 group-hover/tab:opacity-100 group-focus-visible/tab:translate-y-0 group-focus-visible/tab:opacity-100"
                                >
                                    {reason}
                                </span>
                            )}
                        </button>
                    );
                })}
            </div>
        </nav>
    );
}
