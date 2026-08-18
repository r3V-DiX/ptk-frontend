'use client';

import React, { useState, useEffect, useRef, useMemo } from 'react';
import Link from 'next/link';
import {
  Pulse,
  Crosshair,
  Stack as Layers,
} from '@phosphor-icons/react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { CopilotAvatar } from './CopilotHeader';
import type { Message } from './copilot-types';
import { parseEntitiesFromText } from './CopilotEntityParser';
import { CodeBlock } from './CopilotCodeBlock';
import { AutoNavigationCards, ActionExecutionCard } from './CopilotAutoActions';
import { AttentionList } from './CopilotInsightCard';
import { SuggestedActions } from './CopilotSuggestedActions';

export function UserMessage({ text }: { text: string }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'flex-end', animation: 'ptk-slide-up 0.18s ease' }}>
      <div
        style={{
          maxWidth: '82%',
          padding: '9px 13px',
          background: 'var(--accent-subtle)',
          border: '1px solid var(--accent-border)',
          borderRadius: 'var(--radius-lg)',
          borderBottomRightRadius: 'var(--radius-xs)',
          fontSize: 'var(--text-sm)',
          color: 'var(--text-primary)',
          lineHeight: 'var(--leading-normal)',
          fontWeight: 500,
        }}
      >
        {text}
      </div>
    </div>
  );
}

function useStreamText(full: string, streaming: boolean, onDone?: () => void) {
  const [shown, setShown] = useState(streaming ? '' : full);
  const doneRef = useRef(false);

  useEffect(() => {
    if (!streaming) {
      setShown(full);
      return;
    }
    setShown('');
    doneRef.current = false;
    let i = 0;
    const tick = () => {
      i += Math.ceil(full.length / 300) || 1;
      if (i >= full.length) {
        setShown(full);
        if (!doneRef.current) {
          doneRef.current = true;
          onDone?.();
        }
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

function FormattedContent({ text, onClose }: { text: string; onClose: () => void }) {
  return (
    <div
      style={{
        fontSize: 'var(--text-sm)',
        color: 'var(--text-primary)',
        lineHeight: 'var(--leading-relaxed)',
      }}
    >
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
          p: ({ children, ...props }) => (
            <p style={{ margin: '0 0 6px 0', lineHeight: 1.6 }} {...props}>
              {children}
            </p>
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

            if (typeof children === 'string' && /^bulk_[a-zA-Z0-9_]+$/.test(children.trim())) {
              const bid = children.trim();
              return (
                <Link
                  href={`/dashboard/bulk-scans/${bid}`}
                  onClick={onClose}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 3,
                    background: 'var(--accent-subtle)',
                    border: '1px solid var(--accent-border)',
                    padding: '1px 6px',
                    borderRadius: 'var(--radius-xs)',
                    fontSize: '0.88em',
                    fontFamily: 'var(--font-mono)',
                    color: 'var(--accent-primary)',
                    textDecoration: 'none',
                    fontWeight: 600,
                  }}
                  title="Click to view Bulk Scan"
                >
                  <Layers size={10} />
                  {bid}
                </Link>
              );
            }

            if (typeof children === 'string' && /^scan_[a-zA-Z0-9_]+$/.test(children.trim())) {
              const sid = children.trim();
              return (
                <Link
                  href={`/dashboard/scans/${sid}`}
                  onClick={onClose}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 3,
                    background: 'var(--accent-subtle)',
                    border: '1px solid var(--accent-border)',
                    padding: '1px 6px',
                    borderRadius: 'var(--radius-xs)',
                    fontSize: '0.88em',
                    fontFamily: 'var(--font-mono)',
                    color: 'var(--accent-primary)',
                    textDecoration: 'none',
                    fontWeight: 600,
                  }}
                  title="Click to view Scan Details"
                >
                  <Pulse size={10} />
                  {sid}
                </Link>
              );
            }

            if (
              typeof children === 'string' &&
              /^(\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}|[a-zA-Z0-9-]+\.[a-zA-Z]{2,})$/.test(children.trim())
            ) {
              const tgt = children.trim();
              return (
                <Link
                  href={`/dashboard/scans/new?target=${encodeURIComponent(tgt)}`}
                  onClick={onClose}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 3,
                    background: 'var(--bg-elevated)',
                    border: '1px solid var(--border-default)',
                    padding: '1px 6px',
                    borderRadius: 'var(--radius-xs)',
                    fontSize: '0.88em',
                    fontFamily: 'var(--font-mono)',
                    color: 'var(--text-primary)',
                    textDecoration: 'none',
                    fontWeight: 600,
                  }}
                  title={`Click to Launch Scan Wizard on ${tgt}`}
                >
                  <Crosshair size={10} color="var(--accent-primary)" />
                  {tgt}
                </Link>
              );
            }

            return (
              <code
                style={{
                  background: 'var(--bg-elevated)',
                  padding: '2px 5px',
                  borderRadius: 'var(--radius-xs)',
                  fontSize: '0.88em',
                  fontFamily: 'var(--font-mono)',
                  color: 'var(--accent-primary)',
                  border: '1px solid var(--border-subtle)',
                }}
                {...props}
              >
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

interface AIMessageProps {
  message: Message;
  onClose: () => void;
  onAction: (prompt: string) => void;
  onStreamDone?: () => void;
}

export function AIMessage({ message, onClose, onAction, onStreamDone }: AIMessageProps) {
  const { shown, isDone } = useStreamText(
    message.text,
    message.streaming ?? false,
    onStreamDone,
  );

  const detectedEntities = useMemo(() => parseEntitiesFromText(message.text), [message.text]);

  return (
    <div
      style={{
        display: 'flex',
        gap: 10,
        alignItems: 'flex-start',
        animation: 'ptk-slide-up 0.22s ease',
      }}
    >
      <CopilotAvatar size={28} status="live" />

      <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 10, paddingTop: 3 }}>
        <div>
          <FormattedContent text={shown} onClose={onClose} />
          {!isDone && (
            <span
              style={{
                display: 'inline-block',
                width: 2,
                height: 14,
                background: 'var(--accent-primary)',
                marginLeft: 2,
                verticalAlign: 'text-bottom',
                animation: 'ptk-pulse 0.8s ease infinite',
              }}
            />
          )}
        </div>

        {message.action && (
          <ActionExecutionCard action={message.action} onClose={onClose} />
        )}

        {isDone && (
          <AutoNavigationCards entities={detectedEntities} onClose={onClose} onAction={onAction} />
        )}

        {isDone && message.briefing && message.briefing.needs_attention?.length > 0 && (
          <AttentionList briefing={message.briefing} onClose={onClose} />
        )}

        {isDone && message.actions && message.actions.length > 0 && (
          <SuggestedActions actions={message.actions} onClose={onClose} onAction={onAction} />
        )}
      </div>
    </div>
  );
}

export { InsightCard } from './CopilotInsightCard';
export { SuggestedActions } from './CopilotSuggestedActions';
