'use client';
// src/components/investigation/AIAnalysisPanel.tsx
// Unified AI panel — on-demand LLM execution, zero auto-consumption

import React, { useState, useCallback, useMemo } from 'react';
import {
  Sparkle,
  ArrowClockwise,
  Copy,
  Check,
  Terminal,
  Lightning,
  ShieldCheck,
  HardDrives,
} from '@phosphor-icons/react';
import { findingsAPI } from '@/features/findings/services/findings.service';

// ── Types ─────────────────────────────────────────────────────────────────────

export type AIMode = 'remediation' | 'explanation';

interface RemediationData {
  what_it_means?: string;
  steps?: string[];
  verify?: string;
  docker_note?: string | null;
  text?: string;
  generated_at: string;
  model: string;
}

interface Props {
  findingId: string;
  initialData?: RemediationData | null;
  mode?: AIMode;
  compact?: boolean;
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function parseInlineCode(text: string): React.ReactNode[] {
  return text.split(/(`[^`]+`)/g).map((p, i) =>
    p.startsWith('`') && p.endsWith('`') ? (
      <code
        key={i}
        style={{
          fontFamily: 'var(--font-mono)',
          fontSize: 11,
          background: 'var(--bg-elevated)',
          border: '1px solid var(--border-default)',
          borderRadius: 'var(--radius-xs)',
          padding: '1px 5px',
          color: 'var(--accent-primary)',
        }}
      >
        {p.slice(1, -1)}
      </code>
    ) : (
      <span key={i}>{p}</span>
    )
  );
}

function parseCodeBlocks(text: string): Array<{ type: 'text' | 'code'; content: string }> {
  const parts: Array<{ type: 'text' | 'code'; content: string }> = [];
  const regex = /```[\w]*\n?([\s\S]*?)```/g;
  let last = 0;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(text)) !== null) {
    if (match.index > last) parts.push({ type: 'text', content: text.slice(last, match.index) });
    parts.push({ type: 'code', content: match[1].trim() });
    last = match.index + match[0].length;
  }
  if (last < text.length) parts.push({ type: 'text', content: text.slice(last) });
  return parts;
}

function CopyBtn({ text, label, size = 12 }: { text: string; label?: string; size?: number }) {
  const [copied, setCopied] = useState(false);
  const handle = async (e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* ignore */
    }
  };
  return (
    <button
      type="button"
      onClick={handle}
      title={label || 'Copy to clipboard'}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 4,
        height: 24,
        padding: '0 8px',
        fontSize: 11,
        fontWeight: 500,
        color: copied ? 'var(--status-success)' : 'var(--text-secondary)',
        border: '1px solid var(--border-default)',
        borderRadius: 'var(--radius-sm)',
        background: 'var(--bg-card)',
        cursor: 'pointer',
        fontFamily: 'var(--font-sans)',
        transition: 'all 0.15s',
      }}
    >
      {copied ? <Check size={size} weight="bold" /> : <Copy size={size} />}
      <span>{copied ? 'Copied!' : (label || 'Copy')}</span>
    </button>
  );
}

// ── Smart Verification Command Parser ─────────────────────────────────────────

interface ParsedVerification {
  commands: string[];
  explanation: string;
}

function parseVerification(raw: string): ParsedVerification {
  const text = raw.trim();
  const commands: string[] = [];

  // 1. Check for fenced code blocks ```bash ... ```
  const codeBlockRegex = /```(?:bash|sh|shell|zsh)?\n?([\s\S]*?)```/g;
  let match: RegExpExecArray | null;
  let remainingText = text;

  while ((match = codeBlockRegex.exec(text)) !== null) {
    const cmd = match[1].trim();
    if (cmd) commands.push(cmd);
    remainingText = remainingText.replace(match[0], '').trim();
  }

  if (commands.length > 0) {
    return { commands, explanation: remainingText };
  }

  // 2. Check for inline backtick commands `...`
  const backtickRegex = /`([^`]+)`/g;
  const backtickMatches: string[] = [];
  while ((match = backtickRegex.exec(text)) !== null) {
    const candidate = match[1].trim();
    const isCommand =
      /^(?:curl|dig|nmap|openssl|nc|netcat|nslookup|host|ping|traceroute|git|docker|kubectl|python|node|npm|go|cat|grep|awk|sed|find|chmod|chown|ss|netstat|lsof|systemctl|service|nginx|apache2|httpd|wfuzz|nikto|sqlmap|ffuf|gobuster|dirb|sublist3r|amass|nuclei|httpx|masscan|snmpwalk|whois|tcpdump|tshark)\b/i.test(
        candidate
      ) ||
      candidate.includes(' ') ||
      candidate.startsWith('-') ||
      candidate.includes('|') ||
      candidate.includes('>');

    if (isCommand) {
      backtickMatches.push(candidate);
    }
  }

  if (backtickMatches.length > 0) {
    const cleanedExplanation = text
      .replace(/`([^`]+)`/g, (_m, p1) => {
        if (backtickMatches.includes(p1.trim())) {
          return '';
        }
        return `\`${p1}\``;
      })
      .replace(/\s+/g, ' ')
      .replace(/^Run\s+/i, '')
      .replace(/^\(\s*\)/, '')
      .trim();

    return {
      commands: backtickMatches,
      explanation: cleanedExplanation,
    };
  }

  // 3. Direct CLI Command without conversational words
  const isDirectCommand = /^(?:curl|dig|nmap|openssl|nc|nslookup|host|ping|git|docker|kubectl|python|cat|grep|nginx|apache2|httpd|wfuzz|nikto|sqlmap|ffuf|nuclei|httpx|masscan)\b/i.test(
    text
  );
  if (isDirectCommand) {
    return {
      commands: [text],
      explanation: '',
    };
  }

  // Fallback
  return {
    commands: [text],
    explanation: '',
  };
}

function CodeBlock({ code, hideCopy = false }: { code: string; hideCopy?: boolean }) {
  const [hovered, setHovered] = useState(false);
  return (
    <div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{ position: 'relative', margin: '4px 0 8px' }}
    >
      <pre
        style={{
          background: 'var(--bg-base)',
          border: '1px solid var(--border-default)',
          borderRadius: 'var(--radius-sm)',
          padding: '10px 12px',
          fontFamily: 'var(--font-mono)',
          fontSize: 11,
          color: 'var(--text-primary)',
          lineHeight: 1.6,
          overflowX: 'auto',
          whiteSpace: 'pre-wrap',
          wordBreak: 'break-all',
          margin: 0,
        }}
      >
        {code}
      </pre>
      {!hideCopy && (
        <div
          style={{
            position: 'absolute',
            top: 6,
            right: 6,
            opacity: hovered ? 1 : 0,
            pointerEvents: hovered ? 'auto' : 'none',
            transition: 'opacity 0.15s ease-in-out',
            boxShadow: '0 2px 8px rgba(0,0,0,0.15)',
            borderRadius: 'var(--radius-sm)',
          }}
        >
          <CopyBtn text={code} />
        </div>
      )}
    </div>
  );
}

