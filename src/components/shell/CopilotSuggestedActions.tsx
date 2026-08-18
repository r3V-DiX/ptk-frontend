'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Lightning } from '@phosphor-icons/react';
import type { SuggestedAction } from './copilot-types';

function NavAction({ action, onClose }: { action: SuggestedAction; onClose: () => void }) {
  const [hov, setHov] = useState(false);
  return (
    <Link
      href={action.href!}
      onClick={onClose}
      onMouseEnter={() => setHov(true)}
      onMouseLeave={() => setHov(false)}
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 8,
        padding: '8px 11px',
        borderRadius: 'var(--radius-md)',
        background: hov ? 'var(--accent-subtle)' : 'var(--bg-elevated)',
        border: `1px solid ${hov ? 'var(--accent-border)' : 'var(--border-default)'}`,
        color: hov ? 'var(--accent-primary)' : 'var(--text-secondary)',
        fontSize: 'var(--text-xs)',
        fontWeight: 'var(--font-normal)',
        textDecoration: 'none',
        transition: 'all var(--transition-fast)',
      }}
    >
      <ArrowRight size={11} strokeWidth={2} style={{ flexShrink: 0, opacity: hov ? 1 : 0.45 }} />
      {action.label}
    </Link>
  );
}

function PromptAction({ action, onAction }: { action: SuggestedAction; onAction: (p: string) => void }) {
  const [hov, setHov] = useState(false);
  return (
    <button
      type="button"
      onClick={() => onAction(action.prompt!)}
      onMouseEnter={() => setHov(true)}
      onMouseLeave={() => setHov(false)}
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 8,
        padding: '8px 11px',
        borderRadius: 'var(--radius-md)',
        width: '100%',
        background: hov ? 'var(--accent-subtle)' : 'var(--bg-elevated)',
        border: `1px solid ${hov ? 'var(--accent-border)' : 'var(--border-default)'}`,
        color: hov ? 'var(--accent-primary)' : 'var(--text-secondary)',
        fontSize: 'var(--text-xs)',
        fontWeight: 'var(--font-normal)',
        cursor: 'pointer',
        textAlign: 'left',
        fontFamily: 'var(--font-sans)',
        transition: 'all var(--transition-fast)',
      }}
    >
      <Lightning size={11} weight="fill" style={{ flexShrink: 0, opacity: hov ? 1 : 0.45, color: 'var(--accent-primary)' }} />
      {action.label}
    </button>
  );
}

export function SuggestedActions({
  actions,
  onClose,
  onAction,
}: {
  actions: SuggestedAction[];
  onClose: () => void;
  onAction: (prompt: string) => void;
}) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 3, animation: 'ptk-fade-in 0.3s ease' }}>
      <p
        style={{
          margin: '0 0 4px',
          fontSize: 'var(--text-xs)',
          fontWeight: 'var(--font-medium)',
          color: 'var(--text-muted)',
          textTransform: 'uppercase',
          letterSpacing: '0.06em',
        }}
      >
        Continue investigating
      </p>
      {actions.map((a, i) =>
        a.href ? (
          <NavAction key={i} action={a} onClose={onClose} />
        ) : (
          <PromptAction key={i} action={a} onAction={onAction} />
        )
      )}
    </div>
  );
}
