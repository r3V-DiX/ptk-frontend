'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import {
  MailPlus,
  UserMinus,
  X,
  RefreshCw,
  Clock,
  Users,
  RotateCcw,
  Search,
} from 'lucide-react';
import ActionConfirmModal from '@/components/ui/ActionConfirmModal';
import { Skeleton, SkeletonContainer } from '@/lib/ui/Skeleton';
import { type Org, type OrgMember } from '../services/org.service';
import {
  useOrgMembers,
  useOrgInvitations,
  useUpdateMemberRole,
  useRemoveMember,
  useInviteMember,
  useRevokeInvitation,
  useResendInvitation,
  type InvitationItem,
} from '../hooks/use-org-members';
import { useAuth } from '@/features/auth/hooks/use-auth';
import { useToast } from '@/contexts/toast-context';
import { useV2Capabilities, V2_PERMISSIONS } from '@/features/auth/hooks/useV2Permissions';
import { RoleBadge } from '@/components/ui/ptk/badges/OrgBadges';
import { OrgAvatar } from '@/components/ui/ptk/OrgAvatar';

// ─── Types ────────────────────────────────────────────────────────────────────

interface Invitation {
  id: string;
  email: string;
  role: string;
  expires_at: string;
  created_at: string;
}

// ─── Invite Bar Form ──────────────────────────────────────────────────────────

function InviteBar({
  orgId,
  open,
  onClose,
}: {
  orgId: string;
  open: boolean;
  onClose: () => void;
}) {
  const toast = useToast();
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<'admin' | 'analyst' | 'viewer'>('analyst');
  const [err, setErr] = useState<string | null>(null);

  const inviteMutation = useInviteMember(orgId);

  const send = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      if (!email.trim()) return;
      setErr(null);
      try {
        await inviteMutation.mutateAsync({ email: email.trim(), role });
        toast.success(`Invitation sent to ${email.trim()}`);
        setEmail('');
        onClose();
      } catch (ex: unknown) {
        const errObj = ex as { error?: { detail?: string }; message?: string };
        setErr(errObj?.error?.detail ?? errObj?.message ?? 'Failed to send invitation');
      }
    },
    [email, role, inviteMutation, toast, onClose]
  );

  if (!open) return null;

  return (
    <div className="p-5 rounded-xl border border-[var(--accent-border)] bg-[var(--bg-card)] shadow-xs space-y-4 animate-fadeUp">
      <div className="flex items-center justify-between pb-3 border-b border-[var(--border-subtle)]">
        <div className="flex items-center gap-2">
          <MailPlus size={16} className="text-[var(--accent-primary)]" />
          <h4 className="text-xs font-bold uppercase tracking-wider text-[var(--text-primary)] m-0">
            Invite New Team Member
          </h4>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close invite panel"
          className="text-[var(--text-muted)] hover:text-[var(--text-primary)] p-1 cursor-pointer transition-colors"
        >
          <X size={15} />
        </button>
      </div>

      {err && (
        <div className="p-3 rounded-lg bg-[var(--sev-high-bg)] border border-[var(--sev-high-border)] text-xs text-[var(--sev-high-text)]">
          {err}
        </div>
      )}

      <form onSubmit={send} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
          <div className="sm:col-span-7 space-y-1">
            <label className="block text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
              Email Address
            </label>
            <input
              type="email"
              required
              value={email}
              disabled={inviteMutation.isPending}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="security-analyst@company.com"
              className="w-full px-3 py-2 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-default)] focus:border-[var(--accent-primary)] text-xs text-[var(--text-primary)] font-medium outline-none transition-colors"
            />
          </div>

          <div className="sm:col-span-3 space-y-1">
            <label className="block text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
              Assigned Role
            </label>
            <select
              value={role}
              disabled={inviteMutation.isPending}
              onChange={(e) => setRole(e.target.value as typeof role)}
              className="w-full px-3 py-2 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-default)] focus:border-[var(--accent-primary)] text-xs text-[var(--text-primary)] font-medium outline-none cursor-pointer"
            >
              <option value="admin">Admin (Full Access)</option>
              <option value="analyst">Analyst (Scans &amp; Findings)</option>
              <option value="viewer">Viewer (Read-Only)</option>
            </select>
          </div>

          <div className="sm:col-span-2">
            <button
              type="submit"
              disabled={inviteMutation.isPending || !email.trim()}
              className="w-full flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-[var(--text-inverse)] text-xs font-bold transition-all cursor-pointer shadow-xs disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {inviteMutation.isPending ? (
                <>
                  <span className="w-2.5 h-2.5 rounded-full border-2 border-transparent border-t-white animate-spin" />
                  Sending…
                </>
              ) : (
                <>
                  <MailPlus size={13} strokeWidth={2} /> Send Invite
                </>
              )}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}

