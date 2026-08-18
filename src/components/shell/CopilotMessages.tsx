'use client';

// ─── Copilot Message Components ───────────────────────────────────────────────
// AIMessage   — streaming AI text with inline EntityBadges, InsightCards + ActionCards
// UserMessage — right-aligned user bubble
// InsightCard — severity-barred attention item with action link
// SuggestedActions — end-of-message action chips

import React, { useState, useEffect, useRef, useMemo } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Check,
  Copy,
  ArrowSquareOut,
  Lightning,
  Sparkle,
  Pulse,
  Crosshair,
  WarningCircle,
  ShieldCheck,
  FileText,
  Plus,
  Wrench,
  ShieldWarning,
  Stack as Layers,
} from '@phosphor-icons/react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { CopilotAvatar } from './CopilotHeader';
import type { Message, SuggestedAction, BriefingData, CopilotAction } from './copilot-types';
import { sevColor, sevBg, sevBorder, sevDot } from './copilot-types';

// ─── User bubble ──────────────────────────────────────────────────────────────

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

// ─── Streaming text hook ──────────────────────────────────────────────────────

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

// ─── Code Block with Copy ─────────────────────────────────────────────────────

function CodeBlock({ code, language }: { code: string; language?: string }) {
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
        margin: '8px 0',
        borderRadius: 'var(--radius-md)',
        background: 'var(--bg-base)',
        border: '1px solid var(--border-default)',
        overflow: 'hidden',
        fontSize: 11,
        fontFamily: 'var(--font-mono)',
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '4px 10px',
          background: 'var(--bg-elevated)',
          borderBottom: '1px solid var(--border-subtle)',
        }}
      >
        <span style={{ fontSize: 10, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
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
          {copied ? <Check size={11} weight="bold" /> : <Copy size={11} />}
          <span>{copied ? 'Copied' : 'Copy'}</span>
        </button>
      </div>
      <pre
        style={{
          margin: 0,
          padding: '8px 12px',
          overflowX: 'auto',
          color: 'var(--text-primary)',
          lineHeight: 1.45,
        }}
      >
        <code>{code}</code>
      </pre>
    </div>
  );
}

// ─── Entity Extraction for Auto Action Cards ──────────────────────────────────

interface DetectedEntities {
  scanIds: string[];
  bulkScanIds: string[];
  findingQuery?: string;
  target?: string;
  unmonitoredTarget?: string;
  monitoredTargets: string[];
  priorityFinding?: { target?: string; label?: string; severity?: string };
  isHighSeverity: boolean;
}

