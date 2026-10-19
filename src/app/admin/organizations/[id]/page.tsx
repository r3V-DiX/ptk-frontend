// Path: src/app/admin/organizations/[id]/page.tsx
// Authoritative Pentoolkit V2 Organization Detail, Quota Governance, Lifecycle & Member Roster (FE-V2-PLATFORM-ADMIN-3)

'use client';

import React, { useState, Suspense } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import {
  ArrowLeft,
  Building2,
  Calendar,
  CreditCard,
  UserPlus,
  Trash2,
  Shield,
  RefreshCw,
  Sliders,
  Activity,
  Crosshair,
  Zap,
  AlertTriangle,
  Archive,
  RotateCcw,
  AlertOctagon,
  UserCheck,
  User,
  AlertCircle,
  UserX,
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
import { useOnboardingPlans } from '@/features/onboarding/plans';
import ActionConfirmModal from '@/components/ui/ActionConfirmModal';
import CountUp from '@/components/ui/CountUp';
import { useToast } from '@/contexts/toast-context';
import { formatOrgName } from '@/lib/utils/string';

function StatusIndicator({
  status,
}: {
  status: 'healthy' | 'warning' | 'critical' | 'offline' | 'unknown' | string;
}) {
  const s = status.toLowerCase();

  if (s === 'healthy' || s === 'active') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 shadow-2xs">
        <span className="size-2 rounded-full bg-emerald-500 shadow-sm shadow-emerald-500/50" />
        Active
      </span>
    );
  }

  if (s === 'warning' || s === 'degraded' || s === 'suspended') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-500/15 text-amber-400 border border-amber-500/30 shadow-2xs">
        <span className="size-2 rounded-full bg-amber-400 shadow-sm shadow-amber-400/50" />
        Suspended
      </span>
    );
  }

  if (s === 'critical' || s === 'failed') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-500/15 text-rose-400 border border-rose-500/30 shadow-2xs animate-pulse">
        <span className="size-2 rounded-full bg-rose-400 shadow-sm shadow-rose-400/50" />
        Critical
      </span>
    );
  }

  if (s === 'offline' || s === 'unavailable' || s === 'archived') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-[var(--bg-elevated)] text-[var(--text-muted)] border border-[var(--border-subtle)] shadow-2xs">
        <span className="size-2 rounded-full bg-[var(--text-muted)]" />
        Archived
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-[var(--bg-elevated)] text-[var(--text-muted)] border border-[var(--border-subtle)]">
      <span className="size-2 rounded-full bg-[var(--text-muted)]" />
      Unknown
    </span>
  );
}