// ─── Team Summary Pill Row ────────────────────────────────────────────────────

function TeamSummary({ members }: { members: OrgMember[] }) {
  const counts: Record<string, number> = { owner: 0, admin: 0, analyst: 0, viewer: 0 };
  members.forEach((m) => {
    if (m.role in counts) counts[m.role]++;
  });

  const visible = Object.entries(counts).filter(([, n]) => n > 0);
  if (!visible.length) return null;

  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
      <div className="p-3 rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)]">
        <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--status-warning)] block mb-1">
          Owners
        </span>
        <div className="text-xl font-black font-mono text-[var(--text-primary)]">
          {counts.owner || 0}
        </div>
      </div>

      <div className="p-3 rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)]">
        <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--accent-primary-text)] block mb-1">
          Admins
        </span>
        <div className="text-xl font-black font-mono text-[var(--text-primary)]">
          {counts.admin || 0}
        </div>
      </div>

      <div className="p-3 rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)]">
        <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-secondary)] block mb-1">
          Security Analysts
        </span>
        <div className="text-xl font-black font-mono text-[var(--text-primary)]">
          {counts.analyst || 0}
        </div>
      </div>

      <div className="p-3 rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)]">
        <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)] block mb-1">
          Viewers
        </span>
        <div className="text-xl font-black font-mono text-[var(--text-primary)]">
          {counts.viewer || 0}
        </div>
      </div>
    </div>
  );
}

// ─── Member Card Row ──────────────────────────────────────────────────────────

function MemberRow({
  member,
  isMe,
  canManage,
  updatingId,
  onRoleChange,
  onRemove,
  currentUser,
}: {
  member: OrgMember;
  isMe: boolean;
  canManage: boolean;
  updatingId: string | null;
  onRoleChange: (membershipId: string, role: string) => void;
  onRemove: (m: OrgMember) => void;
  currentUser?: any;
}) {
  const isOwner = member.role === 'owner';
  const canEdit = canManage && !isOwner && !isMe;
  const membershipKey = member.membership_id || member.user_id;
  const updating = updatingId === membershipKey;

  // Derive professional display name and email
  const isMeFullName = isMe
    ? (currentUser?.name || currentUser?.full_name || (currentUser?.firstName ? `${currentUser.firstName || ''} ${currentUser.lastName || ''}`.trim() : null))
    : null;
  const isMeEmail = isMe ? (currentUser?.email || currentUser?.primary_email) : null;

  const rawName = (member.user_name && !member.user_name.includes('-') && member.user_name.length < 50)
    ? member.user_name
    : isMeFullName;

  const rawEmail = (member.user_email && !member.user_email.endsWith('@member') && member.user_email.includes('@'))
    ? member.user_email
    : isMeEmail;

  const displayName = rawName || (rawEmail ? rawEmail.split('@')[0] : (isMe ? 'You' : 'Workspace Member'));
  const displayEmail = rawEmail;

  return (
    <div className="px-5 py-4 flex items-center justify-between gap-4 hover:bg-[var(--bg-elevated)] transition-colors">
      {/* Identity */}
      <div className="flex items-center gap-3 min-w-0">
        <OrgAvatar name={displayName} size={36} />
        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs font-bold text-[var(--text-primary)] truncate">
              {displayName}
            </span>
            {isMe && (
              <span className="text-[10px] font-semibold px-2 py-0.2 rounded-full bg-[var(--accent-subtle)] text-[var(--accent-primary-text)] border border-[var(--accent-border)]">
                You
              </span>
            )}
          </div>
          {displayEmail && (
            <span className="text-xs text-[var(--text-muted)] truncate block font-mono">
              {displayEmail}
            </span>
          )}
        </div>
      </div>

      {/* Role & Actions */}
      <div className="flex items-center gap-4 flex-shrink-0">
        {canEdit ? (
          <div className="flex items-center gap-2">
            <select
              aria-label={`Change role for ${displayName}`}
              value={member.role}
              disabled={updating}
              onChange={(e) => onRoleChange(membershipKey, e.target.value)}
              className="px-2.5 py-1.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-default)] text-xs font-semibold text-[var(--text-primary)] outline-none cursor-pointer disabled:opacity-50"
            >
              <option value="admin">Admin</option>
              <option value="analyst">Analyst</option>
              <option value="viewer">Viewer</option>
            </select>
            {updating && (
              <span className="w-3 h-3 rounded-full border-2 border-transparent border-t-[var(--accent-primary)] animate-spin" />
            )}
          </div>
        ) : (
          <RoleBadge role={member.role} />
        )}

        <span className="text-xs text-[var(--text-muted)] font-mono hidden md:inline-block">
          Joined {new Date(member.joined_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
        </span>

        {canEdit && (
          <button
            type="button"
            onClick={() => onRemove(member)}
            title="Remove member"
            aria-label={`Remove ${member.user_email}`}
            className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--sev-high-text)] hover:bg-[var(--sev-high-bg)] transition-colors cursor-pointer"
          >
            <UserMinus size={15} />
          </button>
        )}
      </div>
    </div>
  );
}

