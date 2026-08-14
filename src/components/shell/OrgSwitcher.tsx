'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import { Building2, Check, ChevronDown, Plus, Loader2, Crown, Shield, Eye, Home } from 'lucide-react';
import { useOrgs } from '@/features/orgs/hooks/useOrgs';
import { orgService } from '@/features/orgs/services/org.service';
import { authServiceV2 } from '@/features/auth/services/auth.service.v2';
import { sessionStore } from '@/lib/store/sessionStore';

// ─── Role badge ───────────────────────────────────────────────────────────────

function RoleIcon({ role }: { role?: string }) {
  // V2 role_id values: role_owner, role_admin, role_analyst, role_viewer
  // Also handle legacy V1 values for compatibility
  const normalizedRole = role?.replace('role_', '') ?? '';
  if (normalizedRole === 'owner') return <Crown  size={10} color="var(--sev-medium)" strokeWidth={1.5} />;
  if (normalizedRole === 'admin') return <Shield size={10} color="var(--accent-primary)"           strokeWidth={1.5} />;
  return                        <Eye   size={10} color="var(--text-muted)"                strokeWidth={1.5} />;
}

// ─── Create Org Modal ─────────────────────────────────────────────────────────

interface CreateOrgModalProps {
  onClose:   () => void;
  onCreated: (orgId: string) => void;
}

function CreateOrgModal({ onClose, onCreated }: CreateOrgModalProps) {
  const [name,    setName]    = useState('');
  const [saving,  setSaving]  = useState(false);
  const [err,     setErr]     = useState<string | null>(null);
  const nameRef = useRef<HTMLInputElement>(null);

  useEffect(() => { nameRef.current?.focus(); }, []);

  const submit = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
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
  }, [name, onCreated]);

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

// ─── OrgSwitcher ─────────────────────────────────────────────────────────────

