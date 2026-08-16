'use client';
// src/app/dashboard/clients/page.tsx

import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/auth-context';
import { ClientsService, type Client, type CreateClientDto } from '@/features/client/services/clients.service';
import { useToast } from '@/contexts/toast-context';

const INDUSTRIES = [
  'Technology', 'Finance', 'Healthcare', 'Retail', 'Manufacturing',
  'Government', 'Education', 'Media', 'Telecom', 'Energy', 'Other',
];

// ── Skeleton ──────────────────────────────────────────────────────────────────

function SkeletonRow() {
  return (
    <tr>
      {[180, 100, 120, 140, 100, 80].map((w, i) => (
        <td key={i} style={{ padding: '12px 16px', borderBottom: '1px solid var(--border-subtle)' }}>
          <div className="skeleton" style={{ height: 12, width: w, borderRadius: 3 }} />
        </td>
      ))}
    </tr>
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
          <rect x="1" y="3" width="13" height="10" rx="1" stroke="var(--text-muted)" strokeWidth="1.2" />
          <circle cx="7.5" cy="8" r="1.5" stroke="var(--text-muted)" strokeWidth="1.1" />
        </svg>
      </div>
      <p style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-primary)', margin: 0 }}>
        No clients yet
      </p>
      <p style={{ fontSize: 13, color: 'var(--text-muted)', margin: 0, textAlign: 'center', maxWidth: 280, lineHeight: 1.6 }}>
        Add your first client to start organizing engagements and reports by company.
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
        + New Client
      </button>
    </div>
  );
}

// ── Client Modal ──────────────────────────────────────────────────────────────

interface ClientModalProps {
  initial?: Client;
  onClose:  () => void;
  onSaved:  (c: Client) => void;
}

