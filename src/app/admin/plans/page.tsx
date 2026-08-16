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
  const [maxSeats, setMaxSeats] = useState(5);
  const [maxScans, setMaxScans] = useState(100);

  // Entitlements Matrix Modal State
  const [selectedPlanForEntitlements, setSelectedPlanForEntitlements] = useState<PlatformPlan | null>(null);
  const [activeEntitlements, setActiveEntitlements] = useState<Record<string, boolean>>({});

  const handleOpenCreateModal = () => {
    setEditingPlan(null);
    setPlanName('');
    setPlanTier('FREE');
    setMaxSeats(5);
    setMaxScans(100);
    setShowPlanModal(true);
  };

  const handleOpenEditModal = (plan: PlatformPlan) => {
    setEditingPlan(plan);
    setPlanName(plan.name);
    setPlanTier(plan.tier);
    setMaxSeats(plan.max_seats);
    setMaxScans(plan.max_scans_per_month);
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
            max_seats: maxSeats,
            max_scans_per_month: maxScans,
          },
        });
        success(`Updated plan "${planName}"`);
      } else {
        await createPlanMutation.mutateAsync({
          name: planName,
          tier: planTier,
          max_seats: maxSeats,
          max_scans_per_month: maxScans,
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

  const planList = Array.isArray(plans) ? plans : [];

  return (
    <div className="space-y-6 p-6 max-w-7xl mx-auto pb-16">
      {/* ── 1. Header ────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-border/80 pb-5">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-bold tracking-tight text-text-primary">
              Plans & Entitlements Governance
            </h1>
            <span className="px-2.5 py-0.5 text-xs font-bold rounded-full bg-surface-2 text-text-secondary border border-border shadow-sm">
              {planList.length} Defined Tiers
            </span>
            <span className="px-2.5 py-0.5 text-xs font-bold rounded-full bg-purple-500/10 text-purple-400 border border-purple-500/20">
              Subscription Realm
            </span>
          </div>
          <p className="text-sm text-text-muted mt-1.5">
            Subscription tier provisioning, quotas, seat limits, and server-enforced feature gate entitlement matrices.
          </p>
        </div>

        <div className="flex items-center gap-3 self-start sm:self-auto">
          <button
            onClick={() => refetch()}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-lg border border-border bg-card hover:bg-surface-2 hover:border-border-strong transition-all text-text-primary shadow-sm active:scale-95"
          >
            <RefreshCw size={13} className={isLoading ? 'animate-spin text-primary' : 'text-text-muted'} />
            <span>Refresh</span>
          </button>
          <button
            onClick={handleOpenCreateModal}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-primary text-white hover:bg-primary/90 transition shadow-sm active:scale-95"
          >
            <Plus size={14} /> <span>Create Plan Tier</span>
          </button>
        </div>
      </div>

      {/* ── 2. Plan Cards Grid ───────────────────────────────── */}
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
            const isEnterprise = plan.tier?.toUpperCase() === 'ENTERPRISE';
            const isPro = plan.tier?.toUpperCase() === 'PRO';
            const activeCount = plan.entitlements?.filter((e) => e.is_enabled).length ?? 0;

            return (
              <div
                key={plan.id}
                className="p-5 rounded-xl border border-border bg-card flex flex-col justify-between shadow-sm space-y-4 hover:border-primary/50 hover:shadow-md transition-all group"
              >
                <div className="space-y-3.5">
                  <div className="flex items-center justify-between">
                    <span
                      className={`text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full border shadow-sm ${
                        isEnterprise
                          ? 'bg-purple-500/15 text-purple-300 border-purple-500/30'
                          : isPro
                          ? 'bg-blue-500/15 text-blue-300 border-blue-500/30'
                          : 'bg-surface-2 text-text-muted border-border'
                      }`}
                    >
                      {plan.tier}
                    </span>
                    <button
                      onClick={() => handleOpenEditModal(plan)}
                      className="p-1.5 rounded-md text-text-muted hover:text-text-primary hover:bg-surface-2 transition"
                      title="Edit Plan"
                    >
                      <Edit2 size={13} />
                    </button>
                  </div>

                  <div>
                    <h3 className="text-base font-bold text-text-primary">{plan.name}</h3>
                    <p className="text-[11px] text-text-muted font-mono">{plan.id}</p>
                  </div>

                  <div className="space-y-2 text-xs text-text-secondary pt-3 border-t border-border/60">
                    <div className="flex justify-between items-center">
                      <span className="text-text-muted flex items-center gap-1.5">
                        <Users size={12} /> Max Seats:
                      </span>
                      <span className="font-bold font-mono text-text-primary">{plan.max_seats}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-text-muted flex items-center gap-1.5">
                        <Activity size={12} /> Scans / Month:
                      </span>
                      <span className="font-bold font-mono text-text-primary">{plan.max_scans_per_month}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-text-muted flex items-center gap-1.5">
                        <Zap size={12} /> Active Gates:
                      </span>
                      <span className="font-bold font-mono text-primary">{activeCount} features</span>
                    </div>
                  </div>
                </div>

                <button
                  onClick={() => handleOpenEntitlements(plan)}
                  className="w-full py-2 px-3 text-xs font-semibold rounded-lg border border-border bg-surface-1 hover:bg-surface-2 hover:border-border-strong transition text-text-primary flex items-center justify-center gap-2 shadow-sm active:scale-95"
                >
                  <Sliders size={13} /> <span>Configure Feature Matrix</span>
                </button>
              </div>
            );
          })
        )}
      </div>

      {/* ── 3. Feature Entitlements Matrix (Global Overview) ──── */}
      <div className="p-5 rounded-xl border border-border bg-card space-y-4 shadow-sm">
        <div className="flex items-center gap-2.5 border-b border-border/60 pb-3">
          <div className="p-1.5 rounded-md bg-primary/10 text-primary">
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
                <th className="py-3.5 px-5">Feature Capability</th>
                <th className="py-3.5 px-4">Category</th>
                {planList.map((p) => (
                  <th key={p.id} className="py-3.5 px-4 text-center">
                    {p.name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border/50">
              {KNOWN_FEATURES.map((feat) => (
                <tr key={feat.code} className="hover:bg-surface-1/60 transition-colors">
                  <td className="py-3.5 px-5 font-medium text-text-primary">
                    <div className="font-semibold text-text-primary">{feat.label}</div>
                    <div className="text-[10px] text-text-muted font-mono">{feat.code}</div>
                  </td>
                  <td className="py-3.5 px-4">
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-surface-2 text-text-secondary border border-border">
                      {feat.category}
                    </span>
                  </td>
                  {planList.map((p) => {
                    const isEnabled = p.entitlements?.find((e) => e.feature_code === feat.code)?.is_enabled ?? false;
                    return (
                      <td key={p.id} className="py-3.5 px-4 text-center">
                        {isEnabled ? (
                          <span className="inline-flex items-center justify-center size-6 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 shadow-sm">
                            <Check size={13} strokeWidth={3} />
                          </span>
                        ) : (
                          <span className="inline-flex items-center justify-center size-6 rounded-full bg-surface-2 text-text-muted border border-border">
                            <X size={13} />
                          </span>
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
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="bg-card border border-border rounded-xl max-w-md w-full p-6 space-y-5 shadow-2xl animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-border/60 pb-3">
              <h3 className="text-sm font-bold text-text-primary">
                {editingPlan ? `Edit Plan Tier: ${editingPlan.name}` : 'Create Subscription Plan Tier'}
              </h3>
            </div>
            <form onSubmit={handleSavePlan} className="space-y-4 text-xs">
              <div>
                <label className="block text-text-secondary font-semibold mb-1.5">Plan Display Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Enterprise Advanced"
                  value={planName}
                  onChange={(e) => setPlanName(e.target.value)}
                  className="w-full px-3 py-2 bg-surface-1 border border-border/80 rounded-lg text-text-primary focus:outline-none focus:border-primary"
                />
              </div>

              <div>
                <label className="block text-text-secondary font-semibold mb-1.5">Pricing Tier</label>
                <select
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

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-text-secondary font-semibold mb-1.5">Max Seats</label>
                  <input
                    type="number"
                    min="1"
                    value={maxSeats}
                    onChange={(e) => setMaxSeats(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-surface-1 border border-border/80 rounded-lg text-text-primary font-mono focus:outline-none focus:border-primary"
                  />
                </div>
                <div>
                  <label className="block text-text-secondary font-semibold mb-1.5">Monthly Scans</label>
                  <input
                    type="number"
                    min="0"
                    value={maxScans}
                    onChange={(e) => setMaxScans(Number(e.target.value))}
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
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="bg-card border border-border rounded-xl max-w-lg w-full p-6 space-y-5 shadow-2xl animate-in fade-in zoom-in-95 duration-150">
            <div className="border-b border-border/60 pb-3">
              <h3 className="text-sm font-bold text-text-primary">
                Configure Feature Entitlements: {selectedPlanForEntitlements.name}
              </h3>
              <p className="text-[11px] text-text-muted mt-0.5">
                Toggle the feature gates provisioned for organizations subscribed to this plan tier.
              </p>
            </div>

            <div className="space-y-2 max-h-[50vh] overflow-y-auto pr-1">
              {KNOWN_FEATURES.map((feat) => {
                const checked = activeEntitlements[feat.code] ?? false;
                return (
                  <label
                    key={feat.code}
                    className="flex items-center justify-between p-3 rounded-lg bg-surface-1 border border-border/80 hover:border-primary/50 cursor-pointer text-xs transition"
                  >
                    <div>
                      <div className="font-semibold text-text-primary">{feat.label}</div>
                      <div className="text-[10px] text-text-muted font-mono">{feat.code}</div>
                    </div>
                    <input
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
