'use client';

// ─── Copilot Message Components ───────────────────────────────────────────────
// AIMessage   — streaming AI text with inline InsightCards + SuggestedActions
// UserMessage — right-aligned user bubble
// InsightCard — severity-barred attention item with action link
// SuggestedActions — end-of-message action chips

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { ArrowRight, Check, Copy, ExternalLink, Zap } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { CopilotAvatar } from './CopilotHeader';
import type { Message, SuggestedAction, BriefingData, CopilotAction } from './copilot-types';
import { sevColor, sevBg, sevBorder, sevDot } from './copilot-types';

// ─── User bubble ──────────────────────────────────────────────────────────────

export function UserMessage({ text }: { text: string }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'flex-end', animation: 'ptk-slide-up 0.18s ease' }}>
      <div style={{
        maxWidth: '80%', padding: '9px 13px',
        background: 'var(--accent-subtle)', border: '1px solid var(--accent-border)',
        borderRadius: 'var(--radius-lg)', borderBottomRightRadius: 'var(--radius-xs)',
        fontSize: 'var(--text-sm)', color: 'var(--text-primary)',
        lineHeight: 'var(--leading-normal)',
      }}>
        {text}
      </div>
    </div>
  );
}

// ─── Streaming text hook ──────────────────────────────────────────────────────

function useStreamText(full: string, streaming: boolean, onDone?: () => void) {
  const [shown, setShown] = useState(streaming ? '' : full);
  const doneRef = useRef(false);

  useEffect(() => {
    if (!streaming) { setShown(full); return; }
    setShown('');
    doneRef.current = false;
    let i = 0;
    const tick = () => {
      i += Math.ceil(full.length / 300) || 1;
      if (i >= full.length) {
        setShown(full);
        if (!doneRef.current) { doneRef.current = true; onDone?.(); }
        return;
      }
      setShown(full.slice(0, i));
      timer = window.setTimeout(tick, 12);
    };
    let timer = window.setTimeout(tick, 60);
    return () => window.clearTimeout(timer);
  }, [full, streaming, onDone]);

  const isDone = shown === full;
  return { shown, isDone };
}

// ─── Code Block with Copy ─────────────────────────────────────────────────────

function CodeBlock({ code, language }: { code: string; language?: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div style={{
      margin: '8px 0',
      borderRadius: 'var(--radius-md)',
      background: 'var(--bg-card, #0f172a)',
      border: '1px solid var(--border-default)',
      overflow: 'hidden',
      fontSize: 11,
      fontFamily: 'var(--font-mono)',
    }}>
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '4px 10px',
        background: 'var(--bg-elevated, #1e293b)',
        borderBottom: '1px solid var(--border-subtle)',
      }}>
        <span style={{ fontSize: 10, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
          {language || 'code'}
        </span>
        <button
          type="button"
          onClick={handleCopy}
          style={{
            background: 'transparent',
            border: 'none',
            color: copied ? 'var(--status-success)' : 'var(--text-muted)',
            cursor: 'pointer',
            display: 'inline-flex',
            alignItems: 'center',
            gap: 4,
            fontSize: 10,
            padding: '2px 6px',
            borderRadius: 3,
          }}
        >
          {copied ? <Check size={11} /> : <Copy size={11} />}
          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>
      <pre style={{
        margin: 0,
        padding: '8px 12px',
        overflowX: 'auto',
        color: 'var(--text-primary, #e2e8f0)',
        lineHeight: 1.45,
      }}>
        <code>{code}</code>
      </pre>
    </div>
  );
}

// ─── Action Execution Card ────────────────────────────────────────────────────

