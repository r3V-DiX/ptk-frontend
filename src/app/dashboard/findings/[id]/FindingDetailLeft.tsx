'use client';
// src/app/dashboard/findings/[id]/FindingDetailLeft.tsx
// Left column: Description, AI Remediation, Evidence & PoC, Notes, Comments.

import React, { useState } from 'react';
import {
  FileText,
  Sparkle,
  Code,
  ChatCircleText,
  Check,
  FloppyDisk,
  ShieldCheck,
  Terminal,
  Copy,
} from '@phosphor-icons/react';
import type { Finding } from '@/lib/types/index';
import { findingsAPI } from '@/features/findings/services/findings.service';
import { AIAnalysisPanel } from '@/components/investigation/AIAnalysisPanel';
import FindingCommentsPanel from '@/components/findings/FindingCommentsPanel';
import { generateCurlCommand } from '@/lib/utils/curl-reproducer';

interface Props {
  finding: Finding;
  findingId: string;
  status: Finding['status'];
}

const CardHeader = ({
  icon,
  title,
  right,
}: {
  icon: React.ReactNode;
  title: string;
  right?: React.ReactNode;
}) => (
  <div
    style={{
      padding: '12px 18px',
      borderBottom: '1px solid var(--border-default)',
      background: 'var(--bg-elevated)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
    }}
  >
    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
      {icon}
      <span
        style={{
          fontSize: 11,
          fontWeight: 700,
          textTransform: 'uppercase',
          letterSpacing: '0.07em',
          color: 'var(--text-muted)',
        }}
      >
        {title}
      </span>
    </div>
    {right}
  </div>
);

const cardStyle: React.CSSProperties = {
  background: 'var(--bg-card)',
  border: '1px solid var(--border-default)',
  borderRadius: 'var(--radius-lg)',
  overflow: 'hidden',
  marginBottom: 20,
};

function renderDescription(desc: string) {
  if (desc.length <= 200) {
    return <p style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.7, margin: 0 }}>{desc}</p>;
  }
  const paras = desc.split(/\.\s+/).filter(Boolean);
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      {paras.map((p, i) => (
        <p key={i} style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.7, margin: 0 }}>
          {p}{!p.endsWith('.') ? '.' : ''}
        </p>
      ))}
    </div>
  );
}

