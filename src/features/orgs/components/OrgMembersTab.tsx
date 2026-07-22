'use client';
// src/features/orgs/components/OrgMembersTab.tsx

import { useState, useEffect, useCallback } from 'react';
import { MailPlus, UserMinus, Crown, Shield, Eye, X, RefreshCw } from 'lucide-react';
import {
  Button, Input, Select, FormSection, FormGrid, Alert, Spinner,
  Table, Th, Td, TRow, EmptyState, MonoBadge,
} from '@/components/ui/design-system';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import { orgService, type Org, type OrgMember } from '../services/org.service';
import { useAuth } from '@/features/auth/hooks/use-auth';
import { useToast } from '@/contexts/toast-context';

// ─── Role badge ───────────────────────────────────────────────────────────────

function RoleBadge({ role }: { role: string }) {
  const cfg: Record<string, { icon: React.ReactNode; color: string; bg: string; border: string }> = {
    owner:   { icon: <Crown  size={10} strokeWidth={1.5} />, color: 'var(--warning-text)',  bg: 'var(--warning-dim)',  border: 'var(--warning-border)'  },
    admin:   { icon: <Shield size={10} strokeWidth={1.5} />, color: 'var(--accent-primary-text)', bg: 'var(--accent-subtle)', border: 'var(--accent-border)' },
    analyst: { icon: <Eye   size={10} strokeWidth={1.5} />, color: 'var(--text-secondary)', bg: 'var(--bg-elevated)', border: 'var(--border-default)'  },
    viewer:  { icon: <Eye   size={10} strokeWidth={1.5} />, color: 'var(--text-muted)',     bg: 'var(--bg-elevated)', border: 'var(--border-default)'  },
  };
  const c = cfg[role] ?? cfg.viewer;
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', gap: 4,
      padding: '3px 8px', borderRadius: 4,
      fontSize: 11, fontWeight: 500,
      color: c.color, background: c.bg,
      border: `1px solid ${c.border}`,
      whiteSpace: 'nowrap',
    }}>
      {c.icon} {role}
    </span>
  );
}

// ─── Invite form ──────────────────────────────────────────────────────────────

function InviteForm({ orgId, onSent }: { orgId: string; onSent: () => void }) {
  const toast = useToast();
  const [email,    setEmail]    = useState('');
  const [role,     setRole]     = useState<'admin' | 'analyst' | 'viewer'>('analyst');
  const [sending,  setSending]  = useState(false);
  const [err,      setErr]      = useState<string | null>(null);

  const send = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSending(true);
    setErr(null);
    try {
      await orgService.inviteMember(orgId, { email: email.trim(), role });
      toast.success(`Invite sent to ${email.trim()}`);
      setEmail('');
      onSent();
    } catch (ex: unknown) {
      setErr((ex as { detail?: string })?.detail ?? 'Failed to send invitation');
    } finally {
      setSending(false);
    }
  }, [orgId, email, role, onSent, toast]);

  return (
    <FormSection title="Invite a member">
      {err && <div style={{ marginBottom: 12 }}><Alert variant="error">{err}</Alert></div>}
      <form onSubmit={send}>
        <FormGrid cols={3}>
          <div style={{ gridColumn: 'span 2' }}>
            <Input
              label="Email address"
              type="email"
              required
              value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder="colleague@company.com"
              disabled={sending}
            />
          </div>
          <Select
            label="Role"
            value={role}
            onChange={e => setRole(e.target.value as typeof role)}
            disabled={sending}
          >
            <option value="admin">Admin</option>
            <option value="analyst">Analyst</option>
            <option value="viewer">Viewer</option>
          </Select>
        </FormGrid>
        <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 12 }}>
          <Button
            type="submit"
            variant="primary"
            disabled={sending || !email.trim()}
            loading={sending}
            icon={<MailPlus size={13} strokeWidth={1.5} />}
          >
            Send invitation
          </Button>
        </div>
      </form>
    </FormSection>
  );
}

// ─── Members table ────────────────────────────────────────────────────────────

interface Invitation {
  id: string; email: string; role: string;
  expires_at: string; created_at: string;
}

