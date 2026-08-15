'use client';

// ─── CopilotInput ─────────────────────────────────────────────────────────────

import { useState, useRef } from 'react';
import { Send } from 'lucide-react';

interface InputProps {
  value:        string;
  onChange:     (v: string) => void;
  onSend:       () => void;
  disabled?:    boolean;
  placeholder?: string;
}

export function CopilotInput({ value, onChange, onSend, disabled = false, placeholder }: InputProps) {
  const [focused, setFocused] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const canSend = value.trim().length > 0 && !disabled;

  return (
    <div style={{
      borderTop: '1px solid var(--border-default)',
      padding: '10px 16px 12px',
      flexShrink: 0,
      backgroundColor: 'var(--bg-card)',
    }}>
      <div style={{
        display: 'flex', alignItems: 'center', gap: 8,
        padding: '9px 12px',
        borderRadius: 'var(--radius-lg)',
        background: 'var(--bg-elevated)',
        border: `1.5px solid ${focused ? 'var(--border-focus)' : 'var(--border-default)'}`,
        boxShadow: focused ? '0 0 0 3px var(--accent-subtle)' : 'none',
        transition: 'border-color var(--transition-fast), box-shadow var(--transition-fast)',
      }}>
        <input
          id="copilot-query-input"
          name="copilotQuery"
          ref={inputRef}
          value={value}
          onChange={e => onChange(e.target.value)}
          onKeyDown={e => {
            if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); if (canSend) onSend(); }
          }}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          placeholder={placeholder ?? 'Ask about your security posture…'}
          aria-label={placeholder ?? 'Ask about your security posture'}
          disabled={disabled}
          style={{
            flex: 1, border: 'none', outline: 'none', background: 'transparent',
            fontSize: 'var(--text-sm)', color: 'var(--text-primary)',
            fontFamily: 'var(--font-sans)', caretColor: 'var(--accent-primary)',
          }}
        />
        <button
          onClick={() => { if (canSend) onSend(); }}
          disabled={!canSend}
          aria-label="Send"
          style={{
            width: 28, height: 28, display: 'flex', alignItems: 'center', justifyContent: 'center',
            borderRadius: 'var(--radius-sm)', flexShrink: 0,
            background: canSend ? 'var(--accent-primary)' : 'transparent',
            border: `1px solid ${canSend ? 'var(--accent-primary)' : 'var(--border-default)'}`,
            cursor: canSend ? 'pointer' : 'default',
            transition: 'all var(--transition-fast)',
          }}
        >
          <Send size={11} color={canSend ? 'var(--text-inverse)' : 'var(--text-muted)'} strokeWidth={2} />
        </button>
      </div>

      <p style={{
        margin: '5px 0 0', fontSize: 9, color: 'var(--text-muted)',
        textAlign: 'center', letterSpacing: '0.02em',
      }}>
        Powered by Claude Sonnet · Context-aware security analysis
      </p>
    </div>
  );
}
