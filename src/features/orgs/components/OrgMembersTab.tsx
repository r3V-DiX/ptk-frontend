'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { MailPlus, Crown, Shield, Eye, UserMinus, X, RefreshCw, Clock, Users, RotateCcw } from 'lucide-react';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import { orgService, type Org, type OrgMember } from '../services/org.service';
import { useAuth } from '@/features/auth/hooks/use-auth';
import { useToast } from '@/contexts/toast-context';
import { useV2Capabilities, V2_PERMISSIONS } from '@/features/auth/hooks/useV2Permissions';

// ─── Role config ──────────────────────────────────────────────────────────────

const ROLE_CFG: Record<string, { color: string; bg: string; border: string; Icon: React.ElementType }> = {
  owner:   { color: '#f59e0b', bg: 'rgba(245,158,11,0.1)',   border: 'rgba(245,158,11,0.25)',  Icon: Crown  },
  admin:   { color: 'var(--accent-primary)', bg: 'var(--accent-subtle)', border: 'var(--accent-border)', Icon: Shield },
  analyst: { color: 'var(--text-secondary)', bg: 'var(--bg-elevated)',   border: 'var(--border-default)', Icon: Eye   },
  viewer:  { color: 'var(--text-muted)',     bg: 'var(--bg-elevated)',   border: 'var(--border-default)', Icon: Eye   },
};

function RoleBadge({ role }: { role: string }) {
  const c = ROLE_CFG[role] ?? ROLE_CFG.viewer;
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', gap: 4,
      padding: '3px 9px', borderRadius: 99,
      fontSize: 11, fontWeight: 600,
      color: c.color, background: c.bg, border: `1px solid ${c.border}`,
      whiteSpace: 'nowrap',
    }}>
      <c.Icon size={9} strokeWidth={2} />
      {role}
    </span>
  );
}

// ─── Member avatar ────────────────────────────────────────────────────────────

function Avatar({ name, email }: { name: string | null; email: string }) {
  const text   = name || email;
  const initial = text[0].toUpperCase();
  const hue    = [...text].reduce((a, c) => a + c.charCodeAt(0), 0) % 360;
  return (
    <div style={{
      width: 36, height: 36, borderRadius: '50%', flexShrink: 0,
      background: `hsl(${hue}, 50%, 18%)`,
      border: `1px solid hsl(${hue}, 40%, 28%)`,
      display: 'flex', alignItems: 'center', justifyContent: 'center',
    }}>
      <span style={{ fontSize: 13, fontWeight: 700, color: `hsl(${hue}, 65%, 70%)`, fontFamily: 'var(--font-sans)' }}>
        {initial}
      </span>
    </div>
  );
}

// ─── Section header ───────────────────────────────────────────────────────────

function SectionHeader({ title, count, action }: { title: string; count?: number; action?: React.ReactNode }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-primary)' }}>{title}</span>
        {count !== undefined && (
          <span style={{ fontSize: 11, fontWeight: 600, padding: '1px 7px', borderRadius: 99, background: 'var(--bg-elevated)', border: '1px solid var(--border-default)', color: 'var(--text-muted)' }}>
            {count}
          </span>
        )}
      </div>
      {action}
    </div>
  );
}

// ─── Invite bar ───────────────────────────────────────────────────────────────

interface Invitation { id: string; email: string; role: string; expires_at: string; created_at: string; }