export default function FindingDetailLeft({ finding, findingId, status }: Props) {
  const [notes, setNotes] = useState(finding.notes ?? '');
  const [savingNotes, setSavingNotes] = useState(false);
  const [notesSaved, setNotesSaved] = useState(false);
  const [copiedCurl, setCopiedCurl] = useState(false);

  const curlCmd = React.useMemo(() => generateCurlCommand(finding), [finding]);

  const copyCurl = () => {
    if (!curlCmd) return;
    navigator.clipboard.writeText(curlCmd);
    setCopiedCurl(true);
    setTimeout(() => setCopiedCurl(false), 2000);
  };

  const saveNotes = async () => {
    setSavingNotes(true);
    try {
      await findingsAPI.update(findingId, { notes });
      setNotesSaved(true);
      setTimeout(() => setNotesSaved(false), 1500);
    } finally {
      setSavingNotes(false);
    }
  };

  const raw = finding.ai_remediation as Record<string, unknown> | null;
  const initialAI = raw && !raw.__error__ ? (raw as unknown as Parameters<typeof AIAnalysisPanel>[0]['initialData']) : null;

  return (
    <div style={{ display: 'flex', flexDirection: 'column' }}>
      {/* Card 1 — Description & Technical Overview */}
      <div style={cardStyle}>
        <CardHeader icon={<FileText size={14} color="var(--text-muted)" />} title="Technical Analysis & Scope" />
        <div style={{ padding: 18 }}>
          {finding.description ? (
            renderDescription(finding.description)
          ) : (
            <p style={{ fontSize: 13, color: 'var(--text-muted)', fontStyle: 'italic', margin: 0 }}>
              No detailed technical description recorded for this finding.
            </p>
          )}
        </div>
      </div>

      {/* Card 2 — AI Fix Recommendation (On-demand) */}
      {status !== 'false_positive' && (
        <div style={cardStyle}>
          <CardHeader
            icon={<Sparkle size={14} weight="fill" color="var(--accent-primary)" />}
            title="AI Security Copilot & Remediation"
            right={
              <span style={{ fontSize: 10, color: 'var(--accent-primary)', fontWeight: 600 }}>
                On-Demand Analysis
              </span>
            }
          />
          <div style={{ padding: 18 }}>
            <AIAnalysisPanel findingId={findingId} initialData={initialAI} />
          </div>
        </div>
      )}

      {/* Card 3 — Evidence, Multi-Engine Corroboration & 1-Click cURL Reproducer */}
      {(finding.evidence || finding.target) && (
        <div style={cardStyle}>
          <CardHeader
            icon={<Code size={14} color="var(--text-muted)" />}
            title="Proof of Concept & Reproducer"
            right={
              curlCmd ? (
                <button
                  type="button"
                  onClick={copyCurl}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 5,
                    padding: '4px 10px',
                    borderRadius: 'var(--radius-sm)',
                    border: '1px solid var(--border-default)',
                    background: copiedCurl ? 'var(--status-success-bg)' : 'var(--bg-elevated)',
                    color: copiedCurl ? 'var(--status-success)' : 'var(--text-primary)',
                    fontSize: 11,
                    fontWeight: 600,
                    cursor: 'pointer',
                    transition: 'all 0.15s',
                  }}
                  title="Copy ready-to-run cURL command"
                >
                  {copiedCurl ? <Check size={12} weight="bold" /> : <Copy size={12} />}
                  {copiedCurl ? 'cURL Copied!' : 'Copy cURL'}
                </button>
              ) : undefined
            }
          />
          <div style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 14 }}>
            {curlCmd && (
              <div>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                    marginBottom: 6,
                    fontSize: 11,
                    fontWeight: 700,
                    color: 'var(--accent-primary)',
                    textTransform: 'uppercase',
                    letterSpacing: '0.05em',
                  }}
                >
                  <Terminal size={13} weight="bold" />
                  1-Click Terminal Reproduction
                </div>
                <pre
                  style={{
                    background: 'var(--bg-base)',
                    border: '1px solid var(--border-subtle)',
                    borderRadius: 'var(--radius-sm)',
                    padding: '12px 14px',
                    fontFamily: 'var(--font-mono)',
                    fontSize: 12,
                    color: 'var(--accent-primary-text)',
                    lineHeight: 1.5,
                    overflowX: 'auto',
                    whiteSpace: 'pre-wrap',
                    wordBreak: 'break-all',
                    margin: 0,
                  }}
                >
                  {curlCmd}
                </pre>
              </div>
            )}

            {finding.evidence && (
              <div>
                <div
                  style={{
                    marginBottom: 6,
                    fontSize: 11,
                    fontWeight: 700,
                    color: 'var(--text-muted)',
                    textTransform: 'uppercase',
                    letterSpacing: '0.05em',
                  }}
                >
                  Raw Scanner Output & Evidence
                </div>
                <pre
                  style={{
                    background: 'var(--bg-base)',
                    border: '1px solid var(--border-default)',
                    borderRadius: 'var(--radius-sm)',
                    padding: '14px 16px',
                    fontFamily: 'var(--font-mono)',
                    fontSize: 12,
                    color: 'var(--text-primary)',
                    lineHeight: 1.6,
                    overflowX: 'auto',
                    whiteSpace: 'pre-wrap',
                    wordBreak: 'break-all',
                    maxHeight: 350,
                    overflowY: 'auto',
                    margin: 0,
                  }}
                >
                  {finding.evidence}
                </pre>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Card 4 — Security Notes */}
      <div style={cardStyle}>
        <CardHeader
          icon={<FileText size={14} color="var(--text-muted)" />}
          title="Analyst Investigation Notes"
        />
        <div style={{ padding: 18 }}>
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Add internal SOC notes, mitigation progress, or team remarks…"
            style={{
              width: '100%',
              minHeight: 88,
              padding: '10px 12px',
              background: 'var(--bg-elevated)',
              border: '1px solid var(--border-default)',
              borderRadius: 'var(--radius-sm)',
              fontSize: 13,
              fontFamily: 'var(--font-sans)',
              color: 'var(--text-primary)',
              resize: 'vertical',
              outline: 'none',
              boxSizing: 'border-box',
            }}
          />
          <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 10 }}>
            <button
              type="button"
              onClick={saveNotes}
              disabled={savingNotes}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                height: 30,
                padding: '0 16px',
                borderRadius: 'var(--radius-sm)',
                border: 'none',
                background: notesSaved ? 'var(--status-success-bg)' : 'var(--accent-primary)',
                color: notesSaved ? 'var(--status-success)' : 'var(--text-inverse)',
                fontSize: 12,
                fontWeight: 600,
                cursor: savingNotes ? 'not-allowed' : 'pointer',
                fontFamily: 'var(--font-sans)',
                opacity: savingNotes ? 0.7 : 1,
                transition: 'all 0.15s',
              }}
            >
              {notesSaved ? (
                <>
                  <Check size={12} weight="bold" />
                  Saved
                </>
              ) : (
                <>
                  <FloppyDisk size={12} weight="bold" />
                  {savingNotes ? 'Saving…' : 'Save Notes'}
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Card 5 — Activity & Comment Feed */}
      <div style={cardStyle}>
        <CardHeader
          icon={<ChatCircleText size={14} color="var(--text-muted)" />}
          title="Team Activity & Timeline"
        />
        <div style={{ padding: 18 }}>
          <FindingCommentsPanel findingId={findingId} />
        </div>
      </div>
    </div>
  );
}