function cleanEntityString(raw?: string): string | undefined {
  if (!raw) return undefined;
  const cleaned = raw.replace(/[*`_#~]+/g, '').replace(/[.,:;!?]+$/, '').trim();
  return cleaned || undefined;
}

function parseEntitiesFromText(text: string): DetectedEntities {
  const scanMatch = text.match(/\bscan_[0-9a-zA-Z_]+\b/g);
  const scanIds = scanMatch ? Array.from(new Set(scanMatch)) : [];

  const bulkMatch = text.match(/\bbulk_[0-9a-zA-Z_]+\b/g);
  const bulkScanIds = bulkMatch ? Array.from(new Set(bulkMatch)) : [];

  // Finding extraction
  let findingQuery: string | undefined;
  const typeMatch = text.match(/(?:Type|Finding):\s*([^\n\r]+)/i);
  if (typeMatch) {
    findingQuery = cleanEntityString(typeMatch[1]);
  }

  // Target extraction
  let target: string | undefined;
  const targetMatch = text.match(/Target:\s*([^\s\n\r]+)/i) ||
                      text.match(/TARGET (?:ADDED|REGISTERED):\s*`?([^\s\n\r`*]+)`?/i);
  if (targetMatch) {
    target = cleanEntityString(targetMatch[1]);
  }

  // Unmonitored scope detection (e.g. "Port scan on 192.168.1.50 -> outside monitored targets scope")
  let unmonitoredTarget: string | undefined;
  const unmonitoredMatch = text.match(/(?:Port scan on|scan on|target)\s+`?([0-9a-zA-Z.-]+)`?\s+->\s+outside monitored/i) ||
                           text.match(/Add\s+`?([0-9a-zA-Z.-]+)`?\s+to workspace/i) ||
                           text.match(/ADD TARGET:\s*`?([0-9a-zA-Z.-]+)`?/i);
  if (unmonitoredMatch) {
    unmonitoredTarget = cleanEntityString(unmonitoredMatch[1]);
  }

  // Monitored targets list extraction
  const monitoredTargets: string[] = [];
  const monitoredSection = text.match(/Monitored Targets:\s*([\s\S]*?)(?:Options:|Current Priority:|$)/i);
  if (monitoredSection) {
    const lines = monitoredSection[1].split('\n');
    for (const line of lines) {
      const clean = cleanEntityString(line.replace(/^[\s*-]+/, ''));
      if (clean && /^[0-9a-zA-Z.-]+$/.test(clean)) {
        monitoredTargets.push(clean);
      }
    }
  }

  // Priority finding extraction (e.g. "Current Priority: HIGH finding on domain.com (DMARC policy none)")
  let priorityFinding: DetectedEntities['priorityFinding'];
  const prioMatch = text.match(/Current Priority:\s*([A-Z]+)\s+finding\s+on\s+([0-9a-zA-Z.-]+)(?:\s*\(([^)]+)\))?/i);
  if (prioMatch) {
    priorityFinding = {
      severity: cleanEntityString(prioMatch[1]),
      target: cleanEntityString(prioMatch[2]),
      label: cleanEntityString(prioMatch[3]) || 'Vulnerability',
    };
  }

  const isHighSeverity = /high\s+severity|critical\s+severity|risk:\s*(?:high|critical)/i.test(text);

  return {
    scanIds,
    bulkScanIds,
    findingQuery,
    target,
    unmonitoredTarget,
    monitoredTargets,
    priorityFinding,
    isHighSeverity,
  };
}

// ─── Entity Action Bar (1-Click Deep Navigation & Execution) ──────────────────

function AutoNavigationCards({
  entities,
  onClose,
  onAction,
}: {
  entities: DetectedEntities;
  onClose: () => void;
  onAction?: (prompt: string) => void;
}) {
  const {
    scanIds,
    bulkScanIds = [],
    findingQuery,
    target,
    unmonitoredTarget,
    monitoredTargets,
    priorityFinding,
  } = entities;

  const hasAny =
    scanIds.length > 0 ||
    bulkScanIds.length > 0 ||
    Boolean(findingQuery) ||
    Boolean(target) ||
    Boolean(unmonitoredTarget) ||
    monitoredTargets.length > 0 ||
    Boolean(priorityFinding);

  if (!hasAny) return null;

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 8,
        padding: '12px 14px',
        borderRadius: 'var(--radius-md)',
        backgroundColor: 'var(--bg-elevated)',
        border: '1px solid var(--accent-border)',
        animation: 'ptk-slide-up 0.2s ease',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <Sparkle size={13} weight="fill" color="var(--accent-primary)" />
          <span
            style={{
              fontSize: 10,
              fontWeight: 700,
              textTransform: 'uppercase',
              letterSpacing: '0.06em',
              color: 'var(--accent-primary)',
            }}
          >
            Interactive Quick Actions
          </span>
        </div>
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
        {/* Unmonitored Target: 1-Click Add & Scan */}
        {unmonitoredTarget && (
          <>
            <Link
              href={`/dashboard/targets?add=${encodeURIComponent(unmonitoredTarget)}`}
              onClick={onClose}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '6px 12px',
                borderRadius: 'var(--radius-sm)',
                backgroundColor: 'var(--accent-primary)',
                color: '#ffffff',
                fontSize: 11,
                fontWeight: 600,
                textDecoration: 'none',
              }}
            >
              <Plus size={12} weight="bold" />
              <span>Add {unmonitoredTarget} to Targets</span>
            </Link>

            <Link
              href={`/dashboard/scans/new?target=${encodeURIComponent(unmonitoredTarget)}`}
              onClick={onClose}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '6px 12px',
                borderRadius: 'var(--radius-sm)',
                backgroundColor: 'var(--bg-card)',
                border: '1px solid var(--border-default)',
                color: 'var(--text-primary)',
                fontSize: 11,
                fontWeight: 600,
                textDecoration: 'none',
              }}
            >
              <Pulse size={12} color="var(--status-info)" />
              <span>Scan Preflight Wizard</span>
            </Link>
          </>
        )}

        {/* Priority Finding Action Card */}
        {priorityFinding && (
          <Link
            href={`/dashboard/findings?q=${encodeURIComponent(priorityFinding.target || '')}`}
            onClick={onClose}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '6px 12px',
              borderRadius: 'var(--radius-sm)',
              backgroundColor: 'var(--sev-high-bg)',
              color: 'var(--sev-high-text)',
              border: '1px solid var(--sev-high-border)',
              fontSize: 11,
              fontWeight: 700,
              textDecoration: 'none',
            }}
          >
            <ShieldWarning size={13} weight="fill" />
            <span>
              Remediate {priorityFinding.label} ({priorityFinding.target}) &rarr;
            </span>
          </Link>
        )}

        {/* Finding Query Link */}
        {findingQuery && !priorityFinding && (
          <Link
            href={`/dashboard/findings?q=${encodeURIComponent(findingQuery)}`}
            onClick={onClose}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '6px 12px',
              borderRadius: 'var(--radius-sm)',
              backgroundColor: 'var(--accent-primary)',
              color: '#ffffff',
              fontSize: 11,
              fontWeight: 600,
              textDecoration: 'none',
            }}
          >
            <WarningCircle size={13} weight="fill" />
            <span>Open Finding in Console &rarr;</span>
          </Link>
        )}

        {/* Bulk Scan IDs */}
        {bulkScanIds.map((bid) => (
          <Link
            key={bid}
            href={`/dashboard/bulk-scans/${bid}`}
            onClick={onClose}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '6px 12px',
              borderRadius: 'var(--radius-sm)',
              backgroundColor: 'var(--accent-primary)',
              color: '#ffffff',
              fontSize: 11,
              fontWeight: 600,
              textDecoration: 'none',
            }}
          >
            <Layers size={13} weight="fill" />
            <span>View Bulk Scan {bid.slice(0, 16)}… &rarr;</span>
          </Link>
        ))}

        {/* Scan IDs */}
        {scanIds.map((sid) => (
          <Link
            key={sid}
            href={`/dashboard/scans/${sid}`}
            onClick={onClose}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '6px 12px',
              borderRadius: 'var(--radius-sm)',
              backgroundColor: 'var(--bg-card)',
              border: '1px solid var(--border-default)',
              color: 'var(--text-primary)',
              fontSize: 11,
              fontWeight: 600,
              textDecoration: 'none',
            }}
          >
            <Pulse size={13} color="var(--status-info)" />
            <span>View Scan {sid.slice(0, 16)}…</span>
          </Link>
        ))}

        {/* Target link */}
        {target && (
          <Link
            href={`/dashboard/targets`}
            onClick={onClose}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '6px 10px',
              borderRadius: 'var(--radius-sm)',
              backgroundColor: 'var(--bg-card)',
              border: '1px solid var(--border-default)',
              color: 'var(--text-secondary)',
              fontSize: 11,
              fontWeight: 500,
              textDecoration: 'none',
            }}
          >
            <Crosshair size={12} />
            <span>Target: {target}</span>
          </Link>
        )}
      </div>

      {/* Monitored targets quick scan chips */}
      {monitoredTargets.length > 0 && onAction && (
        <div style={{ marginTop: 4, paddingTop: 8, borderTop: '1px solid var(--border-subtle)' }}>
          <p
            style={{
              margin: '0 0 6px',
              fontSize: 10,
              fontWeight: 600,
              color: 'var(--text-muted)',
              textTransform: 'uppercase',
              letterSpacing: '0.05em',
            }}
          >
            Quick Scan Monitored Targets:
          </p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
            {monitoredTargets.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => onAction(`Run a vulnerability scan on ${t}`)}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 4,
                  padding: '3px 8px',
                  borderRadius: 'var(--radius-pill)',
                  border: '1px solid var(--border-default)',
                  backgroundColor: 'var(--bg-card)',
                  color: 'var(--text-secondary)',
                  fontSize: 10,
                  fontFamily: 'var(--font-mono)',
                  cursor: 'pointer',
                  transition: 'all var(--transition-fast)',
                }}
              >
                <Lightning size={10} color="var(--accent-primary)" />
                <span>Scan {t}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Action Execution Card ────────────────────────────────────────────────────