// ─── Pending Invitation Row ───────────────────────────────────────────────────

function getDaysUntilExpiry(expiresAt: string, createdAt?: string): number {
  const exp = new Date(expiresAt).getTime();
  if (isNaN(exp)) return 7;
  const now = Date.now();
  const created = createdAt ? new Date(createdAt).getTime() : NaN;
  if (!isNaN(created) && exp <= created) return 7;
  const diffDays = Math.ceil((exp - now) / 86400000);
  return Math.max(0, diffDays);
}

function InviteRow({
  inv,
  onRevoke,
  onResend,
}: {
  inv: InvitationItem;
  onRevoke: (i: InvitationItem) => void;
  onResend: (i: InvitationItem) => void;
}) {
  const days = getDaysUntilExpiry(inv.expires_at, inv.created_at);
  const isExp = days === 0;

  return (
    <div className="px-5 py-3 flex items-center justify-between gap-4 hover:bg-[var(--bg-elevated)] transition-colors">
      <div className="flex items-center gap-3 min-w-0">
        <div className="w-8 h-8 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-default)] flex items-center justify-center text-[var(--text-muted)]">
          <MailPlus size={14} />
        </div>
        <div className="min-w-0">
          <span className="text-xs font-semibold text-[var(--text-primary)] truncate block">
            {inv.email}
          </span>
          <span className="text-[11px] text-[var(--text-muted)] flex items-center gap-1.5">
            <RoleBadge role={inv.role} />
            <span>•</span>
            <Clock size={11} />
            {isExp ? 'Expired' : `Expires in ${days}d`}
          </span>
        </div>
      </div>

      <div className="flex items-center gap-2 flex-shrink-0">
        <button
          type="button"
          onClick={() => onResend(inv)}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] bg-[var(--bg-elevated)] border border-[var(--border-default)] cursor-pointer transition-colors"
        >
          <RotateCcw size={11} /> Resend
        </button>
        <button
          type="button"
          onClick={() => onRevoke(inv)}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold text-[var(--sev-high-text)] hover:bg-[var(--sev-high-bg)] border border-[var(--sev-high-border)] cursor-pointer transition-colors"
        >
          <X size={11} /> Revoke
        </button>
      </div>
    </div>
  );
}

// ─── Main Members Tab ─────────────────────────────────────────────────────────

