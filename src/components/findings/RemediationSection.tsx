'use client';

import React, { useState } from 'react';
import { Sparkles, Copy, Check, RefreshCw, Shield, Terminal, CheckCircle } from 'lucide-react';
import { findingsAPI } from '@/features/findings/services/findings.service';

interface RemediationData {
  what_it_means?: string;
  steps?:         string[];
  verify?:        string;
  docker_note?:   string | null;
  text?:          string;
  generated_at:   string;
  model:          string;
}

interface Props {
  findingId:           string;
  existingRemediation: RemediationData | null;
}

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  const handle = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch { /* silent */ }
  };
  return (
    <button
      onClick={handle}
      style={{
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        width: 24, height: 24, borderRadius: 'var(--radius-sm)',
        cursor: 'pointer', flexShrink: 0,
        color: copied ? 'var(--status-success)' : 'var(--text-muted)',
        backgroundColor: 'transparent',
        border: '1px solid var(--border-default)',
        transition: 'all 0.12s',
      }}
      onMouseEnter={e => {
        (e.currentTarget as HTMLElement).style.borderColor = 'var(--border-strong)';
        (e.currentTarget as HTMLElement).style.backgroundColor = 'var(--bg-card)';
      }}
      onMouseLeave={e => {
        (e.currentTarget as HTMLElement).style.borderColor = 'var(--border-default)';
        (e.currentTarget as HTMLElement).style.backgroundColor = 'transparent';
      }}
    >
      {copied ? <Check size={11} /> : <Copy size={11} />}
    </button>
  );
}