function ClientModal({ initial, onClose, onSaved }: ClientModalProps) {
  const [form, setForm] = useState<CreateClientDto>({
    name:          initial?.name          ?? '',
    industry:      initial?.industry      ?? '',
    website:       initial?.website       ?? '',
    contact_name:  initial?.contact_name  ?? '',
    contact_email: initial?.contact_email ?? '',
    notes:         initial?.notes         ?? '',
  });
  const [saving, setSaving] = useState(false);
  const [error,  setError]  = useState('');

  const set = (k: keyof CreateClientDto, v: string) =>
    setForm(prev => ({ ...prev, [k]: v }));

  const handleSubmit = async () => {
    if (!form.name.trim()) { setError('Client name is required.'); return; }
    setSaving(true); setError('');
    try {
      const payload: CreateClientDto = { name: form.name.trim() };
      if (form.industry)      payload.industry      = form.industry;
      if (form.website)       payload.website       = form.website.trim();
      if (form.contact_name)  payload.contact_name  = form.contact_name.trim();
      if (form.contact_email) payload.contact_email = form.contact_email.trim();
      if (form.notes)         payload.notes         = form.notes.trim();

      let res;
      if (initial) {
        res = await ClientsService.update(initial.id, payload);
      } else {
        res = await ClientsService.create(payload);
      }
      onSaved(res.data as Client);
    } catch (e: any) {
      setError(e?.message || e?.error?.detail || 'Failed to save client.');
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
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      padding: 16,
    }} onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div style={{
        backgroundColor: 'var(--bg-card)',
        border: '1px solid var(--border-default)',
        borderRadius: 'var(--radius-md)', width: '100%', maxWidth: 480,
        boxShadow: 'var(--shadow-xl)',
      }}>
        {/* Header */}
        <div style={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          padding: '16px 20px', borderBottom: '1px solid var(--border-default)',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{ width: 3, height: 16, backgroundColor: 'var(--accent-primary)', borderRadius: 2 }} />
            <span style={{ fontSize: 15, fontWeight: 700, color: 'var(--text-primary)' }}>
              {initial ? 'Edit Client' : 'New Client'}
            </span>
          </div>
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', fontSize: 18, lineHeight: 1 }}>×</button>
        </div>

        {/* Body */}
        <div style={{ padding: '20px 20px 10px', display: 'flex', flexDirection: 'column', gap: 16 }}>
          {/* Name — required */}
          <div>
            <label style={labelStyle}>Company Name <span style={{ color: 'var(--sev-critical)' }}>*</span></label>
            <input
              value={form.name} onChange={e => set('name', e.target.value)}
              placeholder="ACME Corp" style={inputStyle}
              onFocus={e => (e.currentTarget.style.borderColor = 'var(--accent-primary)')}
              onBlur={e => (e.currentTarget.style.borderColor = 'var(--border-default)')}
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
            <div>
              <label style={labelStyle}>Industry</label>
              <select value={form.industry} onChange={e => set('industry', e.target.value)} style={{ ...inputStyle, appearance: 'none' }}>
                <option value="">Select…</option>
                {INDUSTRIES.map(i => <option key={i} value={i}>{i}</option>)}
              </select>
            </div>
            <div>
              <label style={labelStyle}>Website</label>
              <input
                value={form.website} onChange={e => set('website', e.target.value)}
                placeholder="https://acme.com" style={inputStyle}
                onFocus={e => (e.currentTarget.style.borderColor = 'var(--accent-primary)')}
                onBlur={e => (e.currentTarget.style.borderColor = 'var(--border-default)')}
              />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
            <div>
              <label style={labelStyle}>Contact Name</label>
              <input
                value={form.contact_name} onChange={e => set('contact_name', e.target.value)}
                placeholder="Jane Smith" style={inputStyle}
                onFocus={e => (e.currentTarget.style.borderColor = 'var(--accent-primary)')}
                onBlur={e => (e.currentTarget.style.borderColor = 'var(--border-default)')}
              />
            </div>
            <div>
              <label style={labelStyle}>Contact Email</label>
              <input
                value={form.contact_email} onChange={e => set('contact_email', e.target.value)}
                placeholder="jane@acme.com" style={inputStyle}
                onFocus={e => (e.currentTarget.style.borderColor = 'var(--accent-primary)')}
                onBlur={e => (e.currentTarget.style.borderColor = 'var(--border-default)')}
              />
            </div>
          </div>

          <div>
            <label style={labelStyle}>Notes</label>
            <textarea
              value={form.notes} onChange={e => set('notes', e.target.value)}
              placeholder="Internal notes about this client…"
              rows={3}
              style={{ ...inputStyle, resize: 'vertical', lineHeight: 1.5 }}
              onFocus={e => (e.currentTarget.style.borderColor = 'var(--accent-primary)')}
              onBlur={e => (e.currentTarget.style.borderColor = 'var(--border-default)')}
            />
          </div>

          {error && (
            <p style={{ fontSize: 12, color: 'var(--sev-critical)', margin: 0 }}>⚠ {error}</p>
          )}
        </div>

        {/* Footer */}
        <div style={{
          display: 'flex', justifyContent: 'flex-end', gap: 10,
          padding: '14px 20px', borderTop: '1px solid var(--border-subtle)',
        }}>
          <button onClick={onClose} style={{
            padding: '8px 18px', fontSize: 13, fontWeight: 500,
            color: 'var(--text-secondary)', backgroundColor: 'transparent',
            border: '1px solid var(--border-default)', borderRadius: 'var(--radius-sm)',
            cursor: 'pointer',
          }}
            onMouseEnter={e => { (e.currentTarget as HTMLElement).style.borderColor = 'var(--border-strong)'; (e.currentTarget as HTMLElement).style.color = 'var(--text-primary)'; }}
            onMouseLeave={e => { (e.currentTarget as HTMLElement).style.borderColor = 'var(--border-default)'; (e.currentTarget as HTMLElement).style.color = 'var(--text-secondary)'; }}
          >
            Cancel
          </button>
          <button onClick={handleSubmit} disabled={saving} style={{
            padding: '8px 22px', fontSize: 13, fontWeight: 600,
            color: 'var(--text-inverse)', backgroundColor: saving ? 'var(--text-muted)' : 'var(--accent-primary)',
            border: 'none', borderRadius: 'var(--radius-sm)',
            cursor: saving ? 'not-allowed' : 'pointer',
          }}
            onMouseEnter={e => { if (!saving) (e.currentTarget as HTMLElement).style.opacity = '0.85'; }}
            onMouseLeave={e => { (e.currentTarget as HTMLElement).style.opacity = '1'; }}
          >
            {saving ? 'Saving…' : (initial ? 'Save Changes' : 'Create Client')}
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Confirm Delete ────────────────────────────────────────────────────────────

function ConfirmDelete({ client, onConfirm, onCancel }: { client: Client; onConfirm: () => void; onCancel: () => void }) {
  const [deleting, setDeleting] = useState(false);
  return (
    <div style={{
      position: 'fixed', inset: 0, zIndex: 110,
      backgroundColor: 'var(--bg-overlay)',
      display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16,
    }} onClick={e => { if (e.target === e.currentTarget) onCancel(); }}>
      <div style={{
        backgroundColor: 'var(--bg-card)', border: '1px solid var(--danger-border)',
        borderRadius: 'var(--radius-md)', width: '100%', maxWidth: 380,
        boxShadow: 'var(--shadow-xl)',
      }}>
        <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border-subtle)' }}>
          <span style={{ fontSize: 14, fontWeight: 700, color: 'var(--danger)' }}>Delete Client</span>
        </div>
        <div style={{ padding: '16px 20px' }}>
          <p style={{ fontSize: 13, color: 'var(--text-secondary)', margin: '0 0 8px', lineHeight: 1.6 }}>
            Remove <strong style={{ color: 'var(--text-primary)' }}>{client.name}</strong>?
          </p>
          <p style={{ fontSize: 12, color: 'var(--text-muted)', margin: 0, lineHeight: 1.5 }}>
            Client data is soft-deleted. Engagement history is preserved.
          </p>
        </div>
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, padding: '12px 20px', borderTop: '1px solid var(--border-subtle)' }}>
          <button onClick={onCancel} style={{ padding: '8px 16px', fontSize: 13, fontWeight: 500, color: 'var(--text-secondary)', backgroundColor: 'transparent', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-sm)', cursor: 'pointer' }}>
            Cancel
          </button>
          <button onClick={async () => { setDeleting(true); onConfirm(); }} disabled={deleting} style={{ padding: '8px 18px', fontSize: 13, fontWeight: 600, color: 'var(--text-inverse)', backgroundColor: 'var(--danger)', border: 'none', borderRadius: 'var(--radius-sm)', cursor: 'pointer' }}>
            {deleting ? 'Deleting…' : 'Delete'}
          </button>
        </div>
      </div>
    </div>
  );
}

