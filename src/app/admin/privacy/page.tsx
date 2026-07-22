'use client';

import { useState, useEffect, useCallback } from 'react';
import { RefreshCw, Lock, ChevronDown, ChevronRight } from 'lucide-react';
import { adminService, AdminPrivacyRequest, AdminConsentStats } from '@/features/admin/services/admin.service';
import { useToast } from '@/contexts/toast-context';

const STATUS_CONFIG: Record<string, { label: string; colorVar: string }> = {
  pending:    { label: 'Pending',    colorVar: 'var(--admin-warning)' },
  processing: { label: 'Processing', colorVar: 'var(--admin-info)' },
  completed:  { label: 'Completed',  colorVar: 'var(--admin-success)' },
  rejected:   { label: 'Rejected',   colorVar: 'var(--admin-error)' },
};

const TYPE_CONFIG: Record<string, { label: string; colorVar: string }> = {
  delete:   { label: 'Deletion',    colorVar: 'var(--admin-error)' },
  export:   { label: 'Export',      colorVar: 'var(--admin-accent)' },
  correct:  { label: 'Correction',  colorVar: 'var(--admin-warning)' },
  withdraw: { label: 'Withdraw',    colorVar: 'var(--admin-text-muted)' },
};

const STATUS_OPTS = ['ALL', 'pending', 'processing', 'completed', 'rejected'];
const TYPE_OPTS   = ['ALL', 'delete', 'export', 'correct', 'withdraw'];
const PAGE_SIZE   = 50;

function Badge({ value, cfg }: { value: string; cfg: { label: string; colorVar: string } }) {
  return (
    <span className="admin-badge" style={{
      background: `color-mix(in srgb, ${cfg.colorVar} 12%, transparent)`,
      color: cfg.colorVar,
      border: `1px solid color-mix(in srgb, ${cfg.colorVar} 20%, transparent)`,
    }}>{cfg.label}</span>
  );
}

function FSelect({ value, onChange, opts, label }: { value: string; onChange: (v: string) => void; opts: string[]; label: string }) {
  return (
    <div style={{ position: 'relative' }}>
      <select value={value} onChange={e => onChange(e.target.value)} className="admin-select" style={{ minWidth: 120 }}>
        {opts.map(o => <option key={o} value={o}>{o === 'ALL' ? label : o.charAt(0).toUpperCase() + o.slice(1)}</option>)}
      </select>
      <ChevronDown size={12} style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--admin-text-faint)', pointerEvents: 'none' }} />
    </div>
  );
}

function PagBtn({ disabled, onClick, children }: { disabled: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button disabled={disabled} onClick={onClick} style={{ padding: '7px 12px', fontSize: 'var(--text-sm)', background: disabled ? 'transparent' : 'var(--admin-surface)', border: '1px solid var(--admin-border-ui)', borderRadius: 'var(--radius-md)', color: disabled ? 'var(--admin-text-disabled)' : 'var(--admin-text-muted)', cursor: disabled ? 'not-allowed' : 'pointer', fontFamily: 'var(--font-sans)' }}>
      {children}
    </button>
  );
}