function AdminOrgDetailPageContent({ params }: { params?: Promise<{ id: string }> | { id: string } }) {
  const routeParams = useParams<{ id?: string }>();
  const orgId = (routeParams?.id as string) || (params && 'id' in params ? (params as { id: string }).id : '') || '';
  const { success, error: showError } = useToast();

  const {
    data: org,
    isLoading,
    isPending,
    isFetching,
    error,
    refetch,
  } = usePlatformOrganization(orgId);

  const isPersonal = Boolean(org?.is_personal || org?.workspace_type === 'PERSONAL' || org?.slug?.startsWith('personal_'));
  const { plans: catalogPlans } = useOnboardingPlans(isPersonal ? 'individual' : 'business');

  const updateStatusMutation = useUpdateOrganizationStatus();
  const updatePlanMutation = useUpdateOrganizationPlan();
  const updateQuotasMutation = useUpdateOrganizationQuotas();
  const transferOwnershipMutation = useTransferOrganizationOwnership();
  const archiveOrgMutation = useArchiveOrganization();
  const restoreOrgMutation = useRestoreOrganization();
  const addMemberMutation = useAddOrganizationMember();
  const updateMemberRoleMutation = useUpdateOrganizationMemberRole();
  const removeMemberMutation = useRemoveOrganizationMember();

  const [showAddMember, setShowAddMember] = useState(false);
  const [newMemberEmail, setNewMemberEmail] = useState('');
  const [newMemberRole, setNewMemberRole] = useState<'admin' | 'analyst' | 'member' | 'viewer'>('member');

  const [showChangePlan, setShowChangePlan] = useState(false);
  const [selectedPlanId, setSelectedPlanId] = useState('');
  const [selectedPlanTier, setSelectedPlanTier] = useState('PRO');

  const [showEditQuotas, setShowEditQuotas] = useState(false);
  const [quotaForm, setQuotaForm] = useState({
    maxMembers: '',
    clearMembers: false,
    maxTargets: '',
    clearTargets: false,
    maxScansPerMonth: '',
    clearScansPerMonth: false,
    reason: '',
  });

  const [showTransferOwnership, setShowTransferOwnership] = useState(false);
  const [transferTargetUserId, setTransferTargetUserId] = useState('');
  const [transferReason, setTransferReason] = useState('');

  const [showArchiveModal, setShowArchiveModal] = useState(false);
  const [archiveReason, setArchiveReason] = useState('');

  const [showRestoreModal, setShowRestoreModal] = useState(false);
  const [restoreReason, setRestoreReason] = useState('');

  const [showStatusModal, setShowStatusModal] = useState(false);
  const [statusReason, setStatusReason] = useState('');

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
      } = { reason: quotaForm.reason.trim() || undefined };

      if (quotaForm.clearMembers) {
        payload.clear_max_members = true;
      } else if (quotaForm.maxMembers.trim()) {
        const val = parseInt(quotaForm.maxMembers.trim(), 10);
        if (!isNaN(val) && val >= 1) payload.max_members = val;
      }

      if (quotaForm.clearTargets) {
        payload.clear_max_targets = true;
      } else if (quotaForm.maxTargets.trim()) {
        const val = parseInt(quotaForm.maxTargets.trim(), 10);
        if (!isNaN(val) && val >= 1) payload.max_targets = val;
      }

      if (quotaForm.clearScansPerMonth) {
        payload.clear_max_scans_per_month = true;
      } else if (quotaForm.maxScansPerMonth.trim()) {
        const val = parseInt(quotaForm.maxScansPerMonth.trim(), 10);
        if (!isNaN(val) && val >= 1) payload.max_scans_per_month = val;
      }

      await updateQuotasMutation.mutateAsync({ orgId, payload });
      success('Resource quota overrides updated successfully');
      setShowEditQuotas(false);
      refetch();
    } catch (err: unknown) {
      const e = err as { response?: { data?: { message?: string } }; message?: string };
      showError('Failed to update quotas', e?.response?.data?.message || e?.message || 'Update failed');
    }
  };

  const handleTransferOwnership = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!transferTargetUserId) {
      showError('Please select a member to transfer ownership to.');
      return;
    }

    try {
      await transferOwnershipMutation.mutateAsync({
        orgId,
        payload: {
          new_owner_id: transferTargetUserId,
          reason: transferReason.trim() || undefined,
        },
      });
      success(`Ownership of "${org?.name}" successfully transferred.`);
      setShowTransferOwnership(false);
      setTransferTargetUserId('');
      setTransferReason('');
      refetch();
    } catch (err: unknown) {
      const e = err as { response?: { data?: { message?: string } }; message?: string };
      showError('Ownership transfer failed', e?.response?.data?.message || e?.message || 'Transfer failed');
    }
  };

  const handleArchiveOrg = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await archiveOrgMutation.mutateAsync({
        orgId,
        payload: { reason: archiveReason.trim() || undefined },
      });
      success(`Organization "${org?.name}" has been archived and decommissioned.`);
      setShowArchiveModal(false);
      setArchiveReason('');
      refetch();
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
        payload: { reason: restoreReason.trim() || undefined },
      });
      success(`Organization "${org?.name}" has been restored to active status.`);
      setShowRestoreModal(false);
      setRestoreReason('');
      refetch();
    } catch (err: unknown) {
      const e = err as { response?: { data?: { message?: string } }; message?: string };
      showError('Restore failed', e?.response?.data?.message || e?.message || 'Restore failed');
    }
  };

  const handleUpdateStatus = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!org) return;
    try {
      await updateStatusMutation.mutateAsync({
        orgId,
        payload: {
          is_active: !org.is_active,
          reason: statusReason.trim() || undefined,
        },
      });
      success(`Organization "${formatOrgName(org.name)}" status updated successfully.`);
      setShowStatusModal(false);
      setStatusReason('');
      refetch();
    } catch (err: unknown) {
      const e = err as { response?: { data?: { message?: string } }; message?: string };
      showError('Status update failed', e?.response?.data?.message || e?.message || 'Update failed');
    }
  };

  const handleAddMember = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await addMemberMutation.mutateAsync({
        orgId,
        payload: { email: newMemberEmail.trim().toLowerCase(), role: newMemberRole },
      });
      success(`Added ${newMemberEmail} to organization as ${newMemberRole.toUpperCase()}`);
      setNewMemberEmail('');
      setShowAddMember(false);
      refetch();
    } catch (err: unknown) {
      const e = err as { response?: { data?: { message?: string } }; message?: string };
      showError('Failed to add member', e?.response?.data?.message || e?.message || 'Addition failed');
    }
  };

  const handleOpenChangePlan = () => {
    if (!org) return;
    const currentTier = (org.plan || 'FREE').toUpperCase();
    const matchedByPlanId = org.plan_id ? catalogPlans.find((p) => p.id === org.plan_id) : undefined;
    const matchedByTier = catalogPlans.find((p) => (p.tier || '').toUpperCase() === currentTier);
    const chosenPlan = matchedByPlanId || matchedByTier || catalogPlans[0];
    const currentId = chosenPlan?.id || '';
    const resolvedTier = chosenPlan?.tier || currentTier;

    setSelectedPlanId(currentId);
    setSelectedPlanTier(resolvedTier);
    setShowChangePlan(true);
  };

  const handleChangePlan = async () => {
    try {
      const selectedPlanObj = catalogPlans.find((p) => p.id === selectedPlanId);
      await updatePlanMutation.mutateAsync({
        orgId,
        payload: {
          plan_id: selectedPlanId,
          plan: selectedPlanObj?.tier || selectedPlanTier,
          reason: 'Plan updated via Platform Admin Console',
        },
      });
      success(`Subscription plan updated to ${selectedPlanObj?.name || selectedPlanTier}`);
      setShowChangePlan(false);
      refetch();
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
      setConfirmDialog({ open: false });
      refetch();
    } catch (err: unknown) {
      const e = err as { response?: { data?: { message?: string } }; message?: string };
      showError('Action failed', e?.response?.data?.message || e?.message || 'Action failed');
    }
  };

  const getQuotaEvaluation = (used: number, limitItem?: QuotaLimitItem) => {
    if (!limitItem || limitItem.effective == null) {
      return {
        percent: 0,
        label: `${used} / Unlimited`,
        color: 'text-purple-400',
        badgeBg: 'bg-purple-500/10 text-purple-400 border border-purple-500/20 shadow-2xs',
        barColor: 'bg-purple-500',
        isOver: false,
        isAt: false,
      };
    }
    const effective = limitItem.effective;
    if (effective === 0) {
      return {
        percent: 100,
        label: `${used} / 0`,
        color: 'text-rose-400',
        badgeBg: 'bg-rose-500/15 text-rose-400 border border-rose-500/30 shadow-2xs',
        barColor: 'bg-rose-500',
        isOver: used > 0,
        isAt: used === 0,
      };
    }
    const percent = Math.min(Math.round((used / effective) * 100), 100);
    if (used > effective) {
      return {
        percent: 100,
        label: `${used} / ${effective} — Over limit`,
        color: 'text-rose-400',
        badgeBg: 'bg-rose-500/15 text-rose-400 border border-rose-500/30 shadow-2xs',
        barColor: 'bg-rose-500',
        isOver: true,
        isAt: false,
      };
    }
    if (used === effective) {
      return {
        percent: 100,
        label: `${used} / ${effective} — At capacity`,
        color: 'text-rose-400',
        badgeBg: 'bg-rose-500/15 text-rose-400 border border-rose-500/30 shadow-2xs',
        barColor: 'bg-rose-500',
        isOver: false,
        isAt: true,
      };
    }
    if (percent >= 80) {
      return {
        percent,
        label: `${used} / ${effective}`,
        color: 'text-amber-400',
        badgeBg: 'bg-amber-500/15 text-amber-400 border border-amber-500/30 shadow-2xs',
        barColor: 'bg-amber-500',
        isOver: false,
        isAt: false,
      };
    }
    return {
      percent,
      label: `${used} / ${effective}`,
      color: 'text-[var(--text-primary)]',
      badgeBg: 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border border-[var(--border-subtle)] shadow-2xs',
      barColor: 'bg-indigo-500',
      isOver: false,
      isAt: false,
    };
  };

  if (!orgId || isPending || isLoading) {
    return (
      <div className="p-16 w-full flex flex-col items-center justify-center min-h-[50vh] gap-3">
        <RefreshCw size={28} className="animate-spin text-indigo-500" />
        <span className="text-xs font-mono text-[var(--text-muted)]">Loading organization details…</span>
      </div>
    );
  }

  if (error || !org) {
    return (
      <div className="p-8 w-full space-y-4">
        <Link
          href="/admin/organizations"
          className="inline-flex items-center gap-2 text-xs sm:text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)] font-bold transition"
        >
          <ArrowLeft size={16} /> Back to Organizations Directory
        </Link>
        <div className="p-6 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-400 text-sm font-bold flex items-start gap-3 shadow-xs">
          <AlertTriangle size={20} className="shrink-0 mt-0.5 text-rose-400" />
          <div>
            <div className="text-sm font-bold">Failed to load organization details</div>
            <p className="text-xs text-[var(--text-muted)] mt-1 font-mono m-0">
              {(error as Error)?.message || `Organization '${orgId}' was not found or could not be loaded.`}
            </p>
          </div>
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
  const cleanOrgName = formatOrgName(org.name);
  const activeMembersForTransfer = (org.members || []).filter(
    (m) => m.status === 'ACTIVE' && m.user_id !== currentOwnerId
  );

  return (
    <div className="flex flex-col gap-8 w-full pb-20">
      <div className="flex items-center justify-between">
        <Link
          href="/admin/organizations"
          className="inline-flex items-center gap-2 text-xs sm:text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)] font-bold transition"
        >
          <ArrowLeft size={16} /> Back to Organizations Directory
        </Link>

        <button
          type="button"
          onClick={() => refetch()}
          disabled={isFetching}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-bold rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] transition-all text-[var(--text-primary)] shadow-2xs cursor-pointer disabled:opacity-50"
        >
          <RefreshCw size={13} className={isFetching ? 'animate-spin text-indigo-500' : 'text-[var(--text-muted)]'} />
          <span>Refresh Details</span>
        </button>
      </div>

      <div className="w-full rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-6 sm:p-7 shadow-xs flex flex-col gap-6">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5 border-b border-[var(--border-subtle)] pb-6">
          <div className="flex items-start sm:items-center gap-4">
            <div
              className={`size-14 sm:size-16 rounded-2xl flex items-center justify-center font-black text-2xl text-white shadow-md shrink-0 ${
                isPersonal
                  ? 'bg-gradient-to-br from-blue-500 to-cyan-600 shadow-blue-500/25'
                  : 'bg-gradient-to-br from-indigo-500 to-violet-600 shadow-indigo-500/25'
              }`}
            >
              {(cleanOrgName?.[0] || 'O').toUpperCase()}
            </div>
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-2xl sm:text-[28px] font-black tracking-tight text-[var(--text-primary)] m-0">
                  {cleanOrgName}
                </h1>
                {isPersonal ? (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold bg-blue-500/10 text-blue-400 border border-blue-500/20 shadow-2xs">
                    <User size={13} className="text-blue-400 shrink-0" />
                    Personal Workspace
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 shadow-2xs">
                    <Building2 size={13} className="text-indigo-400 shrink-0" />
                    Organization
                  </span>
                )}
                <StatusIndicator status={org.is_archived || org.status === 'ARCHIVED' ? 'archived' : org.is_active ? 'healthy' : 'warning'} />
                {hasAnyCustomOverride && (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-mono font-bold bg-amber-500/10 text-amber-400 border border-amber-500/20 shadow-2xs">
                    <Sliders size={11} className="text-amber-400" />
                    Custom Limits Active
                  </span>
                )}
              </div>

              <p className="text-xs sm:text-[13px] text-[var(--text-muted)] font-mono m-0 flex flex-wrap items-center gap-x-2.5 pt-0.5">
                <span>Slug: <strong className="text-[var(--text-primary)] font-semibold">{org.slug}</strong></span>
                <span>·</span>
                <span>ID: <strong className="text-[var(--text-primary)] font-semibold">{org.id}</strong></span>
                {org.archived_at && (
                  <>
                    <span>·</span>
                    <span className="text-rose-400 font-bold">Archived: {new Date(org.archived_at).toLocaleDateString()}</span>
                  </>
                )}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 self-start lg:self-auto shrink-0">
            <button
              type="button"
              onClick={handleOpenEditQuotas}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-bold rounded-xl bg-gradient-to-r from-indigo-500 to-violet-600 text-white shadow-xs hover:from-indigo-600 hover:to-violet-700 transition cursor-pointer"
            >
              <Sliders size={14} strokeWidth={2.2} />
              <span>Manage Limits</span>
            </button>
            <button
              type="button"
              onClick={handleOpenChangePlan}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-bold rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-primary)] transition shadow-2xs cursor-pointer"
            >
              <CreditCard size={14} />
              <span>Change Plan ({org.plan_name || org.plan})</span>
            </button>
          </div>
        </div>

        {isPersonal && (
          <div className="p-4 rounded-xl bg-blue-500/10 border border-blue-500/20 text-blue-300 text-xs flex items-start sm:items-center gap-3">
            <div className="size-8 rounded-lg bg-blue-500/20 text-blue-400 flex items-center justify-center shrink-0">
              <User size={16} />
            </div>
            <div>
              <div className="font-bold text-sm text-[var(--text-primary)]">Personal Workspace Context</div>
              <p className="mt-0.5 text-xs text-[var(--text-secondary)] m-0 leading-relaxed">
                This is an individual account&apos;s personal default workspace. Single-user tenancy is default for personal accounts. Multi-user teams create dedicated Team/Company Organizations.
              </p>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
          <div className="p-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/50 space-y-1.5">
            <div className="text-[var(--text-muted)] flex items-center gap-1.5 font-bold uppercase text-[10px] tracking-wider">
              <CreditCard size={13} className="text-indigo-400" /> Subscription Plan
            </div>
            <div className="text-[var(--text-primary)] font-black text-lg flex items-center gap-2 pt-0.5">
              <span>{org.plan_name || org.plan}</span>
              {hasAnyCustomOverride && <span className="text-xs font-bold text-amber-400 font-mono">(Custom)</span>}
            </div>
          </div>

          <div className="p-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/50 space-y-1.5">
            <div className="text-[var(--text-muted)] flex items-center gap-1.5 font-bold uppercase text-[10px] tracking-wider">
              <Building2 size={13} className="text-indigo-400" /> {isPersonal ? 'Workspace Scope' : 'Active Members'}
            </div>
            <div className="text-[var(--text-primary)] font-mono font-black text-lg pt-0.5">
              {isPersonal ? `${membersUsed} member (Personal)` : `${membersUsed} members`}
            </div>
          </div>

          <div className="p-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/50 space-y-1.5 flex flex-col justify-between">
            <div className="space-y-1">
              <div className="text-[var(--text-muted)] flex items-center justify-between font-bold uppercase text-[10px] tracking-wider">
                <span className="flex items-center gap-1.5">
                  <Shield size={13} className="text-indigo-400" /> {isPersonal ? 'Account Owner' : 'Organization Owner'}
                </span>
              </div>
              <div className="text-[var(--text-primary)] font-bold truncate text-sm">
                {org.owner?.full_name || 'Unknown Owner'}
              </div>
              {org.owner?.email && (
                <div className="text-xs text-[var(--text-muted)] truncate font-mono font-semibold">{org.owner.email}</div>
              )}
            </div>
            {!org.is_archived && (
              <button
                type="button"
                onClick={() => {
                  setTransferTargetUserId('');
                  setTransferReason('');
                  setShowTransferOwnership(true);
                }}
                className="mt-1 px-2.5 py-1 text-xs font-bold rounded-lg border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition cursor-pointer self-start flex items-center gap-1.5 shadow-2xs"
              >
                <UserCheck size={12} /> Transfer Ownership
              </button>
            )}
          </div>

          <div className="p-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/50 space-y-1.5">
            <div className="text-[var(--text-muted)] flex items-center gap-1.5 font-bold uppercase text-[10px] tracking-wider">
              <Calendar size={13} className="text-indigo-400" /> Registered Date
            </div>
            <div className="text-[var(--text-primary)] font-mono text-base font-bold pt-0.5">
              {org.created_at ? new Date(org.created_at).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' }) : '—'}
            </div>
          </div>
        </div>
      </div>

      <section aria-labelledby="usage-capacity-title" className="space-y-4">
        <div className="flex items-center justify-between px-0.5">
          <h2 id="usage-capacity-title" className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] m-0 flex items-center gap-2">
            <span className="size-2 rounded-full bg-indigo-500" />
            Usage &amp; Capacity Telemetry
          </h2>
          <span className="text-[11px] font-mono text-[var(--text-muted)] hidden sm:inline">Effective Resource Boundaries</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
          <div className={`p-5 sm:p-6 rounded-2xl border bg-[var(--bg-card)] shadow-xs flex flex-col justify-between space-y-4 hover:border-indigo-500/40 transition-all ${
            memberEval.isOver ? 'border-rose-500/50 ring-1 ring-rose-500/20' : 'border-[var(--border-default)]'
          }`}>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="size-9 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-md shadow-indigo-500/25 flex items-center justify-center">
                  <Building2 size={18} strokeWidth={2.2} />
                </div>
                <div>
                  <span className="text-sm font-bold text-[var(--text-primary)] block">Member Seats</span>
                  <span className="text-[11px] text-[var(--text-muted)]">Roster capacity</span>
                </div>
              </div>
              <span className={`px-2.5 py-1 rounded-md text-xs font-mono font-bold uppercase ${memberEval.badgeBg}`}>
                {memberEval.isOver ? 'Over Limit' : memberEval.isAt ? 'At Limit' : limits?.members?.effective == null ? 'Unlimited' : `${memberEval.percent}%`}
              </span>
            </div>

            <div>
              <div className="flex items-baseline justify-between mb-2">
                <div className="text-3xl sm:text-[34px] font-black tracking-tight text-[var(--text-primary)] tabular-nums font-mono">
                  <CountUp target={membersUsed} />
                </div>
                <span className="text-xs font-mono text-[var(--text-muted)]">
                  Cap: <strong className="text-[var(--text-secondary)]">{limits?.members?.effective ?? '∞'}</strong>
                </span>
              </div>
              <div className="h-2 w-full rounded-full bg-[var(--bg-elevated)] overflow-hidden border border-[var(--border-subtle)]">
                <div
                  className={`h-full transition-all duration-300 ${
                    memberEval.isOver ? 'bg-rose-500' : 'bg-gradient-to-r from-indigo-500 to-violet-500 shadow-sm shadow-indigo-500/50'
                  }`}
                  style={{ width: `${Math.min(100, Math.max(3, memberEval.percent))}%` }}
                />
              </div>
            </div>

            <div className="flex items-center justify-between text-xs font-mono text-[var(--text-muted)] pt-3 border-t border-[var(--border-subtle)]">
              <span>Plan: {limits?.members?.plan ?? '∞'}</span>
              {limits?.members?.override != null ? (
                <span className="text-amber-400 font-bold">Override: {limits.members.override}</span>
              ) : (
                <span className="text-emerald-500 font-bold">● Standard</span>
              )}
            </div>
          </div>

          <div className={`p-5 sm:p-6 rounded-2xl border bg-[var(--bg-card)] shadow-xs flex flex-col justify-between space-y-4 hover:border-blue-500/40 transition-all ${
            targetEval.isOver ? 'border-rose-500/50 ring-1 ring-rose-500/20' : 'border-[var(--border-default)]'
          }`}>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="size-9 rounded-xl bg-gradient-to-br from-blue-500 to-cyan-600 text-white shadow-md shadow-blue-500/25 flex items-center justify-center">
                  <Crosshair size={18} strokeWidth={2.2} />
                </div>
                <div>
                  <span className="text-sm font-bold text-[var(--text-primary)] block">Target Assets</span>
                  <span className="text-[11px] text-[var(--text-muted)]">Scope items</span>
                </div>
              </div>
              <span className={`px-2.5 py-1 rounded-md text-xs font-mono font-bold uppercase ${targetEval.badgeBg}`}>
                {targetEval.isOver ? 'Over Limit' : targetEval.isAt ? 'At Limit' : limits?.targets?.effective == null ? 'Unlimited' : `${targetEval.percent}%`}
              </span>
            </div>

            <div>
              <div className="flex items-baseline justify-between mb-2">
                <div className="text-3xl sm:text-[34px] font-black tracking-tight text-[var(--text-primary)] tabular-nums font-mono">
                  <CountUp target={targetsUsed} />
                </div>
                <span className="text-xs font-mono text-[var(--text-muted)]">
                  Cap: <strong className="text-[var(--text-secondary)]">{limits?.targets?.effective ?? '∞'}</strong>
                </span>
              </div>
              <div className="h-2 w-full rounded-full bg-[var(--bg-elevated)] overflow-hidden border border-[var(--border-subtle)]">
                <div
                  className={`h-full transition-all duration-300 ${
                    targetEval.isOver ? 'bg-rose-500' : 'bg-gradient-to-r from-blue-500 to-cyan-400 shadow-sm shadow-blue-500/50'
                  }`}
                  style={{ width: `${Math.min(100, Math.max(3, targetEval.percent))}%` }}
                />
              </div>
            </div>

            <div className="flex items-center justify-between text-xs font-mono text-[var(--text-muted)] pt-3 border-t border-[var(--border-subtle)]">
              <span>Plan: {limits?.targets?.plan ?? '∞'}</span>
              {limits?.targets?.override != null ? (
                <span className="text-amber-400 font-bold">Override: {limits.targets.override}</span>
              ) : (
                <span className="text-emerald-500 font-bold">● Standard</span>
              )}
            </div>
          </div>

          <div className={`p-5 sm:p-6 rounded-2xl border bg-[var(--bg-card)] shadow-xs flex flex-col justify-between space-y-4 hover:border-amber-500/40 transition-all ${
            scanMonthEval.isOver ? 'border-rose-500/50 ring-1 ring-rose-500/20' : 'border-[var(--border-default)]'
          }`}>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="size-9 rounded-xl bg-gradient-to-br from-amber-500 to-orange-600 text-white shadow-md shadow-amber-500/25 flex items-center justify-center">
                  <Zap size={18} strokeWidth={2.2} />
                </div>
                <div>
                  <span className="text-sm font-bold text-[var(--text-primary)] block">Monthly Scans</span>
                  <span className="text-[11px] text-[var(--text-muted)]">Execution volume</span>
                </div>
              </div>
              <span className={`px-2.5 py-1 rounded-md text-xs font-mono font-bold uppercase ${scanMonthEval.badgeBg}`}>
                {scanMonthEval.isOver ? 'Over Limit' : scanMonthEval.isAt ? 'At Limit' : limits?.scans_per_month?.effective == null ? 'Unlimited' : `${scanMonthEval.percent}%`}
              </span>
            </div>

            <div>
              <div className="flex items-baseline justify-between mb-2">
                <div className="text-3xl sm:text-[34px] font-black tracking-tight text-[var(--text-primary)] tabular-nums font-mono">
                  <CountUp target={scansMonthUsed} />
                </div>
                <span className="text-xs font-mono text-[var(--text-muted)]">
                  Cap: <strong className="text-[var(--text-secondary)]">{limits?.scans_per_month?.effective ?? '∞'}</strong>
                </span>
              </div>
              <div className="h-2 w-full rounded-full bg-[var(--bg-elevated)] overflow-hidden border border-[var(--border-subtle)]">
                <div
                  className={`h-full transition-all duration-300 ${
                    scanMonthEval.isOver ? 'bg-rose-500' : 'bg-gradient-to-r from-amber-500 to-orange-500 shadow-sm shadow-amber-500/50'
                  }`}
                  style={{ width: `${Math.min(100, Math.max(3, scanMonthEval.percent))}%` }}
                />
              </div>
            </div>

            <div className="flex items-center justify-between text-xs font-mono text-[var(--text-muted)] pt-3 border-t border-[var(--border-subtle)]">
              <span>Plan: {limits?.scans_per_month?.plan ?? '∞'}</span>
              {limits?.scans_per_month?.override != null ? (
                <span className="text-amber-400 font-bold">Override: {limits.scans_per_month.override}</span>
              ) : (
                <span className="text-emerald-500 font-bold">● Standard</span>
              )}
            </div>
          </div>

          <div className="p-5 sm:p-6 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col justify-between space-y-4 hover:border-emerald-500/40 transition-all">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="size-9 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-md shadow-emerald-500/25 flex items-center justify-center">
                  <Activity size={18} strokeWidth={2.2} />
                </div>
                <div>
                  <span className="text-sm font-bold text-[var(--text-primary)] block">Fleet Telemetry</span>
                  <span className="text-[11px] text-[var(--text-muted)]">Scan operations</span>
                </div>
              </div>
              <span className="text-xs font-mono font-bold px-2.5 py-1 rounded-md bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                Observability
              </span>
            </div>

            <div className="space-y-2 pt-1 font-mono">
              <div className="flex items-center justify-between text-xs">
                <span className="text-[var(--text-muted)]">Scheduled:</span>
                <span className="font-bold text-[var(--text-primary)]">{scheduledScansUsed} active</span>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="text-[var(--text-muted)]">Findings Recorded:</span>
                <span className="font-black text-rose-400">{findingsUsed}</span>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="text-[var(--text-muted)]">Lifetime Scans:</span>
                <span className="font-bold text-[var(--text-primary)]">{scansTotal}</span>
              </div>
            </div>

            <div className="flex items-center justify-between text-xs font-mono text-[var(--text-muted)] pt-3 border-t border-[var(--border-subtle)]">
              <span>Security Engine</span>
              <span className="text-emerald-500 font-bold">● Operational</span>
            </div>
          </div>
        </div>
      </section>

      <section aria-labelledby="quota-overrides-title" className="space-y-4">
        <div className="flex items-center justify-between px-0.5">
          <h2 id="quota-overrides-title" className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] m-0 flex items-center gap-2">
            <span className="size-2 rounded-full bg-blue-500" />
            Resource Quota Allocation &amp; Overrides
          </h2>
          <button
            type="button"
            onClick={handleOpenEditQuotas}
            className="text-xs text-indigo-400 hover:text-indigo-300 font-bold cursor-pointer transition"
          >
            Edit Overrides
          </button>
        </div>

        <div className="w-full rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 text-[10px] sm:text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                  <th className="py-3.5 px-5 font-bold">Quota Resource</th>
                  <th className="py-3.5 px-4 font-bold">Current Consumed</th>
                  <th className="py-3.5 px-4 font-bold">Plan Tier Default</th>
                  <th className="py-3.5 px-4 font-bold">Custom Org Override</th>
                  <th className="py-3.5 px-4 font-bold">Effective Limit</th>
                  <th className="py-3.5 px-5 font-bold text-right">Quota Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)] text-xs">
                <tr className="hover:bg-[var(--bg-elevated)]/40 transition">
                  <td className="py-3.5 px-5 font-bold text-[var(--text-primary)] flex items-center gap-2">
                    <Building2 size={16} className="text-indigo-400" /> Member Seats
                  </td>
                  <td className="py-3.5 px-4 font-mono font-bold text-[var(--text-primary)]">{membersUsed}</td>
                  <td className="py-3.5 px-4 font-mono text-[var(--text-muted)]">{limits?.members?.plan ?? 'Unlimited (∞)'}</td>
                  <td className="py-3.5 px-4 font-mono">
                    {limits?.members?.override != null ? (
                      <span className="text-amber-400 font-bold">{limits.members.override}</span>
                    ) : (
                      <span className="text-[var(--text-muted)] font-medium">None (Plan Default)</span>
                    )}
                  </td>
                  <td className="py-3.5 px-4 font-mono font-black text-[var(--text-primary)]">
                    {limits?.members?.effective ?? 'Unlimited (∞)'}
                  </td>
                  <td className="py-3.5 px-5 text-right">
                    <span className={`px-2.5 py-1 rounded-md text-xs font-mono font-bold uppercase ${memberEval.badgeBg}`}>
                      {memberEval.isOver ? 'Over Limit' : memberEval.isAt ? 'At Capacity' : limits?.members?.effective == null ? 'Unlimited' : `${memberEval.percent}%`}
                    </span>
                  </td>
                </tr>
                <tr className="hover:bg-[var(--bg-elevated)]/40 transition">
                  <td className="py-3.5 px-5 font-bold text-[var(--text-primary)] flex items-center gap-2">
                    <Crosshair size={16} className="text-blue-400" /> Target Assets
                  </td>
                  <td className="py-3.5 px-4 font-mono font-bold text-[var(--text-primary)]">{targetsUsed}</td>
                  <td className="py-3.5 px-4 font-mono text-[var(--text-muted)]">{limits?.targets?.plan ?? 'Unlimited (∞)'}</td>
                  <td className="py-3.5 px-4 font-mono">
                    {limits?.targets?.override != null ? (
                      <span className="text-amber-400 font-bold">{limits.targets.override}</span>
                    ) : (
                      <span className="text-[var(--text-muted)] font-medium">None (Plan Default)</span>
                    )}
                  </td>
                  <td className="py-3.5 px-4 font-mono font-black text-[var(--text-primary)]">
                    {limits?.targets?.effective ?? 'Unlimited (∞)'}
                  </td>
                  <td className="py-3.5 px-5 text-right">
                    <span className={`px-2.5 py-1 rounded-md text-xs font-mono font-bold uppercase ${targetEval.badgeBg}`}>
                      {targetEval.isOver ? 'Over Limit' : targetEval.isAt ? 'At Capacity' : limits?.targets?.effective == null ? 'Unlimited' : `${targetEval.percent}%`}
                    </span>
                  </td>
                </tr>
                <tr className="hover:bg-[var(--bg-elevated)]/40 transition">
                  <td className="py-3.5 px-5 font-bold text-[var(--text-primary)] flex items-center gap-2">
                    <Zap size={16} className="text-amber-400" /> Scans per Month
                  </td>
                  <td className="py-3.5 px-4 font-mono font-bold text-[var(--text-primary)]">{scansMonthUsed}</td>
                  <td className="py-3.5 px-4 font-mono text-[var(--text-muted)]">{limits?.scans_per_month?.plan ?? 'Unlimited (∞)'}</td>
                  <td className="py-3.5 px-4 font-mono">
                    {limits?.scans_per_month?.override != null ? (
                      <span className="text-amber-400 font-bold">{limits.scans_per_month.override}</span>
                    ) : (
                      <span className="text-[var(--text-muted)] font-medium">None (Plan Default)</span>
                    )}
                  </td>
                  <td className="py-3.5 px-4 font-mono font-black text-[var(--text-primary)]">
                    {limits?.scans_per_month?.effective ?? 'Unlimited (∞)'}
                  </td>
                  <td className="py-3.5 px-5 text-right">
                    <span className={`px-2.5 py-1 rounded-md text-xs font-mono font-bold uppercase ${scanMonthEval.badgeBg}`}>
                      {scanMonthEval.isOver ? 'Over Limit' : scanMonthEval.isAt ? 'At Capacity' : limits?.scans_per_month?.effective == null ? 'Unlimited' : `${scanMonthEval.percent}%`}
                    </span>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <section aria-labelledby="member-roster-title" className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-0.5">
          <div>
            <h2 id="member-roster-title" className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] m-0 flex items-center gap-2">
              <span className="size-2 rounded-full bg-emerald-500" />
              Organization Members ({org.members?.length || 0})
            </h2>
            <p className="text-xs text-[var(--text-muted)] mt-0.5 m-0 font-medium">
              Tenant membership roster and granular role assignments.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowAddMember(true)}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-bold rounded-xl bg-gradient-to-r from-indigo-500 to-violet-600 text-white shadow-xs hover:from-indigo-600 hover:to-violet-700 transition cursor-pointer self-start sm:self-auto"
          >
            <UserPlus size={14} />
            <span>Add Member</span>
          </button>
        </div>

        <div className="w-full rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 text-[10px] sm:text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                  <th className="py-3.5 px-5 font-bold">User / Identity</th>
                  <th className="py-3.5 px-4 font-bold">Tenant Role</th>
                  <th className="py-3.5 px-4 font-bold">Status</th>
                  <th className="py-3.5 px-4 font-bold">Joined Date</th>
                  <th className="py-3.5 px-5 font-bold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)] text-xs">
                {org.members && org.members.length > 0 ? (
                  org.members.map((mem) => (
                    <tr key={mem.membership_id || mem.user_id} className="hover:bg-[var(--bg-elevated)]/40 transition">
                      <td className="py-3.5 px-5">
                        <div className="font-bold text-sm text-[var(--text-primary)]">
                          {(() => {
                            const isUUID = (val?: string | null) =>
                              Boolean(val && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(val));

                            if (mem.name && !isUUID(mem.name)) return mem.name;
                            if (mem.role === 'owner' && org.owner?.full_name && !isUUID(org.owner.full_name)) {
                              return org.owner.full_name;
                            }
                            if (mem.email) return mem.email.split('@')[0];
                            if (cleanOrgName && cleanOrgName.includes("'s Workspace")) {
                              return cleanOrgName.replace("'s Workspace", "").trim();
                            }
                            return 'Workspace Member';
                          })()}
                        </div>
                        {(mem.email || (mem.role === 'owner' && org.owner?.email)) && (
                          <div className="text-xs text-[var(--text-muted)] font-mono mt-0.5">
                            {mem.email || org.owner?.email}
                          </div>
                        )}
                      </td>
                      <td className="py-3.5 px-4">
                        {mem.role === 'owner' ? (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-mono font-bold uppercase bg-purple-500/10 text-purple-400 border border-purple-500/20 shadow-2xs">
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
                            className="px-3 py-1.5 bg-[var(--bg-elevated)] border border-[var(--border-default)] rounded-xl text-xs font-bold text-[var(--text-primary)] focus:outline-none focus:border-indigo-500 uppercase font-mono cursor-pointer shadow-2xs"
                          >
                            <option value="admin">Admin</option>
                            <option value="analyst">Analyst</option>
                            <option value="member">Member</option>
                            <option value="viewer">Viewer</option>
                          </select>
                        )}
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="uppercase text-xs font-bold font-mono text-[var(--text-secondary)]">
                          {mem.status}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-[var(--text-muted)] text-xs font-mono whitespace-nowrap">
                        {mem.joined_at ? new Date(mem.joined_at).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' }) : '—'}
                      </td>
                      <td className="py-3.5 px-5 text-right">
                        {mem.role !== 'owner' && (
                          <button
                            type="button"
                            onClick={() => setConfirmDialog({ open: true, member: mem, action: 'remove' })}
                            className="p-2 rounded-xl text-rose-400 hover:bg-rose-500/10 transition cursor-pointer"
                            title="Remove from organization"
                          >
                            <Trash2 size={15} />
                          </button>
                        )}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={5} className="py-16 text-center text-[var(--text-muted)]">
                      <Building2 size={34} className="mx-auto mb-3 text-[var(--text-muted)]/50" />
                      <p className="font-bold text-base text-[var(--text-primary)] m-0">No members in this roster</p>
                      <p className="text-xs text-[var(--text-muted)] mt-1">Add members to this organization to assign roles and manage access.</p>
                      <button
                        type="button"
                        onClick={() => setShowAddMember(true)}
                        className="mt-4 inline-flex items-center gap-2 px-3.5 py-2 text-xs font-bold rounded-xl bg-gradient-to-r from-indigo-500 to-violet-600 text-white shadow-xs hover:from-indigo-600 hover:to-violet-700 transition cursor-pointer"
                      >
                        <UserPlus size={13} />
                        <span>Add First Member</span>
                      </button>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <div className="p-6 rounded-2xl border border-rose-500/30 bg-rose-500/10 shadow-xs space-y-4">
        <div className="flex items-center justify-between border-b border-rose-500/20 pb-3">
          <div className="flex items-center gap-2.5">
            <AlertOctagon size={20} className="text-rose-400" />
            <h2 className="text-sm font-extrabold uppercase tracking-wider text-rose-400 m-0">
              Danger Zone &amp; Tenant Lifecycle Governance
            </h2>
          </div>
          <span className="text-xs text-[var(--text-muted)] font-medium">Authoritative tenant lifecycle controls</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
          <div className="p-5 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] flex flex-col justify-between space-y-3.5 shadow-2xs">
            <div>
              <h4 className="text-sm font-bold text-[var(--text-primary)] m-0">
                {org.is_active ? 'Suspend Organization' : 'Reactivate Organization'}
              </h4>
              <p className="text-xs text-[var(--text-secondary)] mt-1.5 m-0 leading-relaxed">
                {org.is_active
                  ? 'Temporarily blocks tenant operations without decommissioning the workspace. Cancels active/queued scans and rejects API key access.'
                  : 'Restores tenant workspace access, enables normal operations, and allows valid API keys.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setStatusReason('');
                setShowStatusModal(true);
              }}
              className={`px-4 py-2.5 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer self-start shadow-xs ${
                org.is_active
                  ? 'border border-rose-500/30 bg-rose-500/10 hover:bg-rose-500/20 text-rose-400'
                  : 'border border-emerald-500/30 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400'
              }`}
            >
              {org.is_active ? 'Suspend Organization' : 'Reactivate Organization'}
            </button>
          </div>
          <div className="p-5 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] flex flex-col justify-between space-y-3.5 shadow-2xs">
            <div>
              <h4 className="text-sm font-bold text-[var(--text-primary)] m-0">
                {org.is_archived ? 'Restore Archived Organization' : 'Archive Organization'}
              </h4>
              <p className="text-xs text-[var(--text-secondary)] mt-1.5 m-0 leading-relaxed">
                {org.is_archived
                  ? 'Restores the decommissioned workspace back to active tenant status.'
                  : 'Decommissions the workspace while retaining customer data for recovery and compliance. Disables active schedulers and blocks API keys.'}
              </p>
            </div>
            {org.is_archived ? (
              <button
                type="button"
                onClick={() => {
                  setRestoreReason('');
                  setShowRestoreModal(true);
                }}
                className="px-4 py-2.5 rounded-xl text-xs font-bold bg-gradient-to-r from-indigo-500 to-violet-600 text-white transition flex items-center justify-center gap-1.5 cursor-pointer self-start shadow-xs hover:from-indigo-600 hover:to-violet-700"
              >
                <RotateCcw size={14} /> Restore Organization
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setArchiveReason('');
                  setShowArchiveModal(true);
                }}
                className="px-4 py-2.5 rounded-xl text-xs font-bold border border-rose-500/30 bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 transition flex items-center justify-center gap-1.5 cursor-pointer self-start shadow-xs"
              >
                <Archive size={14} /> Archive Organization
              </button>
            )}
          </div>
        </div>
      </div>

      {showTransferOwnership && (
        <div className="fixed inset-0 z-[1200] flex items-center justify-center bg-black/75 backdrop-blur-md p-4">
          <div className="bg-[var(--bg-card)] border border-[var(--border-default)] rounded-2xl max-w-lg w-full p-6 space-y-5 shadow-2xl text-[var(--text-primary)]">
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-4">
              <div>
                <h3 className="text-base font-black tracking-tight text-[var(--text-primary)] m-0 flex items-center gap-2">
                  <UserCheck size={16} className="text-indigo-400" />
                  Transfer Organization Ownership
                </h3>
                <p className="text-xs text-[var(--text-muted)] mt-1 m-0">
                  Atomically reassign tenant ownership for <strong className="text-[var(--text-primary)]">{cleanOrgName}</strong>.
                </p>
              </div>
            </div>

            <form onSubmit={handleTransferOwnership} className="space-y-4 text-xs">
              <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 flex items-start gap-2.5">
                <AlertTriangle size={16} className="shrink-0 mt-0.5 text-amber-400" />
                <div>
                  <div className="font-bold">Important Ownership Invariant</div>
                  <div className="text-[11px] text-amber-200 mt-0.5">
                    Tenant ownership will be transferred immediately. Current owner ({org.owner?.full_name || org.owner_id}) will be demoted to Administrator.
                  </div>
                </div>
              </div>
              <div>
                <label className="block text-[var(--text-secondary)] font-bold mb-1">Select New Owner (Active Members)</label>
                <select
                  required
                  value={transferTargetUserId}
                  onChange={(e) => setTransferTargetUserId(e.target.value)}
                  className="w-full px-3 py-2 bg-[var(--bg-elevated)] border border-[var(--border-default)] rounded-xl text-[var(--text-primary)] focus:outline-none focus:border-indigo-500 font-semibold"
                >
                  <option value="">-- Choose active member --</option>
                  {activeMembersForTransfer.map((m) => (
                    <option key={m.user_id} value={m.user_id}>
                      {m.name || m.email} ({m.email || m.user_id}) — {m.role.toUpperCase()}
                    </option>
                  ))}
                </select>
                {activeMembersForTransfer.length === 0 && (
                  <p className="text-[11px] text-rose-400 mt-1 font-semibold">
                    No other active members found in this organization. Add an active member first before transferring ownership.
                  </p>
                )}
              </div>
              <div>
                <label className="block text-[var(--text-secondary)] font-bold mb-1">Administrative Reason (Required for Audit Log)</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Executive handoff approved by customer"
                  value={transferReason}
                  onChange={(e) => setTransferReason(e.target.value)}
                  className="w-full px-3 py-2 bg-[var(--bg-elevated)] border border-[var(--border-default)] rounded-xl text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-indigo-500 font-medium"
                />
              </div>
              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-[var(--border-subtle)]">
                <button
                  type="button"
                  onClick={() => setShowTransferOwnership(false)}
                  className="px-4 py-2 rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-secondary)] font-bold transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={transferOwnershipMutation.isPending || !transferTargetUserId}
                  className="px-4 py-2 rounded-xl bg-gradient-to-r from-indigo-500 to-violet-600 text-white font-bold transition shadow-xs hover:from-indigo-600 hover:to-violet-700 cursor-pointer disabled:opacity-50"
                >
                  {transferOwnershipMutation.isPending ? 'Transferring...' : 'Confirm Ownership Transfer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showArchiveModal && (
        <div className="fixed inset-0 z-[1200] flex items-center justify-center bg-black/75 backdrop-blur-md p-4">
          <div className="bg-[var(--bg-card)] border border-[var(--border-default)] rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl text-[var(--text-primary)]">
            <div className="flex items-center gap-2 text-rose-400">
              <Archive size={18} />
              <h3 className="text-base font-black tracking-tight m-0 text-[var(--text-primary)]">Archive Organization</h3>
            </div>
            <p className="text-xs text-[var(--text-secondary)]">
              Archiving decommissions this workspace and blocks normal tenant operations while retaining organization data.
            </p>
            <form onSubmit={handleArchiveOrg} className="space-y-4 text-xs">
              <div>
                <label className="block text-[var(--text-secondary)] font-bold mb-1">Administrative Reason (Required)</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Account decommissioning request"
                  value={archiveReason}
                  onChange={(e) => setArchiveReason(e.target.value)}
                  className="w-full px-3 py-2 bg-[var(--bg-elevated)] border border-[var(--border-default)] rounded-xl text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-rose-500 font-medium"
                />
              </div>
              <div className="flex items-center justify-end gap-2 pt-2 border-t border-[var(--border-subtle)]">
                <button
                  type="button"
                  onClick={() => setShowArchiveModal(false)}
                  className="px-3 py-1.5 rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-secondary)] font-bold transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={archiveOrgMutation.isPending}
                  className="px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold transition shadow-sm cursor-pointer disabled:opacity-50"
                >
                  {archiveOrgMutation.isPending ? 'Archiving...' : 'Confirm Archive'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showRestoreModal && (
        <div className="fixed inset-0 z-[1200] flex items-center justify-center bg-black/75 backdrop-blur-md p-4">
          <div className="bg-[var(--bg-card)] border border-[var(--border-default)] rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl text-[var(--text-primary)]">
            <div className="flex items-center gap-2 text-indigo-400">
              <RotateCcw size={18} />
              <h3 className="text-base font-black tracking-tight text-[var(--text-primary)] m-0">Restore Organization</h3>
            </div>
            <p className="text-xs text-[var(--text-secondary)]">
              Restoring reactivates this workspace for normal tenant operations. Previously disabled scheduled scans will remain disabled until manually re-enabled.
            </p>
            <form onSubmit={handleRestoreOrg} className="space-y-4 text-xs">
              <div>
                <label className="block text-[var(--text-secondary)] font-bold mb-1">Administrative Reason</label>
                <input
                  type="text"
                  placeholder="e.g. Account restored upon renewal"
                  value={restoreReason}
                  onChange={(e) => setRestoreReason(e.target.value)}
                  className="w-full px-3 py-2 bg-[var(--bg-elevated)] border border-[var(--border-default)] rounded-xl text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-indigo-500 font-medium"
                />
              </div>
              <div className="flex items-center justify-end gap-2 pt-2 border-t border-[var(--border-subtle)]">
                <button
                  type="button"
                  onClick={() => setShowRestoreModal(false)}
                  className="px-3 py-1.5 rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-secondary)] font-bold transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={restoreOrgMutation.isPending}
                  className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-indigo-500 to-violet-600 text-white font-bold transition shadow-xs hover:from-indigo-600 hover:to-violet-700 cursor-pointer disabled:opacity-50"
                >
                  {restoreOrgMutation.isPending ? 'Restoring...' : 'Confirm Restore'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showStatusModal && (
        <div className="fixed inset-0 z-[1200] flex items-center justify-center bg-black/75 backdrop-blur-md p-4">
          <div className="bg-[var(--bg-card)] border border-[var(--border-default)] rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl text-[var(--text-primary)]">
            <h3 className="text-base font-black tracking-tight text-[var(--text-primary)] m-0">
              {org.is_active ? 'Suspend Organization' : 'Reactivate Organization'}
            </h3>
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              {org.is_active
                ? 'Suspension immediately cancels queued/running scans and blocks tenant workspace access.'
                : 'Reactivating restores tenant access and normal operation.'}
            </p>
            <form onSubmit={handleUpdateStatus} className="space-y-4 text-xs">
              <div>
                <label className="block text-[var(--text-secondary)] font-bold mb-1">Administrative Reason</label>
                <input
                  type="text"
                  placeholder="e.g. Terms violation / billing review"
                  value={statusReason}
                  onChange={(e) => setStatusReason(e.target.value)}
                  className="w-full px-3 py-2 bg-[var(--bg-elevated)] border border-[var(--border-default)] rounded-xl text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-indigo-500 font-medium"
                />
              </div>
              <div className="flex items-center justify-end gap-2 pt-2 border-t border-[var(--border-subtle)]">
                <button
                  type="button"
                  onClick={() => setShowStatusModal(false)}
                  className="px-3 py-1.5 rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-secondary)] font-bold transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={updateStatusMutation.isPending}
                  className={`px-3 py-1.5 rounded-xl font-bold transition shadow-sm cursor-pointer disabled:opacity-50 ${
                    org.is_active
                      ? 'bg-amber-600 hover:bg-amber-700 text-white'
                      : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                  }`}
                >
                  {updateStatusMutation.isPending ? 'Updating...' : org.is_active ? 'Confirm Suspension' : 'Confirm Reactivation'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showEditQuotas && (
        <div className="fixed inset-0 z-[1200] flex items-center justify-center bg-black/75 backdrop-blur-md p-4">
          <div className="bg-[var(--bg-card)] border border-[var(--border-default)] rounded-2xl max-w-lg w-full p-6 space-y-5 shadow-2xl text-[var(--text-primary)]">
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-4">
              <div>
                <h3 className="text-base font-black tracking-tight text-[var(--text-primary)] m-0 flex items-center gap-2">
                  <Sliders size={16} className="text-indigo-400" />
                  Manage Organization Quotas
                </h3>
                <p className="text-xs text-[var(--text-muted)] mt-1 m-0">
                  Configure custom resource limits for <strong className="text-[var(--text-primary)]">{cleanOrgName}</strong> (Tier: {org.plan}).
                </p>
              </div>
            </div>
            <form onSubmit={handleSaveQuotas} className="space-y-4 text-xs">
              <div className="p-3 rounded-xl bg-[var(--bg-elevated)]/50 border border-[var(--border-subtle)] space-y-2">
                <div className="flex items-center justify-between">
                  <label className="font-bold text-[var(--text-primary)]">Seat Limit (Members)</label>
                  <span className="text-[11px] text-[var(--text-muted)] font-mono">
                    Plan Default: <strong className="text-[var(--text-primary)]">{limits?.members?.plan ?? '∞'}</strong> | Current: <strong className="text-[var(--text-primary)]">{membersUsed}</strong>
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
                    className="w-full px-3 py-2 bg-[var(--bg-elevated)] border border-[var(--border-default)] rounded-xl text-[var(--text-primary)] focus:outline-none focus:border-indigo-500 font-mono disabled:opacity-40 font-bold"
                  />
                  <label className="inline-flex items-center gap-1.5 text-[11px] text-[var(--text-secondary)] font-bold cursor-pointer shrink-0">
                    <input
                      type="checkbox"
                      checked={quotaForm.clearMembers}
                      onChange={(e) => setQuotaForm((f) => ({ ...f, clearMembers: e.target.checked }))}
                      className="rounded accent-indigo-500"
                    />
                    Use Plan Default
                  </label>
                </div>
              </div>
              <div className="p-3 rounded-xl bg-[var(--bg-elevated)]/50 border border-[var(--border-subtle)] space-y-2">
                <div className="flex items-center justify-between">
                  <label className="font-bold text-[var(--text-primary)]">Target Asset Limit</label>
                  <span className="text-[11px] text-[var(--text-muted)] font-mono">
                    Plan Default: <strong className="text-[var(--text-primary)]">{limits?.targets?.plan ?? '∞'}</strong> | Current: <strong className="text-[var(--text-primary)]">{targetsUsed}</strong>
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
                    className="w-full px-3 py-2 bg-[var(--bg-elevated)] border border-[var(--border-default)] rounded-xl text-[var(--text-primary)] focus:outline-none focus:border-indigo-500 font-mono disabled:opacity-40 font-bold"
                  />
                  <label className="inline-flex items-center gap-1.5 text-[11px] text-[var(--text-secondary)] font-bold cursor-pointer shrink-0">
                    <input
                      type="checkbox"
                      checked={quotaForm.clearTargets}
                      onChange={(e) => setQuotaForm((f) => ({ ...f, clearTargets: e.target.checked }))}
                      className="rounded accent-indigo-500"
                    />
                    Use Plan Default
                  </label>
                </div>
              </div>
              <div className="p-3 rounded-xl bg-[var(--bg-elevated)]/50 border border-[var(--border-subtle)] space-y-2">
                <div className="flex items-center justify-between">
                  <label className="font-bold text-[var(--text-primary)]">Monthly Scan Volume Limit</label>
                  <span className="text-[11px] text-[var(--text-muted)] font-mono">
                    Plan Default: <strong className="text-[var(--text-primary)]">{limits?.scans_per_month?.plan ?? '∞'}</strong> | Current: <strong className="text-[var(--text-primary)]">{scansMonthUsed}</strong>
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
                    className="w-full px-3 py-2 bg-[var(--bg-elevated)] border border-[var(--border-default)] rounded-xl text-[var(--text-primary)] focus:outline-none focus:border-indigo-500 font-mono disabled:opacity-40 font-bold"
                  />
                  <label className="inline-flex items-center gap-1.5 text-[11px] text-[var(--text-secondary)] font-bold cursor-pointer shrink-0">
                    <input
                      type="checkbox"
                      checked={quotaForm.clearScansPerMonth}
                      onChange={(e) => setQuotaForm((f) => ({ ...f, clearScansPerMonth: e.target.checked }))}
                      className="rounded accent-indigo-500"
                    />
                    Use Plan Default
                  </label>
                </div>
              </div>
              <div>
                <label className="block text-[var(--text-secondary)] font-bold mb-1">Administrative Justification (Audit Log)</label>
                <input
                  type="text"
                  placeholder="e.g. Enterprise SLA upgrade / special capacity grant"
                  value={quotaForm.reason}
                  onChange={(e) => setQuotaForm((f) => ({ ...f, reason: e.target.value }))}
                  className="w-full px-3 py-2 bg-[var(--bg-elevated)] border border-[var(--border-default)] rounded-xl text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-indigo-500 font-medium"
                />
              </div>
              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-[var(--border-subtle)]">
                <button
                  type="button"
                  onClick={() => setShowEditQuotas(false)}
                  className="px-4 py-2 rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-secondary)] font-bold transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={updateQuotasMutation.isPending}
                  className="px-4 py-2 rounded-xl bg-gradient-to-r from-indigo-500 to-violet-600 text-white font-bold transition shadow-xs hover:from-indigo-600 hover:to-violet-700 cursor-pointer disabled:opacity-50"
                >
                  {updateQuotasMutation.isPending ? 'Saving...' : 'Apply Quota Overrides'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showChangePlan && (
        <div className="fixed inset-0 z-[1200] flex items-center justify-center bg-black/75 backdrop-blur-md p-4">
          <div className="bg-[var(--bg-card)] border border-[var(--border-default)] rounded-2xl max-w-2xl w-full p-6 space-y-4 shadow-2xl text-[var(--text-primary)]">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-base font-black tracking-tight text-[var(--text-primary)] m-0">Change Plan for {cleanOrgName}</h3>
                <p className="text-xs text-[var(--text-muted)] mt-1 m-0">
                  Select {isPersonal ? 'individual' : 'organization'} subscription plan for this tenant.
                </p>
              </div>
              <span className="text-[11px] font-mono font-bold px-2 py-0.5 rounded-md bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--text-secondary)]">
                {isPersonal ? 'Personal' : 'Organization'}
              </span>
            </div>
            <div className="space-y-2.5 py-2 max-h-[60vh] overflow-y-auto">
              {catalogPlans.map((planItem) => {
                const itemTier = planItem.tier || 'PRO';
                const isCurrent = (org.plan_id && org.plan_id === planItem.id) || (!org.plan_id && (org.plan || '').toUpperCase() === itemTier.toUpperCase()) || ((org.plan || '').toUpperCase() === itemTier.toUpperCase() && itemTier.toUpperCase() === 'ENTERPRISE');
                const isSelected = selectedPlanId === planItem.id || (!catalogPlans.some((p) => p.id === selectedPlanId) && (selectedPlanTier || '').toUpperCase() === itemTier.toUpperCase());
                return (
                  <label
                    key={planItem.id}
                    onClick={() => {
                      setSelectedPlanId(planItem.id);
                      setSelectedPlanTier(itemTier);
                    }}
                    className={`flex items-start justify-between p-3.5 rounded-xl border cursor-pointer transition ${
                      isSelected
                        ? 'border-indigo-500 bg-indigo-500/10 ring-1 ring-indigo-500/50'
                        : 'border-[var(--border-default)] hover:bg-[var(--bg-elevated)]/50'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <input
                        type="radio"
                        name="planChoice"
                        value={planItem.id}
                        checked={isSelected}
                        onChange={() => {
                          setSelectedPlanId(planItem.id);
                          setSelectedPlanTier(itemTier);
                        }}
                        className="mt-1 accent-indigo-500"
                      />
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-extrabold text-sm text-[var(--text-primary)]">{planItem.name}</span>
                          <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--text-secondary)]">
                            {itemTier}
                          </span>
                        </div>
                        <p className="text-xs text-[var(--text-muted)] mt-0.5 m-0">
                          {planItem.tagline || (planItem.seatLimit ? `Up to ${planItem.seatLimit} members` : 'Enterprise tenant')}
                        </p>
                        <div className="text-[11px] font-mono text-[var(--text-muted)] mt-1.5 flex flex-wrap gap-x-3 gap-y-1">
                          {planItem.seatLimit ? <span>👥 {planItem.seatLimit} seats</span> : <span>👥 Custom seats</span>}
                          {planItem.maxTargets ? <span>🎯 {planItem.maxTargets} targets</span> : <span>🎯 Custom targets</span>}
                          {planItem.maxScansPerMonth ? <span>⚡ {planItem.maxScansPerMonth} scans/mo</span> : <span>⚡ Custom scans</span>}
                        </div>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="font-black text-sm font-mono text-[var(--text-primary)]">{planItem.priceLabel}</div>
                      {isCurrent && (
                        <span className="text-[9px] font-extrabold uppercase tracking-widest px-2 py-0.5 rounded-full bg-indigo-500 text-white inline-block mt-1">
                          Current
                        </span>
                      )}
                    </div>
                  </label>
                );
              })}
            </div>
            <div className="flex items-center justify-end gap-2 pt-2 border-t border-[var(--border-subtle)]">
              <button
                type="button"
                onClick={() => setShowChangePlan(false)}
                className="px-3.5 py-2 text-xs rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-secondary)] font-bold transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleChangePlan}
                disabled={updatePlanMutation.isPending}
                className="px-4 py-2 rounded-xl bg-gradient-to-r from-indigo-500 to-violet-600 text-white text-xs font-bold transition shadow-xs hover:from-indigo-600 hover:to-violet-700 cursor-pointer disabled:opacity-50"
              >
                {updatePlanMutation.isPending ? 'Updating...' : 'Confirm Plan Change'}
              </button>
            </div>
          </div>
        </div>
      )}

      {showAddMember && (
        <div className="fixed inset-0 z-[1200] flex items-center justify-center bg-black/75 backdrop-blur-md p-4">
          <div className="bg-[var(--bg-card)] border border-[var(--border-default)] rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl text-[var(--text-primary)]">
            <h3 className="text-base font-black tracking-tight text-[var(--text-primary)] m-0">Add Member to {cleanOrgName}</h3>
            <form onSubmit={handleAddMember} className="space-y-4 text-xs">
              <div>
                <label className="block text-[var(--text-secondary)] font-bold mb-1">User Email</label>
                <input
                  type="email"
                  required
                  placeholder="user@example.com"
                  value={newMemberEmail}
                  onChange={(e) => setNewMemberEmail(e.target.value)}
                  className="w-full px-3 py-2 bg-[var(--bg-elevated)] border border-[var(--border-default)] rounded-xl text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-indigo-500 font-medium"
                />
              </div>
              <div>
                <label className="block text-[var(--text-secondary)] font-bold mb-1">Tenant Role</label>
                <select
                  value={newMemberRole}
                  onChange={(e) => setNewMemberRole(e.target.value as any)}
                  className="w-full px-3 py-2 bg-[var(--bg-elevated)] border border-[var(--border-default)] rounded-xl text-[var(--text-primary)] focus:outline-none focus:border-indigo-500 uppercase font-bold"
                >
                  <option value="member">Member</option>
                  <option value="analyst">Analyst</option>
                  <option value="admin">Admin</option>
                  <option value="viewer">Viewer</option>
                </select>
              </div>
              <div className="flex items-center justify-end gap-2 pt-2 border-t border-[var(--border-subtle)]">
                <button
                  type="button"
                  onClick={() => setShowAddMember(false)}
                  className="px-3 py-1.5 rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-secondary)] font-bold transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={addMemberMutation.isPending}
                  className="px-4 py-2 rounded-xl bg-gradient-to-r from-indigo-500 to-violet-600 text-white font-bold transition shadow-xs hover:from-indigo-600 hover:to-violet-700 cursor-pointer disabled:opacity-50"
                >
                  {addMemberMutation.isPending ? 'Adding...' : 'Add Member'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ActionConfirmModal
        open={confirmDialog.open}
        icon={confirmDialog.action === 'remove' ? <UserX size={20} strokeWidth={1.5} /> : <AlertCircle size={20} strokeWidth={1.5} />}
        title={confirmDialog.action === 'remove' ? 'Remove Organization Member' : 'Change Member Role'}
        description={
          confirmDialog.action === 'remove'
            ? `Member will be removed from "${cleanOrgName}" and lose all access to organization data and scanning capabilities.`
            : `Update role for ${confirmDialog.member?.name || confirmDialog.member?.email || 'this member'} to ${confirmDialog.newRole?.toUpperCase()}.`
        }
        consequences={
          (confirmDialog.action === 'remove'
            ? [
                { icon: 'lose' as const, text: 'Member will be removed from the organization' },
                { icon: 'lose' as const, text: 'Member will lose access to all scans and data' },
                { icon: 'lose' as const, text: 'Any pending operations will be cancelled' },
                { icon: 'neutral' as const, text: 'Past scans and findings remain in organization' },
                { icon: 'neutral' as const, text: 'Member can be re-invited if needed' },
                { icon: 'neutral' as const, text: 'This action cannot be undone without re-inviting' },
              ]
            : [
                { icon: 'gain' as const, text: `Member role will change to ${confirmDialog.newRole?.toUpperCase()}` },
                { icon: 'gain' as const, text: 'Updated permissions take effect immediately' },
                { icon: 'neutral' as const, text: 'Member access and data remain intact' },
                { icon: 'neutral' as const, text: 'Role can be changed again if needed' },
              ]
          )
        }
        confirmLabel={confirmDialog.action === 'remove' ? 'Remove Member' : 'Confirm Role'}
        cancelLabel="Cancel"
        onConfirm={handleExecuteMemberAction}
        onCancel={() => setConfirmDialog({ open: false })}
        onOpenChange={(open) => !open && setConfirmDialog({ open: false })}
      />
    </div>
  );
}

export default function AdminOrgDetailPage({ params }: { params?: Promise<{ id: string }> | { id: string } }) {
  return (
    <Suspense
      fallback={
        <div className="p-16 w-full flex flex-col items-center justify-center min-h-[50vh] gap-3">
          <RefreshCw size={28} className="animate-spin text-indigo-500" />
          <span className="text-xs font-mono text-[var(--text-muted)]">Loading organization details…</span>
        </div>
      }
    >
      <AdminOrgDetailPageContent params={params} />
    </Suspense>
  );
}
