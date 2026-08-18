// Path: src/app/admin/plans/page.tsx
// Authoritative Pentoolkit V2 Plans & Entitlements Governance (FE-V2-PLATFORM-ADMIN-3)

'use client';

import React, { useState } from 'react';
import {
  CreditCard,
  Plus,
  Edit2,
  Sliders,
  Check,
  X,
  Layers,
  Sparkles,
  Shield,
  RefreshCw,
  Zap,
  Users,
  Activity,
  ChevronRight,
  Search,
} from 'lucide-react';
import {
  usePlatformPlans,
  useCreatePlatformPlan,
  useUpdatePlatformPlan,
  useUpdatePlanEntitlements,
} from '@/features/platform-admin/hooks/use-platform-admin';
import type { PlatformPlan } from '@/features/platform-admin/types';
import { useToast } from '@/contexts/toast-context';

const KNOWN_FEATURES = [
  { code: 'scanners.core', label: 'Core Security Scanners', category: 'Scanners' },
  { code: 'scanners.advanced', label: 'Advanced Heavy Scanners', category: 'Scanners' },
  { code: 'scans.automated', label: 'Automated & Scheduled Scans', category: 'Automation' },
  { code: 'scans.bulk', label: 'Bulk & Multi-Target Scans', category: 'Automation' },
  { code: 'scans.concurrency', label: 'High Concurrency Pipeline', category: 'Execution' },
  { code: 'scans.raw_output', label: 'Raw Tool CLI Outputs & Artifacts', category: 'Reporting' },
  { code: 'findings.retest', label: 'Finding Retest Verification', category: 'Remediation' },
  { code: 'findings.sla_tracking', label: 'SLA Tracking & Alerts', category: 'Compliance' },
  { code: 'ai_insights', label: 'AI Vulnerability Analysis & Insights', category: 'Intelligence' },
  { code: 'findings.export_pdf', label: 'Executive PDF Report Export', category: 'Reporting' },
  { code: 'findings.export_csv', label: 'CSV / JSON Data Export', category: 'Reporting' },
  { code: 'api.access', label: 'REST API & Webhooks Access', category: 'Integration' },
  { code: 'sso.saml', label: 'Enterprise SAML / OIDC SSO', category: 'Security' },
  { code: 'audit.immutable', label: 'Immutable Audit Logging', category: 'Security' },
];

