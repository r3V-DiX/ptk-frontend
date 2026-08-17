'use client';

import { useState, useRef, useCallback } from 'react';
import { Loader2 } from 'lucide-react';
import { orgService } from '@/features/orgs/services/org.service';

import { useAuth } from '@/contexts/auth-context';
import { isPublicEmailDomain } from '@/lib/auth/emailDomain';

// ─── CreateOrgModal ──────────────────────────────────────────────────────────
// Presentational modal that creates a V2 organization. Shared by OrgSwitcher
// (member switching to a brand-new org) and the personal empty state (a user
// with zero memberships creating their first org). All org-creation logic that
// is NOT org-specific — the form + the createV2Org call — lives here; the
// parent supplies the post-create behavior via `onCreated(orgId)`.

interface CreateOrgModalProps {
  onClose:   () => void;
  onCreated: (orgId: string) => void;
}

export function CreateOrgModal({ onClose, onCreated }: CreateOrgModalProps) {
  const { user } = useAuth();
  const [name,    setName]    = useState('');
  const [saving,  setSaving]  = useState(false);
  const [err,     setErr]     = useState<string | null>(null);
  const nameRef = useRef<HTMLInputElement>(null);

  const isPublicEmail = isPublicEmailDomain(user?.email);

  const submit = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    if (isPublicEmail) {
      setErr('Creating a Business Organization requires a corporate work email (e.g. @yourcompany.com). Public email providers (@gmail.com, @yahoo.com, etc.) are restricted to Individual accounts.');
      return;
    }
    if (!name.trim()) return;
    setSaving(true);
    setErr(null);
    try {
      const result = await orgService.createV2Org({
        name: name.trim(),
        description: null,
        plan: null,
        data_residency: null,
      });
      onCreated(result.orgId);
    } catch (ex: unknown) {
      const msg = (ex as { message?: string; detail?: string })?.detail
        ?? (ex as { message?: string })?.message
        ?? 'Failed to create organization';
      setErr(msg);
    } finally {
      setSaving(false);
    }
  }, [name, onCreated, isPublicEmail]);

  return (
    <div
      style={{
        position: 'fixed', inset: 0, zIndex: 'var(--z-dialog)',
        background: 'var(--bg-overlay)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}
      onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div style={{
        background: 'var(--bg-card)', borderRadius: 'var(--radius-xl)',
        border: '1px solid var(--border-default)', boxShadow: 'var(--shadow-xl)',
        padding: 28, width: 400, maxWidth: '90vw',
      }}>
        <h2 style={{ margin: '0 0 4px', fontSize: 16, fontWeight: 600, color: 'var(--text-primary)' }}>
          Create organization
        </h2>
        <p style={{ margin: '0 0 20px', fontSize: 12, color: 'var(--text-muted)' }}>
          Teams in an org share scans, findings, and targets.
        </p>

        <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div>
            <label style={{ display: 'block', fontSize: 11, fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 5, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Name
            </label>
            <input
              ref={nameRef}
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="Acme Security"
              maxLength={80}
              required
              autoFocus
              style={{
                width: '100%', boxSizing: 'border-box',
                padding: '8px 12px', fontSize: 13, borderRadius: 'var(--radius-md)',
                border: '1px solid var(--border-default)', background: 'var(--bg-input)',
                color: 'var(--text-primary)', outline: 'none',
              }}
            />
            <p style={{ margin: '4px 0 0', fontSize: 10, color: 'var(--text-muted)' }}>
              Slug will be auto-generated from the name (e.g., pentoolkit.rkavach.com/acme-security)
            </p>
          </div>

          {err && (
            <p style={{ margin: 0, fontSize: 12, color: 'var(--status-error)' }}>{err}</p>
          )}

          <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 4 }}>
            <button
              type="button"
              onClick={onClose}
              style={{
                padding: '7px 16px', fontSize: 13, borderRadius: 'var(--radius-md)',
                border: '1px solid var(--border-default)', background: 'none',
                color: 'var(--text-secondary)', cursor: 'pointer',
              }}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || !name.trim()}
              style={{
                padding: '7px 16px', fontSize: 13, borderRadius: 'var(--radius-md)',
                border: 'none', background: 'var(--accent-primary)',
                color: 'var(--text-inverse)', cursor: saving ? 'wait' : 'pointer',
                display: 'flex', alignItems: 'center', gap: 6,
                opacity: !name.trim() ? 0.5 : 1,
              }}
            >
              {saving && <Loader2 size={12} strokeWidth={2} style={{ animation: 'sh-spin 0.8s linear infinite' }} />}
              Create
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default CreateOrgModal;
