'use client';

import React from 'react';
import { Play, X } from '@phosphor-icons/react';
import type { ToolEntry } from '@/app/dashboard/tools/tools-components';

export function ToolsQuickRunModal({
  tool,
  targetInput,
  setTargetInput,
  launching,
  onClose,
  onExecute,
}: {
  tool: ToolEntry | null;
  targetInput: string;
  setTargetInput: (v: string) => void;
  launching: boolean;
  onClose: () => void;
  onExecute: () => void;
}) {
  if (!tool) return null;

  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 100,
        backgroundColor: 'rgba(0,0,0,0.6)',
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
          backgroundColor: 'var(--bg-card)',
          border: '1px solid var(--border-strong)',
          borderRadius: 'var(--radius-lg)',
          maxWidth: 440,
          width: '100%',
          overflow: 'hidden',
          boxShadow: 'var(--shadow-modal)',
        }}
      >
        <div
          style={{
            padding: '16px 20px',
            borderBottom: '1px solid var(--border-default)',
            background: 'var(--bg-elevated)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Play size={14} weight="fill" color="var(--accent-primary)" />
            <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-primary)' }}>
              Launch {tool.label} Scan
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

        <div style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div>
            <label
              style={{
                display: 'block',
                fontSize: 11,
                fontWeight: 600,
                textTransform: 'uppercase',
                letterSpacing: '0.06em',
                color: 'var(--text-muted)',
                marginBottom: 6,
              }}
            >
              Target Host / Domain / IP
            </label>
            <input
              type="text"
              autoFocus
              value={targetInput}
              onChange={(e) => setTargetInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && targetInput.trim()) onExecute();
              }}
              placeholder="e.g. example.com or 192.168.1.1"
              style={{
                width: '100%',
                height: 40,
                padding: '0 14px',
                fontSize: 13,
                fontFamily: 'var(--font-mono)',
                color: 'var(--text-primary)',
                backgroundColor: 'var(--bg-elevated)',
                border: '1px solid var(--border-default)',
                borderRadius: 'var(--radius-sm)',
                outline: 'none',
              }}
            />
          </div>

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 8 }}>
            <button
              type="button"
              onClick={onClose}
              style={{
                padding: '7px 14px',
                fontSize: 12,
                borderRadius: 'var(--radius-sm)',
                border: '1px solid var(--border-default)',
                background: 'transparent',
                color: 'var(--text-secondary)',
                cursor: 'pointer',
              }}
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={launching || !targetInput.trim()}
              onClick={onExecute}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '7px 18px',
                fontSize: 12,
                fontWeight: 600,
                borderRadius: 'var(--radius-sm)',
                border: 'none',
                backgroundColor: 'var(--accent-primary)',
                color: 'var(--text-inverse)',
                cursor: launching || !targetInput.trim() ? 'not-allowed' : 'pointer',
                opacity: launching || !targetInput.trim() ? 0.6 : 1,
              }}
            >
              <Play size={12} weight="fill" />
              {launching ? 'Launching…' : 'Start Scan'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
