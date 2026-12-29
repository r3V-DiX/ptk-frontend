'use client';
// src/features/targets/components/overview/SeverityExplorer.tsx
// Expanded severity view: donut / bars / tilted 3D ring / table, with zoom and a few effect toggles.

import { useState, type ReactNode } from 'react';
import { RotateCcw, ZoomIn, ZoomOut } from 'lucide-react';
import {
    SEVERITY_KEYS, SEVERITY_MEANING, buildDonutSlices, safeCount, severityPercent, severityTotal,
    type CssVars, type SeverityCounts, type SeverityKey,
} from './overview-helpers';
import { severityMeta } from './overview-severity';

type View = 'donut' | 'bars' | '3d' | 'table';
const VIEWS: { key: View; label: string }[] = [
    { key: 'donut', label: 'Donut' }, { key: 'bars', label: 'Bars' }, { key: '3d', label: '3D' }, { key: 'table', label: 'Table' },
];
const RADIUS = 66;
const CIRC = 2 * Math.PI * RADIUS;
const LAYERS = 14;
const ZOOMS = [0.75, 1, 1.25, 1.5];
const BTN = 'ovw-press grid size-8 cursor-pointer place-items-center rounded-[9px] border border-[var(--border-default)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] disabled:cursor-not-allowed disabled:opacity-40';

export function SeverityExplorer({ counts, table }: { counts: SeverityCounts; table: ReactNode }) {
    const [view, setView] = useState<View>('donut');
    const [rounded, setRounded] = useState(true);
    const [popOut, setPopOut] = useState(true);
    const [spin, setSpin] = useState(true);
    const [zi, setZi] = useState(1);
    const [hot, setHot] = useState<SeverityKey | null>(null);
    const total = severityTotal(counts);
    const zoom = ZOOMS[zi];
    const hotMeta = hot ? severityMeta(hot) : null;
    const hotCount = hot ? safeCount(counts[hot]) : 0;

    const chart = (
        view === 'bars' ? <Bars counts={counts} hot={hot} setHot={setHot} rounded={rounded} zoom={zoom} />
            : view === '3d' ? <Ring3D counts={counts} hot={hot} setHot={setHot} rounded={rounded} spin={spin} zoom={zoom} />
                : <Ring counts={counts} hot={hot} setHot={setHot} rounded={rounded} popOut={popOut} zoom={zoom} total={total} />
    );

    return (
        <div>
            <div className="mb-3 flex flex-col gap-2.5 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-elevated)] p-2.5">
                <div className="flex flex-wrap items-center gap-2.5">
                    <div role="group" aria-label="Chart view" className="inline-flex rounded-[11px] bg-[var(--bg-card)] p-0.5 ring-1 ring-[var(--border-default)]">
                        {VIEWS.map(v => (
                            <button
                                key={v.key} type="button" aria-pressed={view === v.key} onClick={() => setView(v.key)}
                                className={`cursor-pointer rounded-[9px] border-0 px-3 py-1 text-[12.5px] font-semibold transition-colors ${view === v.key ? 'bg-[var(--accent-primary)] text-white' : 'bg-transparent text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]'}`}
                            >
                                {v.label}
                            </button>
                        ))}
                    </div>
                    {view !== 'table' && (
                        <>
                            <Toggle label="Smooth ends" checked={rounded} onChange={setRounded} />
                            <Toggle label="Pop-out" checked={popOut} onChange={setPopOut} disabled={view !== 'donut'} />
                            <Toggle label="Spin" checked={spin} onChange={setSpin} disabled={view !== '3d'} />
                            <div className="ml-auto flex items-center gap-1.5">
                                <button type="button" className={BTN} onClick={() => setZi(z => Math.max(0, z - 1))} disabled={zi === 0} aria-label="Zoom out" title="Zoom out"><ZoomOut size={15} aria-hidden="true" /></button>
                                <button type="button" className={BTN} onClick={() => setZi(z => Math.min(ZOOMS.length - 1, z + 1))} disabled={zi === ZOOMS.length - 1} aria-label="Zoom in" title="Zoom in"><ZoomIn size={15} aria-hidden="true" /></button>
                                <button type="button" className={BTN} onClick={() => setZi(1)} disabled={zi === 1} aria-label="Reset zoom" title="Reset zoom"><RotateCcw size={14} aria-hidden="true" /></button>
                            </div>
                        </>
                    )}
                </div>
            </div>

            {view === 'table' ? table : (
                <>
                    <div className={`grid place-items-center overflow-hidden py-2 ${hot ? 'ovw-dim' : ''}`}>{chart}</div>
                    <div aria-live="polite" className="mx-auto mb-3 min-h-[44px] max-w-[520px] text-center text-[13.5px] text-[var(--text-secondary)]">
                        {hotMeta
                            ? <><b className="text-[var(--text-primary)]">{hotMeta.label} · {hotCount} ({severityPercent(hotCount, total)}%)</b><br />{hotCount > 0 ? SEVERITY_MEANING[hot as SeverityKey] : 'None open right now.'}</>
                            : <span className="text-[var(--text-muted)]">Hover a slice or a row to see what it means.</span>}
                    </div>
                    <div className="grid gap-1">
                        {SEVERITY_KEYS.map(key => {
                            const meta = severityMeta(key);
                            const count = safeCount(counts[key]);
                            if (!meta) return null;
                            return (
                                <div
                                    key={key} data-hot={hot === key}
                                    className="ovw-legend-row grid grid-cols-[12px_1fr_auto_44px] items-center gap-2.5 rounded-[11px] px-2.5 py-1.5 text-[13.5px]"
                                    onMouseEnter={() => setHot(key)} onMouseLeave={() => setHot(null)}
                                >
                                    <i aria-hidden="true" className="size-[9px] rounded-full" style={{ backgroundColor: meta.dot }} />
                                    <span className="text-[var(--text-secondary)]">{meta.label}</span>
                                    <b className="font-mono font-semibold text-[var(--text-primary)]">{count}</b>
                                    <span className="text-right font-mono text-[12px] text-[var(--text-muted)]">{severityPercent(count, total)}%</span>
                                </div>
                            );
                        })}
                    </div>
                </>
            )}
        </div>
    );
}