import { FeatureGate } from '@/features/entitlements/components/FeatureGate';

// ── Main Page ─────────────────────────────────────────────────────────────────

export default function ClientsPage() {
  return (
    <FeatureGate
      feature="clients"
      featureName="Client Management"
      description="Track client organizations, assign assessment scopes, and manage dedicated engagement findings."
      requiredTier="enterprise"
    >
      <ClientsContent />
    </FeatureGate>
  );
}

function ClientsContent() {
  const router = useRouter();
  const { error: toastError, success: toastSuccess } = useToast();

  const [clients,       setClients]       = useState<Client[]>([]);
  const [loading,       setLoading]       = useState(true);
  const [error,         setError]         = useState('');
  const [search,        setSearch]        = useState('');
  const [showModal,     setShowModal]     = useState(false);
  const [editTarget,    setEditTarget]    = useState<Client | null>(null);
  const [deleteTarget,  setDeleteTarget]  = useState<Client | null>(null);

  const fetchAll = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    setError('');
    try {
      const res = await ClientsService.listAll();
      const raw = res.data;
      setClients(Array.isArray(raw) ? raw : (raw as any)?.items ?? []);
    } catch {
      setError('Failed to load clients.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  const filtered = clients.filter(c =>
    c.name.toLowerCase().includes(search.toLowerCase()) ||
    (c.industry ?? '').toLowerCase().includes(search.toLowerCase()) ||
    (c.contact_name ?? '').toLowerCase().includes(search.toLowerCase())
  );

  const handleSaved = (c: Client) => {
    setClients(prev => {
      const idx = prev.findIndex(x => x.id === c.id);
      return idx >= 0 ? prev.map(x => x.id === c.id ? c : x) : [c, ...prev];
    });
    setShowModal(false);
    setEditTarget(null);
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await ClientsService.delete(deleteTarget.id);
      setClients(prev => prev.filter(c => c.id !== deleteTarget.id));
      toastSuccess('Client deleted', `${deleteTarget.name} has been removed.`);
    } catch {
      toastError('Delete failed', 'Could not delete client. Please try again.');
    }
    setDeleteTarget(null);
  };

  const formatDate = (d: string) => new Date(d).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });

  const thStyle: React.CSSProperties = {
    padding: '10px 16px', fontSize: 10, fontWeight: 700,
    letterSpacing: '0.08em', textTransform: 'uppercase',
    color: 'var(--text-muted)', textAlign: 'left',
    borderBottom: '1px solid var(--border-default)',
    backgroundColor: 'var(--bg-card)',
    position: 'sticky', top: 0, zIndex: 1,
  };

  const tdStyle: React.CSSProperties = {
    padding: '12px 16px', fontSize: 13,
    color: 'var(--text-secondary)',
    borderBottom: '1px solid var(--border-subtle)',
    verticalAlign: 'middle',
  };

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
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 16px' }}>
          <h1 style={{ fontSize: 16, fontWeight: 700, color: 'var(--text-primary)', letterSpacing: '-0.01em', flexShrink: 0, margin: 0 }}>
            Clients
          </h1>
          {!loading && (
            <span style={{
              fontSize: 11, fontWeight: 600, padding: '2px 8px',
              borderRadius: 'var(--radius-sm)', color: 'var(--text-muted)',
              backgroundColor: 'var(--bg-elevated)',
            }}>
              {clients.length}
            </span>
          )}

          {/* Search */}
          <div style={{ flex: 1, maxWidth: 320, position: 'relative' }}>
            <span style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)', fontSize: 13 }}>⌕</span>
            <input
              value={search} onChange={e => setSearch(e.target.value)}
              placeholder="Search clients…"
              style={{
                width: '100%', padding: '7px 12px 7px 28px', fontSize: 13,
                backgroundColor: 'var(--bg-input)', color: 'var(--text-primary)',
                border: '1px solid var(--border-default)', borderRadius: 'var(--radius-sm)',
                outline: 'none', boxSizing: 'border-box',
              }}
              onFocus={e => (e.currentTarget.style.borderColor = 'var(--accent-primary)')}
              onBlur={e => (e.currentTarget.style.borderColor = 'var(--border-default)')}
            />
          </div>

          <div style={{ marginLeft: 'auto' }}>
            <button
              onClick={() => { setEditTarget(null); setShowModal(true); }}
              style={{
                padding: '8px 16px', fontSize: 13, fontWeight: 600,
                color: 'var(--text-inverse)', backgroundColor: 'var(--accent-primary)',
                border: 'none', borderRadius: 'var(--radius-sm)',
                cursor: 'pointer',
              }}
              onMouseEnter={e => ((e.currentTarget as HTMLElement).style.opacity = '0.85')}
              onMouseLeave={e => ((e.currentTarget as HTMLElement).style.opacity = '1')}
            >
              + New Client
            </button>
          </div>
        </div>
      </div>

      {/* Error banner */}
      {error && (
        <div style={{
          display: 'flex', alignItems: 'center', gap: 10,
          padding: '10px 16px', flexShrink: 0,
          backgroundColor: 'var(--status-error-bg)', borderBottom: '1px solid var(--danger-border)',
          fontSize: 13, color: 'var(--danger)',
        }}>
          <span>⚠ {error}</span>
          <button onClick={() => fetchAll()} style={{ marginLeft: 'auto', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--danger)', fontSize: 12, fontWeight: 600 }}>
            Retry →
          </button>
        </div>
      )}

      {/* Content */}
      <div style={{ flex: 1, overflow: 'auto' }}>
        {!loading && clients.length === 0 && !error ? (
          <EmptyState onAdd={() => { setEditTarget(null); setShowModal(true); }} />
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr>
                <th style={thStyle}>Company</th>
                <th style={thStyle}>Industry</th>
                <th style={thStyle}>Contact</th>
                <th style={thStyle}>Website</th>
                <th style={thStyle}>Added</th>
                <th style={{ ...thStyle, textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                [0,1,2,3,4].map(i => <SkeletonRow key={i} />)
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ ...tdStyle, padding: '40px 24px' }}>
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, textAlign: 'center' }}>
                      <p style={{ margin: 0, fontSize: 13, fontWeight: 600, color: 'var(--text-primary)', fontFamily: 'var(--font-sans)' }}>No clients match your search</p>
                      <p style={{ margin: 0, fontSize: 12, color: 'var(--text-muted)', fontFamily: 'var(--font-sans)' }}>Try a different search term</p>
                    </div>
                  </td>
                </tr>
              ) : filtered.map(client => (
                <tr
                  key={client.id}
                  style={{ cursor: 'pointer' }}
                  onMouseEnter={e => ((e.currentTarget as HTMLElement).style.backgroundColor = 'var(--bg-elevated)')}
                  onMouseLeave={e => ((e.currentTarget as HTMLElement).style.backgroundColor = 'transparent')}
                  onClick={() => router.push(`/dashboard/engagements?client_id=${client.id}`)}
                >
                  <td style={tdStyle}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      {/* Avatar */}
                      <div style={{
                        width: 30, height: 30, borderRadius: 'var(--radius-sm)', flexShrink: 0,
                        backgroundColor: 'var(--accent-subtle)', border: '1px solid var(--accent-border)',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                      }}>
                        <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--accent-primary)' }}>
                          {client.name.slice(0, 2).toUpperCase()}
                        </span>
                      </div>
                      <span style={{ fontWeight: 600, color: 'var(--text-primary)', fontSize: 13 }}>
                        {client.name}
                      </span>
                    </div>
                  </td>
                  <td style={tdStyle}>
                    {client.industry ? (
                      <span style={{
                        fontSize: 11, fontWeight: 500, padding: '3px 8px', borderRadius: 'var(--radius-sm)',
                        backgroundColor: 'var(--bg-elevated)', color: 'var(--text-muted)',
                        border: '1px solid var(--border-default)',
                      }}>
                        {client.industry}
                      </span>
                    ) : <span style={{ color: 'var(--text-muted)' }}>—</span>}
                  </td>
                  <td style={tdStyle}>
                    {client.contact_name ? (
                      <div>
                        <div style={{ color: 'var(--text-secondary)', fontSize: 13 }}>{client.contact_name}</div>
                        {client.contact_email && (
                          <div style={{ color: 'var(--text-muted)', fontSize: 12, fontFamily: 'var(--font-mono)' }}>{client.contact_email}</div>
                        )}
                      </div>
                    ) : <span style={{ color: 'var(--text-muted)' }}>—</span>}
                  </td>
                  <td style={tdStyle}>
                    {client.website ? (
                      <a
                        href={client.website} target="_blank" rel="noopener noreferrer"
                        onClick={e => e.stopPropagation()}
                        style={{ color: 'var(--accent-primary)', fontSize: 12, textDecoration: 'none', fontFamily: 'var(--font-mono)' }}
                        onMouseEnter={e => (e.currentTarget.style.textDecoration = 'underline')}
                        onMouseLeave={e => (e.currentTarget.style.textDecoration = 'none')}
                      >
                        {client.website.replace(/^https?:\/\//, '')}
                      </a>
                    ) : <span style={{ color: 'var(--text-muted)' }}>—</span>}
                  </td>
                  <td style={{ ...tdStyle, fontSize: 12, color: 'var(--text-muted)' }}>
                    {formatDate(client.created_at)}
                  </td>
                  <td style={{ ...tdStyle, textAlign: 'right' }}>
                    <div
                      style={{ display: 'flex', justifyContent: 'flex-end', gap: 6 }}
                      onClick={e => e.stopPropagation()}
                    >
                      <button
                        onClick={() => { setEditTarget(client); setShowModal(true); }}
                        style={{
                          padding: '5px 12px', fontSize: 12, fontWeight: 500,
                          color: 'var(--text-muted)', backgroundColor: 'transparent',
                          border: '1px solid var(--border-default)', borderRadius: 'var(--radius-sm)',
                          cursor: 'pointer',
                        }}
                        onMouseEnter={e => { (e.currentTarget as HTMLElement).style.borderColor = 'var(--accent-primary)'; (e.currentTarget as HTMLElement).style.color = 'var(--accent-primary)'; }}
                        onMouseLeave={e => { (e.currentTarget as HTMLElement).style.borderColor = 'var(--border-default)'; (e.currentTarget as HTMLElement).style.color = 'var(--text-muted)'; }}
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => setDeleteTarget(client)}
                        style={{
                          padding: '5px 12px', fontSize: 12, fontWeight: 500,
                          color: 'var(--text-muted)', backgroundColor: 'transparent',
                          border: '1px solid var(--border-default)', borderRadius: 'var(--radius-sm)',
                          cursor: 'pointer',
                        }}
                        onMouseEnter={e => { (e.currentTarget as HTMLElement).style.borderColor = 'var(--sev-critical-border)'; (e.currentTarget as HTMLElement).style.color = 'var(--sev-critical)'; }}
                        onMouseLeave={e => { (e.currentTarget as HTMLElement).style.borderColor = 'var(--border-default)'; (e.currentTarget as HTMLElement).style.color = 'var(--text-muted)'; }}
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Modals */}
      {showModal && (
        <ClientModal
          initial={editTarget ?? undefined}
          onClose={() => { setShowModal(false); setEditTarget(null); }}
          onSaved={handleSaved}
        />
      )}
      {deleteTarget && (
        <ConfirmDelete
          client={deleteTarget}
          onConfirm={handleDelete}
          onCancel={() => setDeleteTarget(null)}
        />
      )}
    </div>
  );
}
