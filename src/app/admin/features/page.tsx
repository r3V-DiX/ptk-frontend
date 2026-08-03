'use client';

import { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'next/navigation';
import { RefreshCw, Zap, Search, Plus, X, ChevronRight } from 'lucide-react';
import { adminService, AdminUserFeatures, AdminUser } from '@/features/admin/services/admin.service';
import { useToast } from '@/contexts/toast-context';

type FeatureDef = { key: string; label: string; description: string; category: string };

const FEATURE_CATALOG: FeatureDef[] = [
  { key: 'ai_remediation',     label: 'AI Remediation',     description: 'AI-powered fix suggestions for findings',           category: 'AI' },
  { key: 'threat_graph',       label: 'Threat Graph',       description: 'Visual network threat mapper and asset graph',      category: 'Security' },
  { key: 'tools',              label: 'Tools',              description: 'Scan tool library browser and configuration',       category: 'Security' },
  { key: 'pdf_reports',        label: 'PDF Reports',        description: 'Export scan reports as PDF documents',              category: 'Reports' },
  { key: 'docx_reports',       label: 'DOCX Reports',       description: 'Export scan reports as Word documents',             category: 'Reports' },
  { key: 'csv_export',         label: 'CSV Export',         description: 'Export findings as CSV spreadsheets',              category: 'Reports' },
  { key: 'engagement_reports', label: 'Engagement Reports', description: 'Multi-scan engagement-level reporting',            category: 'Reports' },
  { key: 'bulk_scans',         label: 'Bulk Scans',         description: 'Run scans against multiple targets at once',       category: 'Scanning' },
  { key: 'scheduled_scans',    label: 'Scheduled Scans',    description: 'Schedule recurring scans on a cron-like schedule', category: 'Scanning' },
  { key: 'advanced_findings',  label: 'Advanced Findings',  description: 'Extended finding metadata and dedup controls',     category: 'Findings' },
  { key: 'clients',            label: 'Clients',            description: 'Client management and multi-client workflows',     category: 'Platform' },
  { key: 'engagements',        label: 'Engagements',        description: 'Engagement-based project management',              category: 'Platform' },
  { key: 'custom_tools',       label: 'Custom Tools',       description: 'Add and configure custom scan tool integrations',  category: 'Platform' },
  { key: 'api_access',         label: 'API Access',         description: 'Programmatic access via API keys',                 category: 'Platform' },
];

const KNOWN_FEATURES = FEATURE_CATALOG.map(f => f.key);

// ─── Joined row type ──────────────────────────────────────────────────────────

interface FeaturesRow extends AdminUserFeatures {
  displayName: string;
  email: string;
  initials: string;
}

function makeRows(features: AdminUserFeatures[], users: AdminUser[]): FeaturesRow[] {
  const userMap = new Map(users.map(u => [u.id, u]));
  return features.map(f => {
    const u = userMap.get(f.user_id);
    const firstName = u?.firstName ?? '';
    const lastName  = u?.lastName  ?? '';
    const fullName  = [firstName, lastName].filter(Boolean).join(' ');
    const displayName = fullName || u?.email || f.user_id.slice(0, 18) + '…';
    const email       = u?.email ?? '';
    const initials    = fullName
      ? `${firstName[0] ?? ''}${lastName[0] ?? ''}`.toUpperCase()
      : (u?.email?.[0] ?? '?').toUpperCase();
    return { ...f, displayName, email, initials };
  });
}

// ─── Feature chip ─────────────────────────────────────────────────────────────

function FeatureChip({ feature, onRemove }: { feature: string; onRemove?: () => void }) {
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', gap: 5,
      padding: '3px 9px', borderRadius: 'var(--radius-pill)',
      fontSize: 'var(--text-xs)', fontWeight: 'var(--font-semibold)',
      background: 'color-mix(in srgb, var(--admin-accent) 10%, transparent)',
      color: 'var(--admin-accent-text)',
      border: '1px solid color-mix(in srgb, var(--admin-accent) 20%, transparent)',
    }}>
      {feature}
      {onRemove && (
        <button onClick={onRemove} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0, display: 'flex', alignItems: 'center', color: 'inherit', opacity: 0.7 }}>
          <X size={10} />
        </button>
      )}
    </span>
  );
}

// ─── Drawer ───────────────────────────────────────────────────────────────────