// ── Verification Command View ─────────────────────────────────────────────────

function VerificationCommandView({ rawVerify }: { rawVerify: string }) {
  const { commands, explanation } = useMemo(() => parseVerification(rawVerify), [rawVerify]);

  return (
    <div
      style={{
        padding: '12px 14px',
        borderRadius: 'var(--radius-md)',
        backgroundColor: 'var(--bg-elevated)',
        border: '1px solid var(--border-default)',
        display: 'flex',
        flexDirection: 'column',
        gap: 8,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
        <Terminal size={14} color="var(--status-success)" weight="bold" />
        <span
          style={{
            fontSize: 10.5,
            fontWeight: 800,
            color: 'var(--status-success)',
            textTransform: 'uppercase',
            letterSpacing: '0.06em',
          }}
        >
          Verification Command
        </span>
      </div>

      {/* Explanatory instruction if extracted */}
      {explanation && explanation.length > 0 && (
        <p style={{ fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.5, margin: 0 }}>
          {parseInlineCode(explanation)}
        </p>
      )}

      {/* Executable Terminal Command Boxes */}
      {commands.map((cmd, idx) => (
        <div
          key={idx}
          style={{
            borderRadius: 'var(--radius-sm)',
            backgroundColor: 'var(--bg-base)',
            border: '1px solid var(--border-default)',
            overflow: 'hidden',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '4px 8px 4px 10px',
              backgroundColor: 'var(--bg-card)',
              borderBottom: '1px solid var(--border-subtle)',
            }}
          >
            <span style={{ fontSize: 9.5, fontWeight: 700, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              Terminal Shell
            </span>
            <CopyBtn text={cmd} label="Copy Command" size={11} />
          </div>
          <div style={{ padding: '8px 12px', display: 'flex', alignItems: 'flex-start', gap: 8 }}>
            <span style={{ color: 'var(--status-success)', fontFamily: 'var(--font-mono)', fontSize: 12, fontWeight: 700, userSelect: 'none' }}>
              $
            </span>
            <code
              style={{
                fontFamily: 'var(--font-mono)',
                fontSize: 11.5,
                color: 'var(--text-primary)',
                lineHeight: 1.6,
                wordBreak: 'break-all',
                whiteSpace: 'pre-wrap',
                flex: 1,
              }}
            >
              {cmd}
            </code>
          </div>
        </div>
      ))}
    </div>
  );
}

// ── Container Note View ───────────────────────────────────────────────────────

function ContainerNoteView({ rawNote }: { rawNote: string }) {
  const parts = parseCodeBlocks(rawNote);
  return (
    <div
      style={{
        padding: '12px 14px',
        borderRadius: 'var(--radius-md)',
        backgroundColor: 'var(--bg-elevated)',
        border: '1px solid var(--border-default)',
        display: 'flex',
        flexDirection: 'column',
        gap: 6,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
        <HardDrives size={13} color="var(--text-muted)" weight="bold" />
        <span
          style={{
            fontSize: 10,
            fontWeight: 700,
            color: 'var(--text-muted)',
            textTransform: 'uppercase',
            letterSpacing: '0.06em',
          }}
        >
          Container &amp; Orchestration Note
        </span>
      </div>

      <div>
        {parts.map((p, i) =>
          p.type === 'code' ? (
            <CodeBlock key={i} code={p.content} />
          ) : (
            <p key={i} style={{ fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.6, margin: '0 0 4px' }}>
              {parseInlineCode(p.content.trim())}
            </p>
          )
        )}
      </div>
    </div>
  );
}

// ── Content renderers ─────────────────────────────────────────────────────────

function StructuredRemediation({ data, compact }: { data: RemediationData; compact: boolean }) {
  const fullText = [
    data.what_it_means && `Root cause:\n${data.what_it_means}`,
    data.steps?.length && `Steps:\n${data.steps.map((s, i) => `${i + 1}. ${s}`).join('\n')}`,
    data.verify && `Verify:\n${data.verify}`,
    data.docker_note && `Docker:\n${data.docker_note}`,
  ]
    .filter(Boolean)
    .join('\n\n');

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {data.what_it_means && (
        <div>
          <p
            style={{
              fontSize: 10,
              fontWeight: 700,
              color: 'var(--text-muted)',
              textTransform: 'uppercase',
              letterSpacing: '0.06em',
              margin: '0 0 6px',
            }}
          >
            Root Cause & Threat Impact
          </p>
          <p style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.6, margin: 0 }}>
            {data.what_it_means}
          </p>
        </div>
      )}

      {data.steps && data.steps.length > 0 && (
        <div>
          <p
            style={{
              fontSize: 10,
              fontWeight: 700,
              color: 'var(--text-muted)',
              textTransform: 'uppercase',
              letterSpacing: '0.06em',
              margin: '0 0 8px',
            }}
          >
            Step-by-Step Fix Guidance
          </p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {data.steps.map((step, idx) => {
              const parts = parseCodeBlocks(step);
              return (
                <div
                  key={idx}
                  style={{
                    display: 'flex',
                    gap: 10,
                    padding: '8px 0',
                    borderBottom: idx < data.steps!.length - 1 ? '1px solid var(--border-subtle)' : 'none',
                  }}
                >
                  <span
                    style={{
                      flexShrink: 0,
                      width: 22,
                      height: 22,
                      borderRadius: '50%',
                      background: 'var(--accent-subtle)',
                      border: '1px solid var(--accent-border)',
                      color: 'var(--accent-primary)',
                      fontSize: 10,
                      fontWeight: 700,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      marginTop: 1,
                      fontFamily: 'var(--font-mono)',
                    }}
                  >
                    {idx + 1}
                  </span>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    {parts.map((p, pi) =>
                      p.type === 'code' ? (
                        <CodeBlock key={pi} code={p.content} />
                      ) : (
                        <p
                          key={pi}
                          style={{
                            fontSize: 12,
                            color: 'var(--text-secondary)',
                            lineHeight: 1.6,
                            margin: '0 0 4px',
                          }}
                        >
                          {parseInlineCode(p.content.trim())}
                        </p>
                      )
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {data.verify && <VerificationCommandView rawVerify={data.verify} />}

      {data.docker_note && <ContainerNoteView rawNote={data.docker_note} />}

      {!compact && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginTop: 4,
            paddingTop: 10,
            borderTop: '1px solid var(--border-subtle)',
          }}
        >
          <span style={{ fontSize: 10, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
            Generated {new Date(data.generated_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })} · Model: {data.model || 'Pentoolkit-SecAI'}
          </span>
          <CopyBtn text={fullText} />
        </div>
      )}
    </div>
  );
}

function LegacyContent({ data, compact }: { data: RemediationData; compact: boolean }) {
  const parts = parseCodeBlocks(data.text!);
  return (
    <div>
      {parts.map((p, i) =>
        p.type === 'code' ? (
          <CodeBlock key={i} code={p.content} />
        ) : (
          <p key={i} style={{ fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.6, margin: '0 0 6px' }}>
            {p.content.trim()}
          </p>
        )
      )}
    </div>
  );
}

// ── Error message mapper ──────────────────────────────────────────────────────

function mapError(e: unknown): string {
  const ax = e as { response?: { status?: number; data?: { detail?: string; error?: { message?: string } } } };
  const status = ax?.response?.status;
  const detail = ax?.response?.data?.detail ?? ax?.response?.data?.error?.message;
  if (status === 429 || detail?.toLowerCase().includes('quota')) return 'Daily AI quota reached. Try again tomorrow.';
  if (status === 503) return 'AI is temporarily unavailable.';
  if (detail) return detail;
  if (e instanceof Error) return e.message;
  return 'Failed to generate. Please try again.';
}

// ── Main component ────────────────────────────────────────────────────────────

export function AIAnalysisPanel({ findingId, initialData = null, compact = false }: Props) {
  const [data, setData] = useState<RemediationData | null>(initialData);
  const [loading, setLoading] = useState(false);
  const [streamingText, setStreamingText] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const abortControllerRef = React.useRef<AbortController | null>(null);
  const streamContainerRef = React.useRef<HTMLDivElement | null>(null);

  const isStructured = (d: RemediationData) => !!(d.steps?.length || d.what_it_means || d.verify);

  const handleStop = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setLoading(false);
  }, []);

  const generate = useCallback(async (force = false) => {
    setLoading(true);
    setError(null);
    setStreamingText('');

    const controller = new AbortController();
    abortControllerRef.current = controller;

    let accumulated = '';

    try {
      await findingsAPI.streamRemediation(
        findingId,
        {
          onToken: (token) => {
            accumulated += token;
            setStreamingText(accumulated);
            if (streamContainerRef.current) {
              streamContainerRef.current.scrollTop = streamContainerRef.current.scrollHeight;
            }
          },
          onComplete: (remediation) => {
            setData(remediation as unknown as RemediationData);
            setLoading(false);
            setStreamingText('');
          },
          onError: (errMsg) => {
            setError(errMsg);
            setLoading(false);
            setStreamingText('');
          },
        },
        controller.signal,
        { force }
      );
    } catch (e) {
      setError(mapError(e));
      setLoading(false);
      setStreamingText('');
    } finally {
      abortControllerRef.current = null;
    }
  }, [findingId]);

  const regenerate = () => {
    setData(null);
    generate(true);
  };

  React.useEffect(() => {
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, []);

  return (
    <div
      style={{
        background: compact ? 'transparent' : 'var(--bg-card)',
        border: compact ? 'none' : '1px solid var(--border-default)',
        borderRadius: compact ? 0 : 'var(--radius-md)',
        padding: compact ? 0 : 18,
      }}
    >
      {/* Header */}
      {!compact && (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Sparkle size={15} weight="fill" color="var(--accent-primary)" />
            <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-primary)' }}>
              AI Remediation & Fix Plan
            </span>
          </div>
          <span style={{ fontSize: 10, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
            Real-Time Streaming
          </span>
        </div>
      )}

      {/* Error */}
      {error && (
        <div
          style={{
            padding: '8px 12px',
            marginBottom: 12,
            background: 'var(--sev-critical-bg)',
            border: '1px solid var(--sev-critical-border)',
            borderRadius: 'var(--radius-sm)',
            fontSize: 12,
            color: 'var(--sev-critical)',
          }}
        >
          {error}
        </div>
      )}

      {/* Empty state — Explicit On-Demand Trigger */}
      {!data && !loading && (
        <div
          style={{
            textAlign: 'center',
            padding: '24px 16px',
            borderRadius: 'var(--radius-sm)',
            backgroundColor: 'var(--bg-elevated)',
            border: '1px dashed var(--border-default)',
          }}
        >
          <div
            style={{
              width: 36,
              height: 36,
              borderRadius: '50%',
              background: 'var(--accent-subtle)',
              border: '1px solid var(--accent-border)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 10px',
            }}
          >
            <Sparkle size={18} weight="fill" color="var(--accent-primary)" />
          </div>
          <p style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)', margin: '0 0 4px' }}>
            Generate Custom AI Fix Plan
          </p>
          <p style={{ fontSize: 12, color: 'var(--text-muted)', margin: '0 0 14px', maxWidth: 360, marginLeft: 'auto', marginRight: 'auto' }}>
            Analyze this vulnerability against your target stack to generate tailored code fixes, configuration snippets, and validation tests.
          </p>
          <button
            type="button"
            onClick={() => generate()}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '8px 20px',
              background: 'var(--accent-primary)',
              color: 'var(--text-inverse)',
              border: 'none',
              borderRadius: 'var(--radius-sm)',
              fontSize: 12,
              fontWeight: 600,
              fontFamily: 'var(--font-sans)',
              cursor: 'pointer',
              transition: 'opacity 0.12s',
            }}
            className="hover:opacity-90 active:scale-95"
          >
            <Sparkle size={13} weight="fill" />
            Generate Fix Plan
          </button>
        </div>
      )}

      {/* Real-time Streaming State */}
      {loading && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <div
                style={{
                  width: 14,
                  height: 14,
                  borderRadius: '50%',
                  border: '2px solid var(--accent-subtle)',
                  borderTopColor: 'var(--accent-primary)',
                  animation: 'ptk-spin 0.75s linear infinite',
                }}
              />
              <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--accent-primary)' }}>
                {streamingText ? 'Streaming AI Remediation…' : 'Synthesizing tailored security fix…'}
              </span>
            </div>
            <button
              type="button"
              onClick={handleStop}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
                padding: '3px 8px',
                fontSize: 11,
                fontWeight: 600,
                color: 'var(--sev-critical)',
                backgroundColor: 'var(--sev-critical-bg)',
                border: '1px solid var(--sev-critical-border)',
                borderRadius: 'var(--radius-sm)',
                cursor: 'pointer',
              }}
            >
              Stop
            </button>
          </div>

          {streamingText ? (
            <div
              ref={streamContainerRef}
              style={{
                padding: '12px 14px',
                borderRadius: 'var(--radius-md)',
                backgroundColor: 'var(--bg-elevated)',
                border: '1px solid var(--border-default)',
                fontSize: 12.5,
                lineHeight: 1.6,
                color: 'var(--text-secondary)',
                maxHeight: 400,
                overflowY: 'auto',
              }}
            >
              {parseCodeBlocks(streamingText).map((p, idx) =>
                p.type === 'code' ? (
                  <CodeBlock key={idx} code={p.content} />
                ) : (
                  <p key={idx} style={{ margin: '0 0 6px', whiteSpace: 'pre-wrap' }}>
                    {parseInlineCode(p.content)}
                  </p>
                )
              )}
              <span
                style={{
                  display: 'inline-block',
                  width: 6,
                  height: 14,
                  backgroundColor: 'var(--accent-primary)',
                  marginLeft: 4,
                  verticalAlign: 'middle',
                  animation: 'spcard-ping 0.8s infinite',
                }}
              />
            </div>
          ) : (
            <div style={{ textAlign: 'center', padding: '24px 16px' }}>
              <p style={{ fontSize: 11, color: 'var(--text-muted)', margin: 0 }}>
                Connecting to AI reasoning engine to analyze vulnerability vector and target architecture…
              </p>
            </div>
          )}
        </div>
      )}

      {/* Structured Content View */}
      {data && !loading && (
        <div>
          {isStructured(data) ? (
            <StructuredRemediation data={data} compact={compact} />
          ) : (
            <LegacyContent data={data} compact={compact} />
          )}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', marginTop: 12 }}>
            <button
              type="button"
              onClick={regenerate}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
                height: 26,
                padding: '0 10px',
                fontSize: 11,
                fontWeight: 500,
                color: 'var(--text-secondary)',
                background: 'var(--bg-elevated)',
                border: '1px solid var(--border-default)',
                borderRadius: 'var(--radius-sm)',
                cursor: 'pointer',
                fontFamily: 'var(--font-sans)',
              }}
            >
              <ArrowClockwise size={11} />
              Regenerate Plan
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
