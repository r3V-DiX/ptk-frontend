'use client';
// src/app/dashboard/engagements/page.tsx

import React, { useEffect, useState, useCallback } from 'react';
import { useFocusTrap } from '@/hooks/use-focus-trap';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuth } from '@/contexts/auth-context';
import {
  EngagementsService,
  type Engagement,
  type CreateEngagementDto,
  type EngagementSummary,
} from '@/features/engagements/services/engagements.service';
import { ClientsService, type Client } from '@/features/client/services/clients.service';

const STATUS_CONFIG: Record<string, { label: string; color: string; bg: string; border: string; accentBar: string }> = {
  scoping:   { label: 'Scoping',   color: 'var(--status-scoping-color)',   bg: 'var(--status-scoping-bg)',   border: 'var(--status-scoping-border)',   accentBar: 'var(--text-muted)' },
  active:    { label: 'Active',    color: 'var(--status-active-color)',    bg: 'var(--status-active-bg)',    border: 'var(--status-active-border)',    accentBar: 'var(--status-success)' },
  review:    { label: 'Review',    color: 'var(--status-review-color)',    bg: 'var(--status-review-bg)',    border: 'var(--status-review-border)',    accentBar: 'var(--status-warning)' },
  delivered: { label: 'Delivered', color: 'var(--status-delivered-color)', bg: 'var(--status-delivered-bg)', border: 'var(--status-delivered-border)', accentBar: 'var(--accent-primary)' },
  archived:  { label: 'Archived',  color: 'var(--status-archived-color)', bg: 'var(--status-archived-bg)',  border: 'var(--status-archived-border)',  accentBar: 'var(--text-muted)' },
};

const SEV_STYLES: Record<string, { color: string; bg: string; border: string }> = {
  critical: { color: 'var(--sev-critical)', bg: 'var(--sev-critical-bg)', border: 'var(--sev-critical-border)' },
  high:     { color: 'var(--sev-high)',     bg: 'var(--sev-high-bg)',     border: 'var(--sev-high-border)' },
  medium:   { color: 'var(--sev-medium)',   bg: 'var(--sev-medium-bg)',   border: 'var(--sev-medium-border)' },
  low:      { color: 'var(--sev-low)',      bg: 'var(--sev-low-bg)',      border: 'var(--sev-low-border)' },
  info:     { color: 'var(--sev-info)',     bg: 'var(--sev-info-bg)',     border: 'var(--sev-info-border)' },
};

const TYPE_LABELS: Record<string, string> = {
  pentest:                 'Pentest',
  vulnerability_assessment:'Vuln Assessment',
  red_team:                'Red Team',
  code_review:             'Code Review',
  bug_bounty:              'Bug Bounty',
};

// ── Severity pills ────────────────────────────────────────────────────────────

