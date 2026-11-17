'use client';
// src/features/targets/components/SubViewTabs.tsx
// Small segmented control for the sub-views inside a target tab (Scans | Schedules,
// Ownership | Auth & Roles | Credentials). The active view is owned by the caller
// (it lives in the URL); the caller renders one panel with `id={`${idPrefix}-panel`}`
// and `aria-labelledby={`${idPrefix}-tab-${active}`}`.

import React from 'react';

export interface SubViewOption<K extends string> {
    key: K;
    label: string;
}

interface SubViewTabsProps<K extends string> {
    options: readonly SubViewOption<K>[];
    active: K;
    onChange: (key: K) => void;
    ariaLabel: string;
    idPrefix: string;
}

export function SubViewTabs<K extends string>({ options, active, onChange, ariaLabel, idPrefix }: SubViewTabsProps<K>) {
    const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
        const i = options.findIndex(o => o.key === active);
        let next = -1;
        if (e.key === 'ArrowRight') next = (i + 1) % options.length;
        else if (e.key === 'ArrowLeft') next = (i - 1 + options.length) % options.length;
        else if (e.key === 'Home') next = 0;
        else if (e.key === 'End') next = options.length - 1;
        if (next < 0) return;
        e.preventDefault();
        onChange(options[next].key);
        const list = e.currentTarget;
        requestAnimationFrame(() => list.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]')?.focus());
    };

    return (
        <div
            role="tablist"
            aria-label={ariaLabel}
            onKeyDown={onKeyDown}
            className="inline-flex self-start max-w-full overflow-x-auto scrollbar-none gap-1 p-1 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)]"
        >
            {options.map(o => {
                const isActive = o.key === active;
                return (
                    <button
                        key={o.key}
                        type="button"
                        role="tab"
                        id={`${idPrefix}-tab-${o.key}`}
                        aria-selected={isActive}
                        aria-controls={`${idPrefix}-panel`}
                        tabIndex={isActive ? 0 : -1}
                        onClick={() => onChange(o.key)}
                        className={`inline-flex items-center px-3.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)] ${
                            isActive
                                ? 'bg-[var(--accent-primary)] text-white shadow-2xs'
                                : 'text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]'
                        }`}
                    >
                        {o.label}
                    </button>
                );
            })}
        </div>
    );
}