function UserFeaturesDrawer({ row, onClose, onSave }: {
  row: FeaturesRow;
  onClose: () => void;
  onSave: (userId: string, features: string[]) => Promise<void>;
}) {
  const [features, setFeatures] = useState<string[]>(row.features_enabled ?? []);
  const [input, setInput]       = useState('');
  const [saving, setSaving]     = useState(false);

  const add = (f: string) => {
    const clean = f.trim().toLowerCase().replace(/\s+/g, '_');
    if (clean && !features.includes(clean)) setFeatures(prev => [...prev, clean]);
    setInput('');
  };
  const remove = (f: string) => setFeatures(prev => prev.filter(x => x !== f));

  const handleSave = async () => {
    setSaving(true);
    try { await onSave(row.user_id, features); onClose(); }
    finally { setSaving(false); }
  };

  const categories = Array.from(new Set(FEATURE_CATALOG.map(f => f.category)));
  const filteredCatalog = FEATURE_CATALOG.filter(f => !features.includes(f.key) && (!input || f.key.includes(input.toLowerCase()) || f.label.toLowerCase().includes(input.toLowerCase())));

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 'var(--z-modal)', display: 'flex', alignItems: 'flex-end', justifyContent: 'flex-end' }}>
      <div onClick={onClose} style={{ position: 'absolute', inset: 0, background: 'var(--admin-overlay)' }} />
      <div className="admin-drawer" style={{ position: 'relative', zIndex: 'var(--z-modal)', width: 480, maxWidth: '100vw', height: '100vh', background: 'var(--admin-bg)', borderLeft: '1px solid var(--admin-border-ui)', display: 'flex', flexDirection: 'column' }}>
        {/* Header */}
        <div style={{ padding: '20px 24px', borderBottom: '1px solid var(--admin-border)', display: 'flex', alignItems: 'center', gap: 12, flexShrink: 0 }}>
          <div style={{ width: 36, height: 36, borderRadius: '50%', background: 'var(--admin-accent-subtle)', border: '1px solid color-mix(in srgb, var(--admin-accent) 20%, transparent)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 13, fontWeight: 700, color: 'var(--admin-accent-text)', flexShrink: 0 }}>
            {row.initials}
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 'var(--text-base)', fontWeight: 'var(--font-semibold)', color: 'var(--admin-text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{row.displayName}</div>
            {row.email && <div style={{ fontSize: 'var(--text-xs)', color: 'var(--admin-text-faint)', marginTop: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{row.email}</div>}
          </div>
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--admin-text-faint)', padding: 4, borderRadius: 'var(--radius-sm)', fontSize: 18, fontFamily: 'var(--font-sans)', flexShrink: 0 }}>✕</button>
        </div>

        <div style={{ flex: 1, overflowY: 'auto', padding: '20px 24px' }}>
          {/* Active features */}
          <div style={{ marginBottom: 20 }}>
            <div style={{ fontSize: 'var(--text-xs)', fontWeight: 'var(--font-semibold)', color: 'var(--admin-text-muted)', letterSpacing: '0.05em', textTransform: 'uppercase', marginBottom: 10 }}>
              Active Features ({features.length})
            </div>
            {features.length === 0 ? (
              <div style={{ color: 'var(--admin-text-disabled)', fontSize: 'var(--text-sm)', padding: '10px 14px', fontStyle: 'italic', background: 'var(--admin-surface-2)', borderRadius: 'var(--radius-sm)', border: '1px dashed var(--admin-border-ui)' }}>No features enabled — default access only</div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                {features.map(f => {
                  const def = FEATURE_CATALOG.find(c => c.key === f);
                  return (
                    <div key={f} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 12px', background: 'color-mix(in srgb, var(--admin-accent) 6%, var(--admin-surface))', border: '1px solid color-mix(in srgb, var(--admin-accent) 18%, transparent)', borderRadius: 'var(--radius-sm)' }}>
                      <div>
                        <div style={{ fontSize: 'var(--text-sm)', fontWeight: 'var(--font-semibold)', color: 'var(--admin-accent-text)' }}>{def?.label ?? f}</div>
                        {def?.description && <div style={{ fontSize: 10, color: 'var(--admin-text-muted)', marginTop: 1 }}>{def.description}</div>}
                      </div>
                      <button onClick={() => remove(f)} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '3px 5px', borderRadius: 'var(--radius-sm)', color: 'var(--admin-text-faint)', display: 'flex', alignItems: 'center' }}>
                        <X size={13} />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Search to add */}
          <div style={{ marginBottom: 16 }}>
            <div style={{ fontSize: 'var(--text-xs)', fontWeight: 'var(--font-semibold)', color: 'var(--admin-text-muted)', letterSpacing: '0.05em', textTransform: 'uppercase', marginBottom: 8 }}>Add Feature</div>
            <div style={{ display: 'flex', gap: 6 }}>
              <input value={input} onChange={e => setInput(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && input && add(input)}
                placeholder="Search or type feature name…" className="admin-input" style={{ flex: 1 }} />
              {input && (
                <button onClick={() => input && add(input)} className="admin-btn admin-btn-accent" style={{ flexShrink: 0 }}>
                  <Plus size={14} /> Add
                </button>
              )}
            </div>
          </div>

          {/* Catalog grouped by category */}
          {filteredCatalog.length > 0 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              {categories.map(cat => {
                const items = filteredCatalog.filter(f => f.category === cat);
                if (items.length === 0) return null;
                return (
                  <div key={cat}>
                    <div style={{ fontSize: 'var(--text-xs)', fontWeight: 700, color: 'var(--admin-text-muted)', letterSpacing: '0.06em', textTransform: 'uppercase', marginBottom: 6 }}>{cat}</div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                      {items.map(f => (
                        <button key={f.key} onClick={() => add(f.key)}
                          style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 12px', background: 'var(--admin-surface-2)', border: '1px solid var(--admin-border-ui)', borderRadius: 'var(--radius-sm)', cursor: 'pointer', textAlign: 'left', fontFamily: 'var(--font-sans)', width: '100%', transition: 'background var(--transition-fast)' }}
                          onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = 'color-mix(in srgb, var(--admin-accent) 6%, var(--admin-surface))'; }}
                          onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = 'var(--admin-surface-2)'; }}>
                          <div>
                            <div style={{ fontSize: 'var(--text-sm)', fontWeight: 'var(--font-semibold)', color: 'var(--admin-text-primary)' }}>{f.label}</div>
                            <div style={{ fontSize: 10, color: 'var(--admin-text-muted)', marginTop: 1 }}>{f.description}</div>
                          </div>
                          <Plus size={13} style={{ color: 'var(--admin-accent)', flexShrink: 0 }} />
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div style={{ padding: '16px 24px', borderTop: '1px solid var(--admin-border)', flexShrink: 0 }}>
          <button onClick={handleSave} disabled={saving} className="admin-btn admin-btn-accent" style={{ width: '100%', justifyContent: 'center' }}>
            {saving ? <div className="admin-spinner" style={{ width: 14, height: 14, borderTopColor: '#fff' }} /> : null}
            Save Features
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function AdminFeaturesPage() {
  const [rows, setRows]         = useState<FeaturesRow[]>([]);
  const [loading, setLoading]   = useState(true);
  const [error, setError]       = useState<string | null>(null);
  const [search, setSearch]     = useState('');
  const [selected, setSelected] = useState<FeaturesRow | null>(null);
  const { success } = useToast();
  const searchParams = useSearchParams();

  const load = useCallback(async () => {
    setLoading(true); setError(null);
    try {
      const [features, users] = await Promise.all([
        adminService.listUserFeatures(),
        adminService.listUsers(0, 200),
      ]);
      setRows(makeRows(features, users));
    } catch (err: unknown) {
      const e = err as { error?: { detail?: string }; message?: string };
      setError(e?.error?.detail ?? e?.message ?? 'Failed to load');
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  // Auto-open drawer when linked from users page with ?user=<id>
  useEffect(() => {
    const userId = searchParams?.get('user');
    if (!userId || rows.length === 0) return;
    const row = rows.find(r => r.user_id === userId);
    if (row) setSelected(row);
  }, [searchParams, rows]);

  const handleSave = async (userId: string, features: string[]) => {
    const updated = await adminService.setUserFeatures(userId, features);
    setRows(prev => prev.map(r => r.user_id === userId ? { ...r, ...updated } : r));
    success('Features updated');
  };

  const filtered = rows.filter(r => {
    if (!search) return true;
    const q = search.toLowerCase();
    return r.displayName.toLowerCase().includes(q)
      || r.email.toLowerCase().includes(q)
      || r.user_id.toLowerCase().includes(q);
  });

  const withFeatures = rows.filter(r => (r.features_enabled ?? []).length > 0).length;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-lg)', maxWidth: 'var(--content-max-width)' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 'var(--space-sm)' }}>
        <div>
          <h1 style={{ fontSize: 'var(--text-xl)', fontWeight: 700, color: 'var(--admin-text-primary)', margin: 0, letterSpacing: '-0.02em' }}>Feature Access</h1>
          <p style={{ fontSize: 'var(--text-sm)', color: 'var(--admin-text-faint)', margin: '5px 0 0' }}>
            Per-user feature flags · {withFeatures} users with custom access
          </p>
        </div>
        <button onClick={load} className="admin-btn admin-btn-ghost"><RefreshCw size={13} /> Refresh</button>
      </div>

      <div className="admin-filter-bar">
        <div style={{ position: 'relative', flex: '1 1 240px' }}>
          <Search size={13} style={{ position: 'absolute', left: 11, top: '50%', transform: 'translateY(-50%)', color: 'var(--admin-text-faint)', pointerEvents: 'none' }} />
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search by name or email…"
            className="admin-input" style={{ width: '100%', paddingLeft: 32, boxSizing: 'border-box' }} />
        </div>
        {search && <button onClick={() => setSearch('')} className="admin-btn admin-btn-ghost" style={{ color: 'var(--admin-text-faint)' }}>Clear</button>}
      </div>

      <div className="admin-card" style={{ overflow: 'hidden' }}>
        <div style={{ display: 'grid', gridTemplateColumns: '2fr 1.8fr 44px', columnGap: 'var(--space-md)', alignItems: 'center', padding: 'var(--space-sm) var(--space-lg)' }} className="admin-table-header">
          <span>User</span>
          <span>Features</span>
          <span />
        </div>

        {loading ? (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 'var(--space-sm)', padding: 'var(--space-2xl) 0' }}>
            <div className="admin-spinner" /><span style={{ fontSize: 'var(--text-sm)', color: 'var(--admin-text-faint)' }}>Loading…</span>
          </div>
        ) : error ? (
          <div style={{ padding: 'var(--space-md) var(--space-lg)', color: 'var(--admin-error)', fontSize: 'var(--text-sm)' }}>{error}</div>
        ) : filtered.length === 0 ? (
          <div style={{ padding: 'var(--space-xl) var(--space-lg)', textAlign: 'center', color: 'var(--admin-text-disabled)', fontSize: 'var(--text-sm)' }}>
            <Zap size={32} style={{ display: 'block', margin: '0 auto 12px', opacity: 0.3 }} />
            No users found
          </div>
        ) : filtered.map(row => {
          const feats = row.features_enabled ?? [];
          return (
            <div key={row.user_id} onClick={() => setSelected(row)}
              style={{ display: 'grid', gridTemplateColumns: '2fr 1.8fr 44px', columnGap: 'var(--space-md)', alignItems: 'center', padding: '11px var(--space-lg)', borderBottom: '1px solid var(--admin-border)', cursor: 'pointer', fontSize: 'var(--text-sm)', transition: 'background var(--transition-fast)' }}
              onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = 'var(--admin-surface-2)'; }}
              onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = 'transparent'; }}>
              {/* User cell with avatar + name + email */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                <div style={{ width: 30, height: 30, borderRadius: '50%', background: 'var(--admin-accent-subtle)', border: '1px solid color-mix(in srgb, var(--admin-accent) 20%, transparent)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, fontWeight: 700, color: 'var(--admin-accent-text)', flexShrink: 0 }}>
                  {row.initials}
                </div>
                <div style={{ minWidth: 0 }}>
                  <div style={{ color: 'var(--admin-text-primary)', fontWeight: 'var(--font-semibold)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontSize: 'var(--text-sm)' }}>
                    {row.displayName}
                  </div>
                  {row.email && (
                    <div style={{ color: 'var(--admin-text-faint)', fontSize: 11, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', marginTop: 1 }}>
                      {row.email}
                    </div>
                  )}
                </div>
              </div>
              {/* Features cell */}
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, overflow: 'hidden', maxHeight: 48 }}>
                {feats.length === 0
                  ? <span style={{ color: 'var(--admin-text-disabled)', fontSize: 'var(--text-xs)', fontStyle: 'italic' }}>Default access</span>
                  : feats.slice(0, 3).map(f => <FeatureChip key={f} feature={f} />)
                }
                {feats.length > 3 && (
                  <span style={{ fontSize: 'var(--text-xs)', color: 'var(--admin-text-faint)', alignSelf: 'center' }}>+{feats.length - 3}</span>
                )}
              </div>
              <ChevronRight size={13} style={{ color: 'var(--admin-text-disabled)', justifySelf: 'end' }} />
            </div>
          );
        })}
      </div>

      {selected && <UserFeaturesDrawer row={selected} onClose={() => setSelected(null)} onSave={handleSave} />}

    </div>
  );
}