function ActionExecutionCard({ action, onClose }: { action: CopilotAction; onClose: () => void }) {
  const isScan = action.action === 'scan_started' || Boolean(action.scan_id);
  if (!isScan && !action.url) return null;

  return (
    <div style={{
      background: 'var(--bg-elevated)',
      border: '1px solid var(--border-default)',
      borderRadius: 'var(--radius-md)',
      padding: '10px 12px',
      display: 'flex',
      flexDirection: 'column',
      gap: 8,
      animation: 'ptk-slide-up 0.2s ease',
    }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--status-success)', display: 'flex', alignItems: 'center', gap: 6 }}>
          <span style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--status-success)', animation: 'ptk-pulse 1.5s infinite' }} />
          Scan Enqueued & Running
        </span>
        {action.target && (
          <span style={{ fontSize: 10, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
            {action.target}
          </span>
        )}
      </div>
      {action.url && (
        <Link
          href={action.url}
          onClick={onClose}
          style={{
            background: 'var(--accent-primary)',
            color: '#ffffff',
            padding: '6px 12px',
            borderRadius: 'var(--radius-sm)',
            fontSize: 11,
            fontWeight: 600,
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 6,
            textDecoration: 'none',
            transition: 'opacity 0.15s ease',
          }}
        >
          <Zap size={12} />
          View Live Scan Pipeline &rarr;
        </Link>
      )}
    </div>
  );
}

// ─── Formatted Message Content ────────────────────────────────────────────────

function FormattedContent({ text }: { text: string }) {
  return (
    <div style={{
      fontSize: 'var(--text-sm)',
      color: 'var(--text-primary)',
      lineHeight: 'var(--leading-relaxed)',
    }}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          h1: ({ ...props }) => (
            <h1 style={{ fontSize: 15, fontWeight: 700, margin: '8px 0 4px', color: 'var(--text-primary)' }} {...props} />
          ),
          h2: ({ ...props }) => (
            <h2 style={{ fontSize: 14, fontWeight: 700, margin: '6px 0 3px', color: 'var(--text-primary)' }} {...props} />
          ),
          h3: ({ ...props }) => (
            <h3 style={{ fontSize: 13, fontWeight: 600, margin: '4px 0 2px', color: 'var(--text-primary)' }} {...props} />
          ),
          p: ({ ...props }) => (
            <p style={{ margin: '0 0 6px 0', lineHeight: 1.6 }} {...props} />
          ),
          ul: ({ ...props }) => (
            <ul style={{ margin: '4px 0 6px 0', paddingLeft: 18, display: 'flex', flexDirection: 'column', gap: 3 }} {...props} />
          ),
          ol: ({ ...props }) => (
            <ol style={{ margin: '4px 0 6px 0', paddingLeft: 18, display: 'flex', flexDirection: 'column', gap: 3 }} {...props} />
          ),
          li: ({ ...props }) => (
            <li style={{ margin: 0, lineHeight: 1.55 }} {...props} />
          ),
          strong: ({ ...props }) => (
            <strong style={{ fontWeight: 600, color: 'var(--text-primary)' }} {...props} />
          ),
          a: ({ ...props }) => (
            <a style={{ color: 'var(--accent-primary)', textDecoration: 'underline' }} target="_blank" rel="noopener noreferrer" {...props} />
          ),
          code({ className, children, ...props }: any) {
            const match = /language-(\w+)/.exec(className || '');
            const codeString = String(children).replace(/\n$/, '');
            const isMultiLine = codeString.includes('\n');
            if (match || isMultiLine) {
              return <CodeBlock code={codeString} language={match ? match[1] : undefined} />;
            }
            return (
              <code style={{
                background: 'var(--bg-elevated, rgba(255,255,255,0.06))',
                padding: '2px 5px',
                borderRadius: 'var(--radius-xs, 4px)',
                fontSize: '0.88em',
                fontFamily: 'var(--font-mono)',
                color: 'var(--accent-primary, #60a5fa)',
                border: '1px solid var(--border-subtle, rgba(255,255,255,0.08))',
              }} {...props}>
                {children}
              </code>
            );
          },
        }}
      >
        {text}
      </ReactMarkdown>
    </div>
  );
}

// ─── AI Message ───────────────────────────────────────────────────────────────

interface AIMessageProps {
  message:   Message;
  onClose:   () => void;               // close drawer when navigating
  onAction:  (prompt: string) => void; // send a follow-up chat question
  onStreamDone?: () => void;           // scroll trigger when streaming ends
}

