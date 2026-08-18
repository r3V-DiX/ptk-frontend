'use client';
// src/components/scans/ScanInsightsCard.tsx

import React, {
  useState,
  useCallback,
  useRef,
  useMemo,
  memo,
  useEffect,
} from 'react';
import axios from 'axios';
import { ChevronDown, ChevronRight, Sparkles, Check, Shield, AlertTriangle, Zap } from 'lucide-react';
import { ptkClient } from '@/lib/api/client';

// ── Types ─────────────────────────────────────────────────────────────────────

interface FindingAnalysis {
  title:                   string;
  tool:                    string;
  what_it_means:           string;
  how_it_can_be_exploited: string;
  fix:                     string;
}

interface Insights {
  overall_risk:      'critical' | 'high' | 'medium' | 'low' | 'info';
  summary:           string;
  critical_findings: FindingAnalysis[];
  high_findings:     FindingAnalysis[];
  medium_summary:    string | null;
  priority_actions:  string[];
  positive_notes:    string | null;
  generated_at?:     string;
  model?:            string;
  findings_count?:   number;
  open_count?:       number;
  _parse_failed?:    boolean;
  _generating?:      boolean;
}

interface Props {
  scanId:           string;
  initialInsights?: Insights | null;
}

type UIState = 'idle' | 'loading' | 'pending' | 'ready' | 'unavailable' | 'error';

// ── Polling config ─────────────────────────────────────────────────────────────
const MAX_POLL_ATTEMPTS = 20;
const BASE_POLL_MS      = 1500;
const MAX_POLL_MS       = 10_000;

function backoffMs(attempt: number): number {
  return Math.min(BASE_POLL_MS * Math.pow(1.6, attempt), MAX_POLL_MS);
}

// ── Design tokens ─────────────────────────────────────────────────────────────

const RISK: Record<string, {
  accent: string; border: string; bg: string;
  label: string; dot: string;
}> = {
  critical: {
    accent: 'var(--sev-critical-text)',
    border: 'var(--sev-critical-border)',
    bg:     'var(--sev-critical-bg)',
    label:  'Critical',
    dot:    'var(--sev-critical-dot)',
  },
  high: {
    accent: 'var(--sev-high-text)',
    border: 'var(--sev-high-border)',
    bg:     'var(--sev-high-bg)',
    label:  'High',
    dot:    'var(--sev-high-dot)',
  },
  medium: {
    accent: 'var(--sev-medium-text)',
    border: 'var(--sev-medium-border)',
    bg:     'var(--sev-medium-bg)',
    label:  'Medium',
    dot:    'var(--sev-medium-dot)',
  },
  low: {
    accent: 'var(--sev-low-text)',
    border: 'var(--sev-low-border)',
    bg:     'var(--sev-low-bg)',
    label:  'Low',
    dot:    'var(--sev-low-dot)',
  },
  info: {
    accent: 'var(--text-muted)',
    border: 'var(--border-default)',
    bg:     'var(--bg-elevated)',
    label:  'Info',
    dot:    'var(--text-muted)',
  },
};

// ── Helpers ───────────────────────────────────────────────────────────────────

function findingKey(f: FindingAnalysis): string {
  return `${f.title}__${f.tool}`;
}

// ── FindingCard ───────────────────────────────────────────────────────────────

interface FindingCardProps {
  finding:  FindingAnalysis;
  severity: 'critical' | 'high';
  expanded: boolean;
  onToggle: () => void;
}

