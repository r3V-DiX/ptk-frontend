'use client';
// src/app/dashboard/findings/[id]/FindingDetailLeft.tsx
// Left column: Description, AI Remediation, Evidence & PoC, Notes, Comments.

import React, { useState, useEffect } from 'react';
import {
  FileText,
  Sparkle,
  Code,
  ChatCircleText,
  Check,
  FloppyDisk,
  ShieldCheck,
  ShieldWarning,
  Bug,
  Terminal,
  Copy,
  Flame,
  ArrowSquareOut,
  TextAlignLeft,
} from '@phosphor-icons/react';
import type { Finding } from '@/lib/types/index';
import { findingsAPI } from '@/features/findings/services/findings.service';
import { exploitsAPI, type ExploitItem } from '@/features/exploits/services/exploits.service';
import { ExploitCodeModal } from '@/features/exploits/components/ExploitCodeModal';
import { AIAnalysisPanel } from '@/components/investigation/AIAnalysisPanel';
import FindingCommentsPanel from '@/components/findings/FindingCommentsPanel';
import { generateCurlCommand } from '@/lib/utils/curl-reproducer';
import { useToast } from '@/contexts/toast-context';
import { logger } from '@/lib/utils/logger';
import { extractApiError } from '@/lib/utils/api-error';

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
  const [notesError, setNotesError] = useState<string | null>(null);
  const [copiedCurl, setCopiedCurl] = useState(false);
  const [cveExploits, setCveExploits] = useState<ExploitItem[]>([]);
  const [selectedExploit, setSelectedExploit] = useState<ExploitItem | null>(null);
  const [wrapEvidence, setWrapEvidence] = useState(true);
  const toast = useToast();

  const rawMeta = (finding.meta_info || (finding as any).metadata || {}) as Record<string, any>;
  const exploitIntel = rawMeta.exploit_intel;

  useEffect(() => {
    if (exploitIntel) return;
    const cves = new Set<string>();
    (finding.cve_ids || []).forEach((c) => {
      if (c && typeof c === 'string') cves.add(c.trim().toUpperCase());
    });
    // Regex fallback
    const textToSearch = `${finding.title || ''} ${finding.description || ''}`;
    const matches = textToSearch.match(/CVE-\d{4}-\d{4,8}/gi);
    if (matches) {
      matches.forEach((m) => cves.add(m.toUpperCase()));
    }

    const cveList = Array.from(cves);
    if (cveList.length > 0) {
      exploitsAPI
        .lookupBatchCves(cveList)
        .then((res) => {
          if (res.exploits && res.exploits.length > 0) {
            setCveExploits(res.exploits);
          }
        })
        .catch(() => {});
    }
  }, [finding.cve_ids, finding.title, finding.description, exploitIntel]);

  const curlCmd = React.useMemo(() => generateCurlCommand(finding), [finding]);

  const copyCurl = () => {
    if (!curlCmd) return;
    navigator.clipboard.writeText(curlCmd);
    setCopiedCurl(true);
    setTimeout(() => setCopiedCurl(false), 2000);
  };

  const saveNotes = async () => {
    setSavingNotes(true);
    setNotesError(null);
    try {
      await findingsAPI.update(findingId, { notes });
      setNotesSaved(true);
      setNotesError(null);
      setTimeout(() => setNotesSaved(false), 1500);
    } catch (err: unknown) {
      const errMsg = extractApiError(err, 'Failed to save notes');
      setNotesError(errMsg);
      toast?.error('Failed to save notes', errMsg);
      logger.error('Failed to save finding notes', { findingId, err });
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
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    marginBottom: 6,
                  }}
                >
                  <div
                    style={{
                      fontSize: 11,
                      fontWeight: 700,
                      color: 'var(--text-muted)',
                      textTransform: 'uppercase',
                      letterSpacing: '0.05em',
                    }}
                  >
                    Raw Scanner Output & Evidence
                  </div>

                  <button
                    type="button"
                    onClick={() => setWrapEvidence((prev) => !prev)}
                    title={wrapEvidence ? 'Disable line wrap (enable horizontal scroll)' : 'Wrap long lines'}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-semibold rounded-md border transition-all cursor-pointer shadow-2xs ${
                      wrapEvidence
                        ? 'bg-[var(--accent-subtle)] text-[var(--accent-primary-text)] border-[var(--accent-border)]'
                        : 'bg-[var(--bg-card)] text-[var(--text-muted)] hover:text-[var(--text-primary)] border-[var(--border-default)]'
                    }`}
                  >
                    <TextAlignLeft size={12} weight={wrapEvidence ? 'bold' : 'regular'} />
                    <span>{wrapEvidence ? 'Wrapped' : 'No Wrap'}</span>
                  </button>
                </div>
                <pre
                  className="scrollbar-thin select-text"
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
                    overflowY: 'auto',
                    whiteSpace: wrapEvidence ? 'pre-wrap' : 'pre',
                    wordBreak: wrapEvidence ? 'break-all' : 'normal',
                    maxHeight: 480,
                    margin: 0,
                    scrollbarWidth: 'thin',
                    scrollbarColor: 'var(--border-strong) var(--bg-base)',
                  }}
                >
                  {finding.evidence}
                </pre>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Card 3.5 — Exploit Intelligence & Known Weaponization */}
      {(exploitIntel?.has_known_exploit || (cveExploits && cveExploits.length > 0)) ? (
        <div style={cardStyle}>
          <CardHeader
            icon={<Flame size={14} color="#f87171" weight="fill" />}
            title="Exploit Intelligence & Weaponization Radar"
            right={
              <span
                style={{
                  fontSize: 11,
                  fontWeight: 700,
                  padding: '2px 8px',
                  borderRadius: 4,
                  background: exploitIntel?.is_cisa_kev ? 'rgba(239, 68, 68, 0.2)' : 'rgba(99, 102, 241, 0.15)',
                  color: exploitIntel?.is_cisa_kev ? '#ef4444' : '#818cf8',
                  border: exploitIntel?.is_cisa_kev ? '1px solid rgba(239, 68, 68, 0.4)' : '1px solid rgba(99, 102, 241, 0.3)',
                }}
              >
                {exploitIntel?.is_cisa_kev ? 'CISA KEV Actively Exploited' : 'Public Exploit Available'}
              </span>
            }
          />
          <div style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.5 }}>
              Publicly weaponized exploits or Proof-of-Concept (PoC) scripts have been indexed for the vulnerabilities identified in this finding:
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {(exploitIntel?.exploits || cveExploits || []).map((exp: any, i: number) => (
                <div
                  key={i}
                  style={{
                    background: 'var(--bg-elevated)',
                    border: '1px solid var(--border-default)',
                    borderRadius: 'var(--radius-sm)',
                    padding: '12px 14px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 12,
                    flexWrap: 'wrap',
                  }}
                >
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                      <span
                        style={{
                          fontSize: 11,
                          fontWeight: 700,
                          padding: '1px 6px',
                          borderRadius: 3,
                          background: 'var(--accent-primary)',
                          color: '#fff',
                        }}
                      >
                        EDB-{exp.edb_id || exp.id}
                      </span>
                      {exp.platform && (
                        <span style={{ fontSize: 11, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                          {exp.platform} / {exp.type}
                        </span>
                      )}
                    </div>
                    <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)' }}>
                      {exp.title}
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <button
                      type="button"
                      onClick={() => setSelectedExploit(exp)}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 5,
                        fontSize: 12,
                        fontWeight: 600,
                        padding: '5px 10px',
                        borderRadius: 5,
                        background: 'var(--bg-card)',
                        border: '1px solid var(--border-default)',
                        color: 'var(--text-primary)',
                        cursor: 'pointer',
                      }}
                    >
                      <Code size={13} weight="bold" />
                      View PoC
                    </button>
                    {exp.source_url && (exp.source_url.startsWith('https://') || exp.source_url.startsWith('http://')) && (
                      <a
                        href={exp.source_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{
                          fontSize: 12,
                          color: 'var(--accent-primary)',
                          textDecoration: 'none',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 4,
                        }}
                      >
                        EDB <ArrowSquareOut size={12} />
                      </a>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : ['critical', 'high', 'medium'].includes(finding.severity?.toLowerCase()) ? (
        <div style={cardStyle}>
          <CardHeader
            icon={<ShieldWarning size={14} color="#f59e0b" weight="fill" />}
            title="Exploitability & Threat Posture Radar"
            right={
              <span
                style={{
                  fontSize: 11,
                  fontWeight: 700,
                  padding: '2px 8px',
                  borderRadius: 4,
                  background: finding.severity === 'critical' ? 'rgba(239, 68, 68, 0.15)' : 'rgba(245, 158, 11, 0.15)',
                  color: finding.severity === 'critical' ? '#ef4444' : '#f59e0b',
                  border: finding.severity === 'critical' ? '1px solid rgba(239, 68, 68, 0.3)' : '1px solid rgba(245, 158, 11, 0.3)',
                  textTransform: 'uppercase',
                }}
              >
                {finding.severity === 'critical' ? 'High Exploit Potential (85%)' : finding.severity === 'high' ? 'Elevated Attack Surface (60%)' : 'Moderate Exploit Risk (25%)'}
              </span>
            }
          />
          <div style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.5 }}>
              This vulnerability creates an attack surface that can be leveraged by threat actors. Query public intelligence feeds for targeted exploit techniques:
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <a
                href={`https://www.exploit-db.com/search?q=${encodeURIComponent(finding.title.split(' - ')[0].split(':')[0].trim())}`}
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  fontSize: 12,
                  fontWeight: 600,
                  padding: '7px 12px',
                  borderRadius: 'var(--radius-sm)',
                  background: 'var(--bg-elevated)',
                  border: '1px solid var(--border-default)',
                  color: 'var(--text-primary)',
                  textDecoration: 'none',
                }}
              >
                <Bug size={13} color="#f59e0b" />
                Exploit-DB Live Archive
                <ArrowSquareOut size={12} color="var(--text-muted)" />
              </a>
              <a
                href={`https://github.com/advisories?query=${encodeURIComponent(finding.title.split(' - ')[0].split(':')[0].trim())}`}
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  fontSize: 12,
                  fontWeight: 600,
                  padding: '7px 12px',
                  borderRadius: 'var(--radius-sm)',
                  background: 'var(--bg-elevated)',
                  border: '1px solid var(--border-default)',
                  color: 'var(--text-primary)',
                  textDecoration: 'none',
                }}
              >
                <Code size={13} color="#6366f1" />
                GitHub PoCs &amp; Advisories
                <ArrowSquareOut size={12} color="var(--text-muted)" />
              </a>
            </div>
          </div>
        </div>
      ) : null}

      {/* Card 4 — Security Notes */}
      <div style={cardStyle}>
        <CardHeader
          icon={<FileText size={14} color="var(--text-muted)" />}
          title="Analyst Investigation Notes"
        />
        <div style={{ padding: 18 }}>
          <textarea
            value={notes}
            onChange={(e) => {
              setNotes(e.target.value);
              if (notesError) setNotesError(null);
            }}
            placeholder="Add internal SOC notes, mitigation progress, or team remarks…"
            style={{
              width: '100%',
              minHeight: 88,
              padding: '10px 12px',
              background: 'var(--bg-elevated)',
              border: notesError ? '1px solid var(--status-critical-border, rgba(244,63,94,0.4))' : '1px solid var(--border-default)',
              borderRadius: 'var(--radius-sm)',
              fontSize: 13,
              fontFamily: 'var(--font-sans)',
              color: 'var(--text-primary)',
              resize: 'vertical',
              outline: 'none',
              boxSizing: 'border-box',
            }}
          />
          {notesError && (
            <div className="flex items-center justify-between gap-2 p-2.5 mt-2 rounded-lg bg-rose-500/10 border border-rose-500/20 text-xs text-rose-300">
              <span className="truncate">{notesError}</span>
              <button
                type="button"
                onClick={saveNotes}
                disabled={savingNotes}
                className="inline-flex items-center gap-1 font-semibold text-rose-200 hover:text-rose-100 bg-rose-500/20 hover:bg-rose-500/30 px-2 py-1 rounded transition-colors cursor-pointer shrink-0 disabled:opacity-50"
              >
                <span>{savingNotes ? 'Retrying…' : 'Retry Save'}</span>
              </button>
            </div>
          )}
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
                background: notesSaved ? 'var(--status-success-bg)' : notesError ? 'var(--status-critical-bg, #e11d48)' : 'var(--accent-primary)',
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
                  {savingNotes ? 'Saving…' : notesError ? 'Retry Save' : 'Save Notes'}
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

      {selectedExploit && (
        <ExploitCodeModal
          exploit={selectedExploit}
          onClose={() => setSelectedExploit(null)}
        />
      )}
    </div>
  );
}