export function AIMessage({ message, onClose, onAction, onStreamDone }: AIMessageProps) {
  const { shown, isDone } = useStreamText(
    message.text,
    message.streaming ?? false,
    onStreamDone,
  );

  return (
    <div style={{
      display: 'flex', gap: 10, alignItems: 'flex-start',
      animation: 'ptk-slide-up 0.22s ease',
    }}>
      <CopilotAvatar size={28} status="live" />

      <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 12, paddingTop: 3 }}>

        {/* Narrative text with code blocks and streaming cursor */}
        <div>
          <FormattedContent text={shown} />
          {!isDone && (
            <span style={{
              display: 'inline-block', width: 2, height: 14,
              background: 'var(--accent-primary)', marginLeft: 2,
              verticalAlign: 'text-bottom',
              animation: 'ptk-pulse 0.8s ease infinite',
            }} />
          )}
        </div>

        {/* Action Card — triggered tool/scan outcome */}
        {message.action && (
          <ActionExecutionCard action={message.action} onClose={onClose} />
        )}

        {/* InsightCards — only show once streaming is done */}
        {isDone && message.briefing && message.briefing.needs_attention?.length > 0 && (
          <AttentionList briefing={message.briefing} onClose={onClose} />
        )}

        {/* Suggested actions — only show once streaming is done */}
        {isDone && message.actions && message.actions.length > 0 && (
          <SuggestedActions actions={message.actions} onClose={onClose} onAction={onAction} />
        )}
      </div>
    </div>
  );
}

// ─── Attention list ───────────────────────────────────────────────────────────

function AttentionList({ briefing, onClose }: { briefing: BriefingData; onClose: () => void }) {
  const items = briefing.needs_attention.slice(0, 4);
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
      <p style={{
        margin: '0 0 2px',
        fontSize: 'var(--text-xs)', fontWeight: 'var(--font-medium)',
        color: 'var(--text-secondary)', textTransform: 'uppercase',
        letterSpacing: '0.06em',
      }}>
        Requires attention
      </p>
      {items.map((item, i) => (
        <InsightCard key={i} description={item} onClose={onClose} />
      ))}
      {briefing.needs_attention.length > 4 && (
        <Link
          href="/dashboard/findings"
          onClick={onClose}
          style={{
            display: 'inline-flex', alignItems: 'center', gap: 5,
            fontSize: 'var(--text-xs)', color: 'var(--accent-primary)',
            textDecoration: 'none', padding: '4px 0',
            transition: 'opacity var(--transition-fast)',
          }}
        >
          <ArrowRight size={11} strokeWidth={2} />
          View all {briefing.needs_attention.length} items in Findings
        </Link>
      )}
    </div>
  );
}

// ─── InsightCard ──────────────────────────────────────────────────────────────
// Each card: full prose description with severity inferred from keywords

interface InsightCardProps {
  description: string;
  onClose:     () => void;
}

function inferSeverity(text: string): string {
  const t = text.toLowerCase();
  if (t.includes('critical')) return 'critical';
  if (t.includes('high')) return 'high';
  if (t.includes('medium')) return 'medium';
  if (t.includes('low')) return 'low';
  return 'info';
}

function inferTarget(text: string): string {
  // Try to extract a target-like prefix before the first colon or " - "
  const match = text.match(/^([^:]+):/) || text.match(/^([^–—]+)\s*[–—]/);
  if (match) return match[1].trim();
  // Fallback: first few words
  const words = text.split(/\s+/).slice(0, 4).join(' ');
  return words.length > 30 ? words.slice(0, 27) + '…' : words;
}