const FindingCard = memo(function FindingCard({ finding, severity, expanded, onToggle }: FindingCardProps) {
  const r = RISK[severity];
  return (
    <div style={{
      borderRadius: 'var(--radius-md)',
      border: '1px solid var(--border-default)',
      backgroundColor: 'var(--bg-card)',
      overflow: 'hidden',
      transition: 'box-shadow 0.15s',
      boxShadow: expanded ? 'var(--shadow-card)' : 'none',
    }}>
      <button onClick={onToggle} aria-expanded={expanded}
        style={{
          width: '100%', display: 'flex', alignItems: 'center',
          justifyContent: 'space-between',
          padding: '10px 14px',
          background: 'none', border: 'none', cursor: 'pointer',
          textAlign: 'left', gap: 12,
          fontFamily: 'var(--font-sans)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flex: 1, minWidth: 0 }}>
          {expanded
            ? <ChevronDown size={14} color="var(--text-muted)" style={{ flexShrink: 0 }} />
            : <ChevronRight size={14} color="var(--text-muted)" style={{ flexShrink: 0 }} />
          }
          <span style={{
            fontSize: 10, fontWeight: 600, letterSpacing: '0.04em',
            padding: '2px 7px', borderRadius: 'var(--radius-sm)', flexShrink: 0,
            backgroundColor: r.bg, border: `1px solid ${r.border}`, color: r.accent,
            textTransform: 'uppercase',
          }}>
            {severity}
          </span>
          <span style={{
            fontSize: 13, fontWeight: 500, color: 'var(--text-primary)',
            overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', flex: 1,
          }}>
            {finding.title}
          </span>
        </div>
        <span style={{
          fontSize: 11, color: 'var(--text-muted)', flexShrink: 0,
          padding: '2px 6px', borderRadius: 'var(--radius-sm)',
          backgroundColor: 'var(--bg-elevated)',
          border: '1px solid var(--border-default)',
          fontFamily: 'var(--font-mono)',
        }}>
          {finding.tool}
        </span>
      </button>

      {expanded && (
        <div style={{
          borderTop: '1px solid var(--border-default)',
          display: 'flex', flexDirection: 'column', gap: 0,
        }}>
          {finding.what_it_means && (
            <div style={{ padding: '12px 14px 12px 38px' }}>
              <p style={{
                fontSize: 10, fontWeight: 600, textTransform: 'uppercase',
                letterSpacing: '0.06em', color: 'var(--text-muted)',
                margin: '0 0 6px',
              }}>
                What this means
              </p>
              <p style={{ fontSize: 12, lineHeight: 1.7, color: 'var(--text-secondary)', margin: 0 }}>
                {finding.what_it_means}
              </p>
            </div>
          )}

          {finding.how_it_can_be_exploited && (
            <div style={{
              padding: '12px 14px 12px 38px',
              borderTop: '1px solid var(--border-default)',
              backgroundColor: 'var(--bg-elevated)',
              borderLeft: '2px solid ' + r.accent,
            }}>
              <p style={{
                fontSize: 10, fontWeight: 600, textTransform: 'uppercase',
                letterSpacing: '0.06em', color: r.accent,
                margin: '0 0 6px',
                display: 'flex', alignItems: 'center', gap: 6,
              }}>
                <AlertTriangle size={11} />
                Attack scenario
              </p>
              <p style={{ fontSize: 12, lineHeight: 1.7, color: 'var(--text-secondary)', margin: 0 }}>
                {finding.how_it_can_be_exploited}
              </p>
            </div>
          )}

          {finding.fix && (
            <div style={{
              padding: '12px 14px 12px 38px',
              borderTop: '1px solid var(--border-default)',
              backgroundColor: 'var(--bg-elevated)',
              borderLeft: '2px solid var(--accent-primary)',
            }}>
              <p style={{
                fontSize: 10, fontWeight: 600, textTransform: 'uppercase',
                letterSpacing: '0.06em', color: 'var(--accent-primary)',
                margin: '0 0 6px',
                display: 'flex', alignItems: 'center', gap: 6,
              }}>
                <Shield size={11} />
                Remediation
              </p>
              <p style={{ fontSize: 12, lineHeight: 1.7, color: 'var(--text-secondary)', margin: 0 }}>
                {finding.fix}
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
});

// ── Main component ────────────────────────────────────────────────────────────

export default function ScanInsightsCard({ scanId, initialInsights }: Props) {
  const validInitial = initialInsights && !initialInsights._generating ? initialInsights : null;
  const [uiState, setUiState] = useState<UIState>(validInitial ? 'ready' : 'idle');
  const [insights, setInsights] = useState<Insights | null>(validInitial);
  const [collapsed, setCollapsed] = useState(false);

  const [expandedMap, setExpandedMap] = useState<Record<string, boolean>>(() => {
    if (!validInitial) return {};
    const m: Record<string, boolean> = {};
    (validInitial.critical_findings ?? []).forEach((f, idx) => {
      m[`${findingKey(f)}__${idx}`] = true;
    });
    (validInitial.high_findings ?? []).forEach((f, idx) => {
      m[`${findingKey(f)}__${idx}`] = false;
    });
    return m;
  });

  const pollCount = useRef(0);
  const pollTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const fetchInsightsRef = useRef<() => Promise<void>>(async () => {});

  useEffect(() => {
    return () => {
      if (pollTimer.current) clearTimeout(pollTimer.current);
      if (abortControllerRef.current) abortControllerRef.current.abort();
    };
  }, []);

  const initExpandedMap = useCallback((ins: Insights) => {
    setExpandedMap(() => {
      const next: Record<string, boolean> = {};
      (ins.critical_findings ?? []).forEach((f, idx) => {
        next[`${findingKey(f)}__${idx}`] = true;
      });
      (ins.high_findings ?? []).forEach((f, idx) => {
        next[`${findingKey(f)}__${idx}`] = false;
      });
      return next;
    });
  }, []);

  const toggleFinding = useCallback((key: string) => {
    setExpandedMap(prev => ({ ...prev, [key]: !prev[key] }));
  }, []);

  const fetchInsights = useCallback(async () => {
    if (abortControllerRef.current) abortControllerRef.current.abort();
    abortControllerRef.current = new AbortController();

    try {
      const res = await ptkClient.get(`/api/v2/scans/${scanId}/insights`, {
        signal: abortControllerRef.current.signal,
      });
      const data = res.data?.data ?? res.data;

      if (data?.status === 'ready' && data.insights) {
        const ins = data.insights as Insights;
        setInsights(ins);
        initExpandedMap(ins);
        setUiState('ready');
        return;
      }

      if (data?.status === 'unavailable') {
        setUiState('unavailable');
        return;
      }

      pollCount.current += 1;
      if (pollCount.current >= MAX_POLL_ATTEMPTS) {
        setUiState('unavailable');
        return;
      }
      setUiState('pending');
      pollTimer.current = setTimeout(() => fetchInsightsRef.current(), backoffMs(pollCount.current));
    } catch (err: unknown) {
      if (axios.isCancel(err) || (err instanceof DOMException && err.name === 'AbortError')) return;
      setUiState('error');
    }
  }, [scanId, initExpandedMap]);

  useEffect(() => {
    fetchInsightsRef.current = fetchInsights;
  }, [fetchInsights]);

  const handleGenerate = useCallback(() => {
    if (pollTimer.current) clearTimeout(pollTimer.current);
    if (abortControllerRef.current) abortControllerRef.current.abort();
    pollCount.current = 0;
    setUiState('loading');
    fetchInsights();
  }, [fetchInsights]);

  // ── Derived ────────────────────────────────────────────────────────────────

  const { hasCritical, hasHigh, hasMedium, isUsable } = useMemo(() => ({
    hasCritical: (insights?.critical_findings?.length ?? 0) > 0,
    hasHigh:     (insights?.high_findings?.length ?? 0) > 0,
    hasMedium:   !!(insights?.medium_summary),
    isUsable: !!insights && (
      !!insights.summary ||
      (insights.critical_findings?.length ?? 0) > 0 ||
      (insights.high_findings?.length ?? 0) > 0 ||
      (insights.priority_actions?.length ?? 0) > 0
    ),
  }), [insights]);

  // ── IDLE — show the trigger button ────────────────────────────────────────

  if (uiState === 'idle') {
    return (
      <div style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        padding: '16px 20px', borderRadius: 'var(--radius-lg)',
        backgroundColor: 'var(--bg-card)',
        border: '1px solid var(--border-default)',
        gap: 16, flexWrap: 'wrap',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{
            width: 36, height: 36, borderRadius: 'var(--radius-md)',
            backgroundColor: 'var(--accent-subtle)',
            border: '1px solid var(--accent-border)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            flexShrink: 0,
          }}>
            <Sparkles size={16} color="var(--accent-primary)" />
          </div>
          <div>
            <p style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)', margin: '0 0 2px' }}>
              AI Security Analysis
            </p>
            <p style={{ fontSize: 11, color: 'var(--text-muted)', margin: 0 }}>
              Get an AI-powered security briefing for this scan
            </p>
          </div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 6, flexShrink: 0 }}>
          <button
            onClick={handleGenerate}
            style={{
              display: 'inline-flex', alignItems: 'center', gap: 6,
              padding: '9px 18px', fontSize: 13, fontWeight: 600,
              borderRadius: 'var(--radius-md)', cursor: 'pointer',
              color: 'var(--text-inverse)',
              backgroundColor: 'var(--accent-primary)',
              border: '1px solid var(--accent-primary)',
              transition: 'opacity 0.15s',
              fontFamily: 'var(--font-sans)',
            }}
            onMouseEnter={e => ((e.currentTarget as HTMLElement).style.opacity = '0.88')}
            onMouseLeave={e => ((e.currentTarget as HTMLElement).style.opacity = '1')}
          >
            <Sparkles size={14} />
            Generate Analysis
          </button>
          <span style={{ fontSize: 10, color: 'var(--text-faint)' }}>
            Powered by Claude AI
          </span>
        </div>
      </div>
    );
  }

  // ── LOADING / PENDING ─────────────────────────────────────────────────────

  if (uiState === 'loading' || uiState === 'pending') {
    return (
      <div style={{
        padding: '20px 24px', borderRadius: 'var(--radius-lg)',
        backgroundColor: 'var(--bg-card)',
        border: '1px solid var(--border-default)',
        display: 'flex', alignItems: 'center', gap: 12,
      }}>
        <div style={{
          width: 20, height: 20, borderRadius: '50%', flexShrink: 0,
          border: '2px solid var(--accent-primary)', borderTopColor: 'transparent',
          animation: 'sd-spin 0.75s linear infinite',
        }} />
        <div>
          <p style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)', margin: '0 0 2px' }}>
            AI Security Analysis
          </p>
          <p style={{ fontSize: 12, color: 'var(--text-muted)', margin: 0 }}>
            Generating security briefing...
          </p>
        </div>
      </div>
    );
  }

  // ── UNAVAILABLE ───────────────────────────────────────────────────────────

  if (uiState === 'unavailable') {
    return (
      <div style={{
        padding: '16px 20px', borderRadius: 'var(--radius-lg)',
        backgroundColor: 'var(--bg-card)',
        border: '1px solid var(--border-default)',
        display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12,
      }}>
        <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>
          AI analysis unavailable — quota may be exhausted. Try again later.
        </span>
        <button onClick={handleGenerate}
          style={{
            fontSize: 13, fontWeight: 500, color: 'var(--accent-primary)',
            background: 'none', border: 'none', cursor: 'pointer',
            fontFamily: 'var(--font-sans)',
          }}>
          Retry
        </button>
      </div>
    );
  }

  // ── ERROR ─────────────────────────────────────────────────────────────────

  if (uiState === 'error') {
    return (
      <div style={{
        padding: '16px 20px', borderRadius: 'var(--radius-lg)',
        backgroundColor: 'var(--bg-card)',
        border: '1px solid var(--danger-border)',
        display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12,
      }}>
        <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>
          Could not load AI analysis.
        </span>
        <button onClick={handleGenerate}
          style={{
            fontSize: 13, fontWeight: 500, color: 'var(--accent-primary)',
            background: 'none', border: 'none', cursor: 'pointer',
            fontFamily: 'var(--font-sans)',
          }}>
          Retry
        </button>
      </div>
    );
  }

  // ── READY but no usable content ───────────────────────────────────────────

  if (!insights || !isUsable) return null;

  const riskKey = insights.overall_risk || 'medium';
  const r = RISK[riskKey] || RISK.medium;
  const totalFindings = insights.findings_count;

  // ── READY — full card ─────────────────────────────────────────────────────
  return (
    <div style={{
      borderRadius: 'var(--radius-lg)',
      backgroundColor: 'var(--bg-card)',
      border: '1px solid var(--border-default)',
      overflow: 'hidden',
      boxShadow: 'var(--shadow-card)',
    }}>

      {/* ── Header ── */}
      <button
        onClick={() => setCollapsed(v => !v)}
        aria-expanded={!collapsed}
        style={{
          width: '100%', display: 'flex', alignItems: 'center',
          justifyContent: 'space-between', padding: '12px 16px',
          background: 'none', border: 'none',
          borderBottom: collapsed ? 'none' : '1px solid var(--border-default)',
          cursor: 'pointer', textAlign: 'left', gap: 12,
          fontFamily: 'var(--font-sans)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{
            width: 24, height: 24, borderRadius: 'var(--radius-sm)',
            backgroundColor: 'var(--accent-subtle)',
            border: '1px solid var(--accent-border)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            flexShrink: 0,
          }}>
            <Sparkles size={14} color="var(--accent-primary)" />
          </div>

          <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)' }}>
            AI Security Analysis
          </span>

          <span style={{
            fontSize: 10, fontWeight: 600, letterSpacing: '0.04em',
            padding: '2px 8px', borderRadius: 'var(--radius-sm)',
            backgroundColor: r.bg, border: `1px solid ${r.border}`, color: r.accent,
            textTransform: 'uppercase',
          }}>
            {r.label} Risk
          </span>

          {totalFindings !== undefined && (
            <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
              {totalFindings} finding{totalFindings !== 1 ? 's' : ''} analyzed
            </span>
          )}
        </div>

        {collapsed
          ? <ChevronRight size={16} color="var(--text-muted)" />
          : <ChevronDown size={16} color="var(--text-muted)" />
        }
      </button>

      {/* ── Body ── */}
      {!collapsed && (
        <div style={{ display: 'flex', flexDirection: 'column' }}>

          {/* 1. METRIC STRIP */}
          <div style={{
            display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 0,
            borderBottom: '1px solid var(--border-default)',
            backgroundColor: 'var(--bg-elevated)',
          }}>
            {[
              { label: 'Risk Level', value: r.label, color: r.accent },
              { label: 'Total Findings', value: String(totalFindings ?? 0), color: 'var(--text-primary)' },
              { label: 'Critical', value: String(insights.critical_findings.length), color: 'var(--sev-critical-text)' },
              { label: 'High', value: String(insights.high_findings.length), color: 'var(--sev-high-text)' },
            ].map(({ label, value, color }, i) => (
              <div key={label} style={{
                padding: '12px 16px', textAlign: 'center',
                borderRight: i < 3 ? '1px solid var(--border-default)' : 'none',
              }}>
                <div style={{ fontSize: 10, color: 'var(--text-muted)', marginBottom: 4, textTransform: 'uppercase', letterSpacing: '0.04em', fontWeight: 500 }}>
                  {label}
                </div>
                <div style={{ fontSize: 18, fontWeight: 700, color, fontFamily: 'var(--font-mono)' }}>
                  {value}
                </div>
              </div>
            ))}
          </div>

          {/* 2. EXECUTIVE BRIEF */}
          {insights.summary && (
            <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border-default)' }}>
              <p style={{
                fontSize: 11, fontWeight: 600, textTransform: 'uppercase',
                letterSpacing: '0.06em', color: 'var(--text-muted)',
                margin: '0 0 8px',
              }}>
                Executive Summary
              </p>
              <p style={{ fontSize: 13, lineHeight: 1.7, color: 'var(--text-secondary)', margin: 0 }}>
                {insights.summary}
              </p>
            </div>
          )}

          {/* 3. PRIORITY ACTIONS */}
          {(insights.priority_actions?.length ?? 0) > 0 && (
            <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border-default)' }}>
              <p style={{
                fontSize: 11, fontWeight: 600, textTransform: 'uppercase',
                letterSpacing: '0.06em', color: 'var(--sev-critical-text)',
                margin: '0 0 12px',
                display: 'flex', alignItems: 'center', gap: 6,
              }}>
                <Zap size={12} />
                Priority Actions
              </p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {insights.priority_actions.map((action, idx) => (
                  <div key={idx} style={{
                    display: 'flex', alignItems: 'flex-start', gap: 12,
                    padding: '10px 14px', borderRadius: 'var(--radius-md)',
                    backgroundColor: 'var(--bg-elevated)',
                    border: '1px solid var(--border-default)',
                    ...(idx === 0 ? { borderLeft: '3px solid var(--sev-critical-text)' } : {}),
                  }}>
                    <span style={{
                      width: 22, height: 22, borderRadius: 'var(--radius-sm)',
                      backgroundColor: 'var(--bg-card)',
                      border: `1px solid ${idx === 0 ? 'var(--sev-critical-border)' : 'var(--border-default)'}`,
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      fontSize: 11, fontWeight: 700, color: idx === 0 ? 'var(--sev-critical-text)' : 'var(--text-muted)',
                      flexShrink: 0,
                    }}>
                      {idx + 1}
                    </span>
                    <div style={{ flex: 1 }}>
                      <p style={{ fontSize: 12, lineHeight: 1.6, color: 'var(--text-primary)', margin: 0 }}>
                        {action}
                      </p>
                      <span style={{ fontSize: 10, color: idx === 0 ? 'var(--sev-critical-text)' : 'var(--text-muted)', marginTop: 2, display: 'block' }}>
                        {idx === 0 ? 'Fix immediately' : idx < 3 ? 'High priority' : 'Recommended'}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 4. Critical findings */}
          {hasCritical && (
            <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border-default)' }}>
              <p style={{
                fontSize: 11, fontWeight: 600, textTransform: 'uppercase',
                letterSpacing: '0.06em', color: 'var(--sev-critical-text)',
                margin: '0 0 10px',
                display: 'flex', alignItems: 'center', gap: 6,
              }}>
                <AlertTriangle size={12} />
                Critical Findings ({insights.critical_findings.length})
              </p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {insights.critical_findings.map((f, idx) => {
                  const k = `${findingKey(f)}__${idx}`;
                  return (
                    <FindingCard
                      key={k}
                      finding={f}
                      severity="critical"
                      expanded={expandedMap[k] ?? true}
                      onToggle={() => toggleFinding(k)}
                    />
                  );
                })}
              </div>
            </div>
          )}

          {/* 5. High findings */}
          {hasHigh && (
            <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border-default)' }}>
              <p style={{
                fontSize: 11, fontWeight: 600, textTransform: 'uppercase',
                letterSpacing: '0.06em', color: 'var(--sev-high-text)',
                margin: '0 0 10px',
                display: 'flex', alignItems: 'center', gap: 6,
              }}>
                <AlertTriangle size={12} />
                High Findings ({insights.high_findings.length})
              </p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {insights.high_findings.map((f, idx) => {
                  const k = `${findingKey(f)}__${idx}`;
                  return (
                    <FindingCard
                      key={k}
                      finding={f}
                      severity="high"
                      expanded={expandedMap[k] ?? false}
                      onToggle={() => toggleFinding(k)}
                    />
                  );
                })}
              </div>
            </div>
          )}

          {/* 6. Medium summary */}
          {hasMedium && (
            <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border-default)' }}>
              <p style={{
                fontSize: 11, fontWeight: 600, textTransform: 'uppercase',
                letterSpacing: '0.06em', color: 'var(--sev-medium-text)',
                margin: '0 0 10px',
              }}>
                Medium Findings
              </p>
              <p style={{ fontSize: 12, lineHeight: 1.7, color: 'var(--text-secondary)', margin: 0 }}>
                {insights.medium_summary}
              </p>
            </div>
          )}

          {/* 7. Positive notes */}
          {insights.positive_notes && (
            <div style={{
              padding: '14px 24px',
              borderBottom: '1px solid var(--border-default)',
              backgroundColor: 'var(--status-success-bg)',
              display: 'flex', alignItems: 'center', gap: 10,
            }}>
              <Check size={14} color="var(--status-success)" style={{ flexShrink: 0 }} />
              <p style={{ fontSize: 13, lineHeight: 1.6, color: 'var(--text-secondary)', margin: 0 }}>
                {insights.positive_notes}
              </p>
            </div>
          )}

          {/* Footer */}
          <div style={{
            padding: '10px 16px',
            display: 'flex', alignItems: 'center', justifyContent: 'space-between',
            backgroundColor: 'var(--bg-elevated)',
          }}>
            <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>
              Powered by Claude AI
            </span>
            {insights.generated_at && (
              <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>
                Generated {new Date(insights.generated_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </span>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