function DetailDrawer({ req, onClose, onStatusChange }: {
  req: AdminPrivacyRequest;
  onClose: () => void;
  onStatusChange: (id: string, status: string, notes?: string) => Promise<void>;
}) {
  const [status, setStatus]     = useState(req.status);
  const [notes, setNotes]       = useState(req.admin_notes ?? '');
  const [saving, setSaving]     = useState(false);

  const typeCfg   = TYPE_CONFIG[req.request_type]   ?? { label: req.request_type,  colorVar: 'var(--admin-text-muted)' };
  const statusCfg = STATUS_CONFIG[req.status]        ?? { label: req.status,         colorVar: 'var(--admin-text-muted)' };

  const handleSave = async () => {
    setSaving(true);
    try { await onStatusChange(req.id, status, notes); onClose(); }
    finally { setSaving(false); }
  };

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 'var(--z-modal)', display: 'flex', alignItems: 'flex-end', justifyContent: 'flex-end' }}>
      <div onClick={onClose} style={{ position: 'absolute', inset: 0, background: 'var(--admin-overlay)' }} />
      <div className="admin-drawer" style={{ position: 'relative', zIndex: 'var(--z-modal)', width: 440, maxWidth: '100vw', height: '100vh', background: 'var(--admin-bg)', borderLeft: '1px solid var(--admin-border-ui)', display: 'flex', flexDirection: 'column', overflowY: 'auto' }}>
        <div style={{ padding: '20px 24px', borderBottom: '1px solid var(--admin-border)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexShrink: 0 }}>
          <div>
            <div style={{ fontSize: 'var(--text-base)', fontWeight: 'var(--font-semibold)', color: 'var(--admin-text-primary)' }}>Privacy Request</div>
            <div style={{ display: 'flex', gap: 6, marginTop: 6 }}>
              <Badge value={req.request_type} cfg={typeCfg} />
              <Badge value={req.status}       cfg={statusCfg} />
            </div>
          </div>
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--admin-text-faint)', padding: 4, borderRadius: 'var(--radius-sm)', fontSize: 18, fontFamily: 'var(--font-sans)' }}>✕</button>
        </div>

        <div style={{ padding: '0 24px', flex: 1 }}>
          {[
            { label: 'Request ID',        value: req.id },
            { label: 'User ID',           value: req.user_id },
            { label: 'Email',             value: req.email ?? '—' },
            { label: 'Created',           value: new Date(req.created_at).toLocaleString() },
            { label: 'Completed',         value: req.completed_at ? new Date(req.completed_at).toLocaleString() : '—' },
            { label: 'Deletion Date',     value: req.deletion_scheduled_at ? new Date(req.deletion_scheduled_at).toLocaleString() : '—' },
            { label: '48h Warning Sent',  value: req.warning_sent_at ? new Date(req.warning_sent_at).toLocaleString() : 'Not sent' },
            { label: 'User Notes',        value: req.notes ?? '—' },
          ].map(f => (
            <div key={f.label} style={{ padding: '12px 0', borderBottom: '1px solid var(--admin-border)', display: 'flex', flexDirection: 'column', gap: 4 }}>
              <span style={{ fontSize: 'var(--text-xs)', fontWeight: 'var(--font-semibold)', color: 'var(--admin-text-disabled)', letterSpacing: '0.05em', textTransform: 'uppercase' }}>{f.label}</span>
              <span style={{ fontSize: 'var(--text-sm)', color: 'var(--admin-text-secondary)', wordBreak: 'break-all' }}>{f.value}</span>
            </div>
          ))}

          {/* Admin action area */}
          <div style={{ paddingTop: 16 }}>
            <div style={{ marginBottom: 14 }}>
              <label style={{ display: 'block', fontSize: 'var(--text-xs)', fontWeight: 'var(--font-semibold)', color: 'var(--admin-text-muted)', letterSpacing: '0.05em', textTransform: 'uppercase', marginBottom: 6 }}>Update Status</label>
              <div style={{ position: 'relative' }}>
                <select value={status} onChange={e => setStatus(e.target.value)} className="admin-select" style={{ width: '100%' }}>
                  {STATUS_OPTS.filter(s => s !== 'ALL').map(s => (
                    <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>
                  ))}
                </select>
                <ChevronDown size={12} style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--admin-text-faint)', pointerEvents: 'none' }} />
              </div>
            </div>

            <div style={{ marginBottom: 16 }}>
              <label style={{ display: 'block', fontSize: 'var(--text-xs)', fontWeight: 'var(--font-semibold)', color: 'var(--admin-text-muted)', letterSpacing: '0.05em', textTransform: 'uppercase', marginBottom: 6 }}>Admin Notes</label>
              <textarea
                value={notes}
                onChange={e => setNotes(e.target.value)}
                rows={3}
                placeholder="Optional note visible to admins only…"
                className="admin-input"
                style={{ width: '100%', boxSizing: 'border-box', resize: 'vertical', minHeight: 80, fontFamily: 'var(--font-sans)', lineHeight: 1.5 }}
              />
            </div>

            {req.request_type === 'delete' && status === 'processing' && (
              <div style={{ padding: '10px 12px', borderRadius: 'var(--radius-md)', background: 'var(--admin-error-subtle)', border: '1px solid color-mix(in srgb, var(--admin-error) 25%, transparent)', fontSize: 'var(--text-xs)', color: 'var(--admin-error)', marginBottom: 14 }}>
                Approving a deletion request schedules account erasure in 45 days. The user will receive an email with a cancel link.
              </div>
            )}
          </div>
        </div>

        <div style={{ padding: '16px 24px', borderTop: '1px solid var(--admin-border)', flexShrink: 0 }}>
          <button onClick={handleSave} disabled={saving} className="admin-btn admin-btn-accent" style={{ width: '100%', justifyContent: 'center' }}>
            {saving ? <div className="admin-spinner" style={{ width: 14, height: 14, borderTopColor: '#fff' }} /> : null}
            Save Decision
          </button>
        </div>
      </div>
    </div>
  );
}

