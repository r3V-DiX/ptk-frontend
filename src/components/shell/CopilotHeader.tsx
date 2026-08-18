'use client';

// ─── CopilotHeader + CopilotAvatar ────────────────────────────────────────────

import { useState } from 'react';
import { Bot, RefreshCw, X, Maximize2, Minimize2, Minus } from 'lucide-react';

// ─── Avatar ───────────────────────────────────────────────────────────────────

interface AvatarProps {
  size?:    number;
  status?:  'live' | 'thinking' | 'error';
}

export function CopilotAvatar({ size = 32, status = 'live' }: AvatarProps) {
  const isThinking = status === 'thinking';
  const dotColor   = status === 'error'    ? 'var(--status-error)'
                   : status === 'thinking' ? 'var(--accent-primary)'
                   : 'var(--status-success)';

  return (
    <div style={{ position: 'relative', width: size, height: size, flexShrink: 0 }}>
      {/* Circle background */}
      <div style={{
        width: size, height: size, borderRadius: '50%',
        background: 'linear-gradient(135deg, color-mix(in srgb, var(--accent-primary) 28%, transparent), color-mix(in srgb, var(--accent-primary) 8%, transparent))',
        border: '1.5px solid var(--accent-border)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}>
        <Bot size={Math.round(size * 0.5)} color="var(--accent-primary)" strokeWidth={1.5} />
      </div>

      {/* Spinner ring while thinking */}
      {isThinking && (
        <span style={{
          position: 'absolute', inset: -3, borderRadius: '50%',
          border: '1.5px solid var(--accent-primary)',
          borderTopColor: 'transparent', borderRightColor: 'transparent',
          animation: 'ptk-spin 1s linear infinite',
        }} />
      )}

      {/* Status dot when idle */}
      {!isThinking && (
        <span style={{
          position: 'absolute', bottom: 0, right: 0,
          width: 8, height: 8, borderRadius: '50%',
          backgroundColor: dotColor,
          border: '1.5px solid var(--bg-card)',
          transition: 'background-color var(--transition-normal)',
        }} />
      )}
    </div>
  );
}

// ─── Header ───────────────────────────────────────────────────────────────────

interface HeaderProps {
  pageLabel:        string;
  isThinking:       boolean;
  isExpanded?:      boolean;
  onToggleExpand?:  () => void;
  onRefresh:        () => void;
  onClose:          () => void;
}

export function CopilotHeader({
  pageLabel,
  isThinking,
  isExpanded = false,
  onToggleExpand,
  onRefresh,
  onClose,
}: HeaderProps) {
  return (
    <div style={{
      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      padding: '0 14px', height: 56,
      borderBottom: '1px solid var(--border-default)',
      backgroundColor: 'var(--bg-card)',
      flexShrink: 0,
      userSelect: 'none',
    }}>
      {/* Left: avatar + identity */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <CopilotAvatar size={32} status={isThinking ? 'thinking' : 'live'} />
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span style={{
              fontSize: 'var(--text-sm)', fontWeight: 'var(--font-semibold)',
              color: 'var(--text-primary)', letterSpacing: '-0.01em',
            }}>
              Security Copilot
            </span>
            <span style={{
              fontSize: 9, fontWeight: 700, color: 'var(--accent-primary)',
              background: 'var(--accent-subtle)', border: '1px solid var(--accent-border)',
              borderRadius: 'var(--radius-pill)', padding: '1px 6px', letterSpacing: '0.05em',
              lineHeight: 1,
            }}>
              AI
            </span>
          </div>
          {/* Sub-line: state-aware */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 5, marginTop: 1 }}>
            <span style={{
              display: 'inline-block', width: 5, height: 5, borderRadius: '50%',
              backgroundColor: isThinking ? 'var(--accent-primary)' : 'var(--status-success)',
              animation: isThinking ? 'ptk-pulse 1.4s ease infinite' : 'none',
            }} />
            <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
              {isThinking ? `Analysing ${pageLabel}…` : `Active · ${pageLabel}`}
            </span>
          </div>
        </div>
      </div>

      {/* Right: window actions */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 2 }}>
        <HdrBtn onClick={onRefresh} disabled={isThinking} title="Reset & refresh analysis" aria-label="Refresh">
          <RefreshCw size={14} strokeWidth={1.75}
            style={{ animation: isThinking ? 'ptk-spin 0.8s linear infinite' : 'none' }} />
        </HdrBtn>
        {onToggleExpand && (
          <HdrBtn
            onClick={onToggleExpand}
            title={isExpanded ? 'Restore compact window' : 'Expand window'}
            aria-label={isExpanded ? 'Restore window' : 'Expand window'}
          >
            {isExpanded ? <Minimize2 size={14} strokeWidth={1.75} /> : <Maximize2 size={14} strokeWidth={1.75} />}
          </HdrBtn>
        )}
        <HdrBtn onClick={onClose} title="Close window" aria-label="Close copilot">
          <X size={15} strokeWidth={1.75} />
        </HdrBtn>
      </div>
    </div>
  );
}

function HdrBtn({ onClick, disabled, title, 'aria-label': ariaLabel, children }: {
  onClick: () => void;
  disabled?: boolean;
  title: string;
  'aria-label': string;
  children: React.ReactNode;
}) {
  const [hov, setHov] = useState(false);
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      title={title}
      aria-label={ariaLabel}
      onMouseEnter={() => setHov(true)}
      onMouseLeave={() => setHov(false)}
      style={{
        width: 28,
        height: 28,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: 6,
        border: 'none',
        background: hov ? 'var(--bg-hover)' : 'transparent',
        color: hov ? 'var(--text-primary)' : 'var(--text-muted)',
        cursor: disabled ? 'not-allowed' : 'pointer',
        transition: 'all 0.12s ease',
        opacity: disabled ? 0.4 : 1,
        flexShrink: 0,
      }}
    >
      {children}
    </button>
  );
}
