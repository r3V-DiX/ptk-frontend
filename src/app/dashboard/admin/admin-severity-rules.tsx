// Path: src/app/dashboard/admin/admin-severity-rules.tsx
'use client';
import React, { useState, useEffect, useCallback } from 'react';
import { Plus, Trash2, ShieldCheck } from 'lucide-react';
import ptkClient from '@/lib/api/client';
import ConfirmDialog from '@/components/ui/ConfirmDialog';

interface SeverityRule {
  id: string;
  name: string;
  priority: number;
  condition_field: string;
  condition_operator: string;
  condition_value: string;
  new_severity: string;
  is_active: boolean;
  created_at: string;
}

type Severity = 'critical' | 'high' | 'medium' | 'low' | 'info';

const SEV_STYLES: Record<string, { color: string; bg: string; border: string }> = {
  critical: { color: 'var(--sev-critical)',  bg: 'var(--sev-critical-bg)',  border: 'var(--sev-critical-border)' },
  high:     { color: 'var(--sev-high)',      bg: 'var(--sev-high-bg)',      border: 'var(--sev-high-border)' },
  medium:   { color: 'var(--sev-medium)',    bg: 'var(--sev-medium-bg)',    border: 'var(--sev-medium-border)' },
  low:      { color: 'var(--sev-low)',       bg: 'var(--sev-low-bg)',       border: 'var(--sev-low-border)' },
  info:     { color: 'var(--sev-info)',      bg: 'var(--sev-info-bg)',      border: 'var(--sev-info-border)' },
};

