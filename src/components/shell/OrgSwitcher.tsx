'use client';

import { useState, useRef, useEffect, useCallback, type KeyboardEvent as ReactKeyboardEvent } from 'react';
import { Building2, Check, Plus, Loader2, Crown, Shield, Eye, Home, User } from 'lucide-react';
import { useOrgs } from '@/features/orgs/hooks/useOrgs';
import { orgService } from '@/features/orgs/services/org.service';
import { authServiceV2 } from '@/features/auth/services/auth.service.v2';
import { sessionStore } from '@/lib/store/sessionStore';
import { CreateOrgModal } from '@/components/shell/CreateOrgModal';
import { usePersonalContext } from '@/features/auth/hooks/usePersonalContext';
import { useV2Capabilities, V2_PERMISSIONS } from '@/features/auth/hooks/useV2Permissions';
import { OrgAvatar } from '@/components/ui/ptk/OrgAvatar';

import { useAuth } from '@/contexts/auth-context';
import { isPublicEmailDomain } from '@/lib/auth/emailDomain';

// ─── Role badge ───────────────────────────────────────────────────────────────

function formatRoleLabel(role?: string): string {
  const clean = (role ?? 'member').replace(/^role_/i, '').trim();
  return clean ? clean.charAt(0).toUpperCase() + clean.slice(1).toLowerCase() : 'Member';
}

function formatPlanLabel(plan?: string): string {
  const clean = (plan ?? 'free').replace(/^plan_/i, '').trim();
  if (!clean) return 'Free';
  return clean
    .split('_')
    .map(w => (w.toLowerCase() === 'smb' ? 'SMB' : w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()))
    .join(' ');
}

function RoleIcon({ role }: { role?: string }) {
  // V2 role_id values: role_owner, role_admin, role_analyst, role_viewer
  // Also handle legacy V1 values for compatibility
  const normalizedRole = role?.replace('role_', '') ?? '';
  if (normalizedRole === 'owner') return <Crown  size={10} color="var(--sev-medium)" strokeWidth={1.5} />;
  if (normalizedRole === 'admin') return <Shield size={10} color="var(--accent-primary)"           strokeWidth={1.5} />;
  return                        <Eye   size={10} color="var(--text-muted)"                strokeWidth={1.5} />;
}

// Focusable rows inside the switcher panel (orgs, personal workspace, create button).
const listItems = (root: HTMLElement | null) =>
  Array.from(root?.querySelectorAll<HTMLElement>('[role="option"], .sh-org-create') ?? []);

// ─── OrgSwitcher ─────────────────────────────────────────────────────────────
 