function ActionExecutionCard({ action, onClose }: { action: CopilotAction; onClose: () => void }) {
  const isScan = action.action === 'scan_started' || Boolean(action.scan_id && !action.scan_id.startsWith('bulk_'));
  const isBulkScan = action.action === 'bulk_scan_started' || (action.scan_id && action.scan_id.startsWith('bulk_'));
  const isTargetAdded = action.action === 'target_added' || action.action === 'targets_added' || (action as any).type === 'target_added';
  if (!isScan && !isBulkScan && !isTargetAdded && !action.url) return null;

  const totalCount = (action as any).total_targets || (action as any).total || (action.targets ? action.targets.length : 1);

  return (
    <div
      style={{
        background: 'var(--bg-elevated)',
        border: '1px solid var(--border-default)',
        borderRadius: 'var(--radius-md)',
        padding: '10px 12px',
        display: 'flex',
        flexDirection: 'column',
        gap: 8,
        animation: 'ptk-slide-up 0.2s ease',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <span
          style={{
            fontSize: 11,
            fontWeight: 700,
            color: 'var(--status-success)',
            display: 'flex',
            alignItems: 'center',
            gap: 6,
          }}
        >
          <span
            style={{
              width: 6,
              height: 6,
              borderRadius: '50%',
              background: 'var(--status-success)',
              animation: 'ptk-pulse 1.5s infinite',
            }}
          />
          {isBulkScan
            ? `Bulk Scan Running (${totalCount} targets)`
            : isTargetAdded
            ? `${totalCount > 1 ? `${totalCount} Targets` : 'Target'} Registered in Inventory`
            : 'Scan Enqueued & Running'}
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
          {isBulkScan ? (
            <>
              <Layers size={12} weight="bold" />
              <span>View Live Bulk Scan Dashboard &rarr;</span>
            </>
          ) : isTargetAdded ? (
            <>
              <Crosshair size={12} weight="bold" />
              <span>View Asset Inventory &rarr;</span>
            </>
          ) : (
            <>
              <Lightning size={12} weight="fill" />
              <span>View Live Scan Pipeline &rarr;</span>
            </>
          )}
        </Link>
      )}
    </div>
  );
}

