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
} from 'lucide-react';
import { useToast } from '@/contexts/toast-context';
import {
  usePlatformPlans,
  useCreatePlatformPlan,
  useUpdatePlatformPlan,
  useUpdatePlanEntitlements,
  useUpdatePlatformPlanStatus,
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

  // Filter State: ALL | ACTIVE | INACTIVE
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'INACTIVE'>('ALL');

  // Create / Edit Plan Modal State
  const [showPlanModal, setShowPlanModal] = useState(false);
  const [editingPlan, setEditingPlan] = useState<PlatformPlan | null>(null);
  const [planName, setPlanName] = useState('');
  const [planTier, setPlanTier] = useState('FREE');
  const [planAudience, setPlanAudience] = useState<'business' | 'individual' | 'all'>('business');
  const [planTagline, setPlanTagline] = useState('');
  const [planDescription, setPlanDescription] = useState('');
  const [priceMonthly, setPriceMonthly] = useState(0);
  const [isDefault, setIsDefault] = useState(false);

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

  // Deactivation / Reactivation Lifecycle Modal State
  const [deactivatingPlan, setDeactivatingPlan] = useState<PlatformPlan | null>(null);
  const [reactivatingPlan, setReactivatingPlan] = useState<PlatformPlan | null>(null);
  const [lifecycleReason, setLifecycleReason] = useState('');
  const [replacementDefaultPlanId, setReplacementDefaultPlanId] = useState('');

  const planList = Array.isArray(plans) ? plans : [];

  const filteredPlans = planList.filter((p) => {
    const isActive = p.is_active !== false;
    if (statusFilter === 'ACTIVE') return isActive;
    if (statusFilter === 'INACTIVE') return !isActive;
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
    <div className="flex flex-col gap-6 w-full pb-16">
      <div className="w-full admin-card p-6 shadow-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="size-8 rounded-xl bg-indigo-50 border border-indigo-200 flex items-center justify-center text-[#4F46E5] shadow-2xs">
              <CreditCard size={18} strokeWidth={2.2} />
            </div>
            <h1 className="text-xl sm:text-2xl admin-title m-0">Subscription Plans &amp; Quotas</h1>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 text-[10px] font-mono font-bold uppercase tracking-wider rounded-md bg-indigo-50 text-[#4F46E5] border border-indigo-200 shadow-2xs">
              Catalog Governance
            </span>
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500">
              <span className="size-2 rounded-full bg-emerald-500" />
              {activePlansCount} Active · {inactivePlansCount} Inactive
            </span>
          </div>
          <p className="text-xs admin-subtitle mt-1.5 m-0 leading-relaxed max-w-2xl">
            Commercial tier modeling, seat provisioning, scan quotas, feature flag entitlements, and lifecycle activation.
          </p>
        </div>
        <div className="flex items-center gap-2.5 self-start sm:self-auto">
          <button type="button" onClick={() => refetch()} className="admin-btn-secondary">
            <RefreshCw size={13} strokeWidth={2.2} className={isLoading ? 'animate-spin text-[#4F46E5]' : 'text-slate-600'} />
            <span>Refresh</span>
          </button>
          <button type="button" onClick={handleOpenCreateModal} className="admin-btn-primary">
            <Plus size={14} strokeWidth={2.5} />
            <span>Create Plan Tier</span>
          </button>
        </div>
      </div>

      <section aria-labelledby="plans-kpi-title" className="w-full admin-card shadow-xs overflow-hidden">
        <h2 id="plans-kpi-title" className="sr-only">Plan Metrics</h2>
        <div className="grid grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
          <div className="p-6 flex flex-col justify-between hover:bg-slate-50/70 transition-colors border-l-4 border-l-[#1E293B]">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-600">Total Plans</span>
            <div className="my-2 font-mono text-3xl sm:text-4xl font-black text-slate-900">{planList.length}</div>
            <span className="text-xs text-slate-500 font-medium">Configured commercial catalog</span>
          </div>
          <div className="p-6 flex flex-col justify-between hover:bg-slate-50/70 transition-colors border-l-4 border-l-emerald-600">
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-700">Active Tiers</span>
            <div className="my-2 font-mono text-3xl sm:text-4xl font-black text-emerald-700">{activePlansCount}</div>
            <span className="text-xs text-slate-500 font-medium">Available for new assignments</span>
          </div>
          <div className="p-6 flex flex-col justify-between hover:bg-slate-50/70 transition-colors border-l-4 border-l-slate-400">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-600">Inactive Tiers</span>
            <div className="my-2 font-mono text-3xl sm:text-4xl font-black text-slate-700">{inactivePlansCount}</div>
            <span className="text-xs text-slate-500 font-medium">Grandfathered existing use</span>
          </div>
          <div className="p-6 flex flex-col justify-between hover:bg-slate-50/70 transition-colors border-l-4 border-l-[#7E22CE]">
            <span className="text-xs font-bold uppercase tracking-wider text-[#7E22CE]">Enterprise Tiers</span>
            <div className="my-2 font-mono text-3xl sm:text-4xl font-black text-[#7E22CE]">{planList.filter((p) => p.tier?.toUpperCase() === 'ENTERPRISE').length}</div>
            <span className="text-xs text-slate-500 font-medium">Custom enterprise tiers</span>
          </div>
        </div>
      </section>

      <div className="flex items-center justify-between gap-4">
        <div className="inline-flex items-center p-1 bg-slate-100/80 rounded-xl border border-slate-200">
          <button type="button" onClick={() => setStatusFilter('ALL')} className={`px-3.5 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${statusFilter === 'ALL' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'}`}>All Plans ({planList.length})</button>
          <button type="button" onClick={() => setStatusFilter('ACTIVE')} className={`px-3.5 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${statusFilter === 'ACTIVE' ? 'bg-white text-emerald-700 shadow-xs' : 'text-slate-600 hover:text-slate-900'}`}>Active ({activePlansCount})</button>
          <button type="button" onClick={() => setStatusFilter('INACTIVE')} className={`px-3.5 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${statusFilter === 'INACTIVE' ? 'bg-white text-slate-800 shadow-xs' : 'text-slate-600 hover:text-slate-900'}`}>Inactive ({inactivePlansCount})</button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {isLoading ? (
          <div className="col-span-full py-16 text-center text-slate-600">
            <RefreshCw size={24} className="animate-spin mx-auto mb-3 text-[#4F46E5]" />
            <span className="font-bold text-sm text-slate-900">Loading subscription plans...</span>
          </div>
        ) : error ? (
          <div className="col-span-full p-6 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-center text-xs">
            Failed to load plans: {(error as { response?: { data?: { message?: string } }; message?: string })?.response?.data?.message || (error as { message?: string })?.message}
          </div>
        ) : filteredPlans.length === 0 ? (
          <div className="col-span-full py-16 text-center text-slate-600 text-xs">No {statusFilter !== 'ALL' ? statusFilter.toLowerCase() : ''} subscription plans found.</div>
        ) : (
          filteredPlans.map((plan) => {
            const activeFeatures = (plan.entitlements || []).filter((e) => e.is_enabled).length;
            const orgCount = plan.active_org_count ?? plan.organizations_count ?? 0;
            const isPersonal = plan.audience === 'individual' || plan.seat_limit === 1;
            const isActive = plan.is_active !== false;

            return (
              <div key={plan.id} className={`admin-card p-5.5 shadow-xs space-y-4.5 flex flex-col justify-between hover:border-slate-400 hover:shadow-md transition-all group ${!isActive ? 'bg-slate-50/50 border-dashed border-slate-300' : ''}`}>
                <div className="space-y-3.5">
                  <div className="flex items-center justify-between">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className={getTierBadgeClass(plan.tier)}>{plan.tier}</span>
                      <span className={isPersonal ? 'admin-badge-personal' : 'admin-badge-org'}>
                        {isPersonal ? <User size={11} /> : <Building size={11} />}
                        {isPersonal ? 'Individual' : 'Business'}
                      </span>
                      {plan.is_default && (
                        <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-emerald-50 text-[#059669] border border-emerald-200 shadow-2xs">Default</span>
                      )}
                      {isActive ? (
                        <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200">Active</span>
                      ) : (
                        <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-slate-200/80 text-slate-700 border border-slate-300">Inactive</span>
                      )}
                    </div>
                    <button onClick={() => handleOpenEditModal(plan)} className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 hover:text-slate-900 transition cursor-pointer">
                      <Edit2 size={14} />
                    </button>
                  </div>
                  <div>
                    <h3 className="text-base sm:text-lg font-bold text-slate-900 m-0 flex items-center gap-2">
                      <span>{plan.name}</span>
                      {!isActive && <span className="text-[11px] font-normal text-slate-600">(Archived)</span>}
                    </h3>
                    <div className="flex items-baseline gap-1.5 mt-1">
                      <span className="font-mono text-2xl sm:text-3xl font-black text-slate-900">{plan.tier === 'ENTERPRISE' ? 'Custom' : `$${plan.price_monthly ?? 0}`}</span>
                      <span className="text-xs text-slate-500 font-semibold">{plan.tier === 'ENTERPRISE' ? 'pricing' : '/ mo'}</span>
                    </div>
                  </div>
                  <div className="pt-3 border-t border-slate-200 space-y-2 text-xs">
                    <div className="flex items-center justify-between text-slate-600"><span className="flex items-center gap-1.5 font-medium"><Users size={13} className="text-slate-400" /> Seats:</span><span className="font-mono text-xs font-bold">{formatQuota(plan.seat_limit)}</span></div>
                    <div className="flex items-center justify-between text-slate-600"><span className="flex items-center gap-1.5 font-medium"><Target size={13} className="text-slate-400" /> Targets:</span><span className="font-mono text-xs font-bold">{formatQuota(plan.max_targets)}</span></div>
                    <div className="flex items-center justify-between text-slate-600"><span className="flex items-center gap-1.5 font-medium"><Clock size={13} className="text-slate-400" /> Daily Scans:</span><span className="font-mono text-xs font-bold">{formatQuota(plan.max_scans_per_day)}</span></div>
                    <div className="flex items-center justify-between text-slate-600"><span className="flex items-center gap-1.5 font-medium"><Activity size={13} className="text-slate-400" /> Monthly Scans:</span><span className="font-mono text-xs font-bold">{formatQuota(plan.max_scans_per_month)}</span></div>
                  </div>
                </div>
                <div className="space-y-2 mt-2 pt-3 border-t border-slate-100">
                  <button onClick={() => handleOpenEntitlements(plan)} className="w-full py-2 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-900 text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer shadow-2xs">
                    <Sliders size={13} />
                    <span>Configure Feature Matrix ({activeFeatures} gates)</span>
                  </button>
                  <div className="flex items-center gap-2">
                    <button onClick={() => handleOpenEditModal(plan)} className="flex-1 py-1.5 px-3 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold flex items-center justify-center gap-1.5 transition cursor-pointer">
                      <Edit2 size={12} />
                      <span>Edit Quotas</span>
                    </button>
                    {isActive ? (
                      <button onClick={() => handleOpenDeactivateModal(plan)} className="py-1.5 px-3 rounded-xl border border-slate-200 hover:border-amber-300 hover:bg-amber-50 text-slate-600 hover:text-amber-800 text-xs font-semibold flex items-center justify-center gap-1.5 transition cursor-pointer">
                        <Power size={12} className="text-amber-600" />
                        <span>Deactivate</span>
                      </button>
                    ) : (
                      <button onClick={() => handleOpenReactivateModal(plan)} className="py-1.5 px-3 rounded-xl border border-emerald-200 hover:bg-emerald-50 text-emerald-700 text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer">
                        <RotateCcw size={12} className="text-emerald-600" />
                        <span>Reactivate</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* ── 4. Global Entitlements Matrix Table ──────────────── */}
      <div className="admin-card overflow-hidden shadow-xs space-y-4 p-6">
        <div className="flex items-center justify-between border-b border-slate-200 pb-3">
          <div className="flex items-center gap-3">
            <div className="size-8 rounded-xl bg-purple-50 border border-purple-200 text-[#7E22CE] flex items-center justify-center">
              <Layers size={16} />
            </div>
            <div>
              <h2 className="text-sm font-extrabold uppercase tracking-wider text-slate-900 m-0">
                Authoritative Feature Entitlements Matrix
              </h2>
              <p className="text-xs text-slate-500 font-medium m-0">
                Server-enforced capability gates evaluated per subscription tier
              </p>
            </div>
          </div>
          <span className="text-xs text-slate-500 font-medium">
            {CANONICAL_FEATURES.length} Enforced Capabilities
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-100/70 border-b border-slate-200 text-slate-700 uppercase text-[10px] tracking-wider font-extrabold">
              <tr>
                <th className="py-3 px-4">Feature Capability</th>
                <th className="py-3 px-3">Category</th>
                {planList.map((p) => (
                  <th key={p.id} className="py-3 px-4 text-center">
                    <div className="font-black text-slate-900">{p.name}</div>
                    <div className="text-[10px] font-mono text-slate-500 font-normal">{p.tier}</div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/70">
              {CANONICAL_FEATURES.map((feat) => (
                <tr key={feat.code} className="hover:bg-slate-50/60 transition-colors">
                  <td className="py-3.5 px-4">
                    <div className="font-bold text-slate-900">{feat.label}</div>
                    <div className="text-[10px] text-slate-500 font-medium mt-0.5">{feat.description}</div>
                  </td>
                  <td className="py-3.5 px-3">
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-slate-700 border border-slate-200 uppercase">
                      {feat.category}
                    </span>
                  </td>
                  {planList.map((p) => {
                    const ent = (p.entitlements || []).find((e) => e.feature_code === feat.code);
                    const isEnabled = ent?.is_enabled ?? false;

                    return (
                      <td key={p.id} className="py-3.5 px-4 text-center">
                        {isEnabled ? (
                          <div className="inline-flex size-6 rounded-full bg-emerald-50 text-[#059669] border border-emerald-200 items-center justify-center">
                            <Check size={13} strokeWidth={2.5} />
                          </div>
                        ) : (
                          <div className="inline-flex size-6 rounded-full bg-slate-100 text-slate-400 border border-slate-200 items-center justify-center">
                            <X size={13} strokeWidth={2.5} />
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

      {/* ── 5. Create / Edit Plan Modal ──────────────────────── */}
      {showPlanModal && (
        <div className="fixed inset-0 z-[1100] flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-lg w-full p-6 space-y-4.5 shadow-2xl animate-in fade-in zoom-in-95 duration-150 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <h3 className="text-base font-extrabold text-slate-900 m-0">
                  {editingPlan ? `Edit Plan Tier: ${editingPlan.name}` : 'Create Subscription Plan Tier'}
                </h3>
                <p className="text-xs text-slate-500 font-medium mt-0.5 m-0">
                  {editingPlan ? 'Modify catalog pricing, audience scope, and quota boundaries.' : 'Define a new commercial tier in the Pentoolkit catalog.'}
                </p>
              </div>
            </div>

            {/* Affected Organization Notice */}
            {editingPlan && assignedOrgsCount > 0 && (
              <div className="p-3.5 rounded-xl bg-indigo-50/70 border border-indigo-200 flex items-start gap-2.5 text-xs text-indigo-950">
                <Info size={16} className="text-[#4F46E5] shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold">{assignedOrgsCount} organization{assignedOrgsCount === 1 ? '' : 's'}</span> currently use this plan. Changes to quotas will affect their effective limits unless tenant-specific overrides exist.
                </div>
              </div>
            )}

            {/* Lower-Limit Warning Advisory */}
            {isLoweringQuotas && (
              <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-300 flex items-start gap-2.5 text-xs text-amber-950">
                <AlertTriangle size={16} className="text-[#D97706] shrink-0 mt-0.5" />
                <div>
                  <div className="font-bold text-[#B45309]">Advisory: Lowering Plan Quota Limits</div>
                  <div className="mt-0.5 text-amber-900 font-medium">
                    Some assigned organizations may become over limit. Existing resources and history remain safe, but creating new assets or scans may be blocked until usage complies with the new quota.
                  </div>
                </div>
              </div>
            )}

            <form onSubmit={handleSavePlan} className="space-y-4 text-xs">
              <div>
                <label htmlFor="admin-plan-name" className="block text-slate-700 font-bold mb-1.5">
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
                  className={`w-full px-3 py-2 bg-white border rounded-xl text-slate-900 focus:outline-none font-semibold ${
                    isDuplicateName ? 'border-rose-400 focus:border-rose-500' : 'border-slate-300 focus:border-[#4F46E5]'
                  }`}
                />
                {isDuplicateName && (
                  <span className="text-[11px] text-rose-600 font-bold mt-1 block">
                    A plan with this name already exists in the catalog.
                  </span>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="admin-plan-tier" className="block text-slate-700 font-bold mb-1.5">
                    Tier Category *
                  </label>
                  <select
                    id="admin-plan-tier"
                    name="tier"
                    value={planTier}
                    onChange={(e) => setPlanTier(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-slate-900 focus:outline-none focus:border-[#4F46E5] font-semibold"
                  >
                    <option value="FREE">FREE</option>
                    <option value="PRO">PRO</option>
                    <option value="ENTERPRISE">ENTERPRISE</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="admin-plan-audience" className="block text-slate-700 font-bold mb-1.5">
                    Target Audience *
                  </label>
                  <select
                    id="admin-plan-audience"
                    name="audience"
                    value={planAudience}
                    onChange={(e) => setPlanAudience(e.target.value as 'business' | 'individual' | 'all')}
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-slate-900 focus:outline-none focus:border-[#4F46E5] font-semibold"
                  >
                    <option value="business">Business / Team Workspace</option>
                    <option value="individual">Individual / Solo Researcher</option>
                    <option value="all">All Audiences</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="admin-plan-price" className="block text-slate-700 font-bold mb-1">
                    Catalog Price ($ / Month)
                  </label>
                  <input
                    id="admin-plan-price"
                    name="priceMonthly"
                    type="number"
                    min="0"
                    value={priceMonthly}
                    onChange={(e) => setPriceMonthly(Math.max(0, parseInt(e.target.value, 10) || 0))}
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-slate-900 font-mono font-bold focus:outline-none focus:border-[#4F46E5]"
                  />
                  <span className="text-[10px] text-slate-500 font-medium leading-tight block mt-1">
                    Used for internal catalog and plan presentation. No external billing provider is connected.
                  </span>
                </div>
                <div className="flex flex-col justify-between">
                  <div>
                    <label htmlFor="admin-plan-seats" className="block text-slate-700 font-bold mb-1">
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
                      className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-slate-900 font-mono font-bold focus:outline-none focus:border-[#4F46E5] disabled:bg-slate-100 disabled:text-slate-500"
                    />
                  </div>
                  <label className="flex items-center gap-1.5 mt-1 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={unlimitedSeats}
                      onChange={(e) => setUnlimitedSeats(e.target.checked)}
                      className="rounded border-slate-300 text-[#4F46E5]"
                    />
                    <span className="text-[11px] font-bold text-slate-700">Unlimited Seats</span>
                  </label>
                </div>
              </div>

              {/* Resource Quotas Grid */}
              <div className="grid grid-cols-3 gap-3 pt-2 border-t border-slate-200">
                <div>
                  <label htmlFor="admin-plan-targets" className="block text-slate-700 font-bold mb-1">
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
                    className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-xl text-slate-900 font-mono font-bold focus:outline-none focus:border-[#4F46E5] disabled:bg-slate-100 disabled:text-slate-500 text-xs"
                  />
                  <label className="flex items-center gap-1.5 mt-1 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={unlimitedTargets}
                      onChange={(e) => setUnlimitedTargets(e.target.checked)}
                      className="rounded border-slate-300 text-[#4F46E5]"
                    />
                    <span className="text-[10px] font-bold text-slate-700">Unlimited</span>
                  </label>
                </div>

                <div>
                  <label htmlFor="admin-plan-daily-scans" className="block text-slate-700 font-bold mb-1">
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
                    className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-xl text-slate-900 font-mono font-bold focus:outline-none focus:border-[#4F46E5] disabled:bg-slate-100 disabled:text-slate-500 text-xs"
                  />
                  <label className="flex items-center gap-1.5 mt-1 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={unlimitedDailyScans}
                      onChange={(e) => setUnlimitedDailyScans(e.target.checked)}
                      className="rounded border-slate-300 text-[#4F46E5]"
                    />
                    <span className="text-[10px] font-bold text-slate-700">Unlimited</span>
                  </label>
                </div>

                <div>
                  <label htmlFor="admin-plan-monthly-scans" className="block text-slate-700 font-bold mb-1">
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
                    className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-xl text-slate-900 font-mono font-bold focus:outline-none focus:border-[#4F46E5] disabled:bg-slate-100 disabled:text-slate-500 text-xs"
                  />
                  <label className="flex items-center gap-1.5 mt-1 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={unlimitedMonthlyScans}
                      onChange={(e) => setUnlimitedMonthlyScans(e.target.checked)}
                      className="rounded border-slate-300 text-[#4F46E5]"
                    />
                    <span className="text-[10px] font-bold text-slate-700">Unlimited</span>
                  </label>
                </div>
              </div>

              <div>
                <label htmlFor="admin-plan-tagline" className="block text-slate-700 font-bold mb-1.5">
                  Marketing Tagline
                </label>
                <input
                  id="admin-plan-tagline"
                  name="tagline"
                  type="text"
                  placeholder="e.g. Dedicated security workspace for fast-growing engineering teams"
                  value={planTagline}
                  onChange={(e) => setPlanTagline(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-slate-900 focus:outline-none focus:border-[#4F46E5]"
                />
              </div>

              <div className="pt-2">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isDefault}
                    onChange={(e) => setIsDefault(e.target.checked)}
                    className="rounded border-slate-300 text-[#4F46E5]"
                  />
                  <span className="text-xs font-bold text-slate-800">
                    Set as Default Signup Tier for {planAudience === 'individual' ? 'Individual' : 'Business'} Audience
                  </span>
                </label>
                <p className="text-[11px] text-slate-500 font-medium mt-0.5 ml-6">
                  When new {planAudience === 'individual' ? 'users' : 'organizations'} register without a specific tier, this plan is assigned automatically.
                </p>
              </div>

              <div className="flex justify-end gap-2.5 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setShowPlanModal(false)}
                  className="admin-btn-secondary"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createPlanMutation.isPending || updatePlanMutation.isPending || isDuplicateName}
                  className="admin-btn-primary"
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
        <div className="fixed inset-0 z-[1100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-lg w-full p-6 space-y-4.5 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <div className="size-8 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-700">
                  <Power size={16} />
                </div>
                <h2 className="text-base sm:text-lg font-bold text-slate-900 m-0">
                  Deactivate Plan: {deactivatingPlan.name}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setDeactivatingPlan(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100"
              >
                <XCircle size={18} />
              </button>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2 text-xs">
              <p className="text-slate-800 font-semibold m-0 leading-relaxed">
                This plan will no longer be available for new assignments. Existing organizations currently using it will remain on the plan without disruption.
              </p>
              <div className="flex items-center gap-2 pt-2 border-t border-slate-200 text-slate-600">
                <Building size={13} className="text-slate-400" />
                <span>
                  <strong className="font-bold text-slate-900">{deactivatingPlan.organizations_count ?? deactivatingPlan.active_org_count ?? 0} organizations</strong> currently use this plan.
                </span>
              </div>
            </div>

            {/* Default Plan Replacement Selection */}
            {deactivatingPlan.is_default && (
              <div className="p-4 rounded-xl bg-amber-50/80 border border-amber-200 text-amber-900 text-xs space-y-2.5">
                <div className="flex items-center gap-1.5 font-bold">
                  <AlertTriangle size={14} className="text-amber-600" />
                  <span>Default Plan Deactivation Guard</span>
                </div>
                <p className="m-0 text-amber-800 leading-relaxed">
                  &quot;{deactivatingPlan.name}&quot; is currently the default plan for the <strong>{deactivatingPlan.audience}</strong> audience.
                  Please designate an active replacement default plan before deactivating.
                </p>

                <div>
                  <label className="block text-amber-950 font-bold mb-1">
                    Replacement Default Plan:
                  </label>
                  {planList.filter((p) => p.id !== deactivatingPlan.id && p.is_active !== false && p.audience === deactivatingPlan.audience).length === 0 ? (
                    <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-[11px] font-semibold">
                      No other active plans exist for the {deactivatingPlan.audience} audience. Please create or activate another plan before deactivating this default.
                    </div>
                  ) : (
                    <select
                      value={replacementDefaultPlanId}
                      onChange={(e) => setReplacementDefaultPlanId(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-amber-300 bg-white text-slate-900 font-medium text-xs focus:outline-hidden"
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
              <label className="block text-slate-700 font-bold mb-1 text-xs">
                Administrative Reason (Recorded in audit logs)
              </label>
              <input
                type="text"
                value={lifecycleReason}
                onChange={(e) => setLifecycleReason(e.target.value)}
                placeholder="e.g. Deprecating legacy tier in favor of Business Pro"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-hidden focus:border-[#4F46E5] text-slate-900 text-xs font-medium"
              />
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setDeactivatingPlan(null)}
                className="admin-btn-secondary"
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
                className="py-2 px-4 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs shadow-xs transition disabled:opacity-50 cursor-pointer"
              >
                {updateStatusMutation.isPending ? 'Deactivating...' : 'Confirm Deactivation'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── 7. Reactivate Plan Modal ──────────────────────────── */}
      {reactivatingPlan && (
        <div className="fixed inset-0 z-[1100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-md w-full p-6 space-y-4.5 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <div className="size-8 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-700">
                  <RotateCcw size={16} />
                </div>
                <h2 className="text-base sm:text-lg font-bold text-slate-900 m-0">
                  Reactivate Plan: {reactivatingPlan.name}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setReactivatingPlan(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100"
              >
                <XCircle size={18} />
              </button>
            </div>

            <p className="text-xs text-slate-700 leading-relaxed m-0">
              Reactivating <strong className="text-slate-900 font-bold">&quot;{reactivatingPlan.name}&quot;</strong> will restore its eligibility for new tenant assignments and customer plan selection while preserving all existing configurations.
            </p>

            <div>
              <label className="block text-slate-700 font-bold mb-1 text-xs">
                Administrative Reason (Recorded in audit logs)
              </label>
              <input
                type="text"
                value={lifecycleReason}
                onChange={(e) => setLifecycleReason(e.target.value)}
                placeholder="e.g. Reintroducing plan for enterprise onboarding"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-hidden focus:border-[#4F46E5] text-slate-900 text-xs font-medium"
              />
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setReactivatingPlan(null)}
                className="admin-btn-secondary"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmReactivate}
                disabled={updateStatusMutation.isPending}
                className="py-2 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-xs transition disabled:opacity-50 cursor-pointer"
              >
                {updateStatusMutation.isPending ? 'Reactivating...' : 'Confirm Reactivation'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── 8. Configure Entitlements Modal ──────────────────── */}
      {selectedPlanForEntitlements && (
        <div className="fixed inset-0 z-[1100] flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-xl w-full p-6 space-y-4 shadow-2xl animate-in fade-in zoom-in-95 duration-150 max-h-[90vh] overflow-y-auto">
            <div className="border-b border-slate-200 pb-3">
              <div className="flex items-center gap-2">
                <h3 className="text-base font-extrabold text-slate-900 m-0">
                  Feature Entitlements: {selectedPlanForEntitlements.name}
                </h3>
                <span className={getTierBadgeClass(selectedPlanForEntitlements.tier)}>
                  {selectedPlanForEntitlements.tier}
                </span>
              </div>
              <p className="text-xs text-slate-500 font-medium mt-0.5 m-0">
                Toggle the server-enforced security capabilities provisioned for this subscription tier.
              </p>
            </div>

            {/* Presets Action Bar */}
            <div className="flex items-center gap-2 pb-1 text-xs">
              <span className="text-xs font-bold text-slate-600">Presets:</span>
              <button
                type="button"
                onClick={handleSelectAll}
                className="px-2.5 py-1 text-xs font-bold rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-200 transition cursor-pointer"
              >
                Select All
              </button>
              <button
                type="button"
                onClick={handleDeselectAll}
                className="px-2.5 py-1 text-xs font-bold rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-200 transition cursor-pointer"
              >
                Deselect All
              </button>
              <button
                type="button"
                onClick={handleCoreBaseline}
                className="px-2.5 py-1 text-xs font-bold rounded-lg bg-indigo-50 hover:bg-indigo-100 text-[#4F46E5] border border-indigo-200 transition cursor-pointer"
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
                    <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 px-1">
                      {category}
                    </div>
                    <div className="space-y-2">
                      {categoryFeatures.map((feat) => {
                        const checked = activeEntitlements[feat.code] ?? false;
                        return (
                          <label
                            key={feat.code}
                            htmlFor={`feat-${feat.code}`}
                            className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-200 hover:border-indigo-400 cursor-pointer text-xs transition"
                          >
                            <div className="pr-4">
                              <div className="font-bold text-slate-900">{feat.label}</div>
                              <div className="text-[11px] text-slate-500 font-medium mt-0.5">
                                {feat.description}
                              </div>
                              <div className="text-[10px] text-slate-400 font-mono mt-0.5">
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
                              className="size-4 rounded border-slate-300 text-[#4F46E5] focus:ring-0 cursor-pointer shrink-0"
                            />
                          </label>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="flex justify-end gap-2.5 pt-3 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setSelectedPlanForEntitlements(null)}
                className="admin-btn-secondary"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveEntitlements}
                disabled={updateEntitlementsMutation.isPending}
                className="admin-btn-primary"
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