function SeverityPills({ counts }: { counts: EngagementSummary['open_by_severity'] }) {
  const items = [
    { key: 'critical', label: 'CR' },
    { key: 'high',     label: 'HI' },
    { key: 'medium',   label: 'MD' },
    { key: 'low',      label: 'LO' },
  ] as const;

  const hasAny = items.some(({ key }) => (counts[key] ?? 0) > 0);

  if (!hasAny) {
    return (
      <div style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
        <div style={{
          display: 'flex', alignItems: 'center', gap: 3,
          padding: '2px 8px', borderRadius: 'var(--radius-xs)',
          border: '1px solid var(--border-default)',
          backgroundColor: 'var(--bg-elevated)',
        }}>
          <span style={{ fontSize: 9, fontWeight: 600, color: 'var(--text-muted)' }}>No findings</span>
        </div>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
      {items.map(({ key, label }) => {
        const sev = SEV_STYLES[key];
        const count = counts[key] ?? 0;
        if (count === 0) return null;
        return (
          <div key={key} style={{
            display: 'flex', alignItems: 'center', gap: 3,
            padding: '2px 6px', borderRadius: 'var(--radius-xs)',
            border: `1px solid ${sev.border}`,
            backgroundColor: sev.bg,
          }}>
            <span style={{ fontSize: 9, fontWeight: 700, color: sev.color }}>{count}</span>
            <span style={{ fontSize: 8, fontWeight: 600, color: sev.color, textTransform: 'uppercase' }}>{label}</span>
          </div>
        );
      })}
    </div>
  );
}

// ── Empty state ───────────────────────────────────────────────────────────────

function EmptyState({ onAdd }: { onAdd: () => void }) {
  return (
    <div style={{
      flex: 1, display: 'flex', flexDirection: 'column',
      alignItems: 'center', justifyContent: 'center',
      gap: 14, padding: 60,
    }}>
      <div style={{
        width: 52, height: 52, borderRadius: 'var(--radius-md)',
        border: '1px solid var(--border-default)',
        backgroundColor: 'var(--bg-card)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}>
        <svg width="22" height="22" viewBox="0 0 15 15" fill="none">
          <rect x="1" y="1" width="13" height="13" rx="1" stroke="var(--text-muted)" strokeWidth="1.2" />
          <path d="M4 5h7M4 7.5h7M4 10h4" stroke="var(--text-muted)" strokeWidth="1.2" strokeLinecap="round" />
        </svg>
      </div>
      <p style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-primary)', margin: 0 }}>
        No engagements yet
      </p>
      <p style={{ fontSize: 13, color: 'var(--text-muted)', margin: 0, textAlign: 'center', maxWidth: 280, lineHeight: 1.6 }}>
        Create your first engagement to start managing pentest projects with scans, findings, and reports.
      </p>
      <button
        onClick={onAdd}
        style={{
          marginTop: 8, padding: '9px 22px', fontSize: 13, fontWeight: 600,
          color: 'var(--text-inverse)', backgroundColor: 'var(--accent-primary)',
          border: 'none', borderRadius: 'var(--radius-sm)',
          cursor: 'pointer',
        }}
        onMouseEnter={e => ((e.currentTarget as HTMLElement).style.opacity = '0.85')}
        onMouseLeave={e => ((e.currentTarget as HTMLElement).style.opacity = '1')}
      >
        + New Engagement
      </button>
    </div>
  );
}

// ── Create Modal ──────────────────────────────────────────────────────────────

function CreateModal({
  clients,
  initialClientId,
  onClose,
  onCreated,
}: {
  clients: Client[];
  initialClientId?: string;
  onClose: () => void;
  onCreated: (e: Engagement) => void;
}) {
  const [form, setForm] = useState<CreateEngagementDto>({
    name:       '',
    client_id:  initialClientId ?? '',
    type:       'pentest',
    start_date: '',
    end_date:   '',
  });
  const [saving, setSaving] = useState(false);
  const [error,  setError]  = useState('');
  const trapRef = useFocusTrap(true);

  useEffect(() => {
    const h = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [onClose]);

  const set = (k: keyof CreateEngagementDto, v: string) =>
    setForm(prev => ({ ...prev, [k]: v }));

  const handleSubmit = async () => {
    if (!form.name.trim()) { setError('Engagement name is required.'); return; }
    setSaving(true); setError('');
    try {
      const payload: CreateEngagementDto = { name: form.name.trim(), type: form.type };
      if (form.client_id)  payload.client_id  = form.client_id;
      if (form.start_date) payload.start_date = form.start_date;
      if (form.end_date)   payload.end_date   = form.end_date;
      const res = await EngagementsService.create(payload);
      onCreated(res.data);
    } catch (e: any) {
      setError(e?.message || e?.response?.data?.detail || 'Failed to create engagement.');
    } finally {
      setSaving(false);
    }
  };

  const inputStyle: React.CSSProperties = {
    width: '100%', padding: '9px 12px', fontSize: 13,
    backgroundColor: 'var(--bg-input)', color: 'var(--text-primary)',
    border: '1px solid var(--border-default)', borderRadius: 'var(--radius-sm)',
    outline: 'none', boxSizing: 'border-box',
  };
  const labelStyle: React.CSSProperties = {
    fontSize: 11, fontWeight: 600, letterSpacing: '0.04em',
    textTransform: 'uppercase', color: 'var(--text-muted)',
    marginBottom: 6, display: 'block',
  };

  return (
    <div style={{
      position: 'fixed', inset: 0, zIndex: 100,
      backgroundColor: 'var(--bg-overlay)',
      display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16,
    }} onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div
        ref={trapRef as React.Ref<HTMLDivElement>}
        role="dialog"
        aria-modal="true"
        aria-labelledby="create-engagement-title"
        style={{
        backgroundColor: 'var(--bg-card)',
        border: '1px solid var(--border-default)',
        borderRadius: 'var(--radius-md)', width: '100%', maxWidth: 480,
        boxShadow: 'var(--shadow-xl)',
      }}>
        <div style={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          padding: '16px 20px', borderBottom: '1px solid var(--border-default)',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{ width: 3, height: 16, backgroundColor: 'var(--accent-primary)', borderRadius: 2 }} />
            <span id="create-engagement-title" style={{ fontSize: 15, fontWeight: 700, color: 'var(--text-primary)' }}>
              New Engagement
            </span>
          </div>
          <button onClick={onClose} aria-label="Close new engagement" style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', fontSize: 18, lineHeight: 1 }}>×</button>
        </div>

        <div style={{ padding: '20px 20px 10px', display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div>
            <label htmlFor="eng-name" style={labelStyle}>Engagement Name <span style={{ color: 'var(--sev-critical)' }}>*</span></label>
            <input
              id="eng-name"
              value={form.name} onChange={e => set('name', e.target.value)}
              placeholder="Q2 2026 External Pentest" style={inputStyle}
              onFocus={e => (e.currentTarget.style.borderColor = 'var(--accent-primary)')}
              onBlur={e => (e.currentTarget.style.borderColor = 'var(--border-default)')}
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
            <div>
              <label htmlFor="eng-type" style={labelStyle}>Type</label>
              <select id="eng-type" value={form.type} onChange={e => set('type', e.target.value)}
                style={{ ...inputStyle, appearance: 'none' }}>
                {Object.entries(TYPE_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>{v}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="eng-client" style={labelStyle}>Client</label>
              <select id="eng-client" value={form.client_id} onChange={e => set('client_id', e.target.value)}
                style={{ ...inputStyle, appearance: 'none' }}>
                <option value="">No client (internal)</option>
                {clients.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
            <div>
              <label htmlFor="eng-start" style={labelStyle}>Start Date</label>
              <input id="eng-start" type="date" value={form.start_date} onChange={e => set('start_date', e.target.value)}
                style={inputStyle}
                onFocus={e => (e.currentTarget.style.borderColor = 'var(--accent-primary)')}
                onBlur={e => (e.currentTarget.style.borderColor = 'var(--border-default)')}
              />
            </div>
            <div>
              <label htmlFor="eng-end" style={labelStyle}>End Date</label>
              <input id="eng-end" type="date" value={form.end_date} onChange={e => set('end_date', e.target.value)}
                style={inputStyle}
                onFocus={e => (e.currentTarget.style.borderColor = 'var(--accent-primary)')}
                onBlur={e => (e.currentTarget.style.borderColor = 'var(--border-default)')}
              />
            </div>
          </div>

          {error && (
            <p style={{ fontSize: 12, color: 'var(--sev-critical)', margin: 0 }}>⚠ {error}</p>
          )}
        </div>

        <div style={{
          display: 'flex', justifyContent: 'flex-end', gap: 10,
          padding: '14px 20px', borderTop: '1px solid var(--border-subtle)',
        }}>
          <button onClick={onClose} style={{
            padding: '8px 18px', fontSize: 13, fontWeight: 500,
            color: 'var(--text-secondary)', backgroundColor: 'transparent',
            border: '1px solid var(--border-default)', borderRadius: 'var(--radius-sm)', cursor: 'pointer',
          }}>Cancel</button>
          <button onClick={handleSubmit} disabled={saving} style={{
            padding: '8px 22px', fontSize: 13, fontWeight: 600,
            color: 'var(--text-inverse)',
            backgroundColor: saving ? 'var(--text-muted)' : 'var(--accent-primary)',
            border: 'none', borderRadius: 'var(--radius-sm)',
            cursor: saving ? 'not-allowed' : 'pointer',
          }}>
            {saving ? 'Creating…' : 'Create Engagement'}
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Engagement Card ───────────────────────────────────────────────────────────

function EngagementCard({
  engagement,
  client,
  summary,
  onClick,
}: {
  engagement: Engagement;
  client?: Client;
  summary?: EngagementSummary | null;
  onClick: () => void;
}) {
  const statusCfg = STATUS_CONFIG[engagement.status] ?? STATUS_CONFIG.scoping;

  const formatDate = (d: string | null) => {
    if (!d) return null;
    return new Date(d).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
  };

  return (
    <div
      onClick={onClick}
      style={{
        position: 'relative',
        overflow: 'hidden',
        backgroundColor: 'var(--bg-card)',
        border: '1px solid var(--border-default)',
        borderRadius: 'var(--radius-sm)', padding: '16px 16px 16px 19px',
        cursor: 'pointer', transition: 'border-color 0.15s, box-shadow 0.15s, transform 0.15s',
        display: 'flex', flexDirection: 'column', gap: 10,
      }}
      onMouseEnter={e => { const el = e.currentTarget as HTMLElement; el.style.borderColor = 'var(--accent-primary)'; el.style.boxShadow = 'var(--shadow-md)'; el.style.transform = 'translateY(-1px)'; }}
      onMouseLeave={e => { const el = e.currentTarget as HTMLElement; el.style.borderColor = 'var(--border-default)'; el.style.boxShadow = 'none'; el.style.transform = 'translateY(0)'; }}
    >
      {/* Left accent bar */}
      <div style={{
        position: 'absolute', left: 0, top: 0, bottom: 0, width: 3,
        backgroundColor: statusCfg.accentBar,
      }} />

      {/* Top row */}
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 8, justifyContent: 'space-between' }}>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 3, lineHeight: 1.3 }}>
            {engagement.name}
          </div>
          {client && (
            <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
              {client.name}
            </div>
          )}
        </div>
        <span style={{
          fontSize: 9, fontWeight: 600, padding: '3px 8px', borderRadius: 'var(--radius-xs)',
          color: statusCfg.color, backgroundColor: statusCfg.bg,
          border: `1px solid ${statusCfg.border}`,
          textTransform: 'uppercase', letterSpacing: '0.06em', flexShrink: 0,
        }}>
          {statusCfg.label}
        </span>
      </div>

      {/* Type badge + dates */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <span style={{
          fontSize: 9, fontWeight: 600, padding: '2px 7px', borderRadius: 'var(--radius-xs)',
          color: 'var(--text-muted)', backgroundColor: 'var(--bg-elevated)',
          border: '1px solid var(--border-subtle)', textTransform: 'uppercase',
          letterSpacing: '0.05em',
        }}>
          {TYPE_LABELS[engagement.type] ?? engagement.type}
        </span>
        {engagement.start_date && (
          <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
            {formatDate(engagement.start_date)}
            {engagement.end_date ? ` → ${formatDate(engagement.end_date)}` : ''}
          </span>
        )}
      </div>

      {/* Severity pills */}
      {summary === null ? (
        <div style={{ height: 20, display: 'flex', alignItems: 'center' }}>
          <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>Summary unavailable</span>
        </div>
      ) : summary ? (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <SeverityPills counts={summary.open_by_severity} />
          <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
            {summary.total_findings} finding{summary.total_findings !== 1 ? 's' : ''} · {summary.scan_count} scan{summary.scan_count !== 1 ? 's' : ''}
          </span>
        </div>
      ) : (
        <div style={{ height: 20, display: 'flex', alignItems: 'center' }}>
          <div className="skeleton" style={{ height: 12, width: 140, borderRadius: 3 }} />
        </div>
      )}

      {/* Report status */}
      {engagement.report_status !== 'not_started' && (
        <div style={{
          display: 'flex', alignItems: 'center', gap: 6,
          paddingTop: 8, borderTop: '1px solid var(--border-subtle)',
        }}>
          <svg width="11" height="11" viewBox="0 0 15 15" fill="none">
            <rect x="2" y="1" width="11" height="13" rx="1" stroke="var(--accent-primary)" strokeWidth="1.2" />
            <path d="M5 5h5M5 7.5h5M5 10h3" stroke="var(--accent-primary)" strokeWidth="1.1" strokeLinecap="round" />
          </svg>
          <span style={{ fontSize: 11, color: 'var(--accent-primary)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
            Report: {engagement.report_status.replace('_', ' ')}
          </span>
        </div>
      )}
    </div>
  );
}

import { Suspense } from 'react';
import { FeatureGate } from '@/features/entitlements/components/FeatureGate';

// ── Main Page ─────────────────────────────────────────────────────────────────

export default function EngagementsPage() {
  return (
    <FeatureGate
      feature="engagements"
      featureName="Security Engagements"
      description="Coordinate penetration testing engagements, assign operational scopes, and track compliance deliverables."
      requiredTier="enterprise"
    >
      <Suspense fallback={<div className="p-8 text-center text-sm text-[var(--text-muted)]">Loading engagements…</div>}>
        <EngagementsContent />
      </Suspense>
    </FeatureGate>
  );
}

function EngagementsContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialClientId = searchParams.get('client_id') ?? undefined;

  const [engagements, setEngagements] = useState<Engagement[]>([]);
  const [clients,     setClients]     = useState<Client[]>([]);
  const [summaries,   setSummaries]   = useState<Record<string, EngagementSummary | null>>({});
  const [loading,     setLoading]     = useState(true);
  const [error,       setError]       = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('');
  const [filterClient, setFilterClient] = useState<string>(initialClientId ?? '');
  const [showModal,   setShowModal]   = useState(false);

  const fetchAll = useCallback(async () => {
    setLoading(true); setError('');
    try {
      const [engRes, cliRes] = await Promise.all([
        EngagementsService.listAll(),
        ClientsService.listAll(),
      ]);
      const engRaw = engRes.data;
      const engs: Engagement[] = Array.isArray(engRaw) ? engRaw : (engRaw as any)?.items ?? [];
      setEngagements(engs);
      const cliRaw = cliRes.data;
      setClients(Array.isArray(cliRaw) ? cliRaw as Client[] : (cliRaw as any)?.items ?? []);

      engs.forEach(async (eng) => {
        try {
          const sumRes = await EngagementsService.getSummary(eng.id);
          setSummaries(prev => ({ ...prev, [eng.id]: sumRes.data }));
        } catch {
          setSummaries(prev => ({ ...prev, [eng.id]: null }));
        }
      });
    } catch {
      setError('Failed to load engagements.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  const clientMap = Object.fromEntries(clients.map(c => [c.id, c]));

  const filtered = engagements.filter(e => {
    if (filterStatus && e.status !== filterStatus) return false;
    if (filterClient && e.client_id !== filterClient) return false;
    return true;
  });

  const isArchiveFilter = filterStatus === 'archived';
  const STATUS_ORDER = isArchiveFilter
    ? ['archived']
    : ['scoping', 'active', 'review', 'delivered'];
  const grouped = STATUS_ORDER.reduce<Record<string, Engagement[]>>((acc, s) => {
    acc[s] = filtered.filter(e => e.status === s);
    return acc;
  }, {});

  const handleCreated = (eng: Engagement) => {
    setEngagements(prev => [eng, ...prev]);
    setShowModal(false);
    router.push(`/dashboard/engagements/${eng.id}`);
  };

  const pillStyle = (active: boolean): React.CSSProperties => ({
    padding: '6px 12px', fontSize: 12, fontWeight: active ? 600 : 500,
    color: active ? 'var(--accent-primary)' : 'var(--text-muted)',
    backgroundColor: active ? 'var(--accent-subtle)' : 'transparent',
    border: `1px solid ${active ? 'var(--accent-border)' : 'var(--border-default)'}`,
    borderRadius: 'var(--radius-sm)', cursor: 'pointer',
  });

  return (
    <div style={{
      display: 'flex', flexDirection: 'column',
      height: '100%', overflow: 'hidden',
      backgroundColor: 'var(--bg-primary)',
    }}>
      {/* Top bar */}
      <div style={{
        backgroundColor: 'var(--bg-card)',
        borderBottom: '1px solid var(--border-default)',
        flexShrink: 0,
      }}>
        <div style={{ height: 2, backgroundColor: 'var(--accent-primary)' }} />
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 16px', flexWrap: 'wrap' }}>
          <h1 style={{ fontSize: 16, fontWeight: 700, color: 'var(--text-primary)', letterSpacing: '-0.01em', flexShrink: 0, margin: 0 }}>
            Engagements
          </h1>
          {!loading && (
            <span style={{
              fontSize: 11, fontWeight: 600, padding: '2px 8px', borderRadius: 'var(--radius-sm)',
              color: 'var(--text-muted)', backgroundColor: 'var(--bg-elevated)',
            }}>
              {engagements.length}
            </span>
          )}

          {/* Status filter */}
          <div style={{ display: 'flex', gap: 4, marginLeft: 8 }}>
            {['', 'scoping', 'active', 'review', 'delivered', 'archived'].map(s => (
              <button key={s} onClick={() => setFilterStatus(s)}
                style={pillStyle(filterStatus === s)}>
                {s === '' ? 'All' : STATUS_CONFIG[s]?.label ?? s}
              </button>
            ))}
          </div>

          {/* Client filter */}
          {clients.length > 0 && (
            <select
              value={filterClient}
              onChange={e => setFilterClient(e.target.value)}
              style={{
                padding: '6px 12px', fontSize: 12, appearance: 'none',
                backgroundColor: 'var(--bg-input)', color: 'var(--text-secondary)',
                border: '1px solid var(--border-default)', borderRadius: 'var(--radius-sm)',
                cursor: 'pointer', outline: 'none',
              }}
            >
              <option value="">All clients</option>
              {clients.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          )}

          <div style={{ marginLeft: 'auto' }}>
            <button
              onClick={() => setShowModal(true)}
              style={{
                padding: '8px 16px', fontSize: 13, fontWeight: 600,
                color: 'var(--text-inverse)', backgroundColor: 'var(--accent-primary)',
                border: 'none', borderRadius: 'var(--radius-sm)', cursor: 'pointer',
              }}
              onMouseEnter={e => ((e.currentTarget as HTMLElement).style.opacity = '0.85')}
              onMouseLeave={e => ((e.currentTarget as HTMLElement).style.opacity = '1')}
            >
              + New Engagement
            </button>
          </div>
        </div>
      </div>

      {error && (
        <div style={{
          padding: '10px 16px', flexShrink: 0,
          backgroundColor: 'var(--status-error-bg)', borderBottom: '1px solid var(--danger-border)',
          fontSize: 13, color: 'var(--danger)',
          display: 'flex', alignItems: 'center', gap: 10,
        }}>
          <span>⚠ {error}</span>
          <button onClick={fetchAll} style={{ marginLeft: 'auto', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--danger)', fontSize: 12, fontWeight: 600 }}>
            Retry →
          </button>
        </div>
      )}

      {/* Content */}
      <div style={{ flex: 1, overflow: 'auto', padding: '16px 16px' }}>
        {loading ? (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 14 }}>
            {STATUS_ORDER.map(s => (
              <div key={s}>
                <div style={{ marginBottom: 12, display: 'flex', alignItems: 'center', gap: 8 }}>
                  <div className="skeleton" style={{ height: 12, width: 70, borderRadius: 3 }} />
                  <div className="skeleton" style={{ height: 12, width: 18, borderRadius: 3 }} />
                </div>
                {[1,2].map(i => (
                  <div key={i} style={{ backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-sm)', padding: 16, marginBottom: 10 }}>
                    <div className="skeleton" style={{ height: 13, width: '80%', borderRadius: 3, marginBottom: 10 }} />
                    <div className="skeleton" style={{ height: 10, width: '50%', borderRadius: 3, marginBottom: 10 }} />
                    <div className="skeleton" style={{ height: 10, width: '60%', borderRadius: 3 }} />
                  </div>
                ))}
              </div>
            ))}
          </div>
        ) : engagements.length === 0 && !error ? (
          <EmptyState onAdd={() => setShowModal(true)} />
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 14, alignItems: 'start' }}>
            {STATUS_ORDER.map(status => {
              const col = grouped[status];
              const cfg = STATUS_CONFIG[status];
              return (
                <div key={status}>
                  {/* Column header */}
                  <div style={{
                    display: 'flex', alignItems: 'center', gap: 8,
                    marginBottom: 12, paddingBottom: 10,
                    borderBottom: `2px solid ${cfg.color}`,
                  }}>
                    <span style={{ fontSize: 11, fontWeight: 700, color: cfg.color, textTransform: 'uppercase', letterSpacing: '0.08em' }}>
                      {cfg.label}
                    </span>
                    <span style={{
                      fontSize: 10, fontWeight: 600, padding: '2px 6px', borderRadius: 'var(--radius-xs)',
                      color: cfg.color, backgroundColor: cfg.bg, border: `1px solid ${cfg.border}`,
                    }}>
                      {col.length}
                    </span>
                  </div>

                  {/* Cards */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    {col.length === 0 ? (
                      <div style={{
                        padding: '24px 14px', textAlign: 'center',
                        border: '1px dashed var(--border-default)', borderRadius: 'var(--radius-sm)',
                      }}>
                        <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>No engagements</span>
                      </div>
                    ) : col.map(eng => (
                      <EngagementCard
                        key={eng.id}
                        engagement={eng}
                        client={eng.client_id ? clientMap[eng.client_id] : undefined}
                        summary={summaries[eng.id]}
                        onClick={() => router.push(`/dashboard/engagements/${eng.id}`)}
                      />
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {showModal && (
        <CreateModal
          clients={clients}
          initialClientId={initialClientId}
          onClose={() => setShowModal(false)}
          onCreated={handleCreated}
        />
      )}
    </div>
  );
}