// ─── Formatted Message Content with Inline Entity Pill Rendering ─────────────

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
          p: ({ children, ...props }) => {
            return (
              <p style={{ margin: '0 0 6px 0', lineHeight: 1.6 }} {...props}>
                {children}
              </p>
            );
          },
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

            // Inline Bulk Scan ID link detection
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

            // Inline Scan ID link detection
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

            // Inline IP / Target link detection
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
        {/* Narrative text with inline badges & markdown */}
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

        {/* Action Card — triggered tool/scan outcome */}
        {message.action && (
          <ActionExecutionCard action={message.action} onClose={onClose} />
        )}

        {/* Auto Navigation & Execution Quick Cards — when finding/scan/unmonitored targets detected */}
        {isDone && (
          <AutoNavigationCards entities={detectedEntities} onClose={onClose} onAction={onAction} />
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
      <p
        style={{
          margin: '0 0 2px',
          fontSize: 'var(--text-xs)',
          fontWeight: 'var(--font-medium)',
          color: 'var(--text-secondary)',
          textTransform: 'uppercase',
          letterSpacing: '0.06em',
        }}
      >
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
            display: 'inline-flex',
            alignItems: 'center',
            gap: 5,
            fontSize: 'var(--text-xs)',
            color: 'var(--accent-primary)',
            textDecoration: 'none',
            padding: '4px 0',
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
  const match = text.match(/^([^:]+):/) || text.match(/^([^–—]+)\s*[–—]/);
  if (match) return match[1].trim();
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
        display: 'flex',
        gap: 0,
        textDecoration: 'none',
        borderRadius: 'var(--radius-md)',
        overflow: 'hidden',
        background: hov ? 'var(--bg-hover)' : 'var(--bg-elevated)',
        border: `1px solid ${hov ? 'var(--accent-border)' : 'var(--border-default)'}`,
        transition: 'all var(--transition-fast)',
      }}
    >
      {/* Severity left bar */}
      <div
        style={{
          width: 3,
          flexShrink: 0,
          background: sevDot(severity),
        }}
      />

      {/* Content */}
      <div style={{ flex: 1, padding: '8px 10px', minWidth: 0 }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 8,
            marginBottom: 3,
          }}
        >
          <span
            style={{
              fontSize: 12,
              fontWeight: 'var(--font-semibold)',
              color: 'var(--text-primary)',
              fontFamily: 'var(--font-mono)',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
              flex: 1,
            }}
          >
            {target}
          </span>
          <div style={{ display: 'flex', alignItems: 'center', gap: 5, flexShrink: 0 }}>
            <span
              style={{
                fontSize: 9,
                fontWeight: 700,
                color: sevColor(severity),
                background: sevBg(severity),
                border: `1px solid ${sevBorder(severity)}`,
                borderRadius: 'var(--radius-xs)',
                padding: '1px 5px',
                letterSpacing: '0.06em',
                textTransform: 'uppercase',
                lineHeight: 1.6,
              }}
            >
              {severity}
            </span>
            <ArrowSquareOut
              size={11}
              color="var(--text-muted)"
              style={{ opacity: hov ? 1 : 0, transition: 'opacity var(--transition-fast)' }}
            />
          </div>
        </div>
        <p
          style={{
            margin: 0,
            fontSize: 11,
            color: 'var(--text-muted)',
            lineHeight: 1.55,
          }}
        >
          {description}
        </p>
      </div>
    </Link>
  );
}

// ─── SuggestedActions ─────────────────────────────────────────────────────────

interface SuggestedActionsProps {
  actions:  SuggestedAction[];
  onClose:  () => void;
  onAction: (prompt: string) => void;
}

export function SuggestedActions({ actions, onClose, onAction }: SuggestedActionsProps) {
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
