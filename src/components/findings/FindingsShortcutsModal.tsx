'use client';

import React from 'react';
import { Keyboard, X } from '@phosphor-icons/react';

const SHORTCUTS = [
  { key: 'J / ↓', desc: 'Navigate to next finding' },
  { key: 'K / ↑', desc: 'Navigate to previous finding' },
  { key: 'Enter / Space', desc: 'Toggle investigation workspace' },
  { key: 'X', desc: 'Toggle selection checkbox on focused row' },
  { key: 'F', desc: 'Mark finding as Fixed' },
  { key: 'O', desc: 'Mark finding as Open' },
  { key: 'A', desc: 'Mark finding as Accepted Risk' },
  { key: 'P', desc: 'Mark finding as False Positive' },
  { key: '/', desc: 'Focus global search input' },
  { key: 'Esc', desc: 'Close investigation / Clear selection' },
  { key: '?', desc: 'Toggle this cheat sheet' },
];

export default function FindingsShortcutsModal({
  onClose,
}: {
  onClose: () => void;
}) {
  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 100,
        background: 'rgba(0,0,0,0.6)',
        backdropFilter: 'blur(4px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 20,
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          background: 'var(--bg-card)',
          border: '1px solid var(--border-strong)',
          borderRadius: 'var(--radius-lg)',
          maxWidth: 480,
          width: '100%',
          overflow: 'hidden',
          boxShadow: 'var(--shadow-modal, 0 16px 40px rgba(0,0,0,0.4))',
        }}
      >
        <div
          style={{
            padding: '14px 20px',
            borderBottom: '1px solid var(--border-subtle)',
            background: 'var(--bg-elevated)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Keyboard size={16} color="var(--accent-primary)" />
            <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-primary)' }}>
              SOC Triage Keyboard Shortcuts
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: 2 }}
          >
            <X size={14} />
          </button>
        </div>

        <div style={{ padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: 10 }}>
          {SHORTCUTS.map((s) => (
            <div
              key={s.key}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '6px 0',
                borderBottom: '1px solid var(--border-subtle)',
              }}
            >
              <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{s.desc}</span>
              <span
                style={{
                  fontFamily: 'var(--font-mono)',
                  fontSize: 11,
                  fontWeight: 700,
                  background: 'var(--bg-elevated)',
                  border: '1px solid var(--border-default)',
                  padding: '2px 8px',
                  borderRadius: 'var(--radius-sm)',
                  color: 'var(--accent-primary)',
                }}
              >
                {s.key}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
