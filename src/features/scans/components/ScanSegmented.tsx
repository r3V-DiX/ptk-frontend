'use client';
// src/features/scans/components/ScanSegmented.tsx
// Small segmented control with a sliding indicator. Buttons expose aria-pressed.

import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';

export interface SegmentedOption<T extends string> {
    value: T;
    label: ReactNode;
    /** Accessible name when the label is an icon. */
    ariaLabel?: string;
    title?: string;
    count?: number;
}

interface Props<T extends string> {
    options: readonly SegmentedOption<T>[];
    value: T;
    onChange: (value: T) => void;
    label: string;
    /** Text shown before the options (e.g. "View by"). */
    prefix?: string;
    /** Stretch to the full width with equal-width segments. */
    fill?: boolean;
    className?: string;
}

export default function ScanSegmented<T extends string>({ options, value, onChange, label, prefix, fill = false, className = '' }: Props<T>) {
    const groupRef = useRef<HTMLDivElement>(null);
    const [box, setBox] = useState<{ left: number; width: number } | null>(null);

    useLayoutEffect(() => {
        const group = groupRef.current;
        if (!group) return;
        const measure = () => {
            const active = group.querySelector<HTMLElement>('[aria-pressed="true"]');
            if (active) setBox({ left: active.offsetLeft, width: active.offsetWidth });
        };
        measure();
        const observer = new ResizeObserver(measure);
        observer.observe(group);
        return () => observer.disconnect();
    }, [value, options]);

    return (
        <div
            ref={groupRef}
            role="group"
            aria-label={label}
            className={`relative h-9 max-w-full items-center overflow-x-auto ${fill ? 'flex w-full' : 'inline-flex'} rounded-[10px] bg-[var(--bg-elevated)] p-[3px] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${className}`}
        >
            <i
                aria-hidden
                className="sr-chip-ind pointer-events-none absolute left-0 top-[3px] h-[30px] rounded-[7px] bg-[var(--bg-card)] shadow-[0_1px_3px_rgb(18_21_43/0.12)]"
                style={{ width: box?.width ?? 0, transform: `translateX(${box?.left ?? 0}px)`, opacity: box ? 1 : 0 }}
            />
            {prefix && <span className="relative z-[1] shrink-0 pl-2 pr-1.5 text-xs text-[var(--text-muted)] max-sm:hidden">{prefix}</span>}
            {options.map(option => {
                const pressed = option.value === value;
                return (
                    <button
                        key={option.value}
                        type="button"
                        aria-pressed={pressed}
                        aria-label={option.ariaLabel}
                        title={option.title}
                        onClick={() => onChange(option.value)}
                        className={`relative z-[1] inline-flex h-[30px] cursor-pointer items-center gap-1.5 ${fill ? 'flex-1 justify-center' : 'shrink-0'} whitespace-nowrap rounded-[7px] px-3 text-[13px] font-semibold transition-colors ${
                            pressed ? 'text-[var(--accent-primary-text)]' : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                        }`}
                    >
                        {option.label}
                        {option.count !== undefined && (
                            <em
                                className={`rounded-full px-1.5 py-px text-[11px] font-semibold not-italic tabular-nums ${
                                    pressed
                                        ? 'bg-[var(--accent-primary)] text-white'
                                        : 'bg-[color-mix(in_srgb,var(--text-primary)_8%,transparent)] text-[var(--text-muted)]'
                                }`}
                            >
                                {option.count}
                            </em>
                        )}
                    </button>
                );
            })}
        </div>
    );
}
