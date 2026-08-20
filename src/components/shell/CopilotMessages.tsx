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
    <div style={{ display: 'flex', justifyContent: 'flex-end', animation: 'ptk-slide-up 0.2s cubic-bezier(0.16, 1, 0.3, 1)' }}>
      <div
        style={{
          maxWidth: '84%',
          padding: '10px 15px',
          background: 'var(--accent-subtle)',
          border: '1px solid var(--accent-border)',
          borderRadius: 14,
          borderBottomRightRadius: 4,
          fontSize: '13.5px',
          color: 'var(--text-primary)',
          lineHeight: '1.55',
          letterSpacing: '-0.01em',
          fontWeight: 500,
          boxShadow: '0 2px 8px -2px rgba(0, 0, 0, 0.08)',
          wordBreak: 'break-word',
        }}
      >
        {text}
      </div>
    </div>
  );
}

function useStreamText(full: string, streaming: boolean, onDone?: () => void) {
  const [shown, setShown] = useState(streaming ? '' : full);
  const targetTextRef = useRef(full);
  targetTextRef.current = full;
  const shownLengthRef = useRef(streaming ? 0 : full.length);
  const onDoneRef = useRef(onDone);
  onDoneRef.current = onDone;
  const isDoneRef = useRef(!streaming);

  useEffect(() => {
    if (!streaming) {
      setShown(full);
      shownLengthRef.current = full.length;
      isDoneRef.current = true;
      return;
    }

    isDoneRef.current = false;
    let animFrame: number;
    let lastTime = performance.now();

    const update = (now: number) => {
      const delta = now - lastTime;
      const targetLen = targetTextRef.current.length;
      const curLen = shownLengthRef.current;

      if (curLen < targetLen) {
        // Dynamic speed: catch up smoothly without blocking
        const diff = targetLen - curLen;
        // Faster catchup when lag is big, buttery 1-3 chars per frame on small delta
        const charsToAdd = Math.max(1, Math.min(diff, Math.ceil(diff * 0.25)));
        shownLengthRef.current = Math.min(curLen + charsToAdd, targetLen);
        setShown(targetTextRef.current.slice(0, shownLengthRef.current));
      } else if (!isDoneRef.current && curLen >= targetLen && targetLen > 0) {
        isDoneRef.current = true;
        onDoneRef.current?.();
      }

      lastTime = now;
      if (shownLengthRef.current < targetTextRef.current.length || !isDoneRef.current) {
        animFrame = requestAnimationFrame(update);
      }
    };

    animFrame = requestAnimationFrame(update);
    return () => cancelAnimationFrame(animFrame);
  }, [streaming]);

  // When text changes during streaming, ensure animation loop keeps running if it paused
  useEffect(() => {
    if (!streaming) {
      setShown(full);
      shownLengthRef.current = full.length;
    }
  }, [full, streaming]);

  const isDone = !streaming || shown.length >= full.length;
  return { shown: streaming ? shown : full, isDone };
}


function FormattedContent({ text, onClose }: { text: string; onClose: () => void }) {
  return (
    <div
      style={{
        fontSize: '13.5px',
        color: 'var(--text-primary)',
        lineHeight: '1.65',
        letterSpacing: '-0.01em',
        wordBreak: 'break-word',
      }}
    >
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          h1: ({ ...props }) => (
            <h1 style={{ fontSize: '15.5px', fontWeight: 700, margin: '10px 0 6px', color: 'var(--text-primary)', letterSpacing: '-0.015em' }} {...props} />
          ),
          h2: ({ ...props }) => (
            <h2 style={{ fontSize: '14.5px', fontWeight: 700, margin: '8px 0 4px', color: 'var(--text-primary)', letterSpacing: '-0.015em' }} {...props} />
          ),
          h3: ({ ...props }) => (
            <h3 style={{ fontSize: '13.5px', fontWeight: 600, margin: '6px 0 3px', color: 'var(--text-primary)' }} {...props} />
          ),
          p: ({ children, ...props }) => (
            <p style={{ margin: '0 0 8px 0', lineHeight: 1.65 }} {...props}>
              {children}
            </p>
          ),
          ul: ({ ...props }) => (
            <ul style={{ margin: '4px 0 8px 0', paddingLeft: 18, display: 'flex', flexDirection: 'column', gap: 4 }} {...props} />
          ),
          ol: ({ ...props }) => (
            <ol style={{ margin: '4px 0 8px 0', paddingLeft: 18, display: 'flex', flexDirection: 'column', gap: 4 }} {...props} />
          ),
          li: ({ ...props }) => (
            <li style={{ margin: 0, lineHeight: 1.6 }} {...props} />
          ),
          strong: ({ ...props }) => (
            <strong style={{ fontWeight: 650, color: 'var(--text-primary)' }} {...props} />
          ),
          a: ({ ...props }) => (
            <a style={{ color: 'var(--accent-primary)', textDecoration: 'underline', textUnderlineOffset: '2px', fontWeight: 500 }} target="_blank" rel="noopener noreferrer" {...props} />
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
                    gap: 4,
                    background: 'var(--accent-subtle)',
                    border: '1px solid var(--accent-border)',
                    padding: '1.5px 7px',
                    borderRadius: 'var(--radius-xs)',
                    fontSize: '12px',
                    fontFamily: 'var(--font-mono)',
                    color: 'var(--accent-primary)',
                    textDecoration: 'none',
                    fontWeight: 600,
                  }}
                  title="Click to view Bulk Scan"
                >
                  <Layers size={12} />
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
                    gap: 4,
                    background: 'var(--accent-subtle)',
                    border: '1px solid var(--accent-border)',
                    padding: '1.5px 7px',
                    borderRadius: 'var(--radius-xs)',
                    fontSize: '12px',
                    fontFamily: 'var(--font-mono)',
                    color: 'var(--accent-primary)',
                    textDecoration: 'none',
                    fontWeight: 600,
                  }}
                  title="Click to view Scan Details"
                >
                  <Pulse size={12} />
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
                    gap: 4,
                    background: 'var(--bg-elevated)',
                    border: '1px solid var(--border-default)',
                    padding: '1.5px 7px',
                    borderRadius: 'var(--radius-xs)',
                    fontSize: '12px',
                    fontFamily: 'var(--font-mono)',
                    color: 'var(--text-primary)',
                    textDecoration: 'none',
                    fontWeight: 600,
                  }}
                  title={`Click to Launch Scan Wizard on ${tgt}`}
                >
                  <Crosshair size={12} color="var(--accent-primary)" />
                  {tgt}
                </Link>
              );
            }

            return (
              <code
                style={{
                  background: 'var(--bg-elevated)',
                  padding: '2px 6px',
                  borderRadius: 4,
                  fontSize: '12px',
                  fontFamily: 'var(--font-mono)',
                  color: 'var(--accent-primary)',
                  border: '1px solid var(--border-subtle)',
                  fontWeight: 500,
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
