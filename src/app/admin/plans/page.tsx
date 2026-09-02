// Path: src/app/admin/plans/page.tsx
// Authoritative Pentoolkit V2 Plans & Entitlements Governance (FE-V2-PLATFORM-ADMIN-3)

'use client';

import React, { useState } from 'react';
import {
  CreditCard,
  Plus,
  RefreshCw,
  Edit2,
  Sliders,
  Users,
  Target,
  Clock,
  Activity,
  User,
  Building,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Power,
  RotateCcw,
  Layers,
  Check,
  X,
  Info,
  Trash2,
} from 'lucide-react';
import { useToast } from '@/contexts/toast-context';
import {
  usePlatformPlans,
  useCreatePlatformPlan,
  useUpdatePlatformPlan,
  useUpdatePlanEntitlements,
  useUpdatePlatformPlanStatus,
  useDeletePlatformPlan,
} from '@/features/platform-admin/hooks/use-platform-admin';
import type { PlatformPlan } from '@/features/platform-admin/types';

// ─── Server-Authoritative Feature Gates (Enforced in ptk-backend) ─────────────
interface CanonicalFeature {
  code: string;
  label: string;
  category: 'Scanning Fleet' | 'Analysis & Intelligence' | 'Reporting & Data Export' | 'Platform & Integration';
  description: string;
}

const CANONICAL_FEATURES: CanonicalFeature[] = [
  {
    code: 'scans',
    label: 'Core Security Scanner Fleet',
    category: 'Scanning Fleet',
    description: 'On-demand vulnerability scans, port auditing, and network probes',
  },
  {
    code: 'bulk_scans',
    label: 'Multi-Target Bulk Scanning',
    category: 'Scanning Fleet',
    description: 'Concurrent multi-host scanning across entire CIDR subnets and target pools',
  },
  {
    code: 'scheduled_scans',
    label: 'Automated Scheduled Scans',
    category: 'Scanning Fleet',
    description: 'Recurring automated scan routines and fleet maintenance schedules',
  },
  {
    code: 'ai_features',
    label: 'AI Vulnerability Analysis & Remediation',
    category: 'Analysis & Intelligence',
    description: 'AI-assisted vulnerability triage, context correlation, and patch guidance',
  },
  {
    code: 'reports.export_pdf',
    label: 'Executive PDF Report Export',
    category: 'Reporting & Data Export',
    description: 'High-fidelity executive PDF compliance reports and audit deliverables',
  },
  {
    code: 'reports.export_csv',
    label: 'CSV Data Export',
    category: 'Reporting & Data Export',
    description: 'Raw findings, scan statistics, and asset CSV data exports',
  },
  {
    code: 'api_access',
    label: 'REST API & Integration Access',
    category: 'Platform & Integration',
    description: 'Scoped API tokens and programmatic REST endpoints access',
  },
];

const FEATURE_CATEGORIES = [
  'Scanning Fleet',
  'Analysis & Intelligence',
  'Reporting & Data Export',
  'Platform & Integration',
] as const;

function formatQuota(val: number | null | undefined): string {
  if (val === null || val === undefined) return 'Unlimited';
  return val.toLocaleString();
}

function getTierBadgeClass(tier: string): string {
  const t = tier?.toUpperCase();
  if (t === 'ENTERPRISE') return 'admin-badge-plan-enterprise';
  if (t === 'TEAM') return 'admin-badge-plan-team';
  if (t === 'PRO') return 'admin-badge-plan-pro';
  return 'admin-badge-plan-free';
}