function StructuredRemediation({ data }: { data: RemediationData }) {
  const fullText = [
    data.what_it_means && `What it means:\n${data.what_it_means}`,
    data.steps?.length && `Steps:\n${data.steps.map((s, i) => `${i + 1}. ${s}`).join('\n')}`,
    data.verify && `Verify:\n${data.verify}`,
    data.docker_note && `Docker:\n${data.docker_note}`,
  ].filter(Boolean).join('\n\n');

  const [fullCopied, setFullCopied] = useState(false);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>

      {data.what_it_means && (
        <div>
          <p style={{
            fontSize: 11, fontWeight: 600, textTransform: 'uppercase',
            letterSpacing: '0.06em', color: 'var(--text-muted)',
            margin: '0 0 8px',
          }}>
            What this means
          </p>
          <p style={{ fontSize: 13, lineHeight: 1.7, color: 'var(--text-secondary)', margin: 0 }}>
            {data.what_it_means}
          </p>
        </div>
      )}

      {data.steps && data.steps.length > 0 && (
        <div>
          <p style={{
            fontSize: 11, fontWeight: 600, textTransform: 'uppercase',
            letterSpacing: '0.06em', color: 'var(--accent-primary)',
            margin: '0 0 10px',
            display: 'flex', alignItems: 'center', gap: 6,
          }}>
            <Shield size={11} />
            How to fix
          </p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {data.steps.map((step, idx) => (
              <div key={idx} style={{
                display: 'flex', alignItems: 'flex-start', gap: 12,
                padding: '10px 14px', borderRadius: 'var(--radius-md)',
                backgroundColor: 'var(--bg-primary)',
                border: '1px solid var(--border-default)',
              }}>
                <span style={{
                  width: 20, height: 20, borderRadius: 'var(--radius-sm)',
                  backgroundColor: 'var(--accent-subtle)',
                  border: '1px solid var(--accent-border)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: 10, fontWeight: 700, color: 'var(--accent-primary)',
                  flexShrink: 0, marginTop: 1,
                }}>
                  {idx + 1}
                </span>
                <code style={{
                  fontFamily: 'var(--font-mono)',
                  fontSize: 12, lineHeight: 1.7,
                  color: 'var(--text-secondary)', flex: 1,
                  whiteSpace: 'pre-wrap', wordBreak: 'break-word',
                }}>
                  {step}
                </code>
                <CopyButton text={step} />
              </div>
            ))}
          </div>
        </div>
      )}

      {data.docker_note && (
        <div>
          <p style={{
            fontSize: 11, fontWeight: 600, textTransform: 'uppercase',
            letterSpacing: '0.06em', color: 'var(--text-muted)',
            margin: '0 0 8px',
            display: 'flex', alignItems: 'center', gap: 6,
          }}>
            <Terminal size={11} />
            Docker Note
          </p>
          <div style={{
            padding: '10px 14px', borderRadius: 'var(--radius-md)',
            backgroundColor: 'var(--bg-primary)',
            border: '1px solid var(--border-default)',
            borderLeft: '3px solid var(--accent-primary)',
          }}>
            <code style={{
              fontFamily: 'var(--font-mono)',
              fontSize: 12, lineHeight: 1.7,
              color: 'var(--text-secondary)',
              whiteSpace: 'pre-wrap', wordBreak: 'break-word',
            }}>
              {data.docker_note}
            </code>
          </div>
        </div>
      )}

      {data.verify && (
        <div>
          <p style={{
            fontSize: 11, fontWeight: 600, textTransform: 'uppercase',
            letterSpacing: '0.06em', color: 'var(--text-muted)',
            margin: '0 0 8px',
            display: 'flex', alignItems: 'center', gap: 6,
          }}>
            <CheckCircle size={11} />
            How to verify
          </p>
          <div style={{
            display: 'flex', alignItems: 'flex-start', gap: 10,
            padding: '10px 14px', borderRadius: 'var(--radius-md)',
            backgroundColor: 'var(--accent-subtle)',
            border: '1px solid var(--accent-border)',
          }}>
            <p style={{ fontSize: 13, lineHeight: 1.7, color: 'var(--text-secondary)', margin: 0 }}>
              {data.verify}
            </p>
          </div>
        </div>
      )}

      {/* Footer */}
      <div style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        paddingTop: 12, borderTop: '1px solid var(--border-default)',
        gap: 8,
      }}>
        <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
          Powered by R-Kavach
          {data.generated_at && (
            <> · {new Date(data.generated_at).toLocaleDateString(undefined, {
              month: 'short', day: 'numeric', year: 'numeric',
            })}</>
          )}
        </span>
        <button
          onClick={() => {
            navigator.clipboard.writeText(fullText).catch(() => {});
            setFullCopied(true);
            setTimeout(() => setFullCopied(false), 2000);
          }}
          style={{
            display: 'flex', alignItems: 'center', gap: 5,
            fontSize: 11, fontWeight: 500, padding: '4px 10px',
            borderRadius: 'var(--radius-sm)', cursor: 'pointer',
            color: fullCopied ? 'var(--status-success)' : 'var(--text-muted)',
            backgroundColor: 'transparent',
            border: '1px solid var(--border-default)',
            fontFamily: 'var(--font-sans)',
            transition: 'all 0.12s',
          }}
        >
          {fullCopied ? <Check size={11} /> : <Copy size={11} />}
          {fullCopied ? 'Copied' : 'Copy all'}
        </button>
      </div>
    </div>
  );
}