export function OrgMembersTab({ org, myRole }: { org: Org; myRole: string }) {
  const { user } = useAuth();
  const toast    = useToast();

  const [members,     setMembers]     = useState<OrgMember[]>([]);
  const [invitations, setInvitations] = useState<Invitation[]>([]);
  const [loading,     setLoading]     = useState(true);
  const [updatingId,  setUpdatingId]  = useState<string | null>(null);
  const [removeTarget, setRemoveTarget] = useState<OrgMember | null>(null);

  const canManage = myRole === 'owner' || myRole === 'admin';

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [m, inv] = await Promise.all([
        orgService.listMembers(org.id),
        canManage ? orgService.listInvitations(org.id) : Promise.resolve([]),
      ]);
      setMembers(m);
      setInvitations(inv as Invitation[]);
    } catch {
      toast.error('Failed to load members');
    } finally {
      setLoading(false);
    }
  }, [org.id, canManage, toast]);

  useEffect(() => { load(); }, [load]);

  const changeRole = useCallback(async (userId: string, newRole: string) => {
    setUpdatingId(userId);
    try {
      await orgService.updateMemberRole(org.id, userId, newRole);
      setMembers(prev => prev.map(m =>
        m.user_id === userId ? { ...m, role: newRole as OrgMember['role'] } : m
      ));
      toast.success('Role updated');
    } catch (ex: unknown) {
      toast.error((ex as { detail?: string })?.detail ?? 'Failed to update role');
    } finally {
      setUpdatingId(null);
    }
  }, [org.id, toast]);

  const confirmRemove = useCallback(async () => {
    if (!removeTarget) return;
    try {
      await orgService.removeMember(org.id, removeTarget.user_id);
      setMembers(prev => prev.filter(m => m.user_id !== removeTarget.user_id));
      toast.success(`${removeTarget.user_email} removed`);
    } catch (ex: unknown) {
      toast.error((ex as { detail?: string })?.detail ?? 'Failed to remove member');
    } finally {
      setRemoveTarget(null);
    }
  }, [org.id, removeTarget, toast]);

  const revokeInvite = useCallback(async (inv: Invitation) => {
    try {
      await orgService.revokeInvitation(org.id, inv.id);
      setInvitations(prev => prev.filter(i => i.id !== inv.id));
      toast.success(`Invite to ${inv.email} revoked`);
    } catch {
      toast.error('Failed to revoke invitation');
    }
  }, [org.id, toast]);

  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: 200 }}>
        <Spinner size={20} />
      </div>
    );
  }

  return (
    <>
      {/* Invite form — admins/owners only */}
      {canManage && <InviteForm orgId={org.id} onSent={load} />}

      {/* Members table */}
      <FormSection title={`Members · ${members.length}`}>
        {members.length === 0 ? (
          <EmptyState
            title="No members yet"
            description="Invite people using the form above"
            icon={<UserMinus size={28} strokeWidth={1} color="var(--text-muted)" />}
          />
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>Member</Th>
                <Th>Role</Th>
                <Th>Joined</Th>
                {canManage && <Th align="right">Actions</Th>}
              </tr>
            </thead>
            <tbody>
              {members.map(m => {
                const isMe    = m.user_id === user?.id;
                const isOwner = m.role === 'owner';
                const canEdit = canManage && !isOwner && !isMe;

                return (
                  <TRow key={m.user_id}>
                    <Td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <div style={{
                          width: 30, height: 30, borderRadius: '50%',
                          background: 'var(--accent-subtle)',
                          border: '1px solid var(--accent-border)',
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                          fontSize: 12, fontWeight: 600, color: 'var(--accent-primary-text)',
                          flexShrink: 0,
                        }}>
                          {(m.user_name || m.user_email)?.[0]?.toUpperCase() ?? '?'}
                        </div>
                        <div style={{ minWidth: 0 }}>
                          <p style={{
                            margin: 0, fontSize: 13, fontWeight: 500,
                            color: 'var(--text-primary)',
                            overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                          }}>
                            {m.user_name || m.user_email}
                            {isMe && (
                              <span style={{ marginLeft: 6, fontSize: 10, color: 'var(--text-muted)', fontWeight: 400 }}>
                                (you)
                              </span>
                            )}
                          </p>
                          <p style={{
                            margin: '1px 0 0', fontSize: 11, color: 'var(--text-muted)',
                            overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                          }}>
                            {m.user_email}
                          </p>
                        </div>
                      </div>
                    </Td>
                    <Td>
                      {canEdit ? (
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                          <Select
                            value={m.role}
                            onChange={e => changeRole(m.user_id, e.target.value)}
                            disabled={updatingId === m.user_id}
                            style={{ height: 28, fontSize: 12, width: 100 }}
                          >
                            <option value="admin">admin</option>
                            <option value="analyst">analyst</option>
                            <option value="viewer">viewer</option>
                          </Select>
                          {updatingId === m.user_id && <Spinner size={12} />}
                        </div>
                      ) : (
                        <RoleBadge role={m.role} />
                      )}
                    </Td>
                    <Td>
                      <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                        {new Date(m.joined_at).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })}
                      </span>
                    </Td>
                    {canManage && (
                      <Td align="right">
                        {canEdit && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setRemoveTarget(m)}
                            icon={<UserMinus size={12} strokeWidth={1.5} />}
                          >
                            Remove
                          </Button>
                        )}
                      </Td>
                    )}
                  </TRow>
                );
              })}
            </tbody>
          </Table>
        )}
      </FormSection>

      {/* Pending invitations — admins/owners only */}
      {canManage && invitations.length > 0 && (
        <FormSection title={`Pending invitations · ${invitations.length}`}>
          <Table>
            <thead>
              <tr>
                <Th>Email</Th>
                <Th>Role</Th>
                <Th>Expires</Th>
                <Th align="right">Actions</Th>
              </tr>
            </thead>
            <tbody>
              {invitations.map(inv => (
                <TRow key={inv.id}>
                  <Td>
                    <span style={{ fontSize: 13, color: 'var(--text-primary)' }}>{inv.email}</span>
                  </Td>
                  <Td><RoleBadge role={inv.role} /></Td>
                  <Td>
                    <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                      {new Date(inv.expires_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                    </span>
                  </Td>
                  <Td align="right">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => revokeInvite(inv)}
                      icon={<X size={12} strokeWidth={1.5} />}
                    >
                      Revoke
                    </Button>
                  </Td>
                </TRow>
              ))}
            </tbody>
          </Table>
        </FormSection>
      )}

      {/* Remove member confirmation */}
      <ConfirmDialog
        open={!!removeTarget}
        title="Remove member"
        message={`Remove ${removeTarget?.user_email} from this organization? They will immediately lose access to all resources.`}
        confirmLabel="Remove"
        variant="danger"
        onConfirm={confirmRemove}
        onCancel={() => setRemoveTarget(null)}
      />
    </>
  );
}