export default function AdminPlansPage() {
  const { success, error: showError } = useToast();
  const { data: plans, isLoading, error, refetch } = usePlatformPlans();

  const createPlanMutation = useCreatePlatformPlan();
  const updatePlanMutation = useUpdatePlatformPlan();
  const updateStatusMutation = useUpdatePlatformPlanStatus();
  const updateEntitlementsMutation = useUpdatePlanEntitlements();
  const deletePlanMutation = useDeletePlatformPlan();

  // Filter State
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'INACTIVE'>('ALL');
  const [audienceFilter, setAudienceFilter] = useState<'ALL' | 'INDIVIDUAL' | 'BUSINESS'>('ALL');

  // Create / Edit Plan Modal State
  const [showPlanModal, setShowPlanModal] = useState(false);
  const [editingPlan, setEditingPlan] = useState<PlatformPlan | null>(null);
  const [planName, setPlanName] = useState('');
  const [planTier, setPlanTier] = useState<string>('FREE');
  const [planAudience, setPlanAudience] = useState<'business' | 'individual' | 'all'>('business');
  const [planTagline, setPlanTagline] = useState('');
  const [planDescription, setPlanDescription] = useState('');
  const [priceMonthly, setPriceMonthly] = useState<number>(0);
  const [isDefault, setIsDefault] = useState<boolean>(false);

  // Quotas & Unlimited flags
  const [seatLimit, setSeatLimit] = useState<string>('3');
  const [unlimitedSeats, setUnlimitedSeats] = useState(false);

  const [maxTargets, setMaxTargets] = useState<string>('10');
  const [unlimitedTargets, setUnlimitedTargets] = useState(false);

  const [dailyScans, setDailyScans] = useState<string>('10');
  const [unlimitedDailyScans, setUnlimitedDailyScans] = useState(false);

  const [monthlyScans, setMonthlyScans] = useState<string>('100');
  const [unlimitedMonthlyScans, setUnlimitedMonthlyScans] = useState(false);

  // Entitlements Matrix Modal State
  const [selectedPlanForEntitlements, setSelectedPlanForEntitlements] = useState<PlatformPlan | null>(null);
  const [activeEntitlements, setActiveEntitlements] = useState<Record<string, boolean>>({});

  // Deactivation / Reactivation / Deletion Lifecycle Modal State
  const [deactivatingPlan, setDeactivatingPlan] = useState<PlatformPlan | null>(null);
  const [reactivatingPlan, setReactivatingPlan] = useState<PlatformPlan | null>(null);
  const [deletingPlan, setDeletingPlan] = useState<PlatformPlan | null>(null);
  const [lifecycleReason, setLifecycleReason] = useState('');
  const [replacementDefaultPlanId, setReplacementDefaultPlanId] = useState('');

  const planList = Array.isArray(plans) ? plans : [];

  const individualPlansCount = planList.filter((p) => p.audience === 'individual' || p.seat_limit === 1).length;
  const businessPlansCount = planList.filter((p) => p.audience === 'business' || (p.seat_limit && p.seat_limit > 1) || p.tier === 'ENTERPRISE').length;

  const filteredPlans = planList.filter((p) => {
    const isActive = p.is_active !== false;
    if (statusFilter === 'ACTIVE' && !isActive) return false;
    if (statusFilter === 'INACTIVE' && isActive) return false;

    const isInd = p.audience === 'individual' || p.seat_limit === 1;
    const isBiz = p.audience === 'business' || (p.seat_limit && p.seat_limit > 1) || p.tier === 'ENTERPRISE';

    if (audienceFilter === 'INDIVIDUAL' && !isInd) return false;
    if (audienceFilter === 'BUSINESS' && !isBiz) return false;

    return true;
  });

  const handleOpenCreateModal = () => {
    setEditingPlan(null);
    setPlanName('');
    setPlanTier('FREE');
    setPlanAudience('business');
    setPlanTagline('');
    setPlanDescription('');
    setPriceMonthly(0);
    setIsDefault(false);
    setSeatLimit('3');
    setUnlimitedSeats(false);
    setMaxTargets('10');
    setUnlimitedTargets(false);
    setDailyScans('10');
    setUnlimitedDailyScans(false);
    setMonthlyScans('100');
    setUnlimitedMonthlyScans(false);
    setShowPlanModal(true);
  };

  const handleOpenEditModal = (plan: PlatformPlan) => {
    setEditingPlan(plan);
    setPlanName(plan.name);
    setPlanTier(plan.tier);
    setPlanAudience((plan.audience as 'business' | 'individual' | 'all') || 'business');
    setPlanTagline(plan.tagline || '');
    setPlanDescription(plan.description || '');
    setPriceMonthly(plan.price_monthly ?? 0);
    setIsDefault(Boolean(plan.is_default));

    if (plan.seat_limit === null || plan.seat_limit === undefined) {
      setSeatLimit('');
      setUnlimitedSeats(true);
    } else {
      setSeatLimit(String(plan.seat_limit));
      setUnlimitedSeats(false);
    }

    if (plan.max_targets === null || plan.max_targets === undefined) {
      setMaxTargets('');
      setUnlimitedTargets(true);
    } else {
      setMaxTargets(String(plan.max_targets));
      setUnlimitedTargets(false);
    }

    if (plan.max_scans_per_day === null || plan.max_scans_per_day === undefined) {
      setDailyScans('');
      setUnlimitedDailyScans(true);
    } else {
      setDailyScans(String(plan.max_scans_per_day));
      setUnlimitedDailyScans(false);
    }

    if (plan.max_scans_per_month === null || plan.max_scans_per_month === undefined) {
      setMonthlyScans('');
      setUnlimitedMonthlyScans(true);
    } else {
      setMonthlyScans(String(plan.max_scans_per_month));
      setUnlimitedMonthlyScans(false);
    }

    setShowPlanModal(true);
  };

  const handleOpenEntitlements = (plan: PlatformPlan) => {
    setSelectedPlanForEntitlements(plan);
    const map: Record<string, boolean> = {};
    CANONICAL_FEATURES.forEach((f) => { map[f.code] = false; });
    if (plan.entitlements && Array.isArray(plan.entitlements)) {
      plan.entitlements.forEach((e) => {
        map[e.feature_code] = e.is_enabled;
      });
    }
    setActiveEntitlements(map);
  };

  const handleOpenDeactivateModal = (plan: PlatformPlan) => {
    setDeactivatingPlan(plan);
    setLifecycleReason('');
    setReplacementDefaultPlanId('');
    if (plan.is_default) {
      const candidates = planList.filter((p) => p.id !== plan.id && p.is_active !== false && p.audience === plan.audience);
      if (candidates.length > 0) {
        setReplacementDefaultPlanId(candidates[0].id);
      }
    }
  };

  const handleOpenReactivateModal = (plan: PlatformPlan) => {
    setReactivatingPlan(plan);
    setLifecycleReason('');
  };

  const handleOpenDeleteModal = (plan: PlatformPlan) => {
    setDeletingPlan(plan);
  };

  const isDuplicateName = !editingPlan && planList.some(
    (p) => p.name.trim().toLowerCase() === planName.trim().toLowerCase()
  );

  const parsedSeats = unlimitedSeats ? null : parseInt(seatLimit.trim(), 10);
  const parsedTargets = unlimitedTargets ? null : parseInt(maxTargets.trim(), 10);
  const parsedDailyScans = unlimitedDailyScans ? null : parseInt(dailyScans.trim(), 10);
  const parsedMonthlyScans = unlimitedMonthlyScans ? null : parseInt(monthlyScans.trim(), 10);

  const assignedOrgsCount = editingPlan ? (editingPlan.organizations_count ?? editingPlan.active_org_count ?? 0) : 0;
  const isLoweringQuotas = Boolean(
    editingPlan && assignedOrgsCount > 0 &&
    ((!unlimitedSeats && editingPlan.seat_limit != null && parsedSeats != null && parsedSeats < editingPlan.seat_limit) ||
     (!unlimitedTargets && editingPlan.max_targets != null && parsedTargets != null && parsedTargets < editingPlan.max_targets) ||
     (!unlimitedDailyScans && editingPlan.max_scans_per_day != null && parsedDailyScans != null && parsedDailyScans < editingPlan.max_scans_per_day) ||
     (!unlimitedMonthlyScans && editingPlan.max_scans_per_month != null && parsedMonthlyScans != null && parsedMonthlyScans < editingPlan.max_scans_per_month))
  );

  const handleSavePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!planName.trim()) { showError('Plan display name is required.'); return; }
    if (!editingPlan) {
      const isDuplicate = planList.some((p) => p.name.trim().toLowerCase() === planName.trim().toLowerCase());
      if (isDuplicate) { showError('A plan with this display name already exists.'); return; }
    }
    if (!unlimitedSeats && (isNaN(parsedSeats!) || parsedSeats! < 1)) { showError('Seat limit must be at least 1 or set to Unlimited.'); return; }
    if (!unlimitedTargets && (isNaN(parsedTargets!) || parsedTargets! < 1)) { showError('Target limit must be at least 1 or set to Unlimited.'); return; }
    if (!unlimitedDailyScans && (isNaN(parsedDailyScans!) || parsedDailyScans! < 1)) { showError('Daily scans limit must be at least 1 or set to Unlimited.'); return; }
    if (!unlimitedMonthlyScans && (isNaN(parsedMonthlyScans!) || parsedMonthlyScans! < 1)) { showError('Monthly scans limit must be at least 1 or set to Unlimited.'); return; }

    try {
      if (editingPlan) {
        await updatePlanMutation.mutateAsync({
          planId: editingPlan.id,
          payload: {
            name: planName.trim(), tier: planTier, audience: planAudience,
            tagline: planTagline.trim() || undefined, description: planDescription.trim() || undefined,
            price_monthly: priceMonthly >= 0 ? priceMonthly : 0,
            seat_limit: unlimitedSeats ? null : parsedSeats, clear_seat_limit: unlimitedSeats,
            max_targets: unlimitedTargets ? null : parsedTargets, clear_max_targets: unlimitedTargets,
            max_scans_per_day: unlimitedDailyScans ? null : parsedDailyScans, clear_max_scans_per_day: unlimitedDailyScans,
            max_scans_per_month: unlimitedMonthlyScans ? null : parsedMonthlyScans, clear_max_scans_per_month: unlimitedMonthlyScans,
            is_default: isDefault,
          },
        });
        success(`Plan "${planName}" updated successfully.`);
      } else {
        await createPlanMutation.mutateAsync({
          name: planName.trim(), tier: planTier, audience: planAudience,
          tagline: planTagline.trim() || undefined, description: planDescription.trim() || undefined,
          price_monthly: priceMonthly >= 0 ? priceMonthly : 0,
          seat_limit: parsedSeats, max_targets: parsedTargets,
          max_scans_per_day: parsedDailyScans, max_scans_per_month: parsedMonthlyScans,
          is_default: isDefault, is_active: true,
        });
        success(`Plan "${planName}" created successfully.`);
      }
      setShowPlanModal(false);
    } catch (err: unknown) {
      const e = err as { response?: { data?: { detail?: string; message?: string } }; message?: string };
      showError('Failed to save plan', e?.response?.data?.detail || e?.response?.data?.message || e?.message || 'Save failed');
    }
  };

  const handleConfirmDeactivate = async () => {
    if (!deactivatingPlan) return;
    try {
      await updateStatusMutation.mutateAsync({
        planId: deactivatingPlan.id,
        payload: {
          is_active: false,
          reason: lifecycleReason.trim() || undefined,
          replacement_default_plan_id: deactivatingPlan.is_default ? (replacementDefaultPlanId || undefined) : undefined,
        },
      });
      success(`Plan "${deactivatingPlan.name}" deactivated.`);
      setDeactivatingPlan(null);
    } catch (err: unknown) {
      const e = err as { response?: { data?: { detail?: string; message?: string } }; message?: string };
      showError('Failed to deactivate plan', e?.response?.data?.detail || e?.response?.data?.message || e?.message || 'Deactivation failed');
    }
  };

  const handleConfirmReactivate = async () => {
    if (!reactivatingPlan) return;
    try {
      await updateStatusMutation.mutateAsync({
        planId: reactivatingPlan.id,
        payload: { is_active: true, reason: lifecycleReason.trim() || undefined },
      });
      success(`Plan "${reactivatingPlan.name}" reactivated.`);
      setReactivatingPlan(null);
    } catch (err: unknown) {
      const e = err as { response?: { data?: { detail?: string; message?: string } }; message?: string };
      showError('Failed to reactivate plan', e?.response?.data?.detail || e?.response?.data?.message || e?.message || 'Reactivation failed');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingPlan) return;
    try {
      const res = await deletePlanMutation.mutateAsync(deletingPlan.id);
      success(`Plan "${deletingPlan.name}" deleted successfully.${res.organizations_migrated ? ` ${res.organizations_migrated} org(s) migrated.` : ''}`);
      setDeletingPlan(null);
    } catch (err: unknown) {
      const e = err as { response?: { data?: { detail?: string; message?: string } }; message?: string };
      showError('Failed to delete plan', e?.response?.data?.detail || e?.response?.data?.message || e?.message || 'Deletion failed');
    }
  };

  const handleSaveEntitlements = async () => {
    if (!selectedPlanForEntitlements) return;
    try {
      const entitlements = CANONICAL_FEATURES.map((feat) => ({
        feature_code: feat.code,
        is_enabled: Boolean(activeEntitlements[feat.code]),
      }));
      await updateEntitlementsMutation.mutateAsync({
        planId: selectedPlanForEntitlements.id,
        payload: { entitlements },
      });
      success(`Updated feature entitlements for "${selectedPlanForEntitlements.name}"`);
      setSelectedPlanForEntitlements(null);
    } catch (err: unknown) {
      const e = err as { response?: { data?: { detail?: string; message?: string } }; message?: string };
      showError('Failed to update entitlements', e?.response?.data?.detail || e?.response?.data?.message || e?.message || 'Update failed');
    }
  };

  const handleSelectAll = () => {
    const map: Record<string, boolean> = {};
    CANONICAL_FEATURES.forEach((f) => { map[f.code] = true; });
    setActiveEntitlements(map);
  };

  const handleDeselectAll = () => {
    const map: Record<string, boolean> = {};
    CANONICAL_FEATURES.forEach((f) => { map[f.code] = false; });
    setActiveEntitlements(map);
  };

  const handleCoreBaseline = () => {
    const coreCodes = new Set(['scans', 'reports.export_csv']);
    const map: Record<string, boolean> = {};
    CANONICAL_FEATURES.forEach((f) => { map[f.code] = coreCodes.has(f.code); });
    setActiveEntitlements(map);
  };

  const activePlansCount = planList.filter((p) => p.is_active !== false).length;
  const inactivePlansCount = planList.filter((p) => p.is_active === false).length;

  return (
    <div className="flex flex-col gap-8 w-full pb-20">
      {/* ── 1. Top Subscription Plans Header ───────────────────────── */}
      <div className="w-full rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-6 sm:p-8 shadow-xs flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center gap-4">
            <div className="size-12 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-md shadow-indigo-500/25 flex items-center justify-center">
              <CreditCard size={24} strokeWidth={2.4} />
            </div>
            <h1 className="text-2xl sm:text-3xl lg:text-[32px] font-black tracking-tight text-[var(--text-primary)] m-0">
              Subscription Plans &amp; Quotas
            </h1>

            {/* Catalog governance & status badge */}
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 shadow-2xs">
              <span className="size-2 rounded-full bg-indigo-500 shadow-sm shadow-indigo-500/50" />
              Catalog Governance
            </span>
          </div>

          <p className="text-sm sm:text-[15px] text-[var(--text-muted)] font-mono m-0 flex flex-wrap items-center gap-x-3 pt-1">
            <span>Commercial tier modeling</span>
            <span>·</span>
            <span>Seat provisioning</span>
            <span>·</span>
            <span>Scan quotas</span>
            <span>·</span>
            <span>
              Active: <strong className="text-emerald-400 font-semibold">{activePlansCount}</strong>
            </span>
            <span>·</span>
            <span>
              Inactive: <strong className="text-[var(--text-secondary)] font-semibold">{inactivePlansCount}</strong>
            </span>
          </p>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-3 self-start lg:self-auto shrink-0 pt-1 lg:pt-0">
          <button
            type="button"
            onClick={() => refetch()}
            disabled={isLoading}
            className="inline-flex items-center gap-2 px-4.5 py-2.5 text-sm font-bold rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] transition-all text-[var(--text-primary)] shadow-2xs cursor-pointer disabled:opacity-50"
          >
            <RefreshCw
              size={15}
              strokeWidth={2.4}
              className={isLoading ? 'animate-spin text-indigo-500' : 'text-[var(--text-muted)]'}
            />
            <span>Refresh</span>
          </button>

          <button
            type="button"
            onClick={handleOpenCreateModal}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-bold rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white shadow-md shadow-indigo-500/25 transition-all cursor-pointer"
          >
            <Plus size={16} strokeWidth={2.5} />
            <span>Create Plan Tier</span>
          </button>
        </div>
      </div>

      {/* ── 2. Top KPI Metric Cards (4 Distinct Bold Cards) ─────────── */}
      <section aria-labelledby="plans-kpi-title" className="space-y-4">
        <div className="flex items-center justify-between px-0.5">
          <h2 id="plans-kpi-title" className="text-sm font-bold uppercase tracking-wider text-[var(--text-muted)] m-0 flex items-center gap-2">
            <span className="size-2.5 rounded-full bg-indigo-500" />
            Catalog Metrics &amp; Commercial Tiers
          </h2>
          <span className="text-xs font-mono text-[var(--text-muted)] hidden sm:inline">Plan Governance Telemetry</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 sm:gap-5">
          {/* Total Plans */}
          <div className="p-6 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col justify-between space-y-4 hover:border-indigo-500/40 transition-all">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="size-10 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-md shadow-indigo-500/25 flex items-center justify-center">
                  <CreditCard size={20} strokeWidth={2.2} />
                </div>
                <div>
                  <span className="text-base font-bold text-[var(--text-primary)] block">Total Plans</span>
                  <span className="text-xs text-[var(--text-muted)]">Commercial catalog</span>
                </div>
              </div>
              <span className="text-xs font-mono font-bold px-2.5 py-1 rounded-md bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                Catalog
              </span>
            </div>
            <div>
              <div className="text-3xl sm:text-4xl font-black tracking-tight text-[var(--text-primary)] tabular-nums mb-1">
                {planList.length}
              </div>
              <span className="text-sm text-[var(--text-muted)] block">Configured commercial tiers</span>
            </div>
            <div className="flex items-center justify-between text-xs font-mono text-[var(--text-muted)] pt-3 border-t border-[var(--border-subtle)]">
              <span>Audience Scope</span>
              <span className="text-[var(--text-secondary)] font-bold text-xs">Business &amp; Individual</span>
            </div>
          </div>

          {/* Active Tiers */}
          <div className="p-6 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col justify-between space-y-4 hover:border-emerald-500/40 transition-all">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="size-10 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-md shadow-emerald-500/25 flex items-center justify-center">
                  <CheckCircle2 size={20} strokeWidth={2.2} />
                </div>
                <div>
                  <span className="text-base font-bold text-[var(--text-primary)] block">Active Tiers</span>
                  <span className="text-xs text-[var(--text-muted)]">Available for assignment</span>
                </div>
              </div>
              <span className="text-xs font-mono font-bold px-2.5 py-1 rounded-md bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 flex items-center gap-1.5">
                <span className="size-1.5 rounded-full bg-emerald-400 animate-pulse" />
                ACTIVE
              </span>
            </div>
            <div>
              <div className="text-3xl sm:text-4xl font-black tracking-tight text-emerald-400 tabular-nums mb-1">
                {activePlansCount}
              </div>
              <span className="text-sm text-[var(--text-muted)] block">Available for new assignments</span>
            </div>
            <div className="flex items-center justify-between text-xs font-mono text-[var(--text-muted)] pt-3 border-t border-[var(--border-subtle)]">
              <span>Status Check</span>
              <span className="text-emerald-400 font-bold">● Operational</span>
            </div>
          </div>

          {/* Inactive Tiers */}
          <div className="p-6 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col justify-between space-y-4 hover:border-slate-500/40 transition-all">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="size-10 rounded-xl bg-gradient-to-br from-slate-500 to-slate-700 text-white shadow-md shadow-slate-500/25 flex items-center justify-center">
                  <Power size={20} strokeWidth={2.2} />
                </div>
                <div>
                  <span className="text-base font-bold text-[var(--text-primary)] block">Inactive Tiers</span>
                  <span className="text-xs text-[var(--text-muted)]">Grandfathered catalog</span>
                </div>
              </div>
              <span className="text-xs font-mono font-bold px-2.5 py-1 rounded-md bg-[var(--bg-elevated)] text-[var(--text-secondary)] border border-[var(--border-subtle)]">
                ARCHIVED
              </span>
            </div>
            <div>
              <div className="text-3xl sm:text-4xl font-black tracking-tight text-[var(--text-secondary)] tabular-nums mb-1">
                {inactivePlansCount}
              </div>
              <span className="text-sm text-[var(--text-muted)] block">Grandfathered existing usage</span>
            </div>
            <div className="flex items-center justify-between text-xs font-mono text-[var(--text-muted)] pt-3 border-t border-[var(--border-subtle)]">
              <span>Assignment Guard</span>
              <span className="text-[var(--text-muted)] font-bold">Protected</span>
            </div>
          </div>

          {/* Enterprise Tiers */}
          <div className="p-6 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col justify-between space-y-4 hover:border-purple-500/40 transition-all">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="size-10 rounded-xl bg-gradient-to-br from-fuchsia-600 to-purple-600 text-white shadow-md shadow-purple-500/25 flex items-center justify-center">
                  <Building size={20} strokeWidth={2.2} />
                </div>
                <div>
                  <span className="text-base font-bold text-[var(--text-primary)] block">Enterprise Tiers</span>
                  <span className="text-xs text-[var(--text-muted)]">Custom enterprise tiers</span>
                </div>
              </div>
              <span className="text-xs font-mono font-bold px-2.5 py-1 rounded-md bg-purple-500/10 text-purple-400 border border-purple-500/20">
                ENTERPRISE
              </span>
            </div>
            <div>
              <div className="text-3xl sm:text-4xl font-black tracking-tight text-purple-400 tabular-nums mb-1">
                {planList.filter((p) => p.tier?.toUpperCase() === 'ENTERPRISE').length}
              </div>
              <span className="text-sm text-[var(--text-muted)] block">Custom contracts &amp; dedicated fleets</span>
            </div>
            <div className="flex items-center justify-between text-xs font-mono text-[var(--text-muted)] pt-3 border-t border-[var(--border-subtle)]">
              <span>Quota Scope</span>
              <span className="text-purple-400 font-bold">Custom Limits</span>
            </div>
          </div>
        </div>
      </section>

      {/* ── 3. Plan Filters & Plans Grid ─────────────────────────────── */}
      <section aria-labelledby="plans-list-title" className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 px-0.5">
          <div className="flex items-center gap-2.5">
            <span className="size-2.5 rounded-full bg-emerald-500" />
            <h2 id="plans-list-title" className="text-sm font-bold uppercase tracking-wider text-[var(--text-muted)] m-0">
              Subscription Plan Tiers ({filteredPlans.length})
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Audience Segment Switcher */}
            <div className="inline-flex items-center p-1.5 bg-[var(--bg-elevated)] rounded-xl border border-[var(--border-default)] shadow-2xs">
              <button
                type="button"
                onClick={() => setAudienceFilter('ALL')}
                className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all flex items-center gap-1.5 cursor-pointer ${
                  audienceFilter === 'ALL'
                    ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-sm'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Layers size={13} />
                All ({planList.length})
              </button>
              <button
                type="button"
                onClick={() => setAudienceFilter('INDIVIDUAL')}
                className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all flex items-center gap-1.5 cursor-pointer ${
                  audienceFilter === 'INDIVIDUAL'
                    ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-sm'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                <User size={13} />
                Personal / Solo ({individualPlansCount})
              </button>
              <button
                type="button"
                onClick={() => setAudienceFilter('BUSINESS')}
                className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all flex items-center gap-1.5 cursor-pointer ${
                  audienceFilter === 'BUSINESS'
                    ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-sm'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Building size={13} />
                Business &amp; Teams ({businessPlansCount})
              </button>
            </div>

            {/* Lifecycle Status Switcher */}
            <div className="inline-flex items-center p-1 bg-[var(--bg-elevated)] rounded-xl border border-[var(--border-default)] shadow-2xs">
              <button
                type="button"
                onClick={() => setStatusFilter('ALL')}
                className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                  statusFilter === 'ALL'
                    ? 'bg-[var(--bg-card)] text-[var(--text-primary)] shadow-xs'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                All Status
              </button>
              <button
                type="button"
                onClick={() => setStatusFilter('ACTIVE')}
                className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                  statusFilter === 'ACTIVE'
                    ? 'bg-[var(--bg-card)] text-emerald-400 shadow-xs'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                Active ({activePlansCount})
              </button>
              <button
                type="button"
                onClick={() => setStatusFilter('INACTIVE')}
                className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                  statusFilter === 'INACTIVE'
                    ? 'bg-[var(--bg-card)] text-[var(--text-secondary)] shadow-xs'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                Inactive ({inactivePlansCount})
              </button>
            </div>
          </div>

        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {isLoading ? (
            <div className="col-span-full py-16 text-center text-[var(--text-muted)]">
              <RefreshCw size={28} className="animate-spin mx-auto mb-3 text-indigo-500" />
              <span className="font-bold text-base text-[var(--text-primary)]">Loading subscription plans...</span>
            </div>
          ) : error ? (
            <div className="col-span-full p-6 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-center text-sm">
              Failed to load plans: {(error as { response?: { data?: { message?: string } }; message?: string })?.response?.data?.message || (error as { message?: string })?.message}
            </div>
          ) : filteredPlans.length === 0 ? (
            <div className="col-span-full py-16 text-center text-[var(--text-muted)] text-sm">
              No {statusFilter !== 'ALL' ? statusFilter.toLowerCase() : ''} subscription plans found.
            </div>
          ) : (
            filteredPlans.map((plan) => {
              const activeFeatures = (plan.entitlements || []).filter((e) => e.is_enabled).length;
              const isPersonal = plan.audience === 'individual' || plan.seat_limit === 1;
              const isActive = plan.is_active !== false;

              return (
                <div
                  key={plan.id}
                  className={`rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-6 sm:p-7 shadow-xs flex flex-col justify-between space-y-6 hover:border-indigo-500/40 transition-all ${
                    !isActive ? 'opacity-70 border-dashed bg-[var(--bg-card)]/50' : ''
                  }`}
                >
                  <div className="space-y-4.5">
                    {/* Header Badges & Edit Button */}
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="px-3 py-1 rounded-md text-xs font-mono font-bold uppercase tracking-wider bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                          {plan.tier}
                        </span>
                        <span className="px-3 py-1 rounded-md text-xs font-semibold flex items-center gap-1.5 bg-[var(--bg-elevated)] text-[var(--text-secondary)] border border-[var(--border-subtle)]">
                          {isPersonal ? <User size={13} /> : <Building size={13} />}
                          {isPersonal ? 'Individual' : 'Business'}
                        </span>
                        {plan.is_default && (
                          <span className="px-3 py-1 rounded-md text-xs font-bold uppercase tracking-wider bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 shadow-2xs">
                            Default
                          </span>
                        )}
                        {isActive ? (
                          <span className="px-2.5 py-1 rounded-full text-xs font-bold uppercase bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 flex items-center gap-1.5">
                            <span className="size-2 rounded-full bg-emerald-400" />
                            Active
                          </span>
                        ) : (
                          <span className="px-2.5 py-1 rounded-full text-xs font-bold uppercase bg-[var(--bg-elevated)] text-[var(--text-muted)] border border-[var(--border-subtle)]">
                            Inactive
                          </span>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => handleOpenEditModal(plan)}
                        className="p-2 rounded-lg hover:bg-[var(--bg-hover)] text-[var(--text-muted)] hover:text-[var(--text-primary)] transition cursor-pointer"
                        title="Edit Plan"
                      >
                        <Edit2 size={16} />
                      </button>
                    </div>

                    {/* Plan Name & Price */}
                    <div>
                      <h3 className="text-xl font-bold text-[var(--text-primary)] m-0 flex items-center gap-2">
                        <span>{plan.name}</span>
                        {!isActive && <span className="text-sm font-normal text-[var(--text-muted)]">(Archived)</span>}
                      </h3>
                      <div className="flex items-baseline gap-1.5 mt-1.5">
                        <span className="font-mono text-3xl sm:text-4xl font-black text-[var(--text-primary)]">
                          {plan.tier === 'ENTERPRISE' && (plan.price_monthly ?? 0) === 0
                            ? 'Custom'
                            : `₹${(plan.price_monthly ?? 0).toLocaleString('en-IN')}`}
                        </span>
                        <span className="text-sm text-[var(--text-muted)] font-semibold">
                          {plan.tier === 'ENTERPRISE' && (plan.price_monthly ?? 0) === 0 ? 'contract' : '/ mo'}
                        </span>
                      </div>
                      {plan.tagline && (
                        <p className="text-sm text-[var(--text-secondary)] mt-2 m-0 line-clamp-2">
                          {plan.tagline}
                        </p>
                      )}
                    </div>


                    {/* Quota Metrics Grid */}
                    <div className="p-4 rounded-xl bg-[var(--bg-elevated)]/60 border border-[var(--border-subtle)] space-y-3 text-sm font-mono">
                      <div className="flex items-center justify-between text-[var(--text-secondary)]">
                        <span className="flex items-center gap-2.5 font-sans font-medium text-[var(--text-muted)] text-sm">
                          <Users size={16} className="text-indigo-400" /> Seats:
                        </span>
                        <span className="font-bold text-[var(--text-primary)] text-sm">{formatQuota(plan.seat_limit)}</span>
                      </div>
                      <div className="flex items-center justify-between text-[var(--text-secondary)]">
                        <span className="flex items-center gap-2.5 font-sans font-medium text-[var(--text-muted)] text-sm">
                          <Target size={16} className="text-cyan-400" /> Targets:
                        </span>
                        <span className="font-bold text-[var(--text-primary)] text-sm">{formatQuota(plan.max_targets)}</span>
                      </div>
                      <div className="flex items-center justify-between text-[var(--text-secondary)]">
                        <span className="flex items-center gap-2.5 font-sans font-medium text-[var(--text-muted)] text-sm">
                          <Clock size={16} className="text-amber-400" /> Daily Scans:
                        </span>
                        <span className="font-bold text-[var(--text-primary)] text-sm">{formatQuota(plan.max_scans_per_day)}</span>
                      </div>
                      <div className="flex items-center justify-between text-[var(--text-secondary)]">
                        <span className="flex items-center gap-2.5 font-sans font-medium text-[var(--text-muted)] text-sm">
                          <Activity size={16} className="text-emerald-400" /> Monthly Scans:
                        </span>
                        <span className="font-bold text-[var(--text-primary)] text-sm">{formatQuota(plan.max_scans_per_month)}</span>
                      </div>
                    </div>
                  </div>

                  {/* Actions Area */}
                  <div className="space-y-3 pt-2">
                    <button
                      type="button"
                      onClick={() => handleOpenEntitlements(plan)}
                      className="w-full py-3 px-4 rounded-xl bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-primary)] border border-[var(--border-default)] text-sm font-bold flex items-center justify-center gap-2 transition cursor-pointer shadow-2xs"
                    >
                      <Sliders size={15} className="text-indigo-400" />
                      <span>Configure Feature Matrix ({activeFeatures} gates)</span>
                    </button>
                    <div className="flex items-center gap-2.5">
                      <button
                        type="button"
                        onClick={() => handleOpenEditModal(plan)}
                        className="flex-1 py-2.5 px-3 rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] hover:bg-[var(--bg-hover)] text-[var(--text-secondary)] text-sm font-semibold flex items-center justify-center gap-1.5 transition cursor-pointer shadow-2xs"
                      >
                        <Edit2 size={14} />
                        <span>Edit Quotas</span>
                      </button>
                      {isActive ? (
                        <button
                          type="button"
                          onClick={() => handleOpenDeactivateModal(plan)}
                          className="py-2.5 px-3.5 rounded-xl border border-[var(--border-default)] hover:border-amber-500/40 bg-[var(--bg-card)] hover:bg-amber-500/10 text-[var(--text-muted)] hover:text-amber-400 text-sm font-semibold flex items-center justify-center gap-1.5 transition cursor-pointer shadow-2xs"
                        >
                          <Power size={14} className="text-amber-400" />
                          <span>Deactivate</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleOpenReactivateModal(plan)}
                          className="py-2.5 px-3.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 text-sm font-bold flex items-center justify-center gap-1.5 transition cursor-pointer shadow-2xs"
                        >
                          <RotateCcw size={14} />
                          <span>Reactivate</span>
                        </button>
                      )}
                      {!plan.is_default && (
                        <button
                          type="button"
                          onClick={() => handleOpenDeleteModal(plan)}
                          className="py-2.5 px-3 rounded-xl border border-[var(--border-default)] hover:border-rose-500/40 bg-[var(--bg-card)] hover:bg-rose-500/10 text-[var(--text-muted)] hover:text-rose-400 text-sm font-semibold flex items-center justify-center gap-1.5 transition cursor-pointer shadow-2xs"
                          title="Delete Plan Tier"
                        >
                          <Trash2 size={14} className="text-rose-400" />
                          <span>Delete</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </section>

      {/* ── 4. Authoritative Feature Entitlements Matrix Table ───────── */}
      <section aria-labelledby="matrix-title" className="space-y-4">
        <div className="flex items-center justify-between px-0.5">
          <h2 id="matrix-title" className="text-sm font-bold uppercase tracking-wider text-[var(--text-muted)] m-0 flex items-center gap-2.5">
            <span className="size-2.5 rounded-full bg-purple-500" />
            Authoritative Feature Entitlements Matrix
          </h2>
          <span className="text-xs font-mono text-[var(--text-muted)] hidden sm:inline">Enforced Capabilities</span>
        </div>

        <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] overflow-hidden shadow-xs">
          <div className="p-6 sm:p-7 border-b border-[var(--border-subtle)] flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="size-10 rounded-xl bg-gradient-to-br from-purple-500 to-indigo-600 text-white shadow-md shadow-purple-500/25 flex items-center justify-center">
                <Layers size={20} strokeWidth={2.2} />
              </div>
              <div>
                <h3 className="text-base font-bold text-[var(--text-primary)] m-0">
                  Feature Entitlements Matrix
                </h3>
                <p className="text-sm text-[var(--text-muted)] m-0 mt-0.5">
                  Server-enforced capability gates evaluated per subscription tier
                </p>
              </div>
            </div>
            <span className="text-sm font-mono text-[var(--text-muted)]">
              <strong className="text-[var(--text-primary)] font-bold">{CANONICAL_FEATURES.length}</strong> Enforced Capabilities
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[var(--bg-elevated)] border-b border-[var(--border-subtle)] text-[var(--text-muted)] uppercase text-xs tracking-wider font-bold">
                <tr>
                  <th className="py-4 px-6">Feature Capability</th>
                  <th className="py-4 px-5">Category</th>
                  {planList.map((p) => (
                    <th key={p.id} className="py-4 px-5 text-center">
                      <div className="font-black text-sm text-[var(--text-primary)] uppercase">{p.name}</div>
                      <div className="text-xs font-mono text-[var(--text-muted)] font-normal">{p.tier}</div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {CANONICAL_FEATURES.map((feat) => (
                  <tr key={feat.code} className="hover:bg-[var(--bg-hover)] transition-colors">
                    <td className="py-4.5 px-6">
                      <div className="font-bold text-base text-[var(--text-primary)]">{feat.label}</div>
                      <div className="text-xs text-[var(--text-muted)] font-normal mt-0.5 leading-relaxed">{feat.description}</div>
                    </td>
                    <td className="py-4.5 px-5">
                      <span className="px-3 py-1 rounded-md text-xs font-bold font-mono bg-[var(--bg-elevated)] text-[var(--text-secondary)] border border-[var(--border-subtle)] uppercase">
                        {feat.category}
                      </span>
                    </td>
                    {planList.map((p) => {
                      const ent = (p.entitlements || []).find((e) => e.feature_code === feat.code);
                      const isEnabled = ent?.is_enabled ?? false;

                      return (
                        <td key={p.id} className="py-4.5 px-5 text-center">
                          {isEnabled ? (
                            <div className="inline-flex size-7 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 items-center justify-center shadow-2xs">
                              <Check size={15} strokeWidth={2.6} />
                            </div>
                          ) : (
                            <div className="inline-flex size-7 rounded-full bg-[var(--bg-elevated)] text-[var(--text-muted)] border border-[var(--border-subtle)] items-center justify-center">
                              <X size={15} strokeWidth={2.6} />
                            </div>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* ── 5. Create / Edit Plan Modal ──────────────────────── */}
      {showPlanModal && (
        <div className="fixed inset-0 z-[1100] flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="bg-[var(--bg-card)] border border-[var(--border-default)] rounded-2xl max-w-lg w-full p-6 space-y-4.5 shadow-2xl animate-in fade-in zoom-in-95 duration-150 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
              <div>
                <h3 className="text-base font-extrabold text-[var(--text-primary)] m-0">
                  {editingPlan ? `Edit Plan Tier: ${editingPlan.name}` : 'Create Subscription Plan Tier'}
                </h3>
                <p className="text-xs text-[var(--text-muted)] font-medium mt-0.5 m-0">
                  {editingPlan ? 'Modify catalog pricing, audience scope, and quota boundaries.' : 'Define a new commercial tier in the Pentoolkit catalog.'}
                </p>
              </div>
            </div>

            {/* Affected Organization Notice */}
            {editingPlan && assignedOrgsCount > 0 && (
              <div className="p-3 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-start gap-2.5 text-xs text-indigo-300">
                <Info size={16} className="text-indigo-400 shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold text-[var(--text-primary)]">{assignedOrgsCount} organization{assignedOrgsCount === 1 ? '' : 's'}</span> currently use this plan. Changes to quotas will affect their effective limits unless tenant-specific overrides exist.
                </div>
              </div>
            )}

            {/* Lower-Limit Warning Advisory */}
            {isLoweringQuotas && (
              <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-start gap-2.5 text-xs text-amber-300">
                <AlertTriangle size={16} className="text-amber-400 shrink-0 mt-0.5" />
                <div>
                  <div className="font-bold text-amber-400">Advisory: Lowering Plan Quota Limits</div>
                  <div className="mt-0.5 text-amber-200/90 font-medium">
                    Some assigned organizations may become over limit. Existing resources and history remain safe, but creating new assets or scans may be blocked until usage complies with the new quota.
                  </div>
                </div>
              </div>
            )}

            <form onSubmit={handleSavePlan} className="space-y-4 text-xs">
              <div>
                <label htmlFor="admin-plan-name" className="block text-[var(--text-secondary)] font-bold mb-1.5">
                  Plan Display Name *
                </label>
                <input
                  id="admin-plan-name"
                  name="name"
                  type="text"
                  required
                  placeholder="e.g. Enterprise Advanced or Pro Researcher"
                  value={planName}
                  onChange={(e) => setPlanName(e.target.value)}
                  className={`w-full px-3 py-2.5 bg-[var(--bg-elevated)] border rounded-xl text-[var(--text-primary)] focus:outline-none font-semibold ${
                    isDuplicateName ? 'border-rose-400 focus:border-rose-500' : 'border-[var(--border-default)] focus:border-indigo-500'
                  }`}
                />
                {isDuplicateName && (
                  <span className="text-[11px] text-rose-400 font-bold mt-1 block">
                    A plan with this name already exists in the catalog.
                  </span>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="admin-plan-tier" className="block text-[var(--text-secondary)] font-bold mb-1.5">
                    Tier Category *
                  </label>
                  <select
                    id="admin-plan-tier"
                    name="tier"
                    value={planTier}
                    onChange={(e) => setPlanTier(e.target.value)}
                    className="w-full px-3 py-2.5 bg-[var(--bg-elevated)] border border-[var(--border-default)] rounded-xl text-[var(--text-primary)] focus:outline-none focus:border-indigo-500 font-semibold"
                  >
                    <option value="FREE">FREE</option>
                    <option value="PRO">PRO</option>
                    <option value="ENTERPRISE">ENTERPRISE</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="admin-plan-audience" className="block text-[var(--text-secondary)] font-bold mb-1.5">
                    Target Audience *
                  </label>
                  <select
                    id="admin-plan-audience"
                    name="audience"
                    value={planAudience}
                    onChange={(e) => setPlanAudience(e.target.value as 'business' | 'individual' | 'all')}
                    className="w-full px-3 py-2.5 bg-[var(--bg-elevated)] border border-[var(--border-default)] rounded-xl text-[var(--text-primary)] focus:outline-none focus:border-indigo-500 font-semibold"
                  >
                    <option value="business">Business / Team Workspace</option>
                    <option value="individual">Individual / Solo Researcher</option>
                    <option value="all">All Audiences</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="admin-plan-price" className="block text-[var(--text-secondary)] font-bold mb-1">
                    Catalog Price (₹ / Month INR)
                  </label>
                  <input
                    id="admin-plan-price"
                    name="priceMonthly"
                    type="number"
                    min="0"
                    value={priceMonthly}
                    onChange={(e) => setPriceMonthly(Math.max(0, parseInt(e.target.value, 10) || 0))}
                    className="w-full px-3 py-2 bg-[var(--bg-elevated)] border border-[var(--border-default)] rounded-xl text-[var(--text-primary)] font-mono font-bold focus:outline-none focus:border-indigo-500"
                  />
                  <span className="text-[10px] text-[var(--text-muted)] font-medium leading-tight block mt-1">
                    Standard monthly tier price in Indian Rupees (INR).
                  </span>
                </div>

                <div className="flex flex-col justify-between">
                  <div>
                    <label htmlFor="admin-plan-seats" className="block text-[var(--text-secondary)] font-bold mb-1">
                      Seat Limit (Members)
                    </label>
                    <input
                      id="admin-plan-seats"
                      name="seatLimit"
                      type="number"
                      min="1"
                      disabled={unlimitedSeats}
                      placeholder={unlimitedSeats ? 'Unlimited' : 'e.g. 10'}
                      value={seatLimit}
                      onChange={(e) => setSeatLimit(e.target.value)}
                      className="w-full px-3 py-2 bg-[var(--bg-elevated)] border border-[var(--border-default)] rounded-xl text-[var(--text-primary)] font-mono font-bold focus:outline-none focus:border-indigo-500 disabled:opacity-50"
                    />
                  </div>
                  <label className="flex items-center gap-1.5 mt-1 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={unlimitedSeats}
                      onChange={(e) => setUnlimitedSeats(e.target.checked)}
                      className="rounded border-[var(--border-default)] text-indigo-600 focus:ring-0 cursor-pointer"
                    />
                    <span className="text-[11px] font-bold text-[var(--text-secondary)]">Unlimited Seats</span>
                  </label>
                </div>
              </div>

              {/* Resource Quotas Grid */}
              <div className="grid grid-cols-3 gap-3 pt-2 border-t border-[var(--border-subtle)]">
                <div>
                  <label htmlFor="admin-plan-targets" className="block text-[var(--text-secondary)] font-bold mb-1">
                    Targets Limit
                  </label>
                  <input
                    id="admin-plan-targets"
                    name="maxTargets"
                    type="number"
                    min="1"
                    disabled={unlimitedTargets}
                    placeholder={unlimitedTargets ? 'Unlimited' : 'e.g. 50'}
                    value={maxTargets}
                    onChange={(e) => setMaxTargets(e.target.value)}
                    className="w-full px-2.5 py-1.5 bg-[var(--bg-elevated)] border border-[var(--border-default)] rounded-xl text-[var(--text-primary)] font-mono font-bold focus:outline-none focus:border-indigo-500 disabled:opacity-50 text-xs"
                  />
                  <label className="flex items-center gap-1.5 mt-1 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={unlimitedTargets}
                      onChange={(e) => setUnlimitedTargets(e.target.checked)}
                      className="rounded border-[var(--border-default)] text-indigo-600 focus:ring-0 cursor-pointer"
                    />
                    <span className="text-[10px] font-bold text-[var(--text-secondary)]">Unlimited</span>
                  </label>
                </div>

                <div>
                  <label htmlFor="admin-plan-daily-scans" className="block text-[var(--text-secondary)] font-bold mb-1">
                    Daily Scans
                  </label>
                  <input
                    id="admin-plan-daily-scans"
                    name="dailyScans"
                    type="number"
                    min="1"
                    disabled={unlimitedDailyScans}
                    placeholder={unlimitedDailyScans ? 'Unlimited' : 'e.g. 20'}
                    value={dailyScans}
                    onChange={(e) => setDailyScans(e.target.value)}
                    className="w-full px-2.5 py-1.5 bg-[var(--bg-elevated)] border border-[var(--border-default)] rounded-xl text-[var(--text-primary)] font-mono font-bold focus:outline-none focus:border-indigo-500 disabled:opacity-50 text-xs"
                  />
                  <label className="flex items-center gap-1.5 mt-1 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={unlimitedDailyScans}
                      onChange={(e) => setUnlimitedDailyScans(e.target.checked)}
                      className="rounded border-[var(--border-default)] text-indigo-600 focus:ring-0 cursor-pointer"
                    />
                    <span className="text-[10px] font-bold text-[var(--text-secondary)]">Unlimited</span>
                  </label>
                </div>

                <div>
                  <label htmlFor="admin-plan-monthly-scans" className="block text-[var(--text-secondary)] font-bold mb-1">
                    Monthly Scans
                  </label>
                  <input
                    id="admin-plan-monthly-scans"
                    name="monthlyScans"
                    type="number"
                    min="1"
                    disabled={unlimitedMonthlyScans}
                    placeholder={unlimitedMonthlyScans ? 'Unlimited' : 'e.g. 500'}
                    value={monthlyScans}
                    onChange={(e) => setMonthlyScans(e.target.value)}
                    className="w-full px-2.5 py-1.5 bg-[var(--bg-elevated)] border border-[var(--border-default)] rounded-xl text-[var(--text-primary)] font-mono font-bold focus:outline-none focus:border-indigo-500 disabled:opacity-50 text-xs"
                  />
                  <label className="flex items-center gap-1.5 mt-1 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={unlimitedMonthlyScans}
                      onChange={(e) => setUnlimitedMonthlyScans(e.target.checked)}
                      className="rounded border-[var(--border-default)] text-indigo-600 focus:ring-0 cursor-pointer"
                    />
                    <span className="text-[10px] font-bold text-[var(--text-secondary)]">Unlimited</span>
                  </label>
                </div>
              </div>

              <div>
                <label htmlFor="admin-plan-tagline" className="block text-[var(--text-secondary)] font-bold mb-1.5">
                  Marketing Tagline
                </label>
                <input
                  id="admin-plan-tagline"
                  name="tagline"
                  type="text"
                  placeholder="e.g. Dedicated security workspace for fast-growing engineering teams"
                  value={planTagline}
                  onChange={(e) => setPlanTagline(e.target.value)}
                  className="w-full px-3 py-2 bg-[var(--bg-elevated)] border border-[var(--border-default)] rounded-xl text-[var(--text-primary)] focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div className="pt-2">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isDefault}
                    onChange={(e) => setIsDefault(e.target.checked)}
                    className="rounded border-[var(--border-default)] text-indigo-600 focus:ring-0 cursor-pointer"
                  />
                  <span className="text-xs font-bold text-[var(--text-primary)]">
                    Set as Default Signup Tier for {planAudience === 'individual' ? 'Individual' : 'Business'} Audience
                  </span>
                </label>
                <p className="text-[11px] text-[var(--text-muted)] font-medium mt-0.5 ml-6">
                  When new {planAudience === 'individual' ? 'users' : 'organizations'} register without a specific tier, this plan is assigned automatically.
                </p>
              </div>

              <div className="flex justify-end gap-2.5 pt-3 border-t border-[var(--border-subtle)]">
                <button
                  type="button"
                  onClick={() => setShowPlanModal(false)}
                  className="px-4 py-2 text-xs font-bold rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-secondary)] transition-all cursor-pointer shadow-2xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createPlanMutation.isPending || updatePlanMutation.isPending || isDuplicateName}
                  className="px-4 py-2 text-xs font-bold rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white shadow-md shadow-indigo-500/25 transition-all cursor-pointer disabled:opacity-50"
                >
                  {createPlanMutation.isPending || updatePlanMutation.isPending ? 'Saving Plan...' : 'Save Plan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── 6. Deactivate Plan Confirmation Modal ─────────────── */}
      {deactivatingPlan && (
        <div className="fixed inset-0 z-[1100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-[var(--bg-card)] rounded-2xl border border-[var(--border-default)] shadow-2xl max-w-lg w-full p-6 space-y-4.5 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
              <div className="flex items-center gap-2.5">
                <div className="size-8 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400">
                  <Power size={16} />
                </div>
                <h2 className="text-base sm:text-lg font-bold text-[var(--text-primary)] m-0">
                  Deactivate Plan: {deactivatingPlan.name}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setDeactivatingPlan(null)}
                className="p-1 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] cursor-pointer"
              >
                <XCircle size={18} />
              </button>
            </div>

            <div className="p-4 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] space-y-2 text-xs">
              <p className="text-[var(--text-primary)] font-semibold m-0 leading-relaxed">
                This plan will no longer be available for new assignments. Existing organizations currently using it will remain on the plan without disruption.
              </p>
              <div className="flex items-center gap-2 pt-2 border-t border-[var(--border-subtle)] text-[var(--text-muted)]">
                <Building size={13} className="text-[var(--text-muted)]" />
                <span>
                  <strong className="font-bold text-[var(--text-primary)]">{deactivatingPlan.organizations_count ?? deactivatingPlan.active_org_count ?? 0} organizations</strong> currently use this plan.
                </span>
              </div>
            </div>

            {/* Default Plan Replacement Selection */}
            {deactivatingPlan.is_default && (
              <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/25 text-amber-300 text-xs space-y-2.5">
                <div className="flex items-center gap-1.5 font-bold">
                  <AlertTriangle size={14} className="text-amber-400" />
                  <span>Default Plan Deactivation Guard</span>
                </div>
                <p className="m-0 text-amber-200/90 leading-relaxed">
                  &quot;{deactivatingPlan.name}&quot; is currently the default plan for the <strong>{deactivatingPlan.audience}</strong> audience.
                  Please designate an active replacement default plan before deactivating.
                </p>

                <div>
                  <label className="block text-amber-300 font-bold mb-1">
                    Replacement Default Plan:
                  </label>
                  {planList.filter((p) => p.id !== deactivatingPlan.id && p.is_active !== false && p.audience === deactivatingPlan.audience).length === 0 ? (
                    <div className="p-2.5 rounded-lg bg-rose-500/15 border border-rose-500/30 text-rose-300 text-[11px] font-semibold">
                      No other active plans exist for the {deactivatingPlan.audience} audience. Please create or activate another plan before deactivating this default.
                    </div>
                  ) : (
                    <select
                      value={replacementDefaultPlanId}
                      onChange={(e) => setReplacementDefaultPlanId(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-amber-500/30 bg-[var(--bg-elevated)] text-[var(--text-primary)] font-medium text-xs focus:outline-hidden"
                    >
                      {planList
                        .filter((p) => p.id !== deactivatingPlan.id && p.is_active !== false && p.audience === deactivatingPlan.audience)
                        .map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name} ({p.tier} · ${p.price_monthly ?? 0}/mo)
                          </option>
                        ))}
                    </select>
                  )}
                </div>
              </div>
            )}

            <div>
              <label className="block text-[var(--text-secondary)] font-bold mb-1 text-xs">
                Administrative Reason (Recorded in audit logs)
              </label>
              <input
                type="text"
                value={lifecycleReason}
                onChange={(e) => setLifecycleReason(e.target.value)}
                placeholder="e.g. Deprecating legacy tier in favor of Business Pro"
                className="w-full px-3 py-2 rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] text-[var(--text-primary)] focus:outline-hidden focus:border-indigo-500 text-xs font-medium"
              />
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-[var(--border-subtle)]">
              <button
                type="button"
                onClick={() => setDeactivatingPlan(null)}
                className="px-4 py-2 text-xs font-bold rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-secondary)] transition-all cursor-pointer shadow-2xs"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDeactivate}
                disabled={
                  updateStatusMutation.isPending ||
                  Boolean(
                    deactivatingPlan.is_default &&
                    planList.filter((p) => p.id !== deactivatingPlan.id && p.is_active !== false && p.audience === deactivatingPlan.audience).length === 0
                  )
                }
                className="py-2 px-4 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs shadow-xs transition disabled:opacity-50 cursor-pointer"
              >
                {updateStatusMutation.isPending ? 'Deactivating...' : 'Confirm Deactivation'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── 7. Reactivate Plan Modal ──────────────────────────── */}
      {reactivatingPlan && (
        <div className="fixed inset-0 z-[1100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-[var(--bg-card)] rounded-2xl border border-[var(--border-default)] shadow-2xl max-w-md w-full p-6 space-y-4.5 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
              <div className="flex items-center gap-2.5">
                <div className="size-8 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
                  <RotateCcw size={16} />
                </div>
                <h2 className="text-base sm:text-lg font-bold text-[var(--text-primary)] m-0">
                  Reactivate Plan: {reactivatingPlan.name}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setReactivatingPlan(null)}
                className="p-1 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] cursor-pointer"
              >
                <XCircle size={18} />
              </button>
            </div>

            <p className="text-xs text-[var(--text-secondary)] leading-relaxed m-0">
              Reactivating <strong className="text-[var(--text-primary)] font-bold">&quot;{reactivatingPlan.name}&quot;</strong> will restore its eligibility for new tenant assignments and customer plan selection while preserving all existing configurations.
            </p>

            <div>
              <label className="block text-[var(--text-secondary)] font-bold mb-1 text-xs">
                Administrative Reason (Recorded in audit logs)
              </label>
              <input
                type="text"
                value={lifecycleReason}
                onChange={(e) => setLifecycleReason(e.target.value)}
                placeholder="e.g. Reintroducing plan for enterprise onboarding"
                className="w-full px-3 py-2 rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] text-[var(--text-primary)] focus:outline-hidden focus:border-indigo-500 text-xs font-medium"
              />
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-[var(--border-subtle)]">
              <button
                type="button"
                onClick={() => setReactivatingPlan(null)}
                className="px-4 py-2 text-xs font-bold rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-secondary)] transition-all cursor-pointer shadow-2xs"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmReactivate}
                disabled={updateStatusMutation.isPending}
                className="py-2 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-xs shadow-xs transition disabled:opacity-50 cursor-pointer"
              >
                {updateStatusMutation.isPending ? 'Reactivating...' : 'Confirm Reactivation'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── 7b. Delete Plan Confirmation Modal ─────────────────── */}
      {deletingPlan && (
        <div className="fixed inset-0 z-[1100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-[var(--bg-card)] rounded-2xl border border-[var(--border-default)] shadow-2xl max-w-md w-full p-6 space-y-4.5 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
              <div className="flex items-center gap-2.5">
                <div className="size-8 rounded-xl bg-rose-500/10 border border-rose-500/20 flex items-center justify-center text-rose-400">
                  <Trash2 size={16} />
                </div>
                <h2 className="text-base sm:text-lg font-bold text-[var(--text-primary)] m-0">
                  Delete Plan: {deletingPlan.name}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setDeletingPlan(null)}
                className="p-1 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] cursor-pointer"
              >
                <XCircle size={18} />
              </button>
            </div>

            <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs space-y-2">
              <p className="font-semibold m-0 leading-relaxed text-rose-200">
                Are you sure you want to permanently delete <strong className="text-white font-bold">&quot;{deletingPlan.name}&quot;</strong>?
              </p>
              <p className="m-0 text-rose-300/80 leading-relaxed">
                Any organizations currently on this plan will automatically be migrated to the default Free tier for their audience.
              </p>
              <div className="flex items-center gap-2 pt-2 border-t border-rose-500/20 text-rose-300/90 font-medium">
                <Building size={13} className="text-rose-400" />
                <span>
                  <strong className="text-white font-bold">{deletingPlan.organizations_count ?? deletingPlan.active_org_count ?? 0} organization(s)</strong> will be migrated.
                </span>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-[var(--border-subtle)]">
              <button
                type="button"
                onClick={() => setDeletingPlan(null)}
                className="px-4 py-2 text-xs font-bold rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-secondary)] transition-all cursor-pointer shadow-2xs"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                disabled={deletePlanMutation.isPending}
                className="py-2 px-4 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs shadow-xs transition disabled:opacity-50 cursor-pointer flex items-center gap-1.5"
              >
                <Trash2 size={13} />
                <span>{deletePlanMutation.isPending ? 'Deleting...' : 'Confirm Delete'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── 8. Configure Entitlements Modal ──────────────────── */}
      {selectedPlanForEntitlements && (
        <div className="fixed inset-0 z-[1100] flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="bg-[var(--bg-card)] border border-[var(--border-default)] rounded-2xl max-w-xl w-full p-6 space-y-4 shadow-2xl animate-in fade-in zoom-in-95 duration-150 max-h-[90vh] overflow-y-auto">
            <div className="border-b border-[var(--border-subtle)] pb-3">
              <div className="flex items-center gap-2.5">
                <h3 className="text-base font-extrabold text-[var(--text-primary)] m-0">
                  Feature Entitlements: {selectedPlanForEntitlements.name}
                </h3>
                <span className="px-2.5 py-0.5 rounded-md text-[11px] font-mono font-bold uppercase tracking-wider bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                  {selectedPlanForEntitlements.tier}
                </span>
              </div>
              <p className="text-xs text-[var(--text-muted)] font-medium mt-0.5 m-0">
                Toggle the server-enforced security capabilities provisioned for this subscription tier.
              </p>
            </div>

            {/* Presets Action Bar */}
            <div className="flex items-center gap-2 pb-1 text-xs">
              <span className="text-xs font-bold text-[var(--text-muted)]">Presets:</span>
              <button
                type="button"
                onClick={handleSelectAll}
                className="px-2.5 py-1 text-xs font-bold rounded-lg bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-primary)] border border-[var(--border-default)] transition cursor-pointer shadow-2xs"
              >
                Select All
              </button>
              <button
                type="button"
                onClick={handleDeselectAll}
                className="px-2.5 py-1 text-xs font-bold rounded-lg bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-primary)] border border-[var(--border-default)] transition cursor-pointer shadow-2xs"
              >
                Deselect All
              </button>
              <button
                type="button"
                onClick={handleCoreBaseline}
                className="px-2.5 py-1 text-xs font-bold rounded-lg bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-400 border border-indigo-500/20 transition cursor-pointer shadow-2xs"
              >
                Core Baseline
              </button>
            </div>

            {/* Grouped Feature Matrix */}
            <div className="space-y-4 max-h-[50vh] overflow-y-auto pr-1">
              {FEATURE_CATEGORIES.map((category) => {
                const categoryFeatures = CANONICAL_FEATURES.filter((f) => f.category === category);
                if (categoryFeatures.length === 0) return null;

                return (
                  <div key={category} className="space-y-2">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)] px-1">
                      {category}
                    </div>
                    <div className="space-y-2">
                      {categoryFeatures.map((feat) => {
                        const checked = activeEntitlements[feat.code] ?? false;
                        return (
                          <label
                            key={feat.code}
                            htmlFor={`feat-${feat.code}`}
                            className="flex items-center justify-between p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] hover:border-indigo-500/40 cursor-pointer text-xs transition"
                          >
                            <div className="pr-4">
                              <div className="font-bold text-[var(--text-primary)]">{feat.label}</div>
                              <div className="text-[11px] text-[var(--text-muted)] font-medium mt-0.5">
                                {feat.description}
                              </div>
                              <div className="text-[10px] text-[var(--text-muted)] font-mono mt-0.5">
                                {feat.code}
                              </div>
                            </div>
                            <input
                              id={`feat-${feat.code}`}
                              name={`feature-${feat.code}`}
                              type="checkbox"
                              checked={checked}
                              onChange={(e) =>
                                setActiveEntitlements((prev) => ({
                                  ...prev,
                                  [feat.code]: e.target.checked,
                                }))
                              }
                              className="size-4 rounded border-[var(--border-default)] text-indigo-600 focus:ring-0 cursor-pointer shrink-0"
                            />
                          </label>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="flex justify-end gap-2.5 pt-3 border-t border-[var(--border-subtle)]">
              <button
                type="button"
                onClick={() => setSelectedPlanForEntitlements(null)}
                className="px-4 py-2 text-xs font-bold rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-secondary)] transition-all cursor-pointer shadow-2xs"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveEntitlements}
                disabled={updateEntitlementsMutation.isPending}
                className="px-4 py-2 text-xs font-bold rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white shadow-md shadow-indigo-500/25 transition-all cursor-pointer disabled:opacity-50"
              >
                {updateEntitlementsMutation.isPending ? 'Saving Entitlements...' : 'Save Entitlements'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
