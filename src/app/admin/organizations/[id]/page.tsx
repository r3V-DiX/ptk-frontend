// Path: src/app/admin/organizations/[id]/page.tsx
// Authoritative Pentoolkit V2 Organization Detail, Quota Governance, Lifecycle & Member Roster (FE-V2-PLATFORM-ADMIN-3)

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
  RefreshCw,
  Sliders,
  Gauge,
  Activity,
  Crosshair,
  Zap,
  AlertTriangle,
  Archive,
  RotateCcw,
  AlertOctagon,
  UserCheck,
  User,
} from 'lucide-react';
import {
  usePlatformOrganization,
  useUpdateOrganizationStatus,
  useUpdateOrganizationPlan,
  useUpdateOrganizationQuotas,
  useTransferOrganizationOwnership,
  useArchiveOrganization,
  useRestoreOrganization,
  useAddOrganizationMember,
  useUpdateOrganizationMemberRole,
  useRemoveOrganizationMember,
} from '@/features/platform-admin/hooks/use-platform-admin';
import type { PlatformOrganizationMember, QuotaLimitItem } from '@/features/platform-admin/types';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import { useToast } from '@/contexts/toast-context';

export default function AdminOrgDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params);
  const orgId = resolvedParams.id;
  const { success, error: showError, info: showInfo } = useToast();

  const { data: org, isLoading, error, refetch } = usePlatformOrganization(orgId);

  const updateStatusMutation = useUpdateOrganizationStatus();
  const updatePlanMutation = useUpdateOrganizationPlan();
  const updateQuotasMutation = useUpdateOrganizationQuotas();
  const transferOwnershipMutation = useTransferOrganizationOwnership();
  const archiveOrgMutation = useArchiveOrganization();
  const restoreOrgMutation = useRestoreOrganization();
  const addMemberMutation = useAddOrganizationMember();
  const updateMemberRoleMutation = useUpdateOrganizationMemberRole();
  const removeMemberMutation = useRemoveOrganizationMember();

  // Add member modal state
  const [showAddMember, setShowAddMember] = useState(false);
  const [newMemberEmail, setNewMemberEmail] = useState('');
  const [newMemberRole, setNewMemberRole] = useState<'admin' | 'analyst' | 'member' | 'viewer'>('member');

  // Change Plan modal state
  const [showChangePlan, setShowChangePlan] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState('PRO');

  // Edit Quotas modal state
  const [showEditQuotas, setShowEditQuotas] = useState(false);
  const [quotaForm, setQuotaForm] = useState<{
    maxMembers: string;
    clearMembers: boolean;
    maxTargets: string;
    clearTargets: boolean;
    maxScansPerMonth: string;
    clearScansPerMonth: boolean;
    reason: string;
  }>({
    maxMembers: '',
    clearMembers: false,
    maxTargets: '',
    clearTargets: false,
    maxScansPerMonth: '',
    clearScansPerMonth: false,
    reason: '',
  });

  // Transfer Ownership modal state
  const [showTransferOwnership, setShowTransferOwnership] = useState(false);
  const [transferTargetUserId, setTransferTargetUserId] = useState('');
  const [transferReason, setTransferReason] = useState('');

  // Lifecycle modals state
  const [showArchiveModal, setShowArchiveModal] = useState(false);
  const [archiveReason, setArchiveReason] = useState('');

  const [showRestoreModal, setShowRestoreModal] = useState(false);
  const [restoreReason, setRestoreReason] = useState('');

  const [showStatusModal, setShowStatusModal] = useState(false);
  const [statusReason, setStatusReason] = useState('');

  // Member removal / role confirmation dialog
  const [confirmDialog, setConfirmDialog] = useState<{
    open: boolean;
    member?: PlatformOrganizationMember;
    action?: 'remove' | 'role';
    newRole?: 'admin' | 'analyst' | 'member' | 'viewer';
  }>({ open: false });

  const handleOpenEditQuotas = () => {
    if (!org) return;
    const limits = org.limits;
    setQuotaForm({
      maxMembers: limits?.members?.override != null ? String(limits.members.override) : '',
      clearMembers: false,
      maxTargets: limits?.targets?.override != null ? String(limits.targets.override) : '',
      clearTargets: false,
      maxScansPerMonth: limits?.scans_per_month?.override != null ? String(limits.scans_per_month.override) : '',
      clearScansPerMonth: false,
      reason: '',
    });
    setShowEditQuotas(true);
  };

  const handleSaveQuotas = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload: {
        max_members?: number | null;
        clear_max_members?: boolean;
        max_targets?: number | null;
        clear_max_targets?: boolean;
        max_scans_per_month?: number | null;
        clear_max_scans_per_month?: boolean;
        reason?: string;
      } = {
        reason: quotaForm.reason.trim() || undefined,
      };

      if (quotaForm.clearMembers) {
        payload.clear_max_members = true;
      } else if (quotaForm.maxMembers.trim()) {
        const num = parseInt(quotaForm.maxMembers.trim(), 10);
        if (isNaN(num) || num < 1) {
          showError('Invalid seat limit override. Must be integer >= 1.');
          return;
        }
        payload.max_members = num;
      }

      if (quotaForm.clearTargets) {
        payload.clear_max_targets = true;
      } else if (quotaForm.maxTargets.trim()) {
        const num = parseInt(quotaForm.maxTargets.trim(), 10);
        if (isNaN(num) || num < 1) {
          showError('Invalid target limit override. Must be integer >= 1.');
          return;
        }
        payload.max_targets = num;
      }

      if (quotaForm.clearScansPerMonth) {
        payload.clear_max_scans_per_month = true;
      } else if (quotaForm.maxScansPerMonth.trim()) {
        const num = parseInt(quotaForm.maxScansPerMonth.trim(), 10);
        if (isNaN(num) || num < 1) {
          showError('Invalid monthly scans override. Must be integer >= 1.');
          return;
        }
        payload.max_scans_per_month = num;
      }

      await updateQuotasMutation.mutateAsync({
        orgId,
        payload,
      });
      success(`Quota overrides updated for organization "${org?.name}"`);
      setShowEditQuotas(false);
    } catch (err: unknown) {
      const e = err as { response?: { data?: { message?: string } }; message?: string };
      showError('Failed to update quotas', e?.response?.data?.message || e?.message || 'Update failed');
    }
  };

  const handleTransferOwnership = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!transferTargetUserId) {
      showError('Please select an active member to receive ownership.');
      return;
    }
    if (!transferReason.trim()) {
      showError('Administrative reason is required for ownership transfer.');
      return;
    }

    try {
      await transferOwnershipMutation.mutateAsync({
        orgId,
        payload: {
          new_owner_id: transferTargetUserId,
          reason: transferReason.trim(),
        },
      });
      success(`Ownership of organization "${org?.name}" successfully transferred.`);
      setShowTransferOwnership(false);
      setTransferTargetUserId('');
      setTransferReason('');
    } catch (err: unknown) {
      const e = err as { response?: { data?: { message?: string } }; message?: string };
      showError('Ownership transfer failed', e?.response?.data?.message || e?.message || 'Transfer failed');
    }
  };

  const handleArchiveOrg = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!archiveReason.trim()) {
      showError('Administrative reason is required to archive an organization.');
      return;
    }

    try {
      await archiveOrgMutation.mutateAsync({
        orgId,
        payload: {
          reason: archiveReason.trim(),
        },
      });
      success(`Organization "${org?.name}" has been archived and decommissioned.`);
      setShowArchiveModal(false);
      setArchiveReason('');
    } catch (err: unknown) {
      const e = err as { response?: { data?: { message?: string } }; message?: string };
      showError('Archive failed', e?.response?.data?.message || e?.message || 'Archive failed');
    }
  };

  const handleRestoreOrg = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await restoreOrgMutation.mutateAsync({
        orgId,
        payload: {
          reason: restoreReason.trim() || undefined,
        },
      });
      success(`Organization "${org?.name}" has been restored to active status.`);
      setShowRestoreModal(false);
      setRestoreReason('');
    } catch (err: unknown) {
      const e = err as { response?: { data?: { message?: string } }; message?: string };
      showError('Restore failed', e?.response?.data?.message || e?.message || 'Restore failed');
    }
  };

  const handleUpdateStatus = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!org) return;
    const targetIsActive = !org.is_active;

    try {
      await updateStatusMutation.mutateAsync({
        orgId,
        payload: {
          is_active: targetIsActive,
          reason: statusReason.trim() || undefined,
        },
      });
      success(`Organization "${org.name}" status updated to ${targetIsActive ? 'Active' : 'Suspended'}.`);
      setShowStatusModal(false);
      setStatusReason('');
    } catch (err: unknown) {
      const e = err as { response?: { data?: { message?: string } }; message?: string };
      showError('Status update failed', e?.response?.data?.message || e?.message || 'Update failed');
    }
  };

  const handleAddMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMemberEmail.trim()) return;

    try {
      await addMemberMutation.mutateAsync({
        orgId,
        payload: {
          email: newMemberEmail.trim().toLowerCase(),
          role: newMemberRole,
        },
      });
      success(`Added ${newMemberEmail} to organization as ${newMemberRole.toUpperCase()}`);
      setNewMemberEmail('');
      setShowAddMember(false);
    } catch (err: unknown) {
      const e = err as { response?: { data?: { message?: string } }; message?: string };
      showError('Failed to add member', e?.response?.data?.message || e?.message || 'Addition failed');
    }
  };

  const handleChangePlan = async () => {
    try {
      await updatePlanMutation.mutateAsync({
        orgId,
        payload: { plan: selectedPlan },
      });
      success(`Subscription plan updated to ${selectedPlan}`);
      setShowChangePlan(false);
    } catch (err: unknown) {
      const e = err as { response?: { data?: { message?: string } }; message?: string };
      showError('Failed to update plan', e?.response?.data?.message || e?.message || 'Update failed');
    }
  };

  const handleExecuteMemberAction = async () => {
    if (!confirmDialog.member || !confirmDialog.action) return;
    const member = confirmDialog.member;

    try {
      if (confirmDialog.action === 'remove') {
        await removeMemberMutation.mutateAsync({ orgId, userId: member.user_id });
        success(`Removed ${member.name || member.email} from organization`);
      } else if (confirmDialog.action === 'role' && confirmDialog.newRole) {
        await updateMemberRoleMutation.mutateAsync({
          orgId,
          userId: member.user_id,
          payload: { role: confirmDialog.newRole },
        });
        success(`Updated role for ${member.name || member.email} to ${confirmDialog.newRole.toUpperCase()}`);
      }
    } catch (err: unknown) {
      const e = err as { response?: { data?: { message?: string } }; message?: string };
      showError('Action failed', e?.response?.data?.message || e?.message || 'Operation failed');
    } finally {
      setConfirmDialog({ open: false });
    }
  };

  const getQuotaEvaluation = (used: number, limitItem?: QuotaLimitItem) => {
    if (!limitItem || limitItem.effective == null) {
      return {
        percent: 0,
        label: `${used} / Unlimited`,
        color: 'text-purple-500',
        badgeBg: 'bg-purple-600 text-white shadow-2xs',
        barColor: 'bg-purple-600',
        isOver: false,
        isAt: false,
      };
    }
    const effective = limitItem.effective;
    if (effective === 0) {
      return {
        percent: 100,
        label: `${used} / 0`,
        color: 'text-rose-500',
        badgeBg: 'bg-rose-600 text-white shadow-2xs',
        barColor: 'bg-rose-600',
        isOver: used > 0,
        isAt: used === 0,
      };
    }
    const percent = Math.min(Math.round((used / effective) * 100), 100);
    if (used > effective) {
      return {
        percent: 100,
        label: `${used} / ${effective} — Over limit`,
        color: 'text-rose-500',
        badgeBg: 'bg-rose-600 text-white shadow-2xs',
        barColor: 'bg-rose-600',
        isOver: true,
        isAt: false,
      };
    }
    if (used === effective) {
      return {
        percent: 100,
        label: `${used} / ${effective} — At capacity`,
        color: 'text-rose-500',
        badgeBg: 'bg-rose-600 text-white shadow-2xs',
        barColor: 'bg-rose-600',
        isOver: false,
        isAt: true,
      };
    }
    if (percent >= 80) {
      return {
        percent,
        label: `${used} / ${effective}`,
        color: 'text-amber-500',
        badgeBg: 'bg-amber-500 text-slate-950 shadow-2xs',
        barColor: 'bg-amber-500',
        isOver: false,
        isAt: false,
      };
    }
    return {
      percent,
      label: `${used} / ${effective}`,
      color: 'text-[var(--text-primary)]',
      badgeBg: 'bg-slate-200 text-slate-800 dark:bg-slate-800 dark:text-slate-200 border border-slate-300 dark:border-slate-700',
      barColor: 'bg-indigo-600',
      isOver: false,
      isAt: false,
    };
  };

  if (isLoading) {
    return (
      <div className="p-8 w-full flex items-center justify-center min-h-[50vh]">
        <RefreshCw size={28} className="animate-spin text-indigo-500" />
      </div>
    );
  }

  if (error || !org) {
    return (
      <div className="p-8 w-full space-y-4">
        <Link href="/admin/organizations" className="inline-flex items-center gap-2 text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)] font-bold">
          <ArrowLeft size={16} /> Back to Organizations Directory
        </Link>
        <div className="p-6 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-600 dark:text-rose-300 text-sm font-bold">
          Failed to load organization details: {(error as Error)?.message || 'Organization not found'}
        </div>
      </div>
    );
  }

  const limits = org.limits;
  const usage = org.usage;

  const membersUsed = usage?.members_count ?? org.members_count ?? org.members?.length ?? 0;
  const targetsUsed = usage?.targets_count ?? 0;
  const scansMonthUsed = usage?.scans_per_month_count ?? 0;
  const scansTotal = usage?.scans_count ?? 0;
  const scheduledScansUsed = usage?.scheduled_scans_count ?? 0;
  const findingsUsed = usage?.findings_count ?? 0;

  const memberEval = getQuotaEvaluation(membersUsed, limits?.members);
  const targetEval = getQuotaEvaluation(targetsUsed, limits?.targets);
  const scanMonthEval = getQuotaEvaluation(scansMonthUsed, limits?.scans_per_month);

  const hasAnyCustomOverride =
    limits?.members?.override != null ||
    limits?.targets?.override != null ||
    limits?.scans_per_month?.override != null;

  const currentOwnerId = org.owner?.id || org.owner_id;
  const activeMembersForTransfer = (org.members || []).filter(
    (m) => m.status === 'ACTIVE' && m.user_id !== currentOwnerId
  );
  const isPersonal = org.is_personal || org.workspace_type === 'PERSONAL' || org.slug?.startsWith('personal_');

  return (
    <div className="flex flex-col gap-6 w-full pb-16">
      {/* Back link & Refresh */}
      <div className="flex items-center justify-between">
        <Link
          href="/admin/organizations"
          className="inline-flex items-center gap-2 text-sm text-slate-700 hover:text-slate-900 transition font-bold"
        >
          <ArrowLeft size={16} /> Back to Organizations Directory
        </Link>

        <button
          type="button"
          onClick={() => refetch()}
          className="admin-btn-secondary"
        >
          <RefreshCw size={13} className={isLoading ? 'animate-spin text-[#4F46E5]' : ''} />
          <span>Refresh Details</span>
        </button>
      </div>

      {/* ── 1. Organization Header Card ──────────────────────── */}
      <div className="admin-card p-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5 border-b border-slate-200 pb-6">
          <div className="flex items-center gap-4">
            <div
              className={`size-16 rounded-2xl flex items-center justify-center font-black text-2xl text-white shadow-sm shrink-0 ${
                isPersonal
                  ? 'bg-gradient-to-br from-sky-600 to-blue-700'
                  : 'bg-gradient-to-br from-indigo-600 to-purple-700'
              }`}
            >
              {org.name[0]?.toUpperCase() || 'O'}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-slate-900 m-0">{org.name}</h1>
                
                {/* Workspace Type Badge */}
                {isPersonal ? (
                  <span className="admin-badge-personal">
                    <span className="size-1.5 rounded-full bg-[#0284C7]" />
                    Personal Workspace
                  </span>
                ) : (
                  <span className="admin-badge-org">
                    <span className="size-1.5 rounded-full bg-[#4F46E5]" />
                    Organization
                  </span>
                )}

                {org.is_archived || org.status === 'ARCHIVED' ? (
                  <span className="admin-badge-archived">
                    <Archive size={12} className="text-white" />
                    Archived (Decommissioned)
                  </span>
                ) : org.is_active ? (
                  <span className="admin-badge-active">
                    <span className="size-2 rounded-full bg-white animate-pulse" />
                    Active
                  </span>
                ) : (
                  <span className="admin-badge-suspended">
                    <span className="size-2 rounded-full bg-white" />
                    Suspended
                  </span>
                )}

                {hasAnyCustomOverride && (
                  <span className="admin-badge-custom">
                    <Sliders size={11} className="text-[#D97706]" />
                    Custom Limits Active
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-600 mt-1.5 font-mono font-semibold">
                {org.slug} · ID: {org.id}
                {org.archived_at && ` · Archived: ${new Date(org.archived_at).toLocaleDateString()}`}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-auto">
            <button
              onClick={handleOpenEditQuotas}
              className="admin-btn-primary"
            >
              <Sliders size={14} strokeWidth={2.2} /> Manage Limits
            </button>

            <button
              onClick={() => {
                setSelectedPlan(org.plan || 'PRO');
                setShowChangePlan(true);
              }}
              className="admin-btn-secondary"
            >
              <CreditCard size={14} /> Change Plan ({org.plan})
            </button>
          </div>
        </div>

        {/* Informative banner for personal workspaces */}
        {isPersonal && (
          <div className="p-4 rounded-xl bg-[#EFF6FF] border border-[#BAE6FD] text-[#0284C7] text-xs flex items-start sm:items-center gap-3 font-medium">
            <div className="size-8 rounded-lg bg-[#DBEAFE] text-[#0284C7] flex items-center justify-center shrink-0">
              <User size={16} />
            </div>
            <div>
              <div className="font-bold text-sm text-slate-900">Personal Workspace Context</div>
              <p className="mt-0.5 text-xs text-slate-700 m-0 font-medium">
                This is an individual account&apos;s personal default workspace. Single-user tenancy is default for personal accounts. Multi-user teams create dedicated Team/Company Organizations.
              </p>
            </div>
          </div>
        )}

        {/* Top Info Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
          <div className="admin-card-inner p-4 space-y-1.5">
            <div className="text-slate-600 flex items-center gap-1.5 font-bold uppercase text-xs tracking-wider">
              <CreditCard size={14} className="text-[#4F46E5]" /> Subscription Plan
            </div>
            <div className="text-slate-900 font-black text-lg uppercase flex items-center gap-2 pt-0.5">
              <span>{org.plan}</span>
              {hasAnyCustomOverride && <span className="text-xs font-bold text-[#D97706] font-mono">(Custom)</span>}
            </div>
          </div>

          <div className="admin-card-inner p-4 space-y-1.5">
            <div className="text-slate-600 flex items-center gap-1.5 font-bold uppercase text-xs tracking-wider">
              <Building size={14} className="text-[#4F46E5]" /> {isPersonal ? 'Workspace Scope' : 'Active Members'}
            </div>
            <div className="text-slate-900 font-mono font-black text-lg pt-0.5">
              {isPersonal ? `${membersUsed} member (Personal)` : `${membersUsed} members`}
            </div>
          </div>

          <div className="admin-card-inner p-4 space-y-1.5 flex flex-col justify-between">
            <div className="space-y-1">
              <div className="text-slate-600 flex items-center justify-between font-bold uppercase text-xs tracking-wider">
                <span className="flex items-center gap-1.5">
                  <Shield size={14} className="text-[#4F46E5]" /> {isPersonal ? 'Account Owner' : 'Organization Owner'}
                </span>
              </div>
              <div className="text-slate-900 font-bold truncate text-sm">
                {org.owner?.full_name || 'Unknown Owner'}
              </div>
              {org.owner?.email && (
                <div className="text-xs text-slate-600 truncate font-mono font-semibold">{org.owner.email}</div>
              )}
            </div>
            {!org.is_archived && (
              <button
                onClick={() => {
                  setTransferTargetUserId('');
                  setTransferReason('');
                  setShowTransferOwnership(true);
                }}
                className="mt-1.5 px-3 py-1 text-xs font-bold rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-slate-800 transition cursor-pointer self-start flex items-center gap-1.5 shadow-2xs"
              >
                <UserCheck size={13} /> Transfer Ownership
              </button>
            )}
          </div>

          <div className="admin-card-inner p-4 space-y-1.5">
            <div className="text-slate-600 flex items-center gap-1.5 font-bold uppercase text-xs tracking-wider">
              <Calendar size={14} className="text-[#4F46E5]" /> Registered Date
            </div>
            <div className="text-slate-900 font-mono text-base font-bold pt-0.5">
              {org.created_at ? new Date(org.created_at).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' }) : '—'}
            </div>
          </div>
        </div>
      </div>

      {/* ── 2. Usage & Capacity (4 KPI Cards with Progress Bars) ─ */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold uppercase tracking-wider text-slate-700 flex items-center gap-2 m-0">
            <Gauge size={16} className="text-[#4F46E5]" />
            Usage & Capacity Overview
          </h2>
          <span className="text-xs text-slate-500 font-semibold">Live resource utilization against effective boundaries</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Members / Seats */}
          <div className={`p-5 rounded-2xl border bg-white shadow-xs space-y-3.5 ${memberEval.isOver ? 'border-rose-500/60 ring-2 ring-rose-500/20' : 'border-slate-200'}`}>
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Building size={16} className="text-[#4F46E5]" /> Seats (Members)
              </span>
              <span className={`px-2.5 py-1 rounded-md text-xs font-mono font-black uppercase ${memberEval.badgeBg}`}>
                {memberEval.isOver ? 'Over Limit' : memberEval.isAt ? 'At Limit' : limits?.members?.effective == null ? 'Unlimited' : `${memberEval.percent}%`}
              </span>
            </div>

            <div className="flex items-baseline justify-between">
              <span className="text-3xl font-black font-mono text-slate-900">{membersUsed}</span>
              <span className="text-sm text-slate-500 font-mono font-bold">/ {limits?.members?.effective ?? '∞'}</span>
            </div>

            <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all ${memberEval.barColor}`}
                style={{ width: `${memberEval.percent}%` }}
              />
            </div>

            <div className="flex items-center justify-between text-xs text-slate-600 font-mono font-semibold">
              <span>Plan: {limits?.members?.plan ?? '∞'}</span>
              {limits?.members?.override != null && <span className="text-[#D97706] font-bold">Override: {limits.members.override}</span>}
            </div>
          </div>

          {/* Targets */}
          <div className={`p-5 rounded-2xl border bg-white shadow-xs space-y-3.5 ${targetEval.isOver ? 'border-rose-500/60 ring-2 ring-rose-500/20' : 'border-slate-200'}`}>
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Crosshair size={16} className="text-blue-600" /> Target Assets
              </span>
              <span className={`px-2.5 py-1 rounded-md text-xs font-mono font-black uppercase ${targetEval.badgeBg}`}>
                {targetEval.isOver ? 'Over Limit' : targetEval.isAt ? 'At Limit' : limits?.targets?.effective == null ? 'Unlimited' : `${targetEval.percent}%`}
              </span>
            </div>

            <div className="flex items-baseline justify-between">
              <span className="text-3xl font-black font-mono text-slate-900">{targetsUsed}</span>
              <span className="text-sm text-slate-500 font-mono font-bold">/ {limits?.targets?.effective ?? '∞'}</span>
            </div>

            <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all ${targetEval.barColor}`}
                style={{ width: `${targetEval.percent}%` }}
              />
            </div>

            <div className="flex items-center justify-between text-xs text-slate-600 font-mono font-semibold">
              <span>Plan: {limits?.targets?.plan ?? '∞'}</span>
              {limits?.targets?.override != null && <span className="text-[#D97706] font-bold">Override: {limits.targets.override}</span>}
            </div>
          </div>

          {/* Monthly Scans */}
          <div className={`p-5 rounded-2xl border bg-white shadow-xs space-y-3.5 ${scanMonthEval.isOver ? 'border-rose-500/60 ring-2 ring-rose-500/20' : 'border-slate-200'}`}>
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Zap size={16} className="text-amber-500" /> Monthly Scans
              </span>
              <span className={`px-2.5 py-1 rounded-md text-xs font-mono font-black uppercase ${scanMonthEval.badgeBg}`}>
                {scanMonthEval.isOver ? 'Over Limit' : scanMonthEval.isAt ? 'At Limit' : limits?.scans_per_month?.effective == null ? 'Unlimited' : `${scanMonthEval.percent}%`}
              </span>
            </div>

            <div className="flex items-baseline justify-between">
              <span className="text-3xl font-black font-mono text-slate-900">{scansMonthUsed}</span>
              <span className="text-sm text-slate-500 font-mono font-bold">/ {limits?.scans_per_month?.effective ?? '∞'}</span>
            </div>

            <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all ${scanMonthEval.barColor}`}
                style={{ width: `${scanMonthEval.percent}%` }}
              />
            </div>

            <div className="flex items-center justify-between text-xs text-slate-600 font-mono font-semibold">
              <span>Plan: {limits?.scans_per_month?.plan ?? '∞'}</span>
              {limits?.scans_per_month?.override != null && <span className="text-[#D97706] font-bold">Override: {limits.scans_per_month.override}</span>}
            </div>
          </div>

          {/* Fleet Metrics & Findings */}
          <div className="p-5 rounded-2xl border border-slate-200 bg-white shadow-xs space-y-3.5">
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Activity size={16} className="text-[#059669]" /> Fleet Metrics
              </span>
              <span className="px-2.5 py-1 rounded-md text-xs font-mono font-bold bg-slate-100 text-slate-700 border border-slate-300">
                Observability
              </span>
            </div>

            <div className="space-y-2 pt-1">
              <div className="flex items-center justify-between text-sm">
                <span className="text-slate-600 font-medium">Scheduled Scans:</span>
                <span className="font-mono font-bold text-slate-900">{scheduledScansUsed} active</span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-slate-600 font-medium">Findings Recorded:</span>
                <span className="font-mono font-black text-[#DC2626]">{findingsUsed}</span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-slate-600 font-medium">Lifetime Scans:</span>
                <span className="font-mono font-bold text-slate-900">{scansTotal}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ── 3. Quota Overrides & Governance Breakdown ────────── */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold uppercase tracking-wider text-slate-700 flex items-center gap-2 m-0">
            <Sliders size={16} className="text-[#4F46E5]" />
            Resource Quota Allocation & Overrides
          </h2>
          <button
            onClick={handleOpenEditQuotas}
            className="text-xs text-[#4F46E5] hover:underline font-bold cursor-pointer"
          >
            Edit Overrides
          </button>
        </div>

        <div className="admin-card overflow-hidden shadow-xs">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-100/70 text-slate-700 font-mono uppercase text-xs tracking-wider">
              <tr>
                <th className="py-3.5 px-5 font-extrabold">Quota Resource</th>
                <th className="py-3.5 px-4 font-extrabold">Current Consumed</th>
                <th className="py-3.5 px-4 font-extrabold">Plan Tier Default</th>
                <th className="py-3.5 px-4 font-extrabold">Custom Org Override</th>
                <th className="py-3.5 px-4 font-extrabold">Effective Limit</th>
                <th className="py-3.5 px-5 font-extrabold text-right">Quota Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {/* Member Seats */}
              <tr className="hover:bg-slate-50/70 transition">
                <td className="py-4 px-5 font-bold text-slate-900 flex items-center gap-2">
                  <Building size={16} className="text-[#4F46E5]" /> Member Seats
                </td>
                <td className="py-4 px-4 font-mono font-bold text-slate-900">{membersUsed}</td>
                <td className="py-4 px-4 font-mono text-slate-600">{limits?.members?.plan ?? 'Unlimited (∞)'}</td>
                <td className="py-4 px-4 font-mono">
                  {limits?.members?.override != null ? (
                    <span className="text-[#D97706] font-bold">{limits.members.override}</span>
                  ) : (
                    <span className="text-slate-500 font-medium">None (Plan Default)</span>
                  )}
                </td>
                <td className="py-4 px-4 font-mono font-black text-slate-900">
                  {limits?.members?.effective ?? 'Unlimited (∞)'}
                </td>
                <td className="py-4 px-5 text-right">
                  <span className={`px-2.5 py-1 rounded-md text-xs font-mono font-bold uppercase ${memberEval.badgeBg}`}>
                    {memberEval.isOver ? 'Over Limit' : memberEval.isAt ? 'At Capacity' : limits?.members?.effective == null ? 'Unlimited' : `${memberEval.percent}%`}
                  </span>
                </td>
              </tr>

              {/* Target Assets */}
              <tr className="hover:bg-slate-50/70 transition">
                <td className="py-4 px-5 font-bold text-slate-900 flex items-center gap-2">
                  <Crosshair size={16} className="text-blue-600" /> Target Assets
                </td>
                <td className="py-4 px-4 font-mono font-bold text-slate-900">{targetsUsed}</td>
                <td className="py-4 px-4 font-mono text-slate-600">{limits?.targets?.plan ?? 'Unlimited (∞)'}</td>
                <td className="py-4 px-4 font-mono">
                  {limits?.targets?.override != null ? (
                    <span className="text-[#D97706] font-bold">{limits.targets.override}</span>
                  ) : (
                    <span className="text-slate-500 font-medium">None (Plan Default)</span>
                  )}
                </td>
                <td className="py-4 px-4 font-mono font-black text-slate-900">
                  {limits?.targets?.effective ?? 'Unlimited (∞)'}
                </td>
                <td className="py-4 px-5 text-right">
                  <span className={`px-2.5 py-1 rounded-md text-xs font-mono font-bold uppercase ${targetEval.badgeBg}`}>
                    {targetEval.isOver ? 'Over Limit' : targetEval.isAt ? 'At Capacity' : limits?.targets?.effective == null ? 'Unlimited' : `${targetEval.percent}%`}
                  </span>
                </td>
              </tr>

              {/* Monthly Scans */}
              <tr className="hover:bg-slate-50/70 transition">
                <td className="py-4 px-5 font-bold text-slate-900 flex items-center gap-2">
                  <Zap size={16} className="text-amber-500" /> Scans per Month
                </td>
                <td className="py-4 px-4 font-mono font-bold text-slate-900">{scansMonthUsed}</td>
                <td className="py-4 px-4 font-mono text-slate-600">{limits?.scans_per_month?.plan ?? 'Unlimited (∞)'}</td>
                <td className="py-4 px-4 font-mono">
                  {limits?.scans_per_month?.override != null ? (
                    <span className="text-[#D97706] font-bold">{limits.scans_per_month.override}</span>
                  ) : (
                    <span className="text-slate-500 font-medium">None (Plan Default)</span>
                  )}
                </td>
                <td className="py-4 px-4 font-mono font-black text-slate-900">
                  {limits?.scans_per_month?.effective ?? 'Unlimited (∞)'}
                </td>
                <td className="py-4 px-5 text-right">
                  <span className={`px-2.5 py-1 rounded-md text-xs font-mono font-bold uppercase ${scanMonthEval.badgeBg}`}>
                    {scanMonthEval.isOver ? 'Over Limit' : scanMonthEval.isAt ? 'At Capacity' : limits?.scans_per_month?.effective == null ? 'Unlimited' : `${scanMonthEval.percent}%`}
                  </span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* ── 4. Member Roster (Add Member, Change Role, Remove) ─ */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-700 flex items-center gap-2 m-0">
              <Building size={16} className="text-[#4F46E5]" />
              Organization Members ({org.members?.length || 0})
            </h2>
            <p className="text-xs text-slate-500 mt-0.5 m-0 font-medium">
              Tenant membership roster and granular role assignments.
            </p>
          </div>

          <button
            onClick={() => setShowAddMember(true)}
            className="admin-btn-primary"
          >
            <UserPlus size={14} /> Add Member
          </button>
        </div>

        <div className="admin-card overflow-hidden shadow-xs">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-100/70 text-slate-700 font-mono uppercase text-xs tracking-wider">
              <tr>
                <th className="py-3.5 px-5 font-extrabold">User / Identity</th>
                <th className="py-3.5 px-4 font-extrabold">Tenant Role</th>
                <th className="py-3.5 px-4 font-extrabold">Status</th>
                <th className="py-3.5 px-4 font-extrabold">Joined Date</th>
                <th className="py-3.5 px-5 font-extrabold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {org.members && org.members.length > 0 ? (
                org.members.map((mem) => (
                  <tr key={mem.membership_id || mem.user_id} className="hover:bg-slate-50/70 transition">
                    <td className="py-4 px-5">
                      <div className="font-bold text-slate-900">{mem.name || mem.email || mem.user_id}</div>
                      {mem.email && <div className="text-xs text-slate-600 font-mono mt-0.5 font-medium">{mem.email}</div>}
                    </td>
                    <td className="py-4 px-4">
                      {mem.role === 'owner' ? (
                        <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-mono font-black uppercase tracking-wider bg-purple-600 text-white shadow-2xs">
                          <Shield size={12} /> Owner
                        </span>
                      ) : (
                        <select
                          value={mem.role}
                          onChange={(e) => {
                            const newR = e.target.value as 'admin' | 'analyst' | 'member' | 'viewer';
                            setConfirmDialog({
                              open: true,
                              member: mem,
                              action: 'role',
                              newRole: newR,
                            });
                          }}
                          className="px-3 py-1.5 bg-white border border-slate-300 rounded-xl text-xs font-bold text-slate-800 focus:outline-none focus:border-[#4F46E5] uppercase font-mono cursor-pointer"
                        >
                          <option value="admin">Admin</option>
                          <option value="analyst">Analyst</option>
                          <option value="member">Member</option>
                          <option value="viewer">Viewer</option>
                        </select>
                      )}
                    </td>
                    <td className="py-4 px-4">
                      <span className="uppercase text-xs font-bold text-slate-700 font-mono">
                        {mem.status}
                      </span>
                    </td>
                    <td className="py-4 px-4 text-slate-600 text-xs font-mono font-medium whitespace-nowrap">
                      {mem.joined_at ? new Date(mem.joined_at).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' }) : '—'}
                    </td>
                    <td className="py-4 px-5 text-right">
                      {mem.role !== 'owner' && (
                        <button
                          onClick={() => setConfirmDialog({ open: true, member: mem, action: 'remove' })}
                          className="p-2 rounded-xl text-[#DC2626] hover:bg-rose-50 transition cursor-pointer"
                          title="Remove from organization"
                        >
                          <Trash2 size={16} />
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={5} className="py-16 text-center text-slate-600">
                    <Building size={34} className="mx-auto mb-3 text-slate-400" />
                    <p className="font-bold text-base text-slate-900">No members in this roster</p>
                    <p className="text-xs text-slate-500 mt-1">Add members to this organization to assign roles and manage access.</p>
                    <button
                      type="button"
                      onClick={() => setShowAddMember(true)}
                      className="mt-4 admin-btn-primary"
                    >
                      <UserPlus size={13} /> Add First Member
                    </button>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ── 5. Danger Zone & Tenant Lifecycle Governance ─── */}
      <div className="p-6 rounded-2xl border border-rose-200 bg-rose-50/40 shadow-xs space-y-4">
        <div className="flex items-center justify-between border-b border-rose-200 pb-3">
          <div className="flex items-center gap-2.5">
            <AlertOctagon size={20} className="text-[#DC2626]" />
            <h2 className="text-sm font-extrabold uppercase tracking-wider text-[#DC2626] m-0">
              Danger Zone & Tenant Lifecycle Governance
            </h2>
          </div>
          <span className="text-xs text-slate-500 font-medium">Authoritative tenant lifecycle controls</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
          {/* Suspension Control */}
          <div className="p-5 rounded-2xl bg-white border border-slate-200 flex flex-col justify-between space-y-3.5 shadow-2xs">
            <div>
              <h4 className="text-sm font-bold text-slate-900 m-0">
                {org.is_active ? 'Suspend Organization' : 'Reactivate Organization'}
              </h4>
              <p className="text-xs text-slate-600 mt-1.5 m-0 font-medium">
                {org.is_active
                  ? 'Temporarily blocks tenant operations without decommissioning the workspace. Cancels active/queued scans and rejects API key access.'
                  : 'Restores tenant workspace access, enables normal operations, and allows valid API keys.'}
              </p>
            </div>
            <button
              onClick={() => {
                setStatusReason('');
                setShowStatusModal(true);
              }}
              className={`px-4 py-2.5 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer self-start shadow-xs ${
                org.is_active
                  ? 'admin-btn-danger-outline'
                  : 'admin-btn-success-solid'
              }`}
            >
              {org.is_active ? 'Suspend Organization' : 'Reactivate Organization'}
            </button>
          </div>

          {/* Archive / Restore Control */}
          <div className="p-5 rounded-2xl bg-white border border-slate-200 flex flex-col justify-between space-y-3.5 shadow-2xs">
            <div>
              <h4 className="text-sm font-bold text-slate-900 m-0">
                {org.is_archived ? 'Restore Archived Organization' : 'Archive Organization'}
              </h4>
              <p className="text-xs text-slate-600 mt-1.5 m-0 font-medium">
                {org.is_archived
                  ? 'Restores the decommissioned workspace back to active tenant status.'
                  : 'Decommissions the workspace while retaining customer data for recovery and compliance. Disables active schedulers and blocks API keys.'}
              </p>
            </div>
            {org.is_archived ? (
              <button
                onClick={() => {
                  setRestoreReason('');
                  setShowRestoreModal(true);
                }}
                className="admin-btn-primary"
              >
                <RotateCcw size={14} /> Restore Organization
              </button>
            ) : (
              <button
                onClick={() => {
                  setArchiveReason('');
                  setShowArchiveModal(true);
                }}
                className="px-4 py-2.5 rounded-xl text-xs font-bold bg-slate-800 hover:bg-slate-900 text-white transition flex items-center justify-center gap-1.5 cursor-pointer self-start shadow-xs"
              >
                <Archive size={14} /> Archive Organization
              </button>
            )}
          </div>
        </div>
      </div>

      {/* ── 6. Transfer Ownership Modal ──────────────────────── */}
      {showTransferOwnership && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-lg w-full p-6 space-y-5 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 pb-4">
              <div>
                <h3 className="text-base font-black tracking-tight text-slate-900 m-0 flex items-center gap-2">
                  <UserCheck size={16} className="text-[#4F46E5]" />
                  Transfer Organization Ownership
                </h3>
                <p className="text-xs text-slate-600 mt-1 m-0 font-medium">
                  Atomically reassign tenant ownership for <strong>{org.name}</strong>.
                </p>
              </div>
            </div>

            <form onSubmit={handleTransferOwnership} className="space-y-4 text-xs">
              <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 flex items-start gap-2.5 font-medium">
                <AlertTriangle size={16} className="shrink-0 mt-0.5 text-amber-600" />
                <div>
                  <div className="font-bold">Important Ownership Invariant</div>
                  <div className="text-[11px] text-amber-900/90 mt-0.5 font-medium">
                    Tenant ownership will be transferred immediately. Current owner ({org.owner?.full_name || org.owner_id}) will be demoted to Administrator.
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-slate-700 font-bold mb-1">Select New Owner (Active Members)</label>
                <select
                  required
                  value={transferTargetUserId}
                  onChange={(e) => setTransferTargetUserId(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-slate-900 focus:outline-none focus:border-[#4F46E5] font-semibold"
                >
                  <option value="">-- Choose active member --</option>
                  {activeMembersForTransfer.map((m) => (
                    <option key={m.user_id} value={m.user_id}>
                      {m.name || m.email} ({m.email || m.user_id}) — {m.role.toUpperCase()}
                    </option>
                  ))}
                </select>
                {activeMembersForTransfer.length === 0 && (
                  <p className="text-[11px] text-rose-600 mt-1 font-semibold">
                    No other active members found in this organization. Add an active member first before transferring ownership.
                  </p>
                )}
              </div>

              <div>
                <label className="block text-slate-700 font-bold mb-1">Administrative Reason (Required for Audit Log)</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Executive handoff approved by customer"
                  value={transferReason}
                  onChange={(e) => setTransferReason(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-slate-900 focus:outline-none focus:border-[#4F46E5] font-medium"
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setShowTransferOwnership(false)}
                  className="px-4 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 font-bold transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={transferOwnershipMutation.isPending || !transferTargetUserId}
                  className="admin-btn-primary disabled:opacity-50"
                >
                  {transferOwnershipMutation.isPending ? 'Transferring...' : 'Confirm Ownership Transfer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── 7. Archive Organization Modal ────────────────────── */}
      {showArchiveModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center gap-2 text-[#DC2626]">
              <Archive size={18} />
              <h3 className="text-base font-black tracking-tight m-0 text-slate-900">Archive Organization</h3>
            </div>
            <p className="text-xs text-slate-600 font-medium">
              Archiving decommissions this workspace and blocks normal tenant operations while retaining organization data.
            </p>

            <form onSubmit={handleArchiveOrg} className="space-y-4 text-xs">
              <div>
                <label className="block text-slate-700 font-bold mb-1">Administrative Reason (Required)</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Account decommissioning request"
                  value={archiveReason}
                  onChange={(e) => setArchiveReason(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-slate-900 focus:outline-none focus:border-rose-500 font-medium"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setShowArchiveModal(false)}
                  className="px-3.5 py-1.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 font-bold transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={archiveOrgMutation.isPending}
                  className="px-3.5 py-1.5 rounded-xl bg-[#DC2626] hover:bg-rose-700 text-white font-bold transition shadow-sm cursor-pointer disabled:opacity-50"
                >
                  {archiveOrgMutation.isPending ? 'Archiving...' : 'Confirm Archive'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── 8. Restore Organization Modal ────────────────────── */}
      {showRestoreModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center gap-2 text-[#4F46E5]">
              <RotateCcw size={18} />
              <h3 className="text-base font-black tracking-tight text-slate-900 m-0">Restore Organization</h3>
            </div>
            <p className="text-xs text-slate-600 font-medium">
              Restoring reactivates this workspace for normal tenant operations. Previously disabled scheduled scans will remain disabled until manually re-enabled.
            </p>

            <form onSubmit={handleRestoreOrg} className="space-y-4 text-xs">
              <div>
                <label className="block text-slate-700 font-bold mb-1">Administrative Reason</label>
                <input
                  type="text"
                  placeholder="e.g. Account restored upon renewal"
                  value={restoreReason}
                  onChange={(e) => setRestoreReason(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-slate-900 focus:outline-none focus:border-[#4F46E5] font-medium"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setShowRestoreModal(false)}
                  className="px-3.5 py-1.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 font-bold transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={restoreOrgMutation.isPending}
                  className="admin-btn-primary disabled:opacity-50"
                >
                  {restoreOrgMutation.isPending ? 'Restoring...' : 'Confirm Restore'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── 9. Suspend / Reactivate Modal ────────────────────── */}
      {showStatusModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl">
            <h3 className="text-base font-black tracking-tight text-slate-900">
              {org.is_active ? 'Suspend Organization' : 'Reactivate Organization'}
            </h3>
            <p className="text-xs text-slate-600 font-medium">
              {org.is_active
                ? 'Suspension immediately cancels queued/running scans and blocks tenant workspace access.'
                : 'Reactivating restores tenant access and normal operation.'}
            </p>

            <form onSubmit={handleUpdateStatus} className="space-y-4 text-xs">
              <div>
                <label className="block text-slate-700 font-bold mb-1">Administrative Reason</label>
                <input
                  type="text"
                  placeholder="e.g. Terms violation / billing review"
                  value={statusReason}
                  onChange={(e) => setStatusReason(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-slate-900 focus:outline-none focus:border-[#4F46E5] font-medium"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setShowStatusModal(false)}
                  className="px-3.5 py-1.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 font-bold transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={updateStatusMutation.isPending}
                  className={`px-3.5 py-1.5 rounded-xl text-white font-bold transition shadow-sm cursor-pointer disabled:opacity-50 ${
                    org.is_active ? 'bg-[#D97706] hover:bg-amber-700' : 'bg-[#059669] hover:bg-emerald-700'
                  }`}
                >
                  {updateStatusMutation.isPending ? 'Updating...' : org.is_active ? 'Confirm Suspension' : 'Confirm Reactivation'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── 10. Edit Quotas Modal (Platform Admin Governance) ─── */}
      {showEditQuotas && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-lg w-full p-6 space-y-5 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 pb-4">
              <div>
                <h3 className="text-base font-black tracking-tight text-slate-900 m-0 flex items-center gap-2">
                  <Sliders size={16} className="text-[#4F46E5]" />
                  Manage Organization Quotas
                </h3>
                <p className="text-xs text-slate-600 mt-1 m-0 font-medium">
                  Configure custom resource limits for <strong>{org.name}</strong> (Tier: {org.plan}).
                </p>
              </div>
            </div>

            <form onSubmit={handleSaveQuotas} className="space-y-4 text-xs">
              {/* Member Seats */}
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                <div className="flex items-center justify-between">
                  <label className="font-bold text-slate-900">Seat Limit (Members)</label>
                  <span className="text-[11px] text-slate-500 font-mono font-medium">
                    Plan Default: <strong>{limits?.members?.plan ?? '∞'}</strong> | Current: <strong>{membersUsed}</strong>
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <input
                    type="number"
                    min="1"
                    disabled={quotaForm.clearMembers}
                    placeholder={`e.g. ${limits?.members?.plan ?? 10}`}
                    value={quotaForm.clearMembers ? '' : quotaForm.maxMembers}
                    onChange={(e) => setQuotaForm((f) => ({ ...f, maxMembers: e.target.value }))}
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-slate-900 focus:outline-none focus:border-[#4F46E5] font-mono disabled:opacity-40 font-bold"
                  />
                  <label className="inline-flex items-center gap-1.5 text-[11px] text-slate-700 font-bold cursor-pointer shrink-0">
                    <input
                      type="checkbox"
                      checked={quotaForm.clearMembers}
                      onChange={(e) => setQuotaForm((f) => ({ ...f, clearMembers: e.target.checked }))}
                      className="rounded accent-[#4F46E5]"
                    />
                    Use Plan Default
                  </label>
                </div>
              </div>

              {/* Target Assets */}
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                <div className="flex items-center justify-between">
                  <label className="font-bold text-slate-900">Target Asset Limit</label>
                  <span className="text-[11px] text-slate-500 font-mono font-medium">
                    Plan Default: <strong>{limits?.targets?.plan ?? '∞'}</strong> | Current: <strong>{targetsUsed}</strong>
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <input
                    type="number"
                    min="1"
                    disabled={quotaForm.clearTargets}
                    placeholder={`e.g. ${limits?.targets?.plan ?? 50}`}
                    value={quotaForm.clearTargets ? '' : quotaForm.maxTargets}
                    onChange={(e) => setQuotaForm((f) => ({ ...f, maxTargets: e.target.value }))}
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-slate-900 focus:outline-none focus:border-[#4F46E5] font-mono disabled:opacity-40 font-bold"
                  />
                  <label className="inline-flex items-center gap-1.5 text-[11px] text-slate-700 font-bold cursor-pointer shrink-0">
                    <input
                      type="checkbox"
                      checked={quotaForm.clearTargets}
                      onChange={(e) => setQuotaForm((f) => ({ ...f, clearTargets: e.target.checked }))}
                      className="rounded accent-[#4F46E5]"
                    />
                    Use Plan Default
                  </label>
                </div>
              </div>

              {/* Monthly Scans */}
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                <div className="flex items-center justify-between">
                  <label className="font-bold text-slate-900">Monthly Scan Volume Limit</label>
                  <span className="text-[11px] text-slate-500 font-mono font-medium">
                    Plan Default: <strong>{limits?.scans_per_month?.plan ?? '∞'}</strong> | Current: <strong>{scansMonthUsed}</strong>
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <input
                    type="number"
                    min="1"
                    disabled={quotaForm.clearScansPerMonth}
                    placeholder={`e.g. ${limits?.scans_per_month?.plan ?? 1000}`}
                    value={quotaForm.clearScansPerMonth ? '' : quotaForm.maxScansPerMonth}
                    onChange={(e) => setQuotaForm((f) => ({ ...f, maxScansPerMonth: e.target.value }))}
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-slate-900 focus:outline-none focus:border-[#4F46E5] font-mono disabled:opacity-40 font-bold"
                  />
                  <label className="inline-flex items-center gap-1.5 text-[11px] text-slate-700 font-bold cursor-pointer shrink-0">
                    <input
                      type="checkbox"
                      checked={quotaForm.clearScansPerMonth}
                      onChange={(e) => setQuotaForm((f) => ({ ...f, clearScansPerMonth: e.target.checked }))}
                      className="rounded accent-[#4F46E5]"
                    />
                    Use Plan Default
                  </label>
                </div>
              </div>

              {/* Reason */}
              <div>
                <label className="block text-slate-700 font-bold mb-1">Administrative Justification (Audit Log)</label>
                <input
                  type="text"
                  placeholder="e.g. Enterprise SLA upgrade / special capacity grant"
                  value={quotaForm.reason}
                  onChange={(e) => setQuotaForm((f) => ({ ...f, reason: e.target.value }))}
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-slate-900 focus:outline-none focus:border-[#4F46E5] font-medium"
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setShowEditQuotas(false)}
                  className="px-4 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 font-bold transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={updateQuotasMutation.isPending}
                  className="admin-btn-primary disabled:opacity-50"
                >
                  {updateQuotasMutation.isPending ? 'Saving...' : 'Apply Quota Overrides'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── 11. Change Plan Modal ────────────────────────────── */}
      {showChangePlan && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl">
            <h3 className="text-base font-black tracking-tight text-slate-900">Change Plan for {org.name}</h3>
            <p className="text-xs text-slate-600 font-medium">Select subscription tier for this organization tenant.</p>

            <div className="space-y-2 py-2">
              {['FREE', 'PRO', 'TEAM', 'ENTERPRISE'].map((tier) => (
                <label
                  key={tier}
                  className={`flex items-center justify-between p-3 rounded-xl border cursor-pointer transition ${
                    selectedPlan === tier
                      ? 'border-[#4F46E5] bg-[#EEF2FF] text-slate-900 font-black'
                      : 'border-slate-200 hover:bg-slate-50 text-slate-700 font-semibold'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <input
                      type="radio"
                      name="plan"
                      value={tier}
                      checked={selectedPlan === tier}
                      onChange={() => setSelectedPlan(tier)}
                      className="accent-[#4F46E5]"
                    />
                    <span>{tier}</span>
                  </div>
                  {org.plan === tier && <span className="text-[10px] text-[#4F46E5] uppercase font-mono font-bold">Current</span>}
                </label>
              ))}
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setShowChangePlan(false)}
                className="px-3.5 py-1.5 text-xs rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 font-bold transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleChangePlan}
                disabled={updatePlanMutation.isPending}
                className="admin-btn-primary disabled:opacity-50"
              >
                {updatePlanMutation.isPending ? 'Updating...' : 'Confirm Plan Change'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── 12. Add Member Modal ─────────────────────────────── */}
      {showAddMember && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl">
            <h3 className="text-base font-black tracking-tight text-slate-900">Add Member to {org.name}</h3>
            <form onSubmit={handleAddMember} className="space-y-4 text-xs">
              <div>
                <label className="block text-slate-700 font-bold mb-1">User Email</label>
                <input
                  type="email"
                  required
                  placeholder="user@example.com"
                  value={newMemberEmail}
                  onChange={(e) => setNewMemberEmail(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-slate-900 focus:outline-none focus:border-[#4F46E5] font-medium"
                />
              </div>

              <div>
                <label className="block text-slate-700 font-bold mb-1">Tenant Role</label>
                <select
                  value={newMemberRole}
                  onChange={(e) => setNewMemberRole(e.target.value as any)}
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-slate-900 focus:outline-none focus:border-[#4F46E5] uppercase font-bold"
                >
                  <option value="member">Member</option>
                  <option value="analyst">Analyst</option>
                  <option value="admin">Admin</option>
                  <option value="viewer">Viewer</option>
                </select>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setShowAddMember(false)}
                  className="px-3.5 py-1.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 font-bold transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={addMemberMutation.isPending}
                  className="admin-btn-primary disabled:opacity-50"
                >
                  {addMemberMutation.isPending ? 'Adding...' : 'Add Member'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── 13. Member Confirmation Modal ────────────────────── */}
      <ConfirmDialog
        open={confirmDialog.open}
        title={confirmDialog.action === 'remove' ? 'Remove Organization Member' : 'Change Member Role'}
        message={
          confirmDialog.action === 'remove'
            ? `Are you sure you want to remove ${confirmDialog.member?.name || confirmDialog.member?.email || 'this member'} from ${org.name}?`
            : `Change role of ${confirmDialog.member?.name || confirmDialog.member?.email || 'this member'} to ${confirmDialog.newRole?.toUpperCase()}?`
        }
        confirmLabel={confirmDialog.action === 'remove' ? 'Remove Member' : 'Confirm Role'}
        danger={confirmDialog.action === 'remove'}
        onConfirm={handleExecuteMemberAction}
        onCancel={() => setConfirmDialog({ open: false })}
      />
    </div>
  );
}