function Toggle({ label, checked, onChange, disabled }: { label: string; checked: boolean; onChange: (v: boolean) => void; disabled?: boolean }) {
    return (
        <label className={`inline-flex items-center gap-1.5 text-[12.5px] font-medium text-[var(--text-secondary)] ${disabled ? 'opacity-40' : 'cursor-pointer'}`}>
            <input type="checkbox" checked={checked} disabled={disabled} onChange={e => onChange(e.target.checked)} className="accent-[var(--accent-primary)]" />
            {label}
        </label>
    );
}

export interface ChartProps { counts: SeverityCounts; hot: SeverityKey | null; setHot: (k: SeverityKey | null) => void; rounded: boolean; zoom: number }

function sliceStyle(s: { length: number; start: number; dx: number; dy: number }, i: number): CssVars {
    return {
        '--c': CIRC.toFixed(2), '--i': i, '--dx': `${s.dx.toFixed(2)}px`, '--dy': `${s.dy.toFixed(2)}px`,
        strokeDasharray: `${s.length.toFixed(2)} ${CIRC.toFixed(2)}`, strokeDashoffset: -s.start.toFixed(2),
    };
}

// Round caps stick out by half the stroke width, so the gap between slices must grow with them.
const gapFor = (rounded: boolean) => (rounded ? 27 : 5);
const capFor = (rounded: boolean) => (rounded ? 'round' : 'butt');

function Ring({ counts, hot, setHot, rounded, popOut, zoom, total }: ChartProps & { popOut: boolean; total: number }) {
    const slices = buildDonutSlices(counts, RADIUS, gapFor(rounded), 11);
    const meta = hot ? severityMeta(hot) : null;
    const size = 260 * zoom;
    return (
        <div className="relative" style={{ width: size, height: size }}>
            <svg viewBox="0 0 172 172" className="size-full -rotate-90 overflow-visible" aria-hidden="true">
                <circle cx="86" cy="86" r={RADIUS} fill="none" stroke="var(--border-default)" strokeWidth="20" />
                {slices.map((s, i) => (
                    <circle
                        key={s.key} className="ovw-slice" data-hot={popOut && hot === s.key}
                        cx="86" cy="86" r={RADIUS} fill="none" strokeWidth="20" strokeLinecap={capFor(rounded)}
                        stroke={severityMeta(s.key)?.dot} style={sliceStyle(s, i)}
                    />
                ))}
                {slices.map(s => (
                    <circle
                        key={`hit-${s.key}`} className="ovw-slice-hit" cx="86" cy="86" r={RADIUS} fill="none" strokeWidth="20" stroke="transparent"
                        strokeDasharray={`${(s.length + (rounded ? 20 : 0)).toFixed(2)} ${CIRC.toFixed(2)}`} strokeDashoffset={-(s.start - (rounded ? 10 : 0))}
                        pointerEvents="stroke" onMouseEnter={() => setHot(s.key)} onMouseLeave={() => setHot(null)}
                    />
                ))}
            </svg>
            <div className="pointer-events-none absolute inset-0 grid place-content-center text-center">
                <b className="font-mono font-semibold leading-none tracking-[-0.045em] text-[var(--text-primary)]" style={{ fontSize: 38 * zoom }}>{hot ? safeCount(counts[hot]) : total}</b>
                <small className="mt-1 font-semibold text-[var(--text-muted)]" style={{ fontSize: 12 * zoom }}>{meta ? `${meta.label} · ${severityPercent(safeCount(counts[hot as SeverityKey]), total)}%` : 'open findings'}</small>
            </div>
        </div>
    );
}

