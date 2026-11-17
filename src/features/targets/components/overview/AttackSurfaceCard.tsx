'use client';
// src/features/targets/components/overview/AttackSurfaceCard.tsx
// Attack surface: four count tiles (ports, high-risk, subdomains, tech) and an item list that follows the
// hovered or focused tile (default: tech). Everything comes from /intelligence and is shown as plain text.

import { useState } from 'react';
import { Globe } from 'lucide-react';
import { safeText } from '@/features/targets/intelligence/safe-text';
import type { AssetIntelligenceProfile, IntelOpenPort } from '@/features/targets/intelligence';
import { CountValue } from './CountValue';
import { EmptyNote, ErrorNote, OverviewCard, PillButton, SkeletonRows } from './OverviewCard';
import { safeCount, type CssVars } from './overview-helpers';

type TileKey = 'ports' | 'risk' | 'subs' | 'tech';

interface Item { text: string; risk?: boolean }
interface TileDef { key: TileKey; label: string; heading: string; items: Item[]; risk?: boolean }

const MAX_ITEMS = 24;

function portText(p: IntelOpenPort): string {
    const service = safeText(p.service, 30);
    return service ? `${safeCount(p.port)} · ${service}` : String(safeCount(p.port));
}

function tilesFrom(intel: AssetIntelligenceProfile): TileDef[] {
    const data = intel.intelligence;
    return [
        { key: 'ports', label: 'Ports', heading: 'Open ports', items: data.open_ports.map(p => ({ text: portText(p), risk: p.high_risk })) },
        { key: 'risk', label: 'High-risk', heading: 'High-risk ports', risk: true, items: data.high_risk_ports.map(p => ({ text: portText(p), risk: true })) },
        { key: 'subs', label: 'Subdomains', heading: 'Subdomains', items: data.subdomains.map(s => ({ text: safeText(s.host, 80) })) },
        { key: 'tech', label: 'Tech', heading: 'Detected technology', items: data.tech_stack.map(t => ({ text: t.version ? `${safeText(t.name, 40)} ${safeText(t.version, 20)}` : safeText(t.name, 40) })) },
    ];
}

interface AttackSurfaceCardProps {
    intel: AssetIntelligenceProfile | null;
    loading: boolean;
    error: boolean;
    onRetry?: () => void;
    onDetails: () => void;
    index: number;
}

export function AttackSurfaceCard({ intel, loading, error, onRetry, onDetails, index }: AttackSurfaceCardProps) {
    const [hover, setHover] = useState<TileKey | null>(null);

    return (
        <OverviewCard
            icon={<Globe size={17} />}
            title="Attack surface"
            subtitle="What anyone on the internet can see"
            right={<PillButton onClick={onDetails}>Details</PillButton>}
            index={index}
        >
            {loading ? (
                <SkeletonRows rows={2} height={64} />
            ) : error || !intel ? (
                <ErrorNote text="Couldn't load surface data." onRetry={onRetry} />
            ) : (
                <Surface tiles={tilesFrom(intel)} hover={hover} onHover={setHover} />
            )}
        </OverviewCard>
    );
}

function Surface({ tiles, hover, onHover }: { tiles: TileDef[]; hover: TileKey | null; onHover: (k: TileKey | null) => void }) {
    const shown = tiles.find(t => t.key === (hover ?? 'tech')) ?? tiles[3];
    const items = shown.items.filter(i => i.text).slice(0, MAX_ITEMS);
    const more = shown.items.length - items.length;

    return (
        <>
            <div className={`grid grid-cols-2 gap-2.5 sm:grid-cols-4 ${hover ? 'ovw-tiles-dim' : ''}`}>
                {tiles.map((t, i) => {
                    const style: CssVars = { '--i': i };
                    const count = t.items.length;
                    return (
                        <button
                            key={t.key}
                            type="button"
                            data-hot={hover === t.key}
                            style={style}
                            className="ovw-tile ovw-rv cursor-default rounded-[15px] border border-[var(--border-default)] bg-[var(--bg-elevated)] px-2.5 pb-3 pt-3.5 text-center outline-offset-2"
                            onMouseEnter={() => onHover(t.key)}
                            onMouseLeave={() => onHover(null)}
                            onFocus={() => onHover(t.key)}
                            onBlur={() => onHover(null)}
                            aria-label={`${t.label}: ${count}`}
                        >
                            <b className={`block font-mono text-[26px] font-semibold leading-[1.1] tracking-[-0.04em] ${t.risk && count > 0 ? 'text-[var(--sev-critical-text)]' : 'text-[var(--text-primary)]'}`}>
                                <CountValue value={count} durationMs={800} delayMs={300 + i * 80} />
                            </b>
                            <span className="mt-[5px] block text-[10.5px] font-bold uppercase tracking-[0.09em] text-[var(--text-muted)]">{t.label}</span>
                        </button>
                    );
                })}
            </div>
            <div className="mt-3.5 min-h-[112px] rounded-[15px] border border-[var(--border-default)] bg-[var(--bg-elevated)] px-4 py-3.5" aria-live="polite">
                <h4 className="m-0 mb-[9px] text-[11px] font-bold uppercase tracking-[0.1em] text-[var(--text-muted)]">{shown.heading}</h4>
                {items.length === 0 ? (
                    <EmptyNote text="None found." />
                ) : (
                    <div key={shown.key} className="flex flex-wrap gap-[7px]">
                        {items.map((item, i) => {
                            const style: CssVars = { '--i': i };
                            return (
                                <span
                                    key={`${item.text}-${i}`}
                                    style={style}
                                    title={item.text}
                                    className={`ovw-chip inline-flex max-w-full items-center gap-[7px] rounded-full border px-[11px] py-1 font-mono text-[12px] ${item.risk ? 'border-[var(--sev-critical-border)] bg-[var(--sev-critical-bg)] font-semibold text-[var(--sev-critical-text)]' : 'border-[var(--border-strong)] bg-[var(--bg-card)] text-[var(--text-secondary)]'}`}
                                >
                                    <i aria-hidden="true" className={`size-[7px] shrink-0 rounded-full ${item.risk ? 'bg-[var(--sev-critical-dot)]' : 'bg-[var(--text-faint)]'}`} />
                                    <span className="truncate">{item.text}</span>
                                </span>
                            );
                        })}
                        {more > 0 && <span className="self-center text-[12px] text-[var(--text-muted)]">+{more} more</span>}
                    </div>
                )}
            </div>
        </>
    );
}