export function InsightCard({ description, onClose }: InsightCardProps) {
  const [hov, setHov] = useState(false);
  const severity = inferSeverity(description);
  const target = inferTarget(description);
  const dest = `/dashboard/findings?q=${encodeURIComponent(target)}`;

  return (
    <Link
      href={dest}
      onClick={onClose}
      onMouseEnter={() => setHov(true)}
      onMouseLeave={() => setHov(false)}
      style={{
        display: 'flex', gap: 0, textDecoration: 'none',
        borderRadius: 'var(--radius-md)', overflow: 'hidden',
        background: hov ? 'var(--bg-hover)' : 'var(--bg-elevated)',
        border: `1px solid ${hov ? 'var(--accent-border)' : 'var(--border-default)'}`,
        transition: 'all var(--transition-fast)',
      }}
    >
      {/* Severity left bar */}
      <div style={{
        width: 3, flexShrink: 0,
        background: sevDot(severity),
      }} />

      {/* Content */}
      <div style={{ flex: 1, padding: '8px 10px', minWidth: 0 }}>
        <div style={{
          display: 'flex', alignItems: 'center',
          justifyContent: 'space-between', gap: 8, marginBottom: 3,
        }}>
          <span style={{
            fontSize: 12, fontWeight: 'var(--font-semibold)',
            color: 'var(--text-primary)',
            fontFamily: 'var(--font-mono)',
            overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
            flex: 1,
          }}>
            {target}
          </span>
          <div style={{ display: 'flex', alignItems: 'center', gap: 5, flexShrink: 0 }}>
            <span style={{
              fontSize: 9, fontWeight: 700,
              color: sevColor(severity),
              background: sevBg(severity),
              border: `1px solid ${sevBorder(severity)}`,
              borderRadius: 'var(--radius-xs)',
              padding: '1px 5px', letterSpacing: '0.06em', textTransform: 'uppercase',
              lineHeight: 1.6,
            }}>
              {severity}
            </span>
            <ExternalLink
              size={9} color="var(--text-muted)"
              style={{ opacity: hov ? 1 : 0, transition: 'opacity var(--transition-fast)' }}
            />
          </div>
        </div>
        <p style={{
          margin: 0, fontSize: 11, color: 'var(--text-muted)', lineHeight: 1.55,
        }}>
          {description}
        </p>
      </div>
    </Link>
  );
}

// ─── SuggestedActions ─────────────────────────────────────────────────────────
// Appears at the end of each AI message. Navigation actions use Link.
// Prompt actions call onAction which fires a follow-up chat question.

interface SuggestedActionsProps {
  actions:  SuggestedAction[];
  onClose:  () => void;
  onAction: (prompt: string) => void;
}

export function SuggestedActions({ actions, onClose, onAction }: SuggestedActionsProps) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 3, animation: 'ptk-fade-in 0.3s ease' }}>
      <p style={{
        margin: '0 0 4px',
        fontSize: 'var(--text-xs)', fontWeight: 'var(--font-medium)',
        color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em',
      }}>
        Continue investigating
      </p>
      {actions.map((a, i) => (
        a.href
          ? <NavAction   key={i} action={a} onClose={onClose} />
          : <PromptAction key={i} action={a} onAction={onAction} />
      ))}
    </div>
  );
}

function NavAction({ action, onClose }: { action: SuggestedAction; onClose: () => void }) {
  const [hov, setHov] = useState(false);
  return (
    <Link
      href={action.href!}
      onClick={onClose}
      onMouseEnter={() => setHov(true)}
      onMouseLeave={() => setHov(false)}
      style={{
        display: 'flex', alignItems: 'center', gap: 8,
        padding: '8px 11px', borderRadius: 'var(--radius-md)',
        background: hov ? 'var(--accent-subtle)' : 'var(--bg-elevated)',
        border: `1px solid ${hov ? 'var(--accent-border)' : 'var(--border-default)'}`,
        color: hov ? 'var(--accent-primary)' : 'var(--text-secondary)',
        fontSize: 'var(--text-xs)', fontWeight: 'var(--font-normal)',
        textDecoration: 'none', transition: 'all var(--transition-fast)',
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
      onClick={() => onAction(action.prompt!)}
      onMouseEnter={() => setHov(true)}
      onMouseLeave={() => setHov(false)}
      style={{
        display: 'flex', alignItems: 'center', gap: 8,
        padding: '8px 11px', borderRadius: 'var(--radius-md)', width: '100%',
        background: hov ? 'var(--accent-subtle)' : 'var(--bg-elevated)',
        border: `1px solid ${hov ? 'var(--accent-border)' : 'var(--border-default)'}`,
        color: hov ? 'var(--accent-primary)' : 'var(--text-secondary)',
        fontSize: 'var(--text-xs)', fontWeight: 'var(--font-normal)',
        cursor: 'pointer', textAlign: 'left', fontFamily: 'var(--font-sans)',
        transition: 'all var(--transition-fast)',
      }}
    >
      <Zap size={11} strokeWidth={2} style={{ flexShrink: 0, opacity: hov ? 1 : 0.45 }} />
      {action.label}
    </button>
  );
}