function SeverityBadge({ sev }: { sev: string }) {
  const s = SEV_STYLES[sev] ?? SEV_STYLES.info;
  return (
    <span style={{ fontSize: 11, fontWeight: 700, padding: '3px 8px', borderRadius: 'var(--radius-sm)', backgroundColor: s.bg, border: `1px solid ${s.border}`, color: s.color, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
      {sev}
    </span>
  );
}

function ActiveToggle({ active, loading, onToggle }: { active: boolean; loading: boolean; onToggle: () => void }) {
  return (
    <button onClick={onToggle} disabled={loading}
      style={{
        display: 'inline-flex', alignItems: 'center', gap: 5,
        padding: '4px 10px', fontSize: 11, fontWeight: 600,
        borderRadius: 'var(--radius-pill)',
        cursor: loading ? 'not-allowed' : 'pointer',
        opacity: loading ? 0.5 : 1, transition: 'all 0.15s',
        backgroundColor: active ? 'var(--status-success-bg)' : 'var(--bg-elevated)',
        border: `1px solid ${active ? 'var(--success-border)' : 'var(--border-default)'}`,
        color: active ? 'var(--status-success)' : 'var(--text-muted)',
      }}>
      <span style={{ width: 6, height: 6, borderRadius: '50%', backgroundColor: active ? 'var(--status-success)' : 'var(--border-strong)' }} />
      {active ? 'Active' : 'Inactive'}
    </button>
  );
}

const EMPTY_FORM = { name: '', priority: 100, condition_field: 'title', condition_operator: 'contains', condition_value: '', new_severity: 'high' as Severity };

const thStyle: React.CSSProperties = {
  padding: '12px 16px', fontSize: 11, fontWeight: 600,
  letterSpacing: '0.05em', textTransform: 'uppercase',
  color: 'var(--text-muted)', textAlign: 'left',
  borderBottom: '1px solid var(--border-default)',
  backgroundColor: 'var(--bg-elevated)',
};

const tdStyle: React.CSSProperties = {
  padding: '14px 16px', fontSize: 13,
  color: 'var(--text-secondary)',
  borderBottom: '1px solid var(--border-subtle)',
  verticalAlign: 'middle',
};

const inputStyle: React.CSSProperties = {
  width: '100%', padding: '8px 10px', fontSize: 13,
  backgroundColor: 'var(--bg-input)',
  border: '1px solid var(--border-default)',
  borderRadius: 'var(--radius-md)',
  color: 'var(--text-primary)', outline: 'none',
};

const labelStyle: React.CSSProperties = {
  display: 'block', fontSize: 11, fontWeight: 600,
  color: 'var(--text-muted)', marginBottom: 4,
  textTransform: 'uppercase', letterSpacing: '0.05em',
};

export function SeverityRulesSection() {
  const [rules, setRules] = useState<SeverityRule[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toggling, setToggling] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<SeverityRule | null>(null);

  const fetchRules = useCallback(async () => {
    setLoading(true); setError('');
    try {
      const res = await ptkClient.get('/api/v1/admin/severity-rules/');
      const data = res.data;
      setRules(Array.isArray(data) ? data : (data?.items ?? []));
    } catch {
      setError('Failed to load severity rules.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchRules(); }, [fetchRules]);

  const toggleActive = async (rule: SeverityRule) => {
    setToggling(rule.id);
    try {
      await ptkClient.patch(`/api/v1/admin/severity-rules/${rule.id}`, { is_active: !rule.is_active });
      setRules(prev => prev.map(r => r.id === rule.id ? { ...r, is_active: !rule.is_active } : r));
    } catch {
      // no-op
    } finally {
      setToggling(null);
    }
  };

  const deleteRule = async () => {
    if (!deleteTarget) return;
    setDeleting(deleteTarget.id);
    setDeleteTarget(null);
    try {
      await ptkClient.delete(`/api/v1/admin/severity-rules/${deleteTarget.id}`);
      setRules(prev => prev.filter(r => r.id !== deleteTarget.id));
    } catch {
      // no-op
    } finally {
      setDeleting(null);
    }
  };

  const saveRule = async () => {
    if (!form.name.trim() || !form.condition_value.trim()) {
      setFormError('Name and condition value are required.'); return;
    }
    setSaving(true); setFormError('');
    try {
      await ptkClient.post('/api/v1/admin/severity-rules/', form);
      setShowForm(false);
      setForm(EMPTY_FORM);
      await fetchRules();
    } catch (e: any) {
      setFormError(e?.message || e?.error?.detail || 'Failed to save rule.');
    } finally {
      setSaving(false);
    }
  };

  const cardStyle = { backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-default)', boxShadow: 'var(--shadow-sm)' };

  if (loading) return (
    <div className="rounded-lg overflow-hidden" style={cardStyle}>
      <div className="px-6 py-4" style={{ borderBottom: '1px solid var(--border-default)' }}>
        <span style={{ fontSize: 15, fontWeight: 600, color: 'var(--text-primary)' }}>Severity Rules</span>
      </div>
      <div className="p-6 space-y-3">
        {[1, 2, 3].map(i => <div key={i} className="skeleton h-10 rounded-md" />)}
      </div>
    </div>
  );

  if (error) return (
    <div className="rounded-lg overflow-hidden" style={cardStyle}>
      <div className="px-6 py-4" style={{ borderBottom: '1px solid var(--border-default)' }}>
        <span style={{ fontSize: 15, fontWeight: 600, color: 'var(--text-primary)' }}>Severity Rules</span>
      </div>
      <div className="flex flex-col items-center justify-center py-12 gap-2">
        <p className="text-sm" style={{ color: 'var(--danger)' }}>{error}</p>
        <button onClick={fetchRules} className="text-sm px-4 py-1.5 rounded-md font-medium"
          style={{ color: 'var(--accent-primary)', border: '1px solid var(--accent-border)', backgroundColor: 'var(--accent-subtle)' }}>Retry</button>
      </div>
    </div>
  );

  return (
    <div className="rounded-lg overflow-hidden" style={cardStyle}>
      <div className="px-6 py-4 flex items-center justify-between" style={{ borderBottom: '1px solid var(--border-default)' }}>
        <div className="flex items-center gap-2.5">
          <ShieldCheck size={16} style={{ color: 'var(--accent-primary)' }} />
          <div>
            <span style={{ fontSize: 15, fontWeight: 600, color: 'var(--text-primary)' }}>Severity Rules</span>
            <p className="text-sm mt-0.5" style={{ color: 'var(--text-muted)' }}>Override finding severity based on conditions</p>
          </div>
        </div>
        <button onClick={() => { setShowForm(v => !v); setFormError(''); }}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium"
          style={{ color: 'var(--accent-primary)', border: '1px solid var(--accent-border)', backgroundColor: 'var(--accent-subtle)', transition: 'all 0.15s', cursor: 'pointer' }}>
          <Plus size={12} /> Add Rule
        </button>
      </div>

      {rules.length === 0 && !showForm ? (
        <div className="px-6 py-12 text-center">
          <p className="text-sm" style={{ color: 'var(--text-muted)' }}>No severity rules defined. Add one to get started.</p>
        </div>
      ) : (
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr>
              <th style={{ ...thStyle, width: 60 }}>Priority</th>
              <th style={thStyle}>Name</th>
              <th style={thStyle}>Condition</th>
              <th style={thStyle}>New Severity</th>
              <th style={thStyle}>Active</th>
              <th style={{ ...thStyle, textAlign: 'right' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {rules.sort((a, b) => a.priority - b.priority).map((rule, i) => (
              <tr key={rule.id}>
                <td style={{ ...tdStyle, borderBottom: i < rules.length - 1 ? '1px solid var(--border-subtle)' : 'none' }}>
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: 12, color: 'var(--text-muted)' }}>{rule.priority}</span>
                </td>
                <td style={{ ...tdStyle, borderBottom: i < rules.length - 1 ? '1px solid var(--border-subtle)' : 'none' }}>
                  <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{rule.name}</span>
                </td>
                <td style={{ ...tdStyle, borderBottom: i < rules.length - 1 ? '1px solid var(--border-subtle)' : 'none' }}>
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--text-secondary)', backgroundColor: 'var(--bg-elevated)', padding: '2px 6px', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-subtle)' }}>
                    {rule.condition_field} {rule.condition_operator} &apos;{rule.condition_value}&apos;
                  </span>
                </td>
                <td style={{ ...tdStyle, borderBottom: i < rules.length - 1 ? '1px solid var(--border-subtle)' : 'none' }}>
                  <SeverityBadge sev={rule.new_severity} />
                </td>
                <td style={{ ...tdStyle, borderBottom: i < rules.length - 1 ? '1px solid var(--border-subtle)' : 'none' }}>
                  <ActiveToggle active={rule.is_active} loading={toggling === rule.id}
                    onToggle={() => toggleActive(rule)} />
                </td>
                <td style={{ ...tdStyle, textAlign: 'right', borderBottom: i < rules.length - 1 ? '1px solid var(--border-subtle)' : 'none' }}>
                  <button onClick={() => setDeleteTarget(rule)} disabled={deleting === rule.id}
                    className="w-7 h-7 rounded-md flex items-center justify-center ml-auto"
                    style={{ color: 'var(--danger)', border: '1px solid var(--danger-border)', backgroundColor: 'transparent', cursor: deleting === rule.id ? 'not-allowed' : 'pointer', opacity: deleting === rule.id ? 0.5 : 1, transition: 'all 0.15s' }}
                    onMouseEnter={e => { e.currentTarget.style.backgroundColor = 'var(--status-error-bg)'; }}
                    onMouseLeave={e => { e.currentTarget.style.backgroundColor = 'transparent'; }}>
                    <Trash2 size={13} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {showForm && (
        <div style={{ borderTop: '1px solid var(--border-default)', padding: '20px 24px', backgroundColor: 'var(--bg-elevated)' }}>
          <p style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)', marginBottom: 16 }}>New Severity Rule</p>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: 12, marginBottom: 12 }}>
            <div>
              <label style={labelStyle}>Name</label>
              <input style={inputStyle} value={form.name} placeholder="e.g. SQL Injection Critical"
                onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                onFocus={e => { e.currentTarget.style.borderColor = 'var(--border-focus)'; }}
                onBlur={e => { e.currentTarget.style.borderColor = 'var(--border-default)'; }} />
            </div>
            <div>
              <label style={labelStyle}>Priority</label>
              <input type="number" style={inputStyle} value={form.priority}
                onChange={e => setForm(f => ({ ...f, priority: Number(e.target.value) }))}
                onFocus={e => { e.currentTarget.style.borderColor = 'var(--border-focus)'; }}
                onBlur={e => { e.currentTarget.style.borderColor = 'var(--border-default)'; }} />
            </div>
            <div>
              <label style={labelStyle}>Condition Field</label>
              <select style={inputStyle} value={form.condition_field}
                onChange={e => setForm(f => ({ ...f, condition_field: e.target.value }))}>
                <option value="title">title</option>
                <option value="tool">tool</option>
                <option value="cwe_id">cwe_id</option>
                <option value="owasp_category">owasp_category</option>
                <option value="all">all</option>
              </select>
            </div>
            <div>
              <label style={labelStyle}>Operator</label>
              <select style={inputStyle} value={form.condition_operator}
                onChange={e => setForm(f => ({ ...f, condition_operator: e.target.value }))}>
                <option value="contains">contains</option>
                <option value="equals">equals</option>
                <option value="starts_with">starts_with</option>
              </select>
            </div>
            <div>
              <label style={labelStyle}>Value</label>
              <input style={inputStyle} value={form.condition_value} placeholder="e.g. sql injection"
                onChange={e => setForm(f => ({ ...f, condition_value: e.target.value }))}
                onFocus={e => { e.currentTarget.style.borderColor = 'var(--border-focus)'; }}
                onBlur={e => { e.currentTarget.style.borderColor = 'var(--border-default)'; }} />
            </div>
            <div>
              <label style={labelStyle}>New Severity</label>
              <select style={inputStyle} value={form.new_severity}
                onChange={e => setForm(f => ({ ...f, new_severity: e.target.value as Severity }))}>
                <option value="critical">critical</option>
                <option value="high">high</option>
                <option value="medium">medium</option>
                <option value="low">low</option>
                <option value="info">info</option>
              </select>
            </div>
          </div>
          {formError && <p style={{ fontSize: 12, color: 'var(--danger)', marginBottom: 10 }}>{formError}</p>}
          <div style={{ display: 'flex', gap: 8 }}>
            <button onClick={saveRule} disabled={saving}
              className="px-4 py-2 rounded-md text-sm font-semibold"
              style={{ color: '#fff', backgroundColor: 'var(--accent-primary)', border: 'none', cursor: saving ? 'not-allowed' : 'pointer', opacity: saving ? 0.5 : 1 }}>
              {saving ? 'Saving…' : 'Save Rule'}
            </button>
            <button onClick={() => { setShowForm(false); setForm(EMPTY_FORM); setFormError(''); }}
              className="px-4 py-2 rounded-md text-sm font-medium"
              style={{ color: 'var(--text-secondary)', backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-default)', cursor: 'pointer' }}>
              Cancel
            </button>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={!!deleteTarget}
        title="Delete severity rule"
        message={`Delete rule "${deleteTarget?.name}"?`}
        detail="This cannot be undone."
        confirmLabel="Delete"
        variant="danger"
        loading={deleting === deleteTarget?.id}
        onConfirm={deleteRule}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