function InviteBar({ orgId, onSent }: { orgId: string; onSent: () => void }) {
  const toast   = useToast();
  const [email,   setEmail]   = useState('');
  const [role,    setRole]    = useState<'admin' | 'analyst' | 'viewer'>('analyst');
  const [sending, setSending] = useState(false);
  const [err,     setErr]     = useState<string | null>(null);
  const [open,    setOpen]    = useState(false);

  const send = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSending(true); setErr(null);
    try {
      await orgService.inviteMember(orgId, { email: email.trim(), role });
      toast.success(`Invite sent to ${email.trim()}`);
      setEmail(''); setOpen(false); onSent();
    } catch (ex: unknown) {
      const e = ex as { error?: { detail?: string }; message?: string };
      setErr(e?.error?.detail ?? e?.message ?? 'Failed to send invitation');
    } finally { setSending(false); }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orgId, email, role, onSent]);

  return (
    <div style={{ marginBottom: 24 }}>
      {!open ? (
        <button
          onClick={() => setOpen(true)}
          style={{
            display: 'inline-flex', alignItems: 'center', gap: 7,
            padding: '8px 16px', borderRadius: 'var(--radius-sm)',
            background: 'var(--accent-primary)', border: '1px solid var(--accent-primary)',
            color: 'var(--text-inverse)', fontSize: 13, fontWeight: 600,
            cursor: 'pointer', fontFamily: 'var(--font-sans)', transition: 'opacity 0.12s',
          }}
          onMouseEnter={e => { (e.currentTarget as HTMLElement).style.opacity = '0.85'; }}
          onMouseLeave={e => { (e.currentTarget as HTMLElement).style.opacity = '1'; }}
        >
          <MailPlus size={13} strokeWidth={1.5} /> Invite member
        </button>
      ) : (
        <div style={{
          background: 'var(--bg-card)', border: '1px solid var(--accent-border)',
          borderRadius: 'var(--radius-lg)', padding: '18px 20px',
          boxShadow: '0 0 0 3px var(--accent-subtle)',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
            <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-primary)' }}>Invite a member</span>
            <button onClick={() => { setOpen(false); setErr(null); }}
              style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', padding: 2, display: 'flex', alignItems: 'center' }}>
              <X size={14} />
            </button>
          </div>
          {err && (
            <div style={{ marginBottom: 12, padding: '8px 12px', borderRadius: 'var(--radius-sm)', background: 'var(--sev-high-bg)', border: '1px solid var(--sev-high-border)', color: 'var(--sev-high-text)', fontSize: 12 }}>
              {err}
            </div>
          )}
          <form onSubmit={send}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr auto auto', gap: 10, alignItems: 'flex-end' }}>
              <div>
                <label style={{ display: 'block', fontSize: 11, fontWeight: 600, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 5 }}>
                  Email address
                </label>
                <input
                  type="email" required value={email} disabled={sending}
                  onChange={e => setEmail(e.target.value)}
                  placeholder="colleague@company.com"
                  style={{
                    width: '100%', boxSizing: 'border-box', padding: '8px 11px',
                    borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-default)',
                    background: 'var(--bg-card)', color: 'var(--text-primary)',
                    fontSize: 13, fontFamily: 'var(--font-sans)', outline: 'none',
                  }}
                  onFocus={e => { (e.target as HTMLInputElement).style.borderColor = 'var(--accent-primary)'; }}
                  onBlur={e  => { (e.target as HTMLInputElement).style.borderColor = 'var(--border-default)'; }}
                />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: 11, fontWeight: 600, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 5 }}>
                  Role
                </label>
                <select
                  value={role} disabled={sending}
                  onChange={e => setRole(e.target.value as typeof role)}
                  style={{
                    padding: '8px 11px', borderRadius: 'var(--radius-sm)',
                    border: '1px solid var(--border-default)',
                    background: 'var(--bg-card)', color: 'var(--text-primary)',
                    fontSize: 13, fontFamily: 'var(--font-sans)', outline: 'none', cursor: 'pointer',
                  }}
                >
                  <option value="admin">Admin</option>
                  <option value="analyst">Analyst</option>
                  <option value="viewer">Viewer</option>
                </select>
              </div>
              <button
                type="submit" disabled={sending || !email.trim()}
                style={{
                  display: 'flex', alignItems: 'center', gap: 6,
                  padding: '8px 18px', borderRadius: 'var(--radius-sm)',
                  background: sending || !email.trim() ? 'var(--bg-elevated)' : 'var(--accent-primary)',
                  border: '1px solid var(--accent-primary)',
                  color: sending || !email.trim() ? 'var(--text-muted)' : 'var(--text-inverse)',
                  fontSize: 13, fontWeight: 600, cursor: sending || !email.trim() ? 'not-allowed' : 'pointer',
                  fontFamily: 'var(--font-sans)', opacity: sending || !email.trim() ? 0.6 : 1,
                  whiteSpace: 'nowrap',
                }}
              >
                {sending
                  ? <><span style={{ width: 11, height: 11, borderRadius: '50%', border: '2px solid rgba(255,255,255,0.3)', borderTopColor: '#fff', animation: 'ptk-spin 0.7s linear infinite', display: 'inline-block' }} /> Sending…</>
                  : <><MailPlus size={12} strokeWidth={1.5} /> Send invite</>
                }
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

// ─── Member row card ──────────────────────────────────────────────────────────

function MemberCard({
  member, isMe, canManage, updatingId,
  onRoleChange, onRemove,
}: {
  member: OrgMember; isMe: boolean; canManage: boolean; updatingId: string | null;
  onRoleChange: (userId: string, role: string) => void;
  onRemove: (m: OrgMember) => void;
}) {
  const isOwner  = member.role === 'owner';
  const canEdit  = canManage && !isOwner && !isMe;
  const updating = updatingId === member.user_id;

  return (
    <div style={{
      display: 'flex', alignItems: 'center', gap: 12,
      padding: '12px 16px',
      borderBottom: '1px solid var(--border-subtle)',
      transition: 'background 0.1s',
    }}
      onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = 'var(--bg-hover)'; }}
      onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = 'transparent'; }}
    >
      <Avatar name={member.user_name} email={member.user_email} />
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 2 }}>
          <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {member.user_name || member.user_email}
          </span>
          {isMe && <span style={{ fontSize: 10, color: 'var(--text-muted)', fontWeight: 400, flexShrink: 0 }}>you</span>}
        </div>
        <span style={{ fontSize: 11, color: 'var(--text-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', display: 'block' }}>
          {member.user_email}
        </span>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
        {canEdit ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <select
              value={member.role} disabled={updating}
              onChange={e => onRoleChange(member.user_id, e.target.value)}
              style={{
                padding: '4px 8px', borderRadius: 'var(--radius-sm)',
                border: '1px solid var(--border-default)',
                background: 'var(--bg-elevated)', color: 'var(--text-primary)',
                fontSize: 12, fontFamily: 'var(--font-sans)', cursor: 'pointer',
                opacity: updating ? 0.5 : 1,
              }}
            >
              <option value="admin">admin</option>
              <option value="analyst">analyst</option>
              <option value="viewer">viewer</option>
            </select>
            {updating && <span style={{ width: 12, height: 12, borderRadius: '50%', border: '2px solid var(--border-default)', borderTopColor: 'var(--accent-primary)', animation: 'ptk-spin 0.7s linear infinite', display: 'inline-block', flexShrink: 0 }} />}
          </div>
        ) : (
          <RoleBadge role={member.role} />
        )}
        <span style={{ fontSize: 11, color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
          {new Date(member.joined_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
        </span>
        {canEdit && (
          <button
            onClick={() => onRemove(member)}
            title="Remove member"
            style={{
              width: 28, height: 28, display: 'flex', alignItems: 'center', justifyContent: 'center',
              borderRadius: 'var(--radius-sm)', border: '1px solid transparent',
              background: 'transparent', color: 'var(--text-muted)', cursor: 'pointer',
              transition: 'all 0.12s',
            }}
            onMouseEnter={e => { const el = e.currentTarget as HTMLElement; el.style.color = 'var(--sev-high-text)'; el.style.background = 'var(--sev-high-bg)'; el.style.borderColor = 'var(--sev-high-border)'; }}
            onMouseLeave={e => { const el = e.currentTarget as HTMLElement; el.style.color = 'var(--text-muted)'; el.style.background = 'transparent'; el.style.borderColor = 'transparent'; }}
          >
            <UserMinus size={13} strokeWidth={1.5} />
          </button>
        )}
      </div>
    </div>
  );
}

// ─── Pending invitation card ──────────────────────────────────────────────────

function InviteCard({ inv, orgId, onRevoke, onResend }: { inv: Invitation; orgId: string; onRevoke: (inv: Invitation) => void; onResend: (inv: Invitation) => void }) {
  const expiryDate = new Date(inv.expires_at);
  const daysLeft = Math.ceil((expiryDate.getTime() - Date.now()) / 86_400_000);
  const expired  = daysLeft <= 0;
  const urgentColor = daysLeft <= 1 ? 'var(--sev-high-text)' : daysLeft <= 2 ? '#f59e0b' : 'var(--text-muted)';

  return (
    <div style={{
      display: 'flex', alignItems: 'center', gap: 12,
      padding: '11px 16px',
      borderBottom: '1px solid var(--border-subtle)',
      transition: 'background 0.1s',
    }}
      onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = 'var(--bg-hover)'; }}
      onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = 'transparent'; }}
    >
      <div style={{
        width: 36, height: 36, borderRadius: '50%', flexShrink: 0,
        background: 'var(--bg-elevated)', border: '1px dashed var(--border-strong)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}>
        <MailPlus size={14} strokeWidth={1.5} color="var(--text-muted)" />
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <span style={{ fontSize: 13, fontWeight: 500, color: 'var(--text-primary)', display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {inv.email}
        </span>
        <span style={{ fontSize: 11, color: urgentColor, display: 'flex', alignItems: 'center', gap: 4, marginTop: 1 }}>
          <Clock size={10} strokeWidth={1.5} />
          {expired ? 'Expired' : daysLeft === 1 ? 'Expires today' : `Expires in ${daysLeft}d`}
        </span>
      </div>
      <RoleBadge role={inv.role} />
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
        {/* Resend — always visible; especially useful when expired */}
        <button
          onClick={() => onResend(inv)}
          title="Resend invite"
          style={{
            display: 'flex', alignItems: 'center', gap: 5,
            padding: '5px 10px', borderRadius: 'var(--radius-sm)',
            border: '1px solid var(--border-default)',
            background: 'transparent', color: 'var(--text-muted)',
            fontSize: 11, fontWeight: 500, cursor: 'pointer',
            fontFamily: 'var(--font-sans)', transition: 'all 0.12s',
          }}
          onMouseEnter={e => { const el = e.currentTarget as HTMLElement; el.style.color = 'var(--accent-primary-text)'; el.style.borderColor = 'var(--accent-border)'; el.style.background = 'var(--accent-subtle)'; }}
          onMouseLeave={e => { const el = e.currentTarget as HTMLElement; el.style.color = 'var(--text-muted)'; el.style.borderColor = 'var(--border-default)'; el.style.background = 'transparent'; }}
        >
          <RotateCcw size={11} strokeWidth={2} /> Resend
        </button>
        <button
          onClick={() => onRevoke(inv)}
          title="Revoke invite"
          style={{
            display: 'flex', alignItems: 'center', gap: 5,
            padding: '5px 10px', borderRadius: 'var(--radius-sm)',
            border: '1px solid var(--border-default)',
            background: 'transparent', color: 'var(--text-muted)',
            fontSize: 11, fontWeight: 500, cursor: 'pointer',
            fontFamily: 'var(--font-sans)', transition: 'all 0.12s',
          }}
          onMouseEnter={e => { const el = e.currentTarget as HTMLElement; el.style.color = 'var(--sev-high-text)'; el.style.borderColor = 'var(--sev-high-border)'; el.style.background = 'var(--sev-high-bg)'; }}
          onMouseLeave={e => { const el = e.currentTarget as HTMLElement; el.style.color = 'var(--text-muted)'; el.style.borderColor = 'var(--border-default)'; el.style.background = 'transparent'; }}
        >
          <X size={11} strokeWidth={2} /> Revoke
        </button>
      </div>
    </div>
  );
}

// ─── Team summary strip ───────────────────────────────────────────────────────

function TeamSummary({ members }: { members: OrgMember[] }) {
  const counts: Record<string, number> = { owner: 0, admin: 0, analyst: 0, viewer: 0 };
  members.forEach(m => { if (m.role in counts) counts[m.role]++; });
  const COLORS: Record<string, string> = {
    owner: '#f59e0b', admin: 'var(--accent-primary)',
    analyst: 'var(--text-secondary)', viewer: 'var(--text-muted)',
  };
  const visible = Object.entries(counts).filter(([, n]) => n > 0);
  if (!visible.length) return null;
  return (
    <div style={{ display: 'flex', gap: 8, marginBottom: 12, flexWrap: 'wrap' }}>
      {visible.map(([role, n]) => (
        <div key={role} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '7px 14px', borderRadius: 'var(--radius-md)', background: 'var(--bg-card)', border: '1px solid var(--border-default)', borderLeft: `3px solid ${COLORS[role]}` }}>
          <span style={{ fontSize: 18, fontWeight: 800, color: 'var(--text-primary)', letterSpacing: '-0.04em', lineHeight: 1, fontFamily: 'var(--font-sans)' }}>{n}</span>
          <span style={{ fontSize: 10, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em' }}>{role}{n !== 1 ? 's' : ''}</span>
        </div>
      ))}
    </div>
  );
}

// ─── Main tab ─────────────────────────────────────────────────────────────────

export function OrgMembersTab({ org, myRole }: { org: Org; myRole: string }) {
  const { user }  = useAuth();
  const toast     = useToast();
  const { can }   = useV2Capabilities();

  // V2 permission-based gating (UX/visibility only; backend remains authority)
  // member.manage = owner/admin; fall back to legacy myRole for compatibility
  const canManage = can(V2_PERMISSIONS.MEMBER_MANAGE) || myRole === 'owner' || myRole === 'admin';

  const [members,      setMembers]      = useState<OrgMember[]>([]);
  const [invitations,  setInvitations]  = useState<Invitation[]>([]);
  const [loading,      setLoading]      = useState(true);
  const [updatingId,   setUpdatingId]   = useState<string | null>(null);
  const [removeTarget, setRemoveTarget] = useState<OrgMember | null>(null);
  const [removing,     setRemoving]     = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [m, inv] = await Promise.all([
        orgService.listMembers(org.id),
        canManage
          ? orgService.listInvitations(org.id).catch(() => [])
          : Promise.resolve([]),
      ]);
      setMembers(m);
      setInvitations((inv || []) as Invitation[]);
    } catch {
      toast.error('Failed to load members');
    } finally { setLoading(false); }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [org.id, canManage]);

  useEffect(() => { load(); }, [load]);

  const changeRole = useCallback(async (userId: string, newRole: string) => {
    setUpdatingId(userId);
    try {
      await orgService.updateMemberRole(org.id, userId, newRole);
      setMembers(prev => prev.map(m => m.user_id === userId ? { ...m, role: newRole as OrgMember['role'] } : m));
      toast.success('Role updated');
    } catch (ex: unknown) {
      const e = ex as { error?: { detail?: string }; message?: string };
      toast.error(e?.error?.detail ?? e?.message ?? 'Failed to update role');
    } finally { setUpdatingId(null); }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [org.id]);

  const confirmRemove = useCallback(async () => {
    if (!removeTarget) return;
    setRemoving(true);
    try {
      await orgService.removeMember(org.id, removeTarget.user_id);
      setMembers(prev => prev.filter(m => m.user_id !== removeTarget.user_id));
      toast.success(`${removeTarget.user_email} removed`);
    } catch (ex: unknown) {
      const e = ex as { error?: { detail?: string }; message?: string };
      toast.error(e?.error?.detail ?? e?.message ?? 'Failed to remove member');
    } finally { setRemoving(false); setRemoveTarget(null); }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [org.id, removeTarget]);

  const revokeInvite = useCallback(async (inv: Invitation) => {
    try {
      await orgService.revokeInvitation(org.id, inv.id);
      setInvitations(prev => prev.filter(i => i.id !== inv.id));
      toast.success(`Invite to ${inv.email} revoked`);
    } catch {
      toast.error('Failed to revoke invitation');
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [org.id]);

  const resendInvite = useCallback(async (inv: Invitation) => {
    try {
      await orgService.resendInvitation(org.id, inv.id);
      toast.success(`Invite resent to ${inv.email}`);
      // Reload to get the refreshed expiry date
      load();
    } catch (ex: unknown) {
      const e = ex as { error?: { detail?: string }; message?: string };
      toast.error(e?.error?.detail ?? e?.message ?? 'Failed to resend invitation');
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [org.id, load]);

  const [searchQuery, setSearchQuery] = useState('');

  const filteredMembers = useMemo(() => {
    if (!searchQuery.trim()) return members;
    const q = searchQuery.toLowerCase();
    return members.filter(
      m => (m.user_name && m.user_name.toLowerCase().includes(q)) ||
           (m.user_email && m.user_email.toLowerCase().includes(q)) ||
           m.role.toLowerCase().includes(q)
    );
  }, [members, searchQuery]);

  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: 200, gap: 10, color: 'var(--text-muted)', fontSize: 13 }}>
        <span style={{ width: 16, height: 16, borderRadius: '50%', border: '2px solid var(--border-default)', borderTopColor: 'var(--accent-primary)', animation: 'ptk-spin 0.7s linear infinite', display: 'inline-block' }} />
        Loading members…
      </div>
    );
  }

  return (
    <>
      {canManage && <InviteBar orgId={org.id} onSent={load} />}

      {/* Members list */}
      <div style={{ marginBottom: 24 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12, flexWrap: 'wrap', gap: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-primary)' }}>Team Members</span>
            <span style={{ fontSize: 11, fontWeight: 600, padding: '1px 7px', borderRadius: 99, background: 'var(--bg-elevated)', border: '1px solid var(--border-default)', color: 'var(--text-muted)' }}>
              {members.length}
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {members.length > 2 && (
              <input
                type="text"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder="Search by name, email, or role…"
                style={{
                  padding: '5px 10px',
                  borderRadius: 'var(--radius-sm)',
                  border: '1px solid var(--border-default)',
                  background: 'var(--bg-card)',
                  color: 'var(--text-primary)',
                  fontSize: 12,
                  fontFamily: 'var(--font-sans)',
                  outline: 'none',
                  width: 200,
                }}
              />
            )}
            <button
              onClick={load}
              title="Refresh"
              style={{
                background: 'none',
                border: 'none',
                cursor: 'pointer',
                color: 'var(--text-muted)',
                padding: 4,
                display: 'flex',
                alignItems: 'center',
                borderRadius: 'var(--radius-sm)',
                transition: 'color 0.12s',
              }}
              onMouseEnter={e => { (e.currentTarget as HTMLElement).style.color = 'var(--text-primary)'; }}
              onMouseLeave={e => { (e.currentTarget as HTMLElement).style.color = 'var(--text-muted)'; }}
            >
              <RefreshCw size={13} strokeWidth={1.5} />
            </button>
          </div>
        </div>

        {members.length > 0 && <TeamSummary members={members} />}

        <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-lg)', overflow: 'hidden' }}>
          {filteredMembers.length === 0 ? (
            <div style={{ padding: '40px 20px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10, textAlign: 'center' }}>
              <div style={{ width: 44, height: 44, borderRadius: 'var(--radius-md)', background: 'var(--bg-elevated)', border: '1px solid var(--border-default)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Users size={18} color="var(--text-muted)" strokeWidth={1.5} />
              </div>
              <p style={{ margin: 0, fontSize: 13, fontWeight: 600, color: 'var(--text-primary)' }}>
                {searchQuery ? `No members matching "${searchQuery}"` : 'No members yet'}
              </p>
              <p style={{ margin: 0, fontSize: 12, color: 'var(--text-muted)' }}>
                {searchQuery ? 'Try adjusting your search query' : 'Use the invite button above to add people'}
              </p>
            </div>
          ) : filteredMembers.map(m => (
            <MemberCard
              key={m.user_id} member={m}
              isMe={m.user_id === user?.id}
              canManage={canManage}
              updatingId={updatingId}
              onRoleChange={changeRole}
              onRemove={setRemoveTarget}
            />
          ))}
        </div>
      </div>

      {/* Pending invitations */}
      {canManage && invitations.length > 0 && (
        <div style={{ marginBottom: 24 }}>
          <SectionHeader title="Pending invitations" count={invitations.length} />
          <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-lg)', overflow: 'hidden' }}>
            {invitations.map(inv => (
              <InviteCard key={inv.id} inv={inv} orgId={org.id} onRevoke={revokeInvite} onResend={resendInvite} />
            ))}
          </div>
        </div>
      )}

      <ConfirmDialog
        open={!!removeTarget}
        title="Remove member"
        message={`Remove ${removeTarget?.user_name || removeTarget?.user_email} from ${org.name}? They will immediately lose access to all resources.`}
        confirmLabel="Remove"
        variant="danger"
        loading={removing}
        onConfirm={confirmRemove}
        onCancel={() => setRemoveTarget(null)}
      />
    </>
  );
}