export default function AdminPlansPage() {
  const { success, error: showError } = useToast();
  const { data: plans, isLoading, error, refetch } = usePlatformPlans();

  const createPlanMutation = useCreatePlatformPlan();
  const updatePlanMutation = useUpdatePlatformPlan();
  const updateEntitlementsMutation = useUpdatePlanEntitlements();

  // Create / Edit Plan Modal State
  const [showPlanModal, setShowPlanModal] = useState(false);
  const [editingPlan, setEditingPlan] = useState<PlatformPlan | null>(null);
  const [planName, setPlanName] = useState('');
  const [planTier, setPlanTier] = useState('FREE');
  const [planAudience, setPlanAudience] = useState('individual');
  const [priceMonthly, setPriceMonthly] = useState(0);
  const [maxSeats, setMaxSeats] = useState(1);
  const [maxScans, setMaxScans] = useState(50);
  const [dailyScans, setDailyScans] = useState(4);
  const [maxTargets, setMaxTargets] = useState(10);

  // Entitlements Matrix Modal State
  const [selectedPlanForEntitlements, setSelectedPlanForEntitlements] = useState<PlatformPlan | null>(null);
  const [activeEntitlements, setActiveEntitlements] = useState<Record<string, boolean>>({});

  const handleOpenCreateModal = () => {
    setEditingPlan(null);
    setPlanName('');
    setPlanTier('FREE');
    setPlanAudience('individual');
    setPriceMonthly(0);
    setMaxSeats(1);
    setMaxScans(50);
    setDailyScans(4);
    setMaxTargets(10);
    setShowPlanModal(true);
  };

  const handleOpenEditModal = (plan: PlatformPlan) => {
    setEditingPlan(plan);
    setPlanName(plan.name);
    setPlanTier(plan.tier);
    setPlanAudience(plan.audience || (plan.seat_limit === 1 ? 'individual' : 'business'));
    setPriceMonthly(plan.price_monthly ?? 0);
    setMaxSeats(plan.seat_limit ?? plan.max_seats ?? 1);
    setMaxScans(plan.max_scans_per_month ?? 50);
    setDailyScans(plan.max_scans_per_day ?? 4);
    setMaxTargets(plan.max_targets ?? 10);
    setShowPlanModal(true);
  };

  const handleOpenEntitlements = (plan: PlatformPlan) => {
    setSelectedPlanForEntitlements(plan);
    const map: Record<string, boolean> = {};
    if (plan.entitlements) {
      for (const ent of plan.entitlements) {
        map[ent.feature_code] = ent.is_enabled;
      }
    }
    setActiveEntitlements(map);
  };

  const handleSavePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingPlan) {
        await updatePlanMutation.mutateAsync({
          planId: editingPlan.id,
          payload: {
            name: planName,
            tier: planTier,
            audience: planAudience,
            price_monthly: priceMonthly,
            seat_limit: maxSeats,
            max_scans_per_month: maxScans,
            max_scans_per_day: dailyScans,
            max_targets: maxTargets,
          },
        });
        success(`Updated plan "${planName}"`);
      } else {
        await createPlanMutation.mutateAsync({
          name: planName,
          tier: planTier,
          audience: planAudience,
          price_monthly: priceMonthly,
          seat_limit: maxSeats,
          max_scans_per_month: maxScans,
          max_scans_per_day: dailyScans,
          max_targets: maxTargets,
        });
        success(`Created plan "${planName}"`);
      }
      setShowPlanModal(false);
    } catch (err: any) {
      showError(err?.response?.data?.message || err?.message || 'Failed to save plan');
    }
  };

  const handleSaveEntitlements = async () => {
    if (!selectedPlanForEntitlements) return;
    try {
      const entitlements = Object.entries(activeEntitlements).map(([feature_code, is_enabled]) => ({
        feature_code,
        is_enabled,
      }));

      await updateEntitlementsMutation.mutateAsync({
        planId: selectedPlanForEntitlements.id,
        payload: { entitlements },
      });
      success(`Updated feature entitlements for ${selectedPlanForEntitlements.name}`);
      setSelectedPlanForEntitlements(null);
    } catch (err: any) {
      showError(err?.response?.data?.message || err?.message || 'Failed to update entitlements');
    }
  };

  const handleSelectAll = () => {
    const map: Record<string, boolean> = {};
    KNOWN_FEATURES.forEach((f) => {
      map[f.code] = true;
    });
    setActiveEntitlements(map);
  };

  const handleDeselectAll = () => {
    const map: Record<string, boolean> = {};
    KNOWN_FEATURES.forEach((f) => {
      map[f.code] = false;
    });
    setActiveEntitlements(map);
  };

  const handleCoreBaseline = () => {
    const coreCodes = new Set(['scanners.core', 'findings.retest', 'findings.export_csv', 'audit.immutable']);
    const map: Record<string, boolean> = {};
    KNOWN_FEATURES.forEach((f) => {
      map[f.code] = coreCodes.has(f.code);
    });
    setActiveEntitlements(map);
  };

  const planList = Array.isArray(plans) ? plans : [];

  return (
    <div className="flex flex-col gap-6 w-full pb-16">
      {/* ── 1. Plans Header ─────────────────────────────────── */}
      <div className="w-full rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-6 shadow-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="size-8 rounded-xl bg-[var(--accent-subtle)] border border-[var(--accent-border)] flex items-center justify-center text-[var(--accent-primary)] shadow-2xs">
              <CreditCard size={18} strokeWidth={2.2} />
            </div>
            <h1 className="text-xl sm:text-2xl font-black tracking-tight text-[var(--text-primary)] m-0">
              Subscription Plans &amp; Entitlements
            </h1>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 text-[10px] font-mono font-bold uppercase tracking-wider rounded-md bg-[var(--accent-subtle)] text-[var(--accent-primary-text)] border border-[var(--accent-border)] shadow-2xs">
              Commercial Realm
            </span>
            <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[var(--text-muted)]">
              <span className="size-1.5 rounded-full bg-emerald-500" />
              {planList.length} Active Tiers
            </span>
          </div>
          <p className="text-xs text-[var(--text-muted)] mt-1.5 m-0 leading-relaxed max-w-2xl">
            Commercial tier modeling, seat limit provisioning, scan quotas, and server-authoritative feature flag entitlements.
          </p>
        </div>

        <div className="flex items-center gap-2.5 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => refetch()}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-bold rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] transition-all text-[var(--text-primary)] shadow-2xs cursor-pointer"
          >
            <RefreshCw size={13} strokeWidth={2.2} className={isLoading ? 'animate-spin text-[var(--accent-primary)]' : 'text-[var(--text-muted)]'} />
            <span>Refresh</span>
          </button>
          <button
            type="button"
            onClick={handleOpenCreateModal}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-bold rounded-xl bg-[var(--accent-primary)] text-white hover:opacity-90 transition-all shadow-xs cursor-pointer"
          >
            <Plus size={14} strokeWidth={2.5} />
            <span>Create Plan Tier</span>
          </button>
        </div>
      </div>

      {/* ── 2. Quick KPI Strip (Divided 4-Cell) ─────────────── */}
      <section aria-labelledby="plans-kpi-title" className="w-full rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs overflow-hidden">
        <h2 id="plans-kpi-title" className="sr-only">Plan Metrics</h2>
        <div className="grid grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[var(--border-subtle)]">
          <div className="p-5 flex flex-col justify-between hover:bg-[var(--bg-elevated)]/40 transition-colors">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">Active Plans</span>
            <div className="mt-3 font-mono text-3xl font-black text-[var(--text-primary)]">
              {planList.length}
            </div>
            <span className="mt-1 text-[10px] text-[var(--text-muted)]">Configured commercial tiers</span>
          </div>

          <div className="p-5 flex flex-col justify-between hover:bg-[var(--bg-elevated)]/40 transition-colors">
            <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-400">Enterprise Ready</span>
            <div className="mt-3 font-mono text-3xl font-black text-emerald-400">
              {planList.filter((p) => p.tier?.toUpperCase() === 'ENTERPRISE').length}
            </div>
            <span className="mt-1 text-[10px] text-[var(--text-muted)]">Dedicated enterprise tiers</span>
          </div>

          <div className="p-5 flex flex-col justify-between hover:bg-[var(--bg-elevated)]/40 transition-colors">
            <span className="text-[11px] font-bold uppercase tracking-wider text-amber-400">Team / Pro Tiers</span>
            <div className="mt-3 font-mono text-3xl font-black text-amber-400">
              {planList.filter((p) => p.tier?.toUpperCase() === 'PRO' || p.tier?.toUpperCase() === 'TEAM').length}
            </div>
            <span className="mt-1 text-[10px] text-[var(--text-muted)]">High concurrency plans</span>
          </div>

          <div className="p-5 flex flex-col justify-between hover:bg-[var(--bg-elevated)]/40 transition-colors">
            <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-400">Entitlement Matrix</span>
            <div className="mt-3 font-mono text-3xl font-black text-indigo-400">
              {KNOWN_FEATURES.length}
            </div>
            <span className="mt-1 text-[10px] text-[var(--text-muted)]">Feature flags reconciled</span>
          </div>
        </div>
      </section>

      {/* ── 3. Active Subscription Tiers Grid ─────────────────── */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {isLoading ? (
          <div className="col-span-4 py-16 text-center text-text-muted">
            <RefreshCw size={24} className="animate-spin mx-auto mb-3 text-primary" />
            <span className="font-medium text-xs">Loading subscription plans...</span>
          </div>
        ) : error ? (
          <div className="col-span-4 p-6 rounded-xl bg-rose-500/10 text-rose-300 text-center text-xs">
            Failed to load plans: {(error as any)?.message}
          </div>
        ) : planList.length === 0 ? (
          <div className="col-span-4 py-16 text-center text-text-muted text-xs">
            No plans configured. Create your first plan tier above.
          </div>
        ) : (
          planList.map((plan) => {
            const activeFeatures = (plan.entitlements || []).filter((e) => e.is_enabled).length;

            return (
              <div
                key={plan.id}
                className="p-5 rounded-xl border border-border bg-card shadow-sm space-y-4 flex flex-col justify-between hover:border-primary/50 hover:shadow-md transition-all group"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span
                      className={`px-2.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider border ${
                        plan.tier === 'ENTERPRISE'
                          ? 'bg-purple-500/15 text-purple-400 border-purple-500/30'
                          : plan.tier === 'TEAM'
                          ? 'bg-blue-500/15 text-blue-400 border-blue-500/30'
                          : plan.tier === 'PRO'
                          ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                          : 'bg-surface-2 text-text-secondary border-border'
                      }`}
                    >
                      {plan.tier}
                    </span>
                    <button
                      onClick={() => handleOpenEditModal(plan)}
                      className="p-1 rounded hover:bg-surface-2 text-text-muted hover:text-text-primary transition"
                      title="Edit Plan Quotas"
                    >
                      <Edit2 size={13} />
                    </button>
                  </div>

                  <div>
                    <h3 className="text-base font-bold text-text-primary">{plan.name}</h3>
                    <p className="text-xs text-text-muted font-mono mt-0.5">{plan.id}</p>
                  </div>

                  <div className="pt-2 border-t border-border/60 space-y-2 text-xs">
                    <div className="flex items-center justify-between text-text-muted">
                      <span className="flex items-center gap-1.5">
                        <Users size={13} /> Max Seats:
                      </span>
                      <span className="font-mono font-semibold text-text-primary">
                        {plan.max_seats === -1 ? 'Unlimited' : plan.max_seats}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-text-muted">
                      <span className="flex items-center gap-1.5">
                        <Activity size={13} /> Scans / Month:
                      </span>
                      <span className="font-mono font-semibold text-text-primary">
                        {plan.max_scans_per_month === -1 ? 'Unlimited' : plan.max_scans_per_month}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-text-muted">
                      <span className="flex items-center gap-1.5">
                        <Zap size={13} /> Active Gates:
                      </span>
                      <span className="font-mono font-bold text-primary">
                        {activeFeatures} features
                      </span>
                    </div>
                  </div>
                </div>

                <button
                  onClick={() => handleOpenEntitlements(plan)}
                  className="w-full py-2 px-3 rounded-lg bg-surface-1 border border-border/80 hover:bg-surface-2 hover:border-border-strong text-xs font-semibold text-text-primary flex items-center justify-center gap-1.5 transition active:scale-98 shadow-xs"
                >
                  <Sliders size={13} />
                  <span>Configure Feature Matrix</span>
                </button>
              </div>
            );
          })
        )}
      </div>

      {/* ── 3. Global Entitlements Matrix Table ──────────────── */}
      <div className="rounded-xl border border-border bg-card overflow-hidden shadow-sm space-y-4 p-5">
        <div className="flex items-center gap-3">
          <div className="size-8 rounded-lg bg-purple-500/10 text-purple-400 flex items-center justify-center">
            <Layers size={16} />
          </div>
          <div>
            <h2 className="text-sm font-bold text-text-primary">Global Feature Entitlements Matrix</h2>
            <p className="text-[11px] text-text-muted">Feature gate availability across defined plan tiers</p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-surface-1/90 border-b border-border text-text-secondary uppercase text-[10px] tracking-wider font-bold">
              <tr>
                <th className="py-3 px-4">Feature Capability</th>
                <th className="py-3 px-3">Category</th>
                {planList.map((p) => (
                  <th key={p.id} className="py-3 px-4 text-center">
                    {p.name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border/50">
              {KNOWN_FEATURES.map((feat) => (
                <tr key={feat.code} className="hover:bg-surface-1/60 transition-colors">
                  <td className="py-3 px-4">
                    <div className="font-semibold text-text-primary">{feat.label}</div>
                    <div className="text-[10px] text-text-muted font-mono">{feat.code}</div>
                  </td>
                  <td className="py-3 px-3">
                    <span className="px-2 py-0.5 rounded text-[10px] font-medium bg-surface-2 text-text-muted border border-border uppercase">
                      {feat.category}
                    </span>
                  </td>
                  {planList.map((p) => {
                    const ent = (p.entitlements || []).find((e) => e.feature_code === feat.code);
                    const isEnabled = ent?.is_enabled ?? false;

                    return (
                      <td key={p.id} className="py-3 px-4 text-center">
                        {isEnabled ? (
                          <div className="inline-flex size-6 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/25 items-center justify-center">
                            <Check size={12} />
                          </div>
                        ) : (
                          <div className="inline-flex size-6 rounded-full bg-surface-2 text-text-muted/40 border border-border items-center justify-center">
                            <X size={12} />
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

      {/* ── 4. Create / Edit Plan Modal ──────────────────────── */}
      {showPlanModal && (
        <div className="fixed inset-0 z-[1100] flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="bg-card border border-border rounded-xl max-w-md w-full p-6 space-y-5 shadow-2xl animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-border/60 pb-3">
              <h3 className="text-sm font-bold text-text-primary">
                {editingPlan ? `Edit Plan Tier: ${editingPlan.name}` : 'Create Subscription Plan Tier'}
              </h3>
            </div>
            <form onSubmit={handleSavePlan} className="space-y-4 text-xs">
              <div>
                <label htmlFor="admin-plan-name" className="block text-text-secondary font-semibold mb-1.5">Plan Display Name</label>
                <input
                  id="admin-plan-name"
                  name="name"
                  type="text"
                  required
                  placeholder="e.g. Enterprise Advanced"
                  value={planName}
                  onChange={(e) => setPlanName(e.target.value)}
                  className="w-full px-3 py-2 bg-surface-1 border border-border/80 rounded-lg text-text-primary focus:outline-none focus:border-primary"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="admin-plan-tier" className="block text-text-secondary font-semibold mb-1.5">Pricing Tier</label>
                  <select
                    id="admin-plan-tier"
                    name="tier"
                    value={planTier}
                    onChange={(e) => setPlanTier(e.target.value)}
                    className="w-full px-3 py-2 bg-surface-1 border border-border/80 rounded-lg text-text-primary focus:outline-none focus:border-primary font-medium"
                  >
                    <option value="FREE">FREE</option>
                    <option value="PRO">PRO</option>
                    <option value="TEAM">TEAM</option>
                    <option value="ENTERPRISE">ENTERPRISE</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="admin-plan-audience" className="block text-text-secondary font-semibold mb-1.5">Audience</label>
                  <select
                    id="admin-plan-audience"
                    name="audience"
                    value={planAudience}
                    onChange={(e) => setPlanAudience(e.target.value)}
                    className="w-full px-3 py-2 bg-surface-1 border border-border/80 rounded-lg text-text-primary focus:outline-none focus:border-primary font-medium"
                  >
                    <option value="individual">Individual / Solo</option>
                    <option value="business">Business / Team</option>
                    <option value="all">All Audiences</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="admin-plan-price" className="block text-text-secondary font-semibold mb-1.5">Price ($ / Month)</label>
                  <input
                    id="admin-plan-price"
                    name="priceMonthly"
                    type="number"
                    min="0"
                    value={priceMonthly}
                    onChange={(e) => setPriceMonthly(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-surface-1 border border-border/80 rounded-lg text-text-primary font-mono focus:outline-none focus:border-primary"
                  />
                </div>
                <div>
                  <label htmlFor="admin-plan-max-seats" className="block text-text-secondary font-semibold mb-1.5">Max Seats</label>
                  <input
                    id="admin-plan-max-seats"
                    name="maxSeats"
                    type="number"
                    min="1"
                    value={maxSeats}
                    onChange={(e) => setMaxSeats(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-surface-1 border border-border/80 rounded-lg text-text-primary font-mono focus:outline-none focus:border-primary"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label htmlFor="admin-plan-daily-scans" className="block text-text-secondary font-semibold mb-1.5">Daily Scans</label>
                  <input
                    id="admin-plan-daily-scans"
                    name="dailyScans"
                    type="number"
                    min="0"
                    value={dailyScans}
                    onChange={(e) => setDailyScans(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-surface-1 border border-border/80 rounded-lg text-text-primary font-mono focus:outline-none focus:border-primary"
                  />
                </div>
                <div>
                  <label htmlFor="admin-plan-max-scans" className="block text-text-secondary font-semibold mb-1.5">Monthly Scans</label>
                  <input
                    id="admin-plan-max-scans"
                    name="maxScans"
                    type="number"
                    min="0"
                    value={maxScans}
                    onChange={(e) => setMaxScans(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-surface-1 border border-border/80 rounded-lg text-text-primary font-mono focus:outline-none focus:border-primary"
                  />
                </div>
                <div>
                  <label htmlFor="admin-plan-max-targets" className="block text-text-secondary font-semibold mb-1.5">Max Targets</label>
                  <input
                    id="admin-plan-max-targets"
                    name="maxTargets"
                    type="number"
                    min="0"
                    value={maxTargets}
                    onChange={(e) => setMaxTargets(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-surface-1 border border-border/80 rounded-lg text-text-primary font-mono focus:outline-none focus:border-primary"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2.5 pt-3 border-t border-border/60">
                <button
                  type="button"
                  onClick={() => setShowPlanModal(false)}
                  className="px-3.5 py-1.5 text-xs rounded-lg border border-border hover:bg-surface-2 transition text-text-secondary font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createPlanMutation.isPending || updatePlanMutation.isPending}
                  className="px-4 py-1.5 text-xs rounded-lg bg-primary text-white font-semibold hover:bg-primary/90 transition shadow-sm active:scale-95"
                >
                  {createPlanMutation.isPending || updatePlanMutation.isPending ? 'Saving...' : 'Save Plan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── 5. Configure Entitlements Modal ──────────────────── */}
      {selectedPlanForEntitlements && (
        <div className="fixed inset-0 z-[1100] flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="bg-card border border-border rounded-xl max-w-lg w-full p-6 space-y-4 shadow-2xl animate-in fade-in zoom-in-95 duration-150">
            <div className="border-b border-border/60 pb-3">
              <h3 className="text-sm font-bold text-text-primary">
                Configure Feature Entitlements: {selectedPlanForEntitlements.name}
              </h3>
              <p className="text-[11px] text-text-muted mt-0.5">
                Toggle the feature gates provisioned for organizations subscribed to this plan tier.
              </p>
            </div>

            {/* Presets Action Bar */}
            <div className="flex items-center gap-2 pb-1 text-xs">
              <span className="text-[11px] font-semibold text-text-muted">Presets:</span>
              <button
                type="button"
                onClick={handleSelectAll}
                className="px-2.5 py-1 text-[11px] font-semibold rounded bg-surface-2 hover:bg-surface-3 text-text-primary border border-border transition active:scale-95"
              >
                Select All
              </button>
              <button
                type="button"
                onClick={handleDeselectAll}
                className="px-2.5 py-1 text-[11px] font-semibold rounded bg-surface-2 hover:bg-surface-3 text-text-primary border border-border transition active:scale-95"
              >
                Deselect All
              </button>
              <button
                type="button"
                onClick={handleCoreBaseline}
                className="px-2.5 py-1 text-[11px] font-semibold rounded bg-indigo-500/15 hover:bg-indigo-500/25 text-indigo-300 border border-indigo-500/30 transition active:scale-95"
              >
                Core Baseline
              </button>
            </div>

            <div className="space-y-2 max-h-[50vh] overflow-y-auto pr-1">
              {KNOWN_FEATURES.map((feat) => {
                const checked = activeEntitlements[feat.code] ?? false;
                return (
                  <label
                    key={feat.code}
                    htmlFor={`feat-${feat.code}`}
                    className="flex items-center justify-between p-3 rounded-lg bg-surface-1 border border-border/80 hover:border-primary/50 cursor-pointer text-xs transition"
                  >
                    <div>
                      <div className="font-semibold text-text-primary">{feat.label}</div>
                      <div className="text-[10px] text-text-muted font-mono">{feat.code}</div>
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
                      className="size-4 rounded border-border text-primary focus:ring-0 cursor-pointer"
                    />
                  </label>
                );
              })}
            </div>

            <div className="flex justify-end gap-2.5 pt-3 border-t border-border/60">
              <button
                type="button"
                onClick={() => setSelectedPlanForEntitlements(null)}
                className="px-3.5 py-1.5 text-xs rounded-lg border border-border hover:bg-surface-2 transition text-text-secondary font-medium"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveEntitlements}
                disabled={updateEntitlementsMutation.isPending}
                className="px-4 py-1.5 text-xs rounded-lg bg-primary text-white font-semibold hover:bg-primary/90 transition shadow-sm active:scale-95"
              >
                {updateEntitlementsMutation.isPending ? 'Saving...' : 'Save Entitlements'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