export function Ring3D({ counts, hot, setHot, rounded, spin, zoom }: ChartProps & { spin: boolean }) {
    const slices = buildDonutSlices(counts, RADIUS, gapFor(rounded), 0);
    const width = 420 * zoom;
    const layer = (l: number, top: boolean) => (
        <g key={l} transform={`translate(100 ${62 + (LAYERS - l) * 1.5})`} style={top ? undefined : { filter: 'brightness(0.62)' }}>
            <g transform="scale(1 0.55)">
                <g className={spin ? 'ovw-spin' : undefined}>
                    <g transform="rotate(-90)">
                        {slices.map((s, i) => (
                            <circle
                                key={s.key} className="ovw-slice" cx="0" cy="0" r={RADIUS} fill="none" strokeWidth="20" strokeLinecap={capFor(rounded)}
                                stroke={severityMeta(s.key)?.dot} opacity={hot && hot !== s.key ? 0.35 : 1} style={sliceStyle(s, i)}
                            />
                        ))}
                        {top && slices.map(s => (
                            <circle
                                key={`hit-${s.key}`} className="ovw-slice-hit" cx="0" cy="0" r={RADIUS} fill="none" strokeWidth="20" stroke="transparent"
                                strokeDasharray={`${(s.length + (rounded ? 20 : 0)).toFixed(2)} ${CIRC.toFixed(2)}`} strokeDashoffset={-(s.start - (rounded ? 10 : 0))}
                                pointerEvents="stroke" onMouseEnter={() => setHot(s.key)} onMouseLeave={() => setHot(null)}
                            />
                        ))}
                    </g>
                </g>
            </g>
        </g>
    );
    return (
        <svg viewBox="0 0 200 140" width={width} height={width * 0.7} className="ovw-spin-wrap block overflow-visible" role="img" aria-label="Severity breakdown as a 3D ring">
            <ellipse cx="100" cy="100" rx="78" ry="30" fill="#000" opacity="0.08" />
            {Array.from({ length: LAYERS }, (_, l) => layer(l, false))}
            {layer(LAYERS, true)}
        </svg>
    );
}

export function Bars({ counts, hot, setHot, rounded, zoom }: ChartProps) {
    const max = Math.max(1, ...SEVERITY_KEYS.map(k => safeCount(counts[k])));
    return (
        <div className="grid w-full max-w-[640px] gap-2.5 px-2" style={{ fontSize: 13.5 * zoom }}>
            {SEVERITY_KEYS.map((key, i) => {
                const meta = severityMeta(key);
                const count = safeCount(counts[key]);
                const style: CssVars = { '--i': i };
                if (!meta) return null;
                return (
                    <div key={key} className="grid grid-cols-[72px_1fr_44px] items-center gap-3" onMouseEnter={() => setHot(key)} onMouseLeave={() => setHot(null)}>
                        <span className="text-[var(--text-secondary)]">{meta.label}</span>
                        <div className={`ovw-share overflow-hidden bg-[var(--border-default)] ${rounded ? 'rounded-full' : 'rounded-[3px]'}`} style={{ height: 14 * zoom }}>
                            <i
                                className={`block h-full transition-opacity ${rounded ? 'rounded-full' : ''}`}
                                style={{ ...style, width: `${(count / max) * 100}%`, backgroundColor: meta.dot, opacity: hot && hot !== key ? 0.35 : 1 }}
                            />
                        </div>
                        <b className="text-right font-mono text-[var(--text-primary)]">{count}</b>
                    </div>
                );
            })}
        </div>
    );
}
