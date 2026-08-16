// Path: src/app/admin/organizations/[id]/page.tsx
// Authoritative Pentoolkit V2 Organization Detail & Member Roster Governance (FE-V2-PLATFORM-ADMIN-3)

'use client';

import React, { use, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  Building,
  Calendar,
  CreditCard,
  UserPlus,
  Trash2,
  Shield,
  UserCheck,
  AlertTriangle,
  RefreshCw,
  Mail,
} from 'lucide-react';
import {
  usePlatformOrganization,
  useUpdateOrganizationPlan,
  useAddOrganizationMember,
  useUpdateOrganizationMemberRole,
  useRemoveOrganizationMember,
} from '@/features/platform-admin/hooks/use-platform-admin';
import type { PlatformOrganizationMember } from '@/features/platform-admin/types';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import { useToast } from '@/contexts/toast-context';

export default function AdminOrgDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params);
  const orgId = resolvedParams.id;
  const { success, error: showError, info: showInfo } = useToast();

  const { data: org, isLoading, error, refetch } = usePlatformOrganization(orgId);

  const updatePlanMutation = useUpdateOrganizationPlan();
  const addMemberMutation = useAddOrganizationMember();
  const updateMemberRoleMutation = useUpdateOrganizationMemberRole();
  const removeMemberMutation = useRemoveOrganizationMember();

  // Add member modal state
  const [showAddMember, setShowAddMember] = useState(false);
  const [newMemberEmail, setNewMemberEmail] = useState('');
  const [newMemberRole, setNewMemberRole] = useState<'owner' | 'admin' | 'analyst' | 'member' | 'viewer'>('member');

  // Change Plan modal state
  const [showChangePlan, setShowChangePlan] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState('PRO');

  // Member removal / role confirmation dialog
  const [confirmDialog, setConfirmDialog] = useState<{
    open: boolean;
    member?: PlatformOrganizationMember;
    action?: 'remove' | 'role';
    newRole?: 'owner' | 'admin' | 'analyst' | 'member' | 'viewer';
  }>({ open: false });

  const handleAddMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMemberEmail.trim()) return;

    try {
      await addMemberMutation.mutateAsync({
        orgId,
        payload: {
          email: newMemberEmail.trim(),
          role: newMemberRole,
        },
      });
      success(`Added ${newMemberEmail} to organization`);
      setNewMemberEmail('');
      setShowAddMember(false);
    } catch (err: any) {
      showError(err?.response?.data?.message || err?.message || 'Failed to add member');
    }
  };

  const handleChangePlan = async () => {
    try {
      await updatePlanMutation.mutateAsync({
        orgId,
        payload: {
          plan: selectedPlan,
          reason: 'Plan tier updated by Platform Admin',
        },
      });
      success(`Plan updated to ${selectedPlan}`);
      setShowChangePlan(false);
    } catch (err: any) {
      showError(err?.response?.data?.message || err?.message || 'Failed to update plan');
    }
  };

  const handleExecuteMemberAction = async () => {
    if (!confirmDialog.member || !confirmDialog.action) return;
    const member = confirmDialog.member;

    try {
      if (confirmDialog.action === 'remove') {
        await removeMemberMutation.mutateAsync({
          orgId,
          userId: member.user_id,
        });
        showInfo(`Removed ${member.email} from organization`);
      } else if (confirmDialog.action === 'role' && confirmDialog.newRole) {
        await updateMemberRoleMutation.mutateAsync({
          orgId,
          userId: member.user_id,
          payload: { role: confirmDialog.newRole },
        });
        success(`Updated role to ${confirmDialog.newRole}`);
      }
      setConfirmDialog({ open: false });
    } catch (err: any) {
      showError(err?.response?.data?.message || err?.message || 'Failed to modify membership.');
    }
  };

  if (isLoading) {
    return (
      <div className="p-8 max-w-5xl mx-auto flex items-center justify-center min-h-[50vh]">
        <RefreshCw size={24} className="animate-spin text-primary" />
      </div>
    );
  }

  if (error || !org) {
    return (
      <div className="p-8 max-w-5xl mx-auto space-y-4">
        <Link href="/admin/organizations" className="inline-flex items-center gap-2 text-xs text-text-muted hover:text-text-primary">
          <ArrowLeft size={14} /> Back to Organizations Directory
        </Link>
        <div className="p-6 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-300 text-sm">
          Failed to load organization details: {(error as any)?.message || 'Organization not found'}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 p-6 max-w-5xl mx-auto">
      {/* Back link */}
      <div>
        <Link
          href="/admin/organizations"
          className="inline-flex items-center gap-2 text-xs text-text-muted hover:text-text-primary transition"
        >
          <ArrowLeft size={14} /> Back to Organizations Directory
        </Link>
      </div>

      {/* Organization Header Card */}
      <div className="p-6 rounded-lg border border-border bg-card shadow-sm space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border pb-6">
          <div className="flex items-center gap-4">
            <div className="size-14 rounded-lg bg-surface-2 flex items-center justify-center font-bold text-xl text-text-primary">
              {org.name[0]?.toUpperCase() || 'O'}
            </div>
            <div>
              <div className="flex items-center gap-3">
                <h1 className="text-xl font-bold text-text-primary">{org.name}</h1>
                <span className={`px-2.5 py-0.5 rounded text-xs font-semibold uppercase ${org.is_active ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 'bg-rose-500/10 text-rose-400 border border-rose-500/20'}`}>
                  {org.is_active ? 'Active' : 'Suspended'}
                </span>
              </div>
              <p className="text-xs text-text-muted mt-0.5 font-mono">{org.slug} · ID: {org.id}</p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto">
            <button
              onClick={() => {
                setSelectedPlan(org.plan || 'PRO');
                setShowChangePlan(true);
              }}
              className="px-3 py-1.5 text-xs font-medium rounded border border-border bg-card hover:bg-surface-2 transition text-text-primary flex items-center gap-1.5"
            >
              <CreditCard size={13} /> Change Plan ({org.plan})
            </button>
          </div>
        </div>

        {/* Info Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
          <div className="p-3 rounded bg-surface-1 border border-border/50 space-y-1">
            <div className="text-text-muted flex items-center gap-1.5 font-medium">
              <CreditCard size={13} /> Subscription Plan
            </div>
            <div className="text-text-primary font-bold">{org.plan}</div>
          </div>

          <div className="p-3 rounded bg-surface-1 border border-border/50 space-y-1">
            <div className="text-text-muted flex items-center gap-1.5 font-medium">
              <Building size={13} /> Total Members
            </div>
            <div className="text-text-primary font-bold">{org.members?.length ?? org.members_count}</div>
          </div>

          <div className="p-3 rounded bg-surface-1 border border-border/50 space-y-1">
            <div className="text-text-muted flex items-center gap-1.5 font-medium">
              <Calendar size={13} /> Created Date
            </div>
            <div className="text-text-primary font-medium">{new Date(org.created_at).toLocaleDateString()}</div>
          </div>
        </div>

        {/* Member Roster */}
        <div className="space-y-4 pt-2">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-text-primary flex items-center gap-2">
              <Shield size={16} className="text-primary" />
              Member Roster & Tenant Roles ({org.members?.length ?? 0})
            </h2>

            <button
              onClick={() => setShowAddMember(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded bg-primary text-primary-foreground hover:bg-primary/90 transition shadow-sm"
            >
              <UserPlus size={13} /> Add Member
            </button>
          </div>

          <div className="rounded-lg border border-border overflow-hidden">
            <table className="w-full text-left text-xs">
              <thead className="bg-surface-1 border-b border-border text-text-secondary uppercase text-[10px] tracking-wider font-semibold">
                <tr>
                  <th className="py-2.5 px-3">Member</th>
                  <th className="py-2.5 px-3">Tenant Role</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-3">Joined Date</th>
                  <th className="py-2.5 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {org.members && org.members.length > 0 ? (
                  org.members.map((mem) => (
                    <tr key={mem.user_id} className="hover:bg-surface-1/50 transition">
                      <td className="py-2.5 px-3">
                        <div className="font-medium text-text-primary">
                          {`${mem.firstName || ''} ${mem.lastName || ''}`.trim() || mem.email}
                        </div>
                        <div className="text-[11px] text-text-muted">{mem.email}</div>
                      </td>
                      <td className="py-2.5 px-3">
                        <span className="font-semibold uppercase text-[11px] text-indigo-400 bg-indigo-500/10 px-2 py-0.5 rounded border border-indigo-500/20">
                          {mem.role}
                        </span>
                      </td>
                      <td className="py-2.5 px-3">
                        <span className="uppercase text-[10px] font-semibold text-text-secondary">
                          {mem.status}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-text-muted text-[11px]">
                        {new Date(mem.joined_at).toLocaleDateString()}
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        <button
                          onClick={() => setConfirmDialog({ open: true, member: mem, action: 'remove' })}
                          className="p-1 rounded text-rose-400 hover:bg-rose-500/10 transition"
                          title="Remove from organization"
                        >
                          <Trash2 size={14} />
                        </button>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={5} className="py-6 text-center text-text-muted">
                      No members in this organization roster.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Add Member Modal */}
      {showAddMember && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="bg-card border border-border rounded-lg max-w-md w-full p-6 space-y-4 shadow-xl">
            <h3 className="text-base font-bold text-text-primary">Add Member to {org.name}</h3>
            <form onSubmit={handleAddMember} className="space-y-4 text-xs">
              <div>
                <label className="block text-text-secondary font-medium mb-1">User Email</label>
                <input
                  type="email"
                  required
                  placeholder="user@example.com"
                  value={newMemberEmail}
                  onChange={(e) => setNewMemberEmail(e.target.value)}
                  className="w-full px-3 py-2 bg-surface-1 border border-border rounded text-text-primary focus:outline-none focus:border-primary"
                />
              </div>

              <div>
                <label className="block text-text-secondary font-medium mb-1">Tenant Role</label>
                <select
                  value={newMemberRole}
                  onChange={(e) => setNewMemberRole(e.target.value as any)}
                  className="w-full px-3 py-2 bg-surface-1 border border-border rounded text-text-primary focus:outline-none focus:border-primary"
                >
                  <option value="owner">Owner</option>
                  <option value="admin">Admin</option>
                  <option value="analyst">Analyst</option>
                  <option value="member">Member</option>
                  <option value="viewer">Viewer</option>
                </select>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddMember(false)}
                  className="px-3 py-1.5 text-xs rounded border border-border hover:bg-surface-2 transition text-text-secondary"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={addMemberMutation.isPending}
                  className="px-4 py-1.5 text-xs rounded bg-primary text-primary-foreground font-medium hover:bg-primary/90 transition"
                >
                  {addMemberMutation.isPending ? 'Adding...' : 'Add Member'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Change Plan Modal */}
      {showChangePlan && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="bg-card border border-border rounded-lg max-w-md w-full p-6 space-y-4 shadow-xl">
            <h3 className="text-base font-bold text-text-primary">Change Subscription Plan for {org.name}</h3>
            <div className="space-y-4 text-xs">
              <div>
                <label className="block text-text-secondary font-medium mb-1">Select Plan Tier</label>
                <select
                  value={selectedPlan}
                  onChange={(e) => setSelectedPlan(e.target.value)}
                  className="w-full px-3 py-2 bg-surface-1 border border-border rounded text-text-primary focus:outline-none focus:border-primary"
                >
                  <option value="FREE">FREE</option>
                  <option value="PRO">PRO</option>
                  <option value="TEAM">TEAM</option>
                  <option value="ENTERPRISE">ENTERPRISE</option>
                </select>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowChangePlan(false)}
                  className="px-3 py-1.5 text-xs rounded border border-border hover:bg-surface-2 transition text-text-secondary"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleChangePlan}
                  disabled={updatePlanMutation.isPending}
                  className="px-4 py-1.5 text-xs rounded bg-primary text-primary-foreground font-medium hover:bg-primary/90 transition"
                >
                  {updatePlanMutation.isPending ? 'Saving...' : 'Update Plan'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Remove Member Confirmation */}
      {confirmDialog.open && confirmDialog.member && (
        <ConfirmDialog
          open={confirmDialog.open}
          title={`Remove Member: ${confirmDialog.member.email}`}
          message="Removing this member will immediately revoke their access to this organization tenant and its personal scan workspaces. (The backend strictly prevents removing the last remaining owner)."
          confirmLabel="Remove Member"
          danger={true}
          loading={removeMemberMutation.isPending}
          onConfirm={handleExecuteMemberAction}
          onCancel={() => setConfirmDialog({ open: false })}
        />
      )}
    </div>
  );
}