export function OrgMembersTab({ org, myRole }: { org: Org; myRole: string }) {
  const { user } = useAuth();
  const toast = useToast();
  const { can } = useV2Capabilities();

  const canManage = can(V2_PERMISSIONS.MEMBER_MANAGE) || myRole === 'owner' || myRole === 'admin';

  const {
    data: members = [],
    isLoading: loadingMembers,
    error: membersError,
    refetch: refetchMembers,
  } = useOrgMembers(org?.id);

  const {
    data: invitations = [],
    isLoading: loadingInvites,
    refetch: refetchInvites,
  } = useOrgInvitations(org?.id, canManage);

  const updateRoleMutation = useUpdateMemberRole(org?.id);
  const removeMemberMutation = useRemoveMember(org?.id);
  const revokeInviteMutation = useRevokeInvitation(org?.id);
  const resendInviteMutation = useResendInvitation(org?.id);

  const [showInviteBar, setShowInviteBar] = useState(false);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [removeTarget, setRemoveTarget] = useState<OrgMember | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  const changeRole = useCallback(
    async (membershipId: string, newRole: string) => {
      setUpdatingId(membershipId);
      try {
        await updateRoleMutation.mutateAsync({ membershipId, newRole });
        toast.success('Role updated successfully');
      } catch (ex: unknown) {
        const e = ex as { error?: { detail?: string }; message?: string };
        toast.error(e?.error?.detail ?? e?.message ?? 'Failed to update role');
      } finally {
        setUpdatingId(null);
      }
    },
    [updateRoleMutation, toast]
  );

  const confirmRemove = useCallback(async () => {
    if (!removeTarget) return;
    const membershipId = removeTarget.membership_id || removeTarget.user_id;
    try {
      await removeMemberMutation.mutateAsync(membershipId);
      toast.success(`${removeTarget.user_email} removed from organization`);
      setRemoveTarget(null);
    } catch (ex: unknown) {
      const e = ex as { error?: { detail?: string }; message?: string };
      toast.error(e?.error?.detail ?? e?.message ?? 'Failed to remove member');
      throw ex; // let the shared modal know this confirm failed — no success animation, stays open
    }
  }, [removeTarget, removeMemberMutation, toast]);

  const revokeInvite = useCallback(
    async (inv: InvitationItem) => {
      try {
        await revokeInviteMutation.mutateAsync(inv.id);
        toast.success(`Invitation to ${inv.email} revoked`);
      } catch {
        toast.error('Failed to revoke invitation');
      }
    },
    [revokeInviteMutation, toast]
  );

  const resendInvite = useCallback(
    async (inv: InvitationItem) => {
      try {
        await resendInviteMutation.mutateAsync(inv.id);
        toast.success(`Invitation resent to ${inv.email}`);
      } catch (ex: unknown) {
        const e = ex as { error?: { detail?: string }; message?: string };
        toast.error(e?.error?.detail ?? e?.message ?? 'Failed to resend invitation');
      }
    },
    [resendInviteMutation, toast]
  );

  const filteredMembers = useMemo(() => {
    if (!searchQuery.trim()) return members;
    const q = searchQuery.toLowerCase();
    return members.filter(
      (m) =>
        (m.user_name && m.user_name.toLowerCase().includes(q)) ||
        (m.user_email && m.user_email.toLowerCase().includes(q)) ||
        m.role.toLowerCase().includes(q)
    );
  }, [members, searchQuery]);

  const loading = loadingMembers || (canManage && loadingInvites);

  if (loading) {
    return (
      <SkeletonContainer label="Loading organization members" className="bg-[var(--bg-card)] border border-[var(--border-default)] rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-[var(--border-default)] bg-[var(--bg-elevated)] flex flex-wrap items-center justify-between gap-3">
          <Skeleton width={220} height={34} radius={8} />
          <Skeleton width={128} height={34} radius={8} />
        </div>
        <div className="divide-y divide-[var(--border-subtle)]">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="px-5 py-3.5 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3 min-w-0 flex-1">
                <Skeleton width={36} height={36} radius={999} className="shrink-0" />
                <div className="space-y-1.5 flex-1">
                  <Skeleton width={140} height={14} />
                  <Skeleton width={190} height={11} />
                </div>
              </div>
              <Skeleton width={80} height={24} radius={999} />
              <Skeleton width={28} height={28} radius={8} />
            </div>
          ))}
        </div>
      </SkeletonContainer>
    );
  }

  if (membersError) {
    return (
      <div className="p-6 bg-[var(--bg-card)] border border-[var(--sev-high-border)] rounded-xl space-y-3">
        <div className="text-xs font-bold text-[var(--sev-high-text)]">
          Failed to load organization members
        </div>
        <p className="text-xs text-[var(--text-muted)]">
          {membersError.message || 'An error occurred while loading members. Please check your permissions.'}
        </p>
        <button
          type="button"
          onClick={() => refetchMembers()}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-default)] text-xs font-semibold text-[var(--text-primary)] cursor-pointer hover:bg-[var(--bg-card)] transition-colors"
        >
          <RefreshCw size={13} /> Retry
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* ── Section Header & Actions ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2">
        <div>
          <h3 className="text-sm font-bold text-[var(--text-primary)] m-0 flex items-center gap-2">
            <Users size={16} className="text-[var(--accent-primary-text)]" /> Team Members &amp; RBAC Roles
          </h3>
          <p className="text-xs text-[var(--text-muted)] mt-1">
            Manage organization collaborators, role assignments, and pending access invitations.
          </p>
        </div>

        {canManage && (
          <button
            type="button"
            onClick={() => setShowInviteBar((prev) => !prev)}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-[var(--text-inverse)] text-xs font-bold rounded-lg transition-all shadow-xs cursor-pointer"
          >
            <MailPlus size={14} strokeWidth={2} /> Invite Member
          </button>
        )}
      </div>

      {/* Invite Collapsible Bar */}
      <InviteBar
        orgId={org.id}
        open={showInviteBar}
        onClose={() => setShowInviteBar(false)}
      />

      {/* Role Counts Summary */}
      {members.length > 0 && <TeamSummary members={members} />}

      {/* ── Active Members Card Table ── */}
      <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs overflow-hidden">
        {/* Table Header Filter */}
        <div className="px-5 py-3 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)] flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-primary)]">
              Active Members
            </span>
            <span className="text-xs font-mono font-bold px-2 py-0.5 rounded-full bg-[var(--bg-card)] border border-[var(--border-default)] text-[var(--text-secondary)]">
              {members.length}
            </span>
          </div>

          <div className="flex items-center gap-2">
            {members.length > 1 && (
              <div className="relative">
                <Search size={13} className="absolute left-2.5 top-2.5 text-[var(--text-muted)]" />
                <input
                  type="text"
                  aria-label="Search members"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Filter by name, email or role..."
                  className="pl-8 pr-3 py-1.5 rounded-lg bg-[var(--bg-card)] border border-[var(--border-default)] text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent-primary)] w-48 sm:w-60 transition-colors"
                />
              </div>
            )}

            <button
              type="button"
              onClick={() => {
                refetchMembers();
                if (canManage) refetchInvites();
              }}
              title="Refresh member list"
              aria-label="Refresh member list"
              className="p-1.5 rounded-lg bg-[var(--bg-card)] border border-[var(--border-default)] text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
            >
              <RefreshCw size={13} />
            </button>
          </div>
        </div>

        {/* Members List */}
        <div className="divide-y divide-[var(--border-subtle)]">
          {filteredMembers.length === 0 ? (
            <div className="p-10 flex flex-col items-center justify-center gap-3 text-center">
              <div className="w-10 h-10 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-default)] flex items-center justify-center text-[var(--text-muted)]">
                <Users size={18} />
              </div>
              <div>
                <h4 className="text-xs font-bold text-[var(--text-primary)] m-0">
                  {searchQuery ? `No members matching "${searchQuery}"` : 'No team members registered'}
                </h4>
                <p className="text-xs text-[var(--text-muted)] mt-1">
                  {searchQuery ? 'Try adjusting your search terms' : 'Use the invite button to add team members to this workspace.'}
                </p>
              </div>
            </div>
          ) : (
            filteredMembers.map((m) => (
              <MemberRow
                key={m.membership_id || m.user_id}
                member={m}
                isMe={m.user_id === user?.id}
                canManage={canManage}
                updatingId={updatingId}
                onRoleChange={changeRole}
                onRemove={setRemoveTarget}
                currentUser={user}
              />
            ))
          )}
        </div>
      </div>

      {/* ── Pending Invitations Card Table ── */}
      {canManage && invitations.length > 0 && (
        <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs overflow-hidden">
          <div className="px-5 py-3 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)] flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-primary)]">
                Pending Invitations
              </span>
              <span className="text-xs font-mono font-bold px-2 py-0.5 rounded-full bg-[var(--bg-card)] border border-[var(--border-default)] text-[var(--text-secondary)]">
                {invitations.length}
              </span>
            </div>
          </div>

          <div className="divide-y divide-[var(--border-subtle)]">
            {invitations.map((inv) => (
              <InviteRow key={inv.id} inv={inv} onRevoke={revokeInvite} onResend={resendInvite} />
            ))}
          </div>
        </div>
      )}

      <ActionConfirmModal
        open={Boolean(removeTarget)}
        intent="danger"
        animation="person-out"
        title="Remove Member Access"
        description={`Remove ${removeTarget?.user_name || removeTarget?.user_email} from ${org.name}. They will immediately lose all workspace access and cannot rejoin without a new invitation.`}
        consequences={[
          { icon: 'lose' as const, text: 'Member will lose organization workspace access' },
          { icon: 'lose' as const, text: 'Scan access and permissions will be revoked' },
          { icon: 'lose' as const, text: 'Cannot access pending operations or review findings' },
          { icon: 'neutral' as const, text: 'Historical findings and reports remain in system' },
          { icon: 'neutral' as const, text: 'Member can be re-invited to workspace at any time' },
        ]}
        confirmLabel="Remove Member"
        cancelLabel="Cancel"
        loading={removeMemberMutation.isPending}
        onConfirm={confirmRemove}
        onCancel={() => setRemoveTarget(null)}
        onOpenChange={(open) => !open && setRemoveTarget(null)}
      />
    </div>
  );
}

export default OrgMembersTab;

