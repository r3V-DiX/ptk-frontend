'use client';

import { useEffect, useState, type RefObject } from 'react';
import { Check, Globe, Plus } from '@phosphor-icons/react';
import { useReducedMotion } from '@/hooks/use-reduced-motion';

const EXAMPLES = ['api.example.com', '192.168.1.0/24', 'shop.example.org', '10.0.0.15'];
const ROTATE_MS = 3200;
const DEFAULT_HELP = 'Adding a target only saves it. No scan starts automatically.';

export default function QuickAddBar({
    value,
    onChange,
    onSubmit,
    pending,
    added,
    error,
    inputRef,
    attentionKey,
}: {
    value: string;
    onChange: (v: string) => void;
    onSubmit: () => void;
    pending: boolean;
    /** True right after the add request succeeded. */
    added: boolean;
    error: string;
    inputRef: RefObject<HTMLInputElement | null>;
    /** Changes each time the page asks the bar to draw attention. */
    attentionKey: number;
}) {
    const reduce = useReducedMotion();
    const [example, setExample] = useState(0);
    const typing = value.length > 0;

    useEffect(() => {
        if (typing || reduce) return;
        const id = window.setInterval(() => {
            if (!document.hidden) setExample(i => (i + 1) % EXAMPLES.length);
        }, ROTATE_MS);
        return () => window.clearInterval(id);
    }, [typing, reduce]);

    const help = error || DEFAULT_HELP;

    return (
        <form
            className="relative px-4 sm:px-6 py-4 bg-[var(--bg-elevated)] border-b border-[var(--border-default)]"
            onSubmit={e => { e.preventDefault(); onSubmit(); }}
        >
            {attentionKey > 0 && (
                <span key={attentionKey} aria-hidden="true" className="ptk-attn absolute inset-0 bg-[var(--accent-subtle)] pointer-events-none" />
            )}
            <div className="relative flex items-center gap-2.5">
                <div
                    className="ptk-qin relative flex-1 flex items-center gap-2.5 px-3.5 rounded-xl bg-[var(--bg-card)] border border-[var(--border-default)]"
                    data-state={error ? 'bad' : undefined}
                >
                    <Globe size={18} className="ptk-qin-globe text-[var(--text-muted)] shrink-0" />
                    <input
                        ref={inputRef}
                        id="tgt-quick-add-input"
                        name="quickAddHost"
                        value={value}
                        onChange={e => onChange(e.target.value)}
                        aria-label="Quick-add a target, for example api.example.com or 192.168.1.0/24"
                        aria-invalid={error ? true : undefined}
                        aria-describedby="tgt-quick-add-help"
                        autoComplete="off"
                        spellCheck={false}
                        inputMode="url"
                        className="flex-1 min-w-0 h-10 bg-transparent border-none text-sm font-mono text-[var(--text-primary)] outline-none"
                    />
                    {!typing && (
                        <span aria-hidden="true" className="absolute left-11 top-1/2 -translate-y-1/2 max-w-[calc(100%-110px)] truncate text-sm text-[var(--text-muted)] pointer-events-none select-none">
                            Quick-add: e.g.{' '}
                            <b key={example} className="ptk-ph-in font-mono font-medium text-[var(--text-secondary)]">{EXAMPLES[example]}</b>
                        </span>
                    )}
                    <kbd
                        aria-hidden="true"
                        className="hidden sm:inline-block px-1.5 py-0.5 rounded-md text-[11px] font-mono font-semibold bg-[var(--bg-elevated)] text-[var(--text-muted)] border border-[var(--border-default)] transition-opacity duration-200 [.ptk-qin:focus-within_&]:opacity-0"
                    >
                        N
                    </kbd>
                </div>
                <button
                    type="submit"
                    disabled={pending || !typing}
                    className={`group ptk-sweep ptk-press inline-flex items-center justify-center gap-1.5 h-10 px-4 rounded-xl text-xs font-semibold border transition-[background-color,border-color,color,box-shadow,transform] duration-[160ms] cursor-pointer whitespace-nowrap hover:shadow-[0_12px_24px_-10px_color-mix(in_srgb,var(--accent-primary)_75%,transparent)] disabled:cursor-not-allowed ${
                        added
                            ? 'bg-[var(--status-success)] border-[var(--status-success)] text-[var(--text-inverse)]'
                            : 'bg-[var(--accent-subtle)] border-[var(--accent-border)] text-[var(--accent-primary-text)] hover:bg-[var(--accent-primary)] hover:border-[var(--accent-primary)] hover:text-[var(--text-inverse)] disabled:opacity-40 disabled:hover:bg-[var(--accent-subtle)] disabled:hover:text-[var(--accent-primary-text)] disabled:hover:border-[var(--accent-border)] disabled:hover:shadow-none'
                    }`}
                >
                    {pending ? (
                        <>
                            <span className="size-3 rounded-full border-2 border-transparent border-t-current animate-spin" />
                            <span>Adding…</span>
                        </>
                    ) : added ? (
                        <>
                            <Check size={13} weight="bold" />
                            <span>Added</span>
                        </>
                    ) : (
                        <>
                            <Plus size={13} weight="bold" className="ptk-icon-turn" />
                            <span>Add</span>
                        </>
                    )}
                </button>
            </div>
            <p
                key={help}
                id="tgt-quick-add-help"
                role={error ? 'alert' : undefined}
                className={`ptk-msg-in relative m-0 mt-1.5 min-h-5 text-[12.5px] ${error ? 'font-semibold text-[var(--sev-critical-text)]' : 'text-[var(--text-muted)]'}`}
            >
                {help}
            </p>
        </form>
    );
}
