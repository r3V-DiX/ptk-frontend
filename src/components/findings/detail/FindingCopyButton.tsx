'use client';

import React, { useState } from 'react';
import { Copy, Check } from '@phosphor-icons/react';

export function FindingCopyButton({ text, label = 'Copy' }: { text: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  const handleCopy = async (e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* ignore */
    }
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      title="Copy to clipboard"
      className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-semibold rounded-md text-[var(--text-secondary)] hover:text-[var(--text-primary)] bg-[var(--bg-card)] hover:bg-[var(--bg-hover)] border border-[var(--border-default)] transition-all cursor-pointer shadow-2xs"
    >
      {copied ? <Check size={12} weight="bold" className="text-[var(--status-success)]" /> : <Copy size={12} />}
      <span>{copied ? 'Copied' : label}</span>
    </button>
  );
}

export function FindingSection({
  icon,
  title,
  action,
  accent,
  children,
}: {
  icon: React.ReactNode;
  title: string;
  action?: React.ReactNode;
  accent?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div
      className={`rounded-xl border shadow-2xs overflow-hidden transition-all ${
        accent
          ? 'border-[var(--accent-border)] bg-[var(--bg-card)]'
          : 'border-[var(--border-default)] bg-[var(--bg-card)]'
      }`}
    >
      <div
        className={`flex items-center justify-between gap-2 px-4 py-2.5 border-b ${
          accent
            ? 'border-[var(--accent-border)] bg-[color-mix(in_srgb,var(--accent-primary)_4%,transparent)]'
            : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)]'
        }`}
      >
        <div className="flex items-center gap-2">
          <span className={accent ? 'text-[var(--accent-primary)]' : 'text-[var(--text-muted)]'}>{icon}</span>
          <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">{title}</span>
        </div>
        {action}
      </div>
      <div className="px-4 py-3.5">{children}</div>
    </div>
  );
}