export default function AdminPrivacyPage() {
  const [requests, setRequests] = useState<AdminPrivacyRequest[]>([]);
  const [stats, setStats]       = useState<AdminConsentStats | null>(null);
  const [total, setTotal]       = useState(0);
  const [offset, setOffset]     = useState(0);
  const [loading, setLoading]   = useState(true);
  const [error, setError]       = useState<string | null>(null);
  const [selected, setSelected] = useState<AdminPrivacyRequest | null>(null);
  const { success, error: showError } = useToast();

  const [status, setStatus]     = useState('ALL');
  const [reqType, setReqType]   = useState('ALL');

  const load = useCallback(async (off = 0) => {
    setLoading(true); setError(null);
    try {
      const [reqRes, statsRes] = await Promise.all([
        adminService.listPrivacyRequests({ status: status !== 'ALL' ? status : undefined, request_type: reqType !== 'ALL' ? reqType : undefined, skip: off, limit: PAGE_SIZE }),
        adminService.getConsentStats(),
      ]);
      setRequests(reqRes.items); setTotal(reqRes.total); setOffset(off); setStats(statsRes);
    } catch (err: unknown) {
      const e = err as { error?: { detail?: string }; message?: string };
      setError(e?.error?.detail ?? e?.message ?? 'Failed to load');
    } finally { setLoading(false); }
  }, [status, reqType]);

  useEffect(() => { load(0); }, [load]);

  const handleStatusChange = async (id: string, newStatus: string, adminNotes?: string) => {
    try {
      await adminService.updatePrivacyRequest(id, { status: newStatus, admin_notes: adminNotes });
      setRequests(prev => prev.map(r => r.id === id ? { ...r, status: newStatus, admin_notes: adminNotes ?? r.admin_notes } : r));
      success('Request updated');
    } catch (err: unknown) {
      const e = err as { error?: { detail?: string } };
      showError(e?.error?.detail ?? 'Failed to update');
    }
  };

  const fmtDate = (d: string) => {
    try { return new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: '2-digit' }); }
    catch { return d; }
  };

  const totalPages  = Math.ceil(total / PAGE_SIZE);
  const currentPage = Math.floor(offset / PAGE_SIZE) + 1;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-lg)', maxWidth: 'var(--content-max-width)' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 'var(--space-sm)' }}>
        <div>
          <h1 style={{ fontSize: 'var(--text-xl)', fontWeight: 700, color: 'var(--admin-text-primary)', margin: 0, letterSpacing: '-0.02em' }}>Privacy / GDPR</h1>
          <p style={{ fontSize: 'var(--text-sm)', color: 'var(--admin-text-faint)', margin: '5px 0 0' }}>Data subject requests and consent management</p>
        </div>
        <button onClick={() => load(offset)} className="admin-btn admin-btn-ghost"><RefreshCw size={13} /> Refresh</button>
      </div>

      {/* Consent stats */}
      {stats && (
        <div style={{ display: 'flex', gap: 'var(--space-sm)', flexWrap: 'wrap' }}>
          {[
            { label: 'Total Consents',   value: stats.total_consents,   color: 'var(--admin-info)' },
            { label: 'Active',           value: stats.active_consents,  color: 'var(--admin-success)' },
            { label: 'Withdrawn',        value: stats.withdrawals,       color: 'var(--admin-warning)' },
            { label: 'Pending Requests', value: stats.pending_requests,  color: stats.pending_requests > 0 ? 'var(--admin-error)' : 'var(--admin-text-muted)' },
          ].map(s => (
            <div key={s.label} className="admin-card" style={{ padding: '14px 18px', flex: 1, minWidth: 100 }}>
              <div style={{ fontSize: 'var(--text-xs)', color: 'var(--admin-text-faint)', fontWeight: 'var(--font-semibold)', textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: 6 }}>{s.label}</div>
              <div style={{ fontSize: 'var(--text-2xl)', fontWeight: 700, color: s.color, lineHeight: 1 }}>{s.value.toLocaleString()}</div>
            </div>
          ))}
        </div>
      )}

      {/* Filters */}
      <div className="admin-filter-bar">
        <FSelect value={status}  onChange={setStatus}  opts={STATUS_OPTS} label="Status" />
        <FSelect value={reqType} onChange={setReqType} opts={TYPE_OPTS}   label="Type"   />
        {(status !== 'ALL' || reqType !== 'ALL') && (
          <button onClick={() => { setStatus('ALL'); setReqType('ALL'); }} className="admin-btn admin-btn-ghost" style={{ color: 'var(--admin-text-faint)' }}>Clear</button>
        )}
      </div>

      {/* Table */}
      <div className="admin-card" style={{ overflow: 'hidden' }}>
        <div className="admin-privacy-grid admin-table-header">
          <span className="admin-privacy-hide-md">Date</span>
          <span>Type</span>
          <span>Status</span>
          <span className="admin-privacy-hide-sm">Email / User</span>
          <span className="admin-privacy-hide-md">Notes</span>
          <span />
        </div>

        {loading ? (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 'var(--space-sm)', padding: 'var(--space-2xl) 0' }}>
            <div className="admin-spinner" /><span style={{ fontSize: 'var(--text-sm)', color: 'var(--admin-text-faint)' }}>Loading…</span>
          </div>
        ) : error ? (
          <div style={{ padding: 'var(--space-md) var(--space-lg)', color: 'var(--admin-error)', fontSize: 'var(--text-sm)' }}>{error}</div>
        ) : requests.length === 0 ? (
          <div style={{ padding: 'var(--space-xl) var(--space-lg)', textAlign: 'center', color: 'var(--admin-text-disabled)', fontSize: 'var(--text-sm)' }}>
            <Lock size={32} style={{ display: 'block', margin: '0 auto 12px', opacity: 0.3 }} />
            No privacy requests
          </div>
        ) : requests.map(req => {
          const typeCfg   = TYPE_CONFIG[req.request_type]   ?? { label: req.request_type, colorVar: 'var(--admin-text-muted)' };
          const statusCfg = STATUS_CONFIG[req.status]       ?? { label: req.status,        colorVar: 'var(--admin-text-muted)' };
          return (
            <div key={req.id} onClick={() => setSelected(req)} className="admin-privacy-grid"
              style={{ padding: '12px var(--space-lg)', borderBottom: '1px solid var(--admin-border)', alignItems: 'center', cursor: 'pointer', fontSize: 'var(--text-sm)', transition: 'background var(--transition-fast)' }}
              onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = 'var(--admin-surface-2)'; }}
              onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = 'transparent'; }}>
              <span className="admin-privacy-hide-md" style={{ color: 'var(--admin-text-faint)', fontSize: 'var(--text-xs)', fontFamily: 'var(--font-mono)' }}>{fmtDate(req.created_at)}</span>
              <div><Badge value={req.request_type} cfg={typeCfg} /></div>
              <div><Badge value={req.status}       cfg={statusCfg} /></div>
              <span className="admin-privacy-hide-sm" style={{ color: 'var(--admin-text-muted)', fontSize: 'var(--text-xs)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{req.email ?? req.user_id.slice(0, 16)}</span>
              <span className="admin-privacy-hide-md" style={{ color: 'var(--admin-text-faint)', fontSize: 'var(--text-xs)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {req.admin_notes ?? '—'}
              </span>
              <ChevronRight size={13} style={{ color: 'var(--admin-text-disabled)', flexShrink: 0 }} />
            </div>
          );
        })}
      </div>

      {!loading && total > PAGE_SIZE && (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 'var(--space-sm)' }}>
          <span style={{ fontSize: 'var(--text-sm)', color: 'var(--admin-text-faint)' }}>{offset + 1}–{Math.min(offset + PAGE_SIZE, total)} of {total.toLocaleString()}</span>
          <div style={{ display: 'flex', gap: 'var(--space-xs)' }}>
            {[
              { label: 'First',  off: 0,                            dis: currentPage === 1 },
              { label: '‹ Prev', off: offset - PAGE_SIZE,           dis: currentPage === 1 },
              { label: 'Next ›', off: offset + PAGE_SIZE,           dis: currentPage === totalPages },
              { label: 'Last',   off: (totalPages - 1) * PAGE_SIZE, dis: currentPage === totalPages },
            ].map(b => <PagBtn key={b.label} disabled={b.dis} onClick={() => load(b.off)}>{b.label}</PagBtn>)}
          </div>
        </div>
      )}

      {selected && <DetailDrawer req={selected} onClose={() => setSelected(null)} onStatusChange={handleStatusChange} />}

    </div>
  );
}