export function OrgSwitcher() {
  const { user, isPlatformAdmin } = useAuth();
  const { orgs, activeOrg, loading, switchOrg, refresh } = useOrgs();
  const [open,       setOpen]       = useState(false);
  const [showCreate, setShowCreate] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const {
    isPersonalIdentity,
    isBusinessIdentity,
    isPersonalContext,
    hasOrgMemberships,
    shouldShowOrgSwitcher,
  } = usePersonalContext();
  const { can } = useV2Capabilities();

  const isPublicEmail = isPublicEmailDomain(user?.email);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false);
    };
    if (open) document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [open]);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      setOpen(false);
      triggerRef.current?.focus();
    };
    if (open) document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [open]);

  // Move focus into the panel (active row first) once it has content.
  useEffect(() => {
    if (!open || loading) return;
    const items = listItems(panelRef.current);
    (items.find((el) => el.getAttribute('aria-selected') === 'true') ?? items[0])?.focus();
  }, [open, loading]);

  const onPanelKeyDown = (e: ReactKeyboardEvent) => {
    const items = listItems(panelRef.current);
    const active = document.activeElement as HTMLElement;
    const index = items.indexOf(active);
    let next: number | null = null;
    if (e.key === 'ArrowDown') next = (index + 1) % items.length;
    else if (e.key === 'ArrowUp') next = (index - 1 + items.length) % items.length;
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = items.length - 1;
    else if ((e.key === 'Enter' || e.key === ' ') && active.getAttribute('role') === 'option') { e.preventDefault(); active.click(); return; }
    else if (e.key === 'Tab') { setOpen(false); return; }
    if (next === null || items.length === 0) return;
    e.preventDefault();
    items[next]?.focus();
  };

  const handleCreate = useCallback(() => {
    setOpen(false);
    setShowCreate(true);
  }, []);

  const handleCreated = useCallback(async (orgId: string, newOrg: { name: string; logoUrl: string | null }) => {
    setShowCreate(false);
    await switchOrg(orgId, newOrg);
  }, [switchOrg]);

  const isPersonalActive = isPersonalContext || !activeOrg;
  const displayName = isPersonalActive ? 'Personal Workspace' : (activeOrg?.name ?? 'My Organization');

  // Only corporate email accounts or platform admins can create business organizations
  const canCreateOrg = !isPublicEmail || !!isPlatformAdmin;

  // Hide the switcher entirely when the user has only a personal workspace
  // (no organization memberships). Show it only when there is something to switch between.
  if (!loading && !hasOrgMemberships && orgs.length === 0) {
    return null;
  }

  return (
    <>
      <div ref={wrapRef} style={{ position: 'relative' }}>
        <button
          ref={triggerRef}
          type="button"
          onClick={() => setOpen(v => !v)}
          aria-label={`Switch workspace (${displayName})`}
          aria-expanded={open}
          aria-haspopup="listbox"
          title={displayName}
          className={`inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border transition-colors ${
            open
              ? 'border-[var(--accent-primary)] bg-[var(--bg-elevated)] text-[var(--accent-primary)]'
              : 'border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:border-[var(--border-default)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]'
          }`}
        >
          {loading ? (
            <Loader2 size={15} strokeWidth={1.8} style={{ flexShrink: 0, animation: 'sh-spin 0.8s linear infinite' }} />
          ) : isPersonalActive ? (
            <User size={16} strokeWidth={1.8} style={{ flexShrink: 0 }} />
          ) : (
            <OrgAvatar name={activeOrg?.name || 'Org'} logoUrl={activeOrg?.logo_url} size={22} showDot={false} />
          )}
        </button>

        {open && (
          <div
            ref={panelRef}
            role="listbox"
            aria-label="Switch organization"
            onKeyDown={onPanelKeyDown}
            className="tn-menu tn-menu--org tn-anim"
          >
            {/* Header */}
            <div style={{ padding: '10px 14px 8px', borderBottom: '1px solid var(--border-default)' }}>
              <p style={{ margin: 0, fontSize: 10, fontWeight: 600, color: 'var(--text-muted)', letterSpacing: '0.05em', textTransform: 'uppercase' }}>
                {isPersonalActive ? 'Personal Workspace' : displayName}
              </p>
            </div>

            {/* List */}
            <div style={{ padding: '6px', maxHeight: 280, overflowY: 'auto' }}>
              {loading && (
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
                  <Loader2 size={16} strokeWidth={1.5} style={{ animation: 'sh-spin 0.8s linear infinite', color: 'var(--text-muted)' }} />
                </div>
              )}

              {/* Personal Workspace option — available only for PERSONAL identity */}
              {!loading && isPersonalIdentity && (
                <div
                  role="option"
                  tabIndex={-1}
                  aria-selected={isPersonalActive}
                  onClick={() => {
                    if (!isPersonalActive) {
                      switchOrg(null);
                      setOpen(false);
                    }
                  }}
                  className={`sh-org-item${isPersonalActive ? ' sh-org-item--active' : ''}`}
                >
                  <div style={{
                    width: 30, height: 30, borderRadius: 'var(--radius-md)',
                    backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border-default)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
                  }}>
                    <Home size={14} color={isPersonalActive ? 'var(--accent-primary)' : 'var(--text-muted)'} strokeWidth={1.5} />
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <p style={{ margin: 0, fontSize: 13, fontWeight: 500, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      Personal Workspace
                    </p>
                    <p style={{ margin: '2px 0 0', fontSize: 10, color: 'var(--text-muted)' }}>
                      Individual context
                    </p>
                  </div>
                  {isPersonalActive && <Check size={13} color="var(--accent-primary)" strokeWidth={2} style={{ flexShrink: 0 }} />}
                </div>
              )}

              {/* Organization options */}
              {!loading && orgs.map(org => {
                const isActive = !isPersonalActive && org.id === activeOrg?.id;
                return (
                  <div
                    key={org.id}
                    role="option"
                    tabIndex={-1}
                    aria-selected={isActive}
                    onClick={() => { if (!isActive) { switchOrg(org.id); setOpen(false); } }}
                    className={`sh-org-item${isActive ? ' sh-org-item--active' : ''}`}
                  >
                    <OrgAvatar name={org.name} logoUrl={org.logo_url} size={28} showDot={false} />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <p style={{ margin: 0, fontSize: 13, fontWeight: 500, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {org.name}
                      </p>
                      <p style={{ margin: '2px 0 0', fontSize: 10, color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 4 }}>
                        <RoleIcon role={org.my_role} />
                        {formatRoleLabel(org.my_role)} · {formatPlanLabel(org.plan)}
                      </p>
                    </div>
                    {isActive && <Check size={13} color="var(--accent-primary)" strokeWidth={2} style={{ flexShrink: 0 }} />}
                  </div>
                );
              })}
            </div>

            {/* Create org — only show if user has permission */}
            {canCreateOrg && (
              <div style={{ padding: '6px', borderTop: '1px solid var(--border-default)' }}>
                <button
                  onClick={handleCreate}
                  className="sh-org-create"
                >
                  <Plus size={12} strokeWidth={1.5} />
                  Create organization
                </button>
              </div>
            )}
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
