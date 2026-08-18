'use client';

// ─── CopilotInput ─────────────────────────────────────────────────────────────

import React, { useState, useRef, useEffect } from 'react';
import { ArrowUp, Sparkles, CornerDownLeft } from 'lucide-react';

interface InputProps {
  value:        string;
  onChange:     (v: string) => void;
  onSend:       () => void;
  disabled?:    boolean;
  placeholder?: string;
}

export function CopilotInput({
  value,
  onChange,
  onSend,
  disabled = false,
  placeholder,
}: InputProps) {
  const [focused, setFocused] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const canSend = value.trim().length > 0 && !disabled;

  // Auto-resize textarea to fit content (1 to 5 lines)
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    const newHeight = Math.min(Math.max(el.scrollHeight, 24), 120);
    el.style.height = `${newHeight}px`;
  }, [value]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (canSend) {
        onSend();
      }
    }
  };

  return (
    <div style={{
      borderTop: '1px solid var(--border-subtle)',
      padding: '12px 14px 10px',
      flexShrink: 0,
      backgroundColor: 'var(--bg-card)',
    }}>
      {/* Unified Input Card */}
      <div
        onClick={() => textareaRef.current?.focus()}
        style={{
          display: 'flex',
          flexDirection: 'column',
          borderRadius: 14,
          background: 'var(--bg-elevated)',
          border: `1px solid ${focused ? 'var(--accent-primary)' : 'var(--border-default)'}`,
          boxShadow: focused
            ? '0 0 0 3px var(--accent-subtle), 0 4px 16px -2px rgba(0, 0, 0, 0.2)'
            : '0 2px 8px -1px rgba(0, 0, 0, 0.1)',
          transition: 'all 0.18s cubic-bezier(0.16, 1, 0.3, 1)',
          padding: '10px 12px 8px',
          cursor: 'text',
        }}
      >
        {/* Textarea */}
        <textarea
          id="copilot-query-input"
          name="copilotQuery"
          ref={textareaRef}
          value={value}
          onChange={e => onChange(e.target.value)}
          onKeyDown={handleKeyDown}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          placeholder={placeholder ?? 'Ask Copilot about findings, targets, or remediation…'}
          aria-label={placeholder ?? 'Ask Copilot about security posture'}
          disabled={disabled}
          rows={1}
          className="sh-copilot-input-area"
          style={{
            width: '100%',
            border: 'none',
            outline: 'none',
            boxShadow: 'none',
            background: 'transparent',
            fontSize: '13px',
            lineHeight: '1.45',
            color: 'var(--text-primary)',
            fontFamily: 'var(--font-sans)',
            caretColor: 'var(--accent-primary)',
            resize: 'none',
            maxHeight: 120,
            overflowY: 'auto',
            padding: 0,
            margin: 0,
          }}
        />

        {/* Bottom Toolbar & Send Action */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginTop: 6,
          paddingTop: 4,
        }}>
          {/* Left: AI Context Pill */}
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: 4,
            fontSize: '10px',
            fontWeight: 600,
            color: 'var(--text-muted)',
            userSelect: 'none',
          }}>
            <Sparkles size={11} color="var(--accent-primary)" />
            <span>Context-Aware</span>
          </div>

          {/* Right: Keyboard Hint & Send Button */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            {focused && (
              <span style={{
                fontSize: '10px',
                color: 'var(--text-muted)',
                display: 'flex',
                alignItems: 'center',
                gap: 2,
                opacity: 0.75,
              }}>
                <CornerDownLeft size={10} /> Enter to send
              </span>
            )}

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                if (canSend) onSend();
              }}
              disabled={!canSend}
              aria-label="Send message"
              style={{
                width: 28,
                height: 28,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                borderRadius: 8,
                border: 'none',
                background: canSend ? 'var(--accent-primary)' : 'var(--border-default)',
                color: canSend ? '#ffffff' : 'var(--text-muted)',
                cursor: canSend ? 'pointer' : 'default',
                transition: 'all 0.15s ease',
                transform: canSend && focused ? 'scale(1.05)' : 'scale(1)',
                boxShadow: canSend ? '0 2px 8px -1px var(--accent-subtle)' : 'none',
              }}
            >
              <ArrowUp size={14} strokeWidth={2.5} />
            </button>
          </div>
        </div>
      </div>

      {/* Footer Branding */}
      <div style={{
        marginTop: 6,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 4,
        fontSize: '10px',
        color: 'var(--text-muted)',
        opacity: 0.8,
        letterSpacing: '0.01em',
      }}>
        <span>Powered by Claude 3.5 Sonnet</span>
        <span>•</span>
        <span>Pentoolkit Security Copilot</span>
      </div>
    </div>
  );
}
