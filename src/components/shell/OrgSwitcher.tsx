'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import { Building2, Check, ChevronDown, Plus, Loader2, Crown, Shield, Eye, Home } from 'lucide-react';
import { useOrgs } from '@/features/orgs/hooks/useOrgs';
import { orgService } from '@/features/orgs/services/org.service';

// ─── Role badge ───────────────────────────────────────────────────────────────

function RoleIcon({ role }: { role?: string }) {
  if (role === 'owner') return <Crown  size={10} color="var(--accent-warning, #f59e0b)" strokeWidth={1.5} />;
  if (role === 'admin') return <Shield size={10} color="var(--accent-primary)"           strokeWidth={1.5} />;
  return                        <Eye   size={10} color="var(--text-muted)"                strokeWidth={1.5} />;
}

// ─── Create Org Modal ─────────────────────────────────────────────────────────

interface CreateOrgModalProps {
  onClose:   () => void;
  onCreated: () => void;
}

function CreateOrgModal({ onClose, onCreated }: CreateOrgModalProps) {
  const [name,    setName]    = useState('');
  const [slug,    setSlug]    = useState('');
  const [saving,  setSaving]  = useState(false);
  const [err,     setErr]     = useState<string | null>(null);
  const nameRef = useRef<HTMLInputElement>(null);

  useEffect(() => { nameRef.current?.focus(); }, []);

  // Auto-generate slug from name
  useEffect(() => {
    setSlug(name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40));
  }, [name]);

  const submit = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !slug.trim()) return;
    setSaving(true);
    setErr(null);
    try {
      await orgService.createOrg({ name: name.trim(), slug });
      onCreated();
    } catch (ex: unknown) {
      const msg = (ex as { message?: string; detail?: string })?.detail
        ?? (ex as { message?: string })?.message
        ?? 'Failed to create organization';
      setErr(msg);
    } finally {
      setSaving(false);
    }
  }, [name, slug, onCreated]);

  return (
    <div
      style={{
        position: 'fixed', inset: 0, zIndex: 9000,
        background: 'rgba(0,0,0,0.55)',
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
          </div>
          <div>
            <label style={{ display: 'block', fontSize: 11, fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 5, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Slug
            </label>
            <input
              value={slug}
              onChange={e => setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''))}
              placeholder="acme-security"
              maxLength={40}
              required
              style={{
                width: '100%', boxSizing: 'border-box',
                padding: '8px 12px', fontSize: 13, fontFamily: 'var(--font-mono)', borderRadius: 'var(--radius-md)',
                border: '1px solid var(--border-default)', background: 'var(--bg-input)',
                color: 'var(--text-primary)', outline: 'none',
              }}
            />
            <p style={{ margin: '4px 0 0', fontSize: 10, color: 'var(--text-muted)' }}>
              pentoolkit.rkavach.com/{slug || '…'}
            </p>
          </div>

          {err && (
            <p style={{ margin: 0, fontSize: 12, color: 'var(--color-error, #ef4444)' }}>{err}</p>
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
              disabled={saving || !name.trim() || !slug.trim()}
              style={{
                padding: '7px 16px', fontSize: 13, borderRadius: 'var(--radius-md)',
                border: 'none', background: 'var(--accent-primary)',
                color: '#fff', cursor: saving ? 'wait' : 'pointer',
                display: 'flex', alignItems: 'center', gap: 6,
                opacity: (!name.trim() || !slug.trim()) ? 0.5 : 1,
              }}
            >
              {saving && <Loader2 size={12} strokeWidth={2} style={{ animation: 'spin 0.8s linear infinite' }} />}
              Create
            </button>
          </div>
        </form>
      </div>
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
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

  const handleCreated = useCallback(async () => {
    setShowCreate(false);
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
          style={{
            display: 'flex', alignItems: 'center', gap: 6,
            height: 32, padding: '0 8px', borderRadius: 8,
            border: open ? '1px solid var(--accent-border)' : 'none',
            backgroundColor: open ? 'var(--accent-subtle)' : 'transparent',
            color: open ? 'var(--accent-primary)' : 'var(--text-secondary)',
            cursor: 'pointer', flexShrink: 0,
            transition: 'background 0.18s ease, color 0.18s ease',
            maxWidth: 160, overflow: 'hidden',
          }}
          onMouseEnter={e => { if (!open) { (e.currentTarget as HTMLElement).style.background = 'var(--bg-elevated)'; (e.currentTarget as HTMLElement).style.color = 'var(--text-primary)'; } }}
          onMouseLeave={e => { if (!open) { (e.currentTarget as HTMLElement).style.background = 'transparent'; (e.currentTarget as HTMLElement).style.color = 'var(--text-secondary)'; } }}
        >
          {loading
            ? <Loader2    size={13} strokeWidth={1.5} style={{ flexShrink: 0, animation: 'spin 0.8s linear infinite' }} />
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
              position: 'absolute', top: 'calc(100% + 8px)', right: 0, zIndex: 200,
              minWidth: 260, background: 'var(--bg-card)',
              border: '1px solid var(--border-default)', borderRadius: 'var(--radius-lg)',
              boxShadow: 'var(--shadow-dropdown)', overflow: 'hidden',
              animation: 'org-drop 0.12s ease',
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
                  <Loader2 size={16} strokeWidth={1.5} style={{ animation: 'spin 0.8s linear infinite', color: 'var(--text-muted)' }} />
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
                    style={{
                      display: 'flex', alignItems: 'center', gap: 10,
                      padding: '9px 10px', borderRadius: 'var(--radius-md)',
                      backgroundColor: isActive ? 'var(--accent-subtle)' : 'transparent',
                      border: isActive ? '1px solid var(--accent-border)' : '1px solid transparent',
                      cursor: isActive ? 'default' : 'pointer',
                      marginBottom: 2,
                      transition: 'background 0.12s ease',
                    }}
                    onMouseEnter={e => { if (!isActive) (e.currentTarget as HTMLElement).style.background = 'var(--bg-elevated)'; }}
                    onMouseLeave={e => { if (!isActive) (e.currentTarget as HTMLElement).style.background = 'transparent'; }}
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
                style={{
                  display: 'flex', alignItems: 'center', gap: 8,
                  width: '100%', padding: '8px 10px', borderRadius: 'var(--radius-md)',
                  background: 'none', border: '1px dashed var(--border-default)',
                  cursor: 'pointer', color: 'var(--text-secondary)', fontSize: 12,
                  fontFamily: 'var(--font-sans)', textAlign: 'left',
                  transition: 'background 0.12s ease, color 0.12s ease',
                }}
                onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = 'var(--bg-elevated)'; (e.currentTarget as HTMLElement).style.color = 'var(--text-primary)'; }}
                onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = 'none'; (e.currentTarget as HTMLElement).style.color = 'var(--text-secondary)'; }}
              >
                <Plus size={12} strokeWidth={1.5} />
                Create organization
              </button>
            </div>
          </div>
        )}

        <style>{`
          @media (max-width: 900px) { .org-name-label { display: none; } }
          @keyframes org-drop { from { opacity: 0; transform: translateY(-6px); } to { opacity: 1; transform: translateY(0); } }
          @keyframes spin { to { transform: rotate(360deg); } }
        `}</style>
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
