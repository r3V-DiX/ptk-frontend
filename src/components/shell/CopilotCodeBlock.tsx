'use client';

import React, { useState } from 'react';
import { Copy, Check } from '@phosphor-icons/react';

export function CodeBlock({ code, language }: { code: string; language?: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* ignore */
    }
  };

  return (
    <div
      style={{
        margin: '10px 0',
        borderRadius: 10,
        background: 'var(--bg-base)',
        border: '1px solid var(--border-default)',
        overflow: 'hidden',
        fontSize: '12px',
        fontFamily: 'var(--font-mono)',
        boxShadow: '0 2px 8px -2px rgba(0, 0, 0, 0.15)',
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '6px 12px',
          background: 'var(--bg-elevated)',
          borderBottom: '1px solid var(--border-subtle)',
        }}
      >
        <span style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em', fontWeight: 600 }}>
          {language || 'code'}
        </span>
        <button
          type="button"
          onClick={handleCopy}
          style={{
            background: 'transparent',
            border: '1px solid var(--border-subtle)',
            color: copied ? 'var(--status-success)' : 'var(--text-secondary)',
            cursor: 'pointer',
            display: 'inline-flex',
            alignItems: 'center',
            gap: 4,
            fontSize: '11px',
            padding: '3px 8px',
            borderRadius: 5,
            fontWeight: 500,
            transition: 'all 0.15s ease',
          }}
        >
          {copied ? <Check size={12} weight="bold" /> : <Copy size={12} />}
          <span>{copied ? 'Copied' : 'Copy'}</span>
        </button>
      </div>
      <pre
        style={{
          margin: 0,
          padding: '10px 14px',
          overflowX: 'auto',
          color: 'var(--text-primary)',
          lineHeight: '1.55',
          fontSize: '12px',
          fontFamily: 'var(--font-mono)',
        }}
      >
        <code>{code}</code>
      </pre>
    </div>
  );
}