export function OrgSwitcher() {
  const { orgs, activeOrg, loading, switchOrg, refresh } = useOrgs();
  const [open,       setOpen]       = useState(false);
  const [showCreate, setShowCreate] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  const displayName   = activeOrg?.name ?? 'My Organization';
  const isPersonalOrg = activeOrg?.name === 'Personal Workspace';
  const ActiveIcon    = isPersonalOrg ? Home : Building2;

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false);
    };
    if (open) document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [open]);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    if (open) document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [open]);

  const handleCreate = useCallback(() => {
    setOpen(false);
    setShowCreate(true);
  }, []);

  const handleCreated = useCallback(async (orgId: string) => {
    setShowCreate(false);
    // Apply V2 organization context before refresh — reuse the existing V2 context helper
    const identityId = sessionStore.getIdentityId();
    if (identityId) {
      try {
        const ctx = await authServiceV2.selectV2Organization({
          identity_id: identityId,
          org_id: orgId,
          remembered_workspace_id: null,
        });
        // Apply resolved context (active_org_id, active_workspace_id) to sessionStore + orgStore
        sessionStore.applyContext({
          active_org_id: ctx.active_org_id ?? orgId,
          active_workspace_id: ctx.active_workspace_id ?? null,
        });
      } catch (err) {
        // Context switch failed; refresh will still show the org in list
        // but active context won't be applied — user can still switch manually
        console.error('[OrgSwitcher] Failed to apply V2 org context after create:', err);
      }
    }
    await refresh();
  }, [refresh]);

  return (
    <>
      <div ref={wrapRef} style={{ position: 'relative' }}>
        <button
          onClick={() => setOpen(v => !v)}
          aria-label="Organization switcher"
          aria-expanded={open}
          aria-haspopup="listbox"
          title="Organization"
          className={`sh-org-trigger${open ? ' sh-org-trigger--open' : ''}`}
        >
          {loading
            ? <Loader2    size={13} strokeWidth={1.5} style={{ flexShrink: 0, animation: 'sh-spin 0.8s linear infinite' }} />
            : <ActiveIcon size={13} strokeWidth={1.5} style={{ flexShrink: 0 }} />
          }
          <span
            className="org-name-label"
            style={{ fontSize: 13, fontWeight: 500, fontFamily: 'var(--font-sans)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', flex: 1, textAlign: 'left', letterSpacing: '-0.01em' }}
          >
            {displayName}
          </span>
          <ChevronDown size={11} strokeWidth={1.5} style={{ flexShrink: 0, transition: 'transform var(--transition-fast)', transform: open ? 'rotate(180deg)' : 'rotate(0deg)' }} />
        </button>

        {open && (
          <div
            role="listbox"
            aria-label="Switch organization"
            style={{
              position: 'absolute', top: 'calc(100% + 8px)', right: 0, zIndex: 'var(--z-popover)',
              minWidth: 260, background: 'var(--bg-card)',
              border: '1px solid var(--border-default)', borderRadius: 'var(--radius-lg)',
              boxShadow: 'var(--shadow-dropdown)', overflow: 'hidden',
              animation: 'sh-drop-in var(--duration-150) var(--ease-standard)',
            }}
          >
            {/* Header */}
            <div style={{ padding: '10px 14px 8px', borderBottom: '1px solid var(--border-default)' }}>
              <p style={{ margin: 0, fontSize: 10, fontWeight: 600, color: 'var(--text-muted)', letterSpacing: '0.05em', textTransform: 'uppercase' }}>
                Organizations
              </p>
            </div>

            {/* Org list */}
            <div style={{ padding: '6px', maxHeight: 280, overflowY: 'auto' }}>
              {loading && (
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
                  <Loader2 size={16} strokeWidth={1.5} style={{ animation: 'sh-spin 0.8s linear infinite', color: 'var(--text-muted)' }} />
                </div>
              )}

              {!loading && orgs.length === 0 && (
                <p style={{ margin: 0, padding: '8px 10px', fontSize: 12, color: 'var(--text-muted)' }}>
                  No organizations yet.
                </p>
              )}

              {!loading && orgs.map(org => {
                const isActive   = org.id === activeOrg?.id;
                const isPersonal = org.name === 'Personal Workspace';
                const OrgIcon    = isPersonal ? Home : Building2;
                return (
                  <div
                    key={org.id}
                    role="option"
                    aria-selected={isActive}
                    onClick={() => { if (!isActive) { switchOrg(org.id); setOpen(false); } }}
                    className={`sh-org-item${isActive ? ' sh-org-item--active' : ''}`}
                  >
                    <div style={{
                      width: 30, height: 30, borderRadius: 'var(--radius-md)',
                      backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border-default)',
                      display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
                    }}>
                      <OrgIcon size={14} color={isActive ? 'var(--accent-primary)' : 'var(--text-muted)'} strokeWidth={1.5} />
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <p style={{ margin: 0, fontSize: 13, fontWeight: 500, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {org.name}
                      </p>
                      <p style={{ margin: '2px 0 0', fontSize: 10, color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 4 }}>
                        <RoleIcon role={org.my_role} />
                        {org.my_role ?? 'member'} · {org.plan ?? 'free'}
                      </p>
                    </div>
                    {isActive && <Check size={13} color="var(--accent-primary)" strokeWidth={2} style={{ flexShrink: 0 }} />}
                  </div>
                );
              })}
            </div>

            {/* Create org */}
            <div style={{ padding: '6px', borderTop: '1px solid var(--border-default)' }}>
              <button
                onClick={handleCreate}
                className="sh-org-create"
              >
                <Plus size={12} strokeWidth={1.5} />
                Create organization
              </button>
            </div>
          </div>
        )}

      </div>

      {showCreate && (
        <CreateOrgModal
          onClose={  () => setShowCreate(false)}
          onCreated={handleCreated}
        />
      )}
    </>
  );
}
