'use client';
// AttackSurfaceHeader.tsx — title, domain subtitle and the "How to read this" guide for the Attack surface card.

import React, { useState } from 'react';
import { ChevronDown, Code2, Globe, Wifi } from 'lucide-react';
import { Fold } from './AttackSurfaceParts';
import { safeText } from './safe-text';

const GUIDE = [
    { icon: <Wifi size={15} />,  title: 'Open ports', text: 'Doors on your server that accept connections from the internet. Fewer open doors means less risk.' },
    { icon: <Code2 size={15} />, title: 'Technologies', text: 'The software your site is built with. Attackers look up known weaknesses in each one.' },
    { icon: <Globe size={15} />, title: 'Subdomains', text: 'Other addresses under your domain. Forgotten ones are a common way in, so scan each one.' },
];

export function AttackSurfaceHeader({ host }: { host?: string }) {
    const [open, setOpen] = useState(false);

    return (
        <>
            <header className="flex flex-wrap items-start justify-between gap-4 px-7 pt-6 pb-1 max-sm:px-4">
                <div>
                    <h2 className="m-0 text-xl font-semibold tracking-tight text-[var(--text-primary)]">Attack surface</h2>
                    <p className="m-0 mt-0.5 text-[13.5px] text-[var(--text-muted)]">
                        Everything about {host ? <b className="font-mono font-medium text-[var(--text-primary)]">{safeText(host, 253)}</b> : 'this asset'} that anyone on the internet can see.
                    </p>
                </div>
                <button type="button" aria-expanded={open} aria-controls="attack-surface-guide" onClick={() => setOpen(o => !o)}
                    className="inline-flex items-center gap-2 rounded-[10px] border border-[var(--border-default)] bg-[var(--bg-card)] px-3.5 py-2 text-[13px] font-semibold text-[var(--text-secondary)] transition-colors hover:border-[var(--accent-border)] hover:bg-[var(--bg-elevated)] hover:text-[var(--accent-primary)]">
                    How to read this
                    <ChevronDown size={14} aria-hidden="true" className={`transition-transform duration-200 ${open ? 'rotate-180' : ''}`} />
                </button>
            </header>
            <div id="attack-surface-guide">
                <Fold open={open}>
                    <ul className="m-0 grid list-none grid-cols-1 gap-3 px-7 pt-3.5 pb-0.5 max-sm:px-4 min-[1100px]:grid-cols-3">
                        {GUIDE.map(g => (
                            <li key={g.title} className="flex gap-3 rounded-xl bg-[var(--bg-elevated)] px-3.5 py-3">
                                <span aria-hidden="true" className="grid size-[30px] shrink-0 place-items-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--accent-primary)]">{g.icon}</span>
                                <div>
                                    <b className="mb-px block text-[13px] font-semibold text-[var(--text-primary)]">{g.title}</b>
                                    <p className="m-0 text-[12.5px] leading-normal text-[var(--text-muted)]">{g.text}</p>
                                </div>
                            </li>
                        ))}
                    </ul>
                </Fold>
            </div>
        </>
    );
}