export default function RemediationSection({ findingId, existingRemediation }: Props) {
  const [remediation, setRemediation] = useState<RemediationData | null>(existingRemediation);
  const [loading,     setLoading]     = useState(false);
  const [error,       setError]       = useState<string | null>(null);

  const isStructured = (d: RemediationData) =>
    !!(d.steps?.length || d.what_it_means || d.verify);

  const handleGenerate = async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await findingsAPI.getRemediation(findingId);
      setRemediation(result);
    } catch (e: unknown) {
      const axiosErr = e as {
        response?: { status?: number; data?: { detail?: string; error?: { message?: string } } };
      };
      const status = axiosErr?.response?.status;
      const detail = axiosErr?.response?.data?.detail ?? axiosErr?.response?.data?.error?.message;
      let msg: string;
      if (status === 429 || detail?.toLowerCase().includes('quota')) {
        msg = 'Daily AI quota reached. Remediation will be available again tomorrow.';
      } else if (status === 503) {
        msg = 'AI remediation is temporarily unavailable. Please try again shortly.';
      } else if (detail) {
        msg = detail;
      } else if (e instanceof Error) {
        msg = e.message;
      } else {
        msg = 'Failed to generate remediation. Please try again.';
      }
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  // ── Not yet generated ──────────────────────────────────────────────────────
  if (!remediation) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <p style={{
          fontSize: 11, fontWeight: 600, textTransform: 'uppercase',
          letterSpacing: '0.06em', color: 'var(--text-muted)', margin: 0,
        }}>
          AI Remediation
        </p>

        {error && (
          <div style={{
            display: 'flex', alignItems: 'flex-start', gap: 8,
            fontSize: 12, padding: '10px 14px',
            color: 'var(--danger)',
            backgroundColor: 'var(--danger-dim)',
            border: '1px solid var(--danger-border)',
            borderRadius: 'var(--radius-sm)',
          }}>
            {error}
          </div>
        )}

        <button
          onClick={handleGenerate}
          disabled={loading}
          style={{
            display: 'inline-flex', alignItems: 'center', gap: 8,
            padding: '9px 16px', borderRadius: 'var(--radius-md)',
            fontSize: 13, fontWeight: 600, cursor: loading ? 'not-allowed' : 'pointer',
            color: loading ? 'var(--text-muted)' : 'var(--accent-primary)',
            backgroundColor: 'var(--accent-subtle)',
            border: '1px solid var(--accent-border)',
            opacity: loading ? 0.7 : 1,
            fontFamily: 'var(--font-sans)',
            transition: 'opacity 0.15s',
            alignSelf: 'flex-start',
          }}
        >
          {loading ? (
            <>
              <div style={{
                width: 14, height: 14, borderRadius: '50%',
                border: '2px solid var(--accent-primary)', borderTopColor: 'transparent',
                animation: 'sd-spin 0.75s linear infinite',
                flexShrink: 0,
              }} />
              Generating fix guide...
            </>
          ) : (
            <>
              <Sparkles size={14} />
              Generate fix guide
            </>
          )}
        </button>

        <p style={{ fontSize: 11, color: 'var(--text-muted)', margin: 0 }}>
          Powered by R-Kavach
        </p>
      </div>
    );
  }

  // ── Legacy flat text ─────────────────────────────────────────────────────
  if (!isStructured(remediation) && remediation.text) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <p style={{
            fontSize: 11, fontWeight: 600, textTransform: 'uppercase',
            letterSpacing: '0.06em', color: 'var(--text-muted)', margin: 0,
          }}>
            AI Remediation
          </p>
          <button
            onClick={() => { setRemediation(null); setError(null); }}
            style={{
              display: 'flex', alignItems: 'center', gap: 5,
              fontSize: 11, fontWeight: 500, padding: '4px 10px',
              borderRadius: 'var(--radius-sm)', cursor: 'pointer',
              color: 'var(--text-muted)',
              backgroundColor: 'transparent',
              border: '1px solid var(--border-default)',
              fontFamily: 'var(--font-sans)',
            }}
          >
            <RefreshCw size={11} />
            Regenerate
          </button>
        </div>
        <pre style={{
          fontFamily: 'var(--font-mono)',
          fontSize: 12, lineHeight: 1.7,
          padding: '14px 16px',
          backgroundColor: 'var(--bg-primary)',
          border: '1px solid var(--border-default)',
          borderRadius: 'var(--radius-md)',
          color: 'var(--text-secondary)',
          whiteSpace: 'pre-wrap', wordBreak: 'break-word',
          margin: 0,
        }}>
          {remediation.text}
        </pre>
        <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
          Powered by R-Kavach · {new Date(remediation.generated_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
        </span>
      </div>
    );
  }

  // ── Structured (new format) ────────────────────────────────────────────────
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <p style={{
          fontSize: 11, fontWeight: 600, textTransform: 'uppercase',
          letterSpacing: '0.06em', color: 'var(--text-muted)', margin: 0,
          display: 'flex', alignItems: 'center', gap: 6,
        }}>
          <Sparkles size={12} color="var(--accent-primary)" />
          AI Remediation
        </p>
        <button
          onClick={() => { setRemediation(null); setError(null); }}
          style={{
            display: 'flex', alignItems: 'center', gap: 5,
            fontSize: 11, fontWeight: 500, padding: '4px 10px',
            borderRadius: 'var(--radius-sm)', cursor: 'pointer',
            color: 'var(--text-muted)',
            backgroundColor: 'transparent',
            border: '1px solid var(--border-default)',
            fontFamily: 'var(--font-sans)',
          }}
        >
          <RefreshCw size={11} />
          Regenerate
        </button>
      </div>
      <StructuredRemediation data={remediation} />
    </div>
  );
}
