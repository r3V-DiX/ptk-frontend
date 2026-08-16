// Path: src/app/admin/plans/page.tsx
// Authoritative Pentoolkit V2 Plans & Feature Entitlements Governance (FE-V2-PLATFORM-ADMIN-3)

'use client';

import React, { useState } from 'react';
import {
  CreditCard,
  Plus,
  Check,
  X,
  Edit2,
  Layers,
  Shield,
  RefreshCw,
  Sliders,
  CheckCircle2,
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
  { code: 'scans', label: 'Manual On-Demand Scans', category: 'Core Scanner' },
  { code: 'scheduled_scans', label: 'Automated Scheduled Scans', category: 'Automation' },
  { code: 'bulk_scans', label: 'Multi-Target Bulk Scans', category: 'Automation' },
  { code: 'advanced_tools', label: 'Advanced Heavy Tool Engines', category: 'Engines' },
  { code: 'ai_features', label: 'AI Remediation & Correlation', category: 'Intelligence' },
  { code: 'api_access', label: 'Programmatic REST API Access', category: 'Developer' },
  { code: 'audit_export', label: 'Compliance Audit Log Export', category: 'Security' },
  { code: 'custom_presets', label: 'Custom Scanner Presets', category: 'Core Scanner' },
];

export default function AdminPlansPage() {
  const { success, error: showError } = useToast();
  const { data: plans, isLoading, error, refetch } = usePlatformPlans();

  const createPlanMutation = useCreatePlatformPlan();
  const updatePlanMutation = useUpdatePlatformPlan();
  const updateEntitlementsMutation = useUpdatePlanEntitlements();

  // Create/Edit plan modal
  const [showPlanModal, setShowPlanModal] = useState(false);
  const [editingPlan, setEditingPlan] = useState<PlatformPlan | null>(null);
  const [planName, setPlanName] = useState('');
  const [planTier, setPlanTier] = useState('PRO');
  const [maxSeats, setMaxSeats] = useState(5);
  const [maxScans, setMaxScans] = useState(100);

  // Manage entitlements modal
  const [selectedPlanForEntitlements, setSelectedPlanForEntitlements] = useState<PlatformPlan | null>(null);
  const [activeEntitlements, setActiveEntitlements] = useState<Record<string, boolean>>({});

  const handleOpenCreateModal = () => {
    setEditingPlan(null);
    setPlanName('');
    setPlanTier('PRO');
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
    const mapping: Record<string, boolean> = {};
    KNOWN_FEATURES.forEach((f) => {
      const match = plan.entitlements?.find((e) => e.feature_code === f.code);
      mapping[f.code] = match ? match.is_enabled : false;
    });
    setActiveEntitlements(mapping);
  };

  const handleSavePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!planName.trim()) return;

    try {
      if (editingPlan) {
        await updatePlanMutation.mutateAsync({
          planId: editingPlan.id,
          payload: {
            name: planName.trim(),
            tier: planTier,
            max_seats: maxSeats,
            max_scans_per_month: maxScans,
          },
        });
        success(`Plan "${planName}" updated`);
      } else {
        await createPlanMutation.mutateAsync({
          name: planName.trim(),
          tier: planTier,
          max_seats: maxSeats,
          max_scans_per_month: maxScans,
          is_active: true,
        });
        success(`Plan "${planName}" created`);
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

  const planList = plans ?? [];

  return (
    <div className="space-y-8 p-6 max-w-7xl mx-auto">
      {/* ── Header ────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-border pb-5">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight text-text-primary">
              Plans & Entitlements Governance
            </h1>
            <span className="px-2.5 py-0.5 text-xs font-semibold rounded bg-surface-2 text-text-secondary border border-border">
              {planList.length} Defined Tiers
            </span>
          </div>
          <p className="text-sm text-text-muted mt-1">
            Subscription tier provisioning, tenant quotas, seat allowances, and feature gate entitlement matrices.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => refetch()}
            className="inline-flex items-center gap-2 px-3 py-1.5 text-xs font-medium rounded-md border border-border bg-card hover:bg-surface-2 transition text-text-secondary"
          >
            <RefreshCw size={13} className={isLoading ? 'animate-spin' : ''} />
            Refresh
          </button>
          <button
            onClick={handleOpenCreateModal}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md bg-primary text-primary-foreground hover:bg-primary/90 transition shadow-sm"
          >
            <Plus size={14} /> Create Plan
          </button>
        </div>
      </div>

      {/* ── Plan Cards Grid ───────────────────────────────── */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
        {isLoading ? (
          <div className="col-span-4 py-12 text-center text-text-muted">
            <RefreshCw size={20} className="animate-spin mx-auto mb-2 text-primary" />
            Loading subscription plans...
          </div>
        ) : error ? (
          <div className="col-span-4 p-6 rounded bg-rose-500/10 text-rose-300 text-center text-xs">
            Failed to load plans: {(error as any)?.message}
          </div>
        ) : planList.length === 0 ? (
          <div className="col-span-4 py-12 text-center text-text-muted text-xs">
            No plans configured. Create your first plan tier above.
          </div>
        ) : (
          planList.map((plan) => (
            <div
              key={plan.id}
              className="p-5 rounded-lg border border-border bg-card flex flex-col justify-between shadow-sm space-y-4 hover:border-primary/40 transition"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-primary px-2 py-0.5 rounded bg-primary/10 border border-primary/20">
                    {plan.tier}
                  </span>
                  <button
                    onClick={() => handleOpenEditModal(plan)}
                    className="p-1 rounded text-text-muted hover:text-text-primary hover:bg-surface-2 transition"
                    title="Edit Plan"
                  >
                    <Edit2 size={13} />
                  </button>
                </div>

                <div>
                  <h3 className="text-lg font-bold text-text-primary">{plan.name}</h3>
                  <p className="text-[11px] text-text-muted font-mono">{plan.id}</p>
                </div>

                <div className="space-y-1.5 text-xs text-text-secondary pt-2 border-t border-border/50">
                  <div className="flex justify-between">
                    <span className="text-text-muted">Max Seats:</span>
                    <span className="font-semibold font-mono">{plan.max_seats}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-text-muted">Scans / Month:</span>
                    <span className="font-semibold font-mono">{plan.max_scans_per_month}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-text-muted">Active Entitlements:</span>
                    <span className="font-semibold font-mono">
                      {plan.entitlements?.filter((e) => e.is_enabled).length ?? 0} features
                    </span>
                  </div>
                </div>
              </div>

              <button
                onClick={() => handleOpenEntitlements(plan)}
                className="w-full py-1.5 px-3 text-xs font-medium rounded border border-border bg-surface-1 hover:bg-surface-2 transition text-text-primary flex items-center justify-center gap-1.5"
              >
                <Sliders size={13} /> Configure Entitlements
              </button>
            </div>
          ))
        )}
      </div>

      {/* ── Feature Entitlements Matrix (Global Overview) ──── */}
      <div className="p-6 rounded-lg border border-border bg-card space-y-4">
        <div className="flex items-center gap-2">
          <Layers size={17} className="text-primary" />
          <h2 className="text-sm font-semibold text-text-primary">Feature Entitlements Matrix</h2>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-surface-1 border-b border-border text-text-secondary uppercase text-[10px] tracking-wider font-semibold">
              <tr>
                <th className="py-3 px-4">Feature Capability</th>
                <th className="py-3 px-4">Category</th>
                {planList.map((p) => (
                  <th key={p.id} className="py-3 px-4 text-center">
                    {p.name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {KNOWN_FEATURES.map((feat) => (
                <tr key={feat.code} className="hover:bg-surface-1/50 transition">
                  <td className="py-3 px-4 font-medium text-text-primary">
                    <div>{feat.label}</div>
                    <div className="text-[10px] text-text-muted font-mono">{feat.code}</div>
                  </td>
                  <td className="py-3 px-4">
                    <span className="px-2 py-0.5 rounded text-[10px] font-semibold uppercase bg-surface-2 text-text-secondary">
                      {feat.category}
                    </span>
                  </td>
                  {planList.map((p) => {
                    const isEnabled = p.entitlements?.find((e) => e.feature_code === feat.code)?.is_enabled ?? false;
                    return (
                      <td key={p.id} className="py-3 px-4 text-center">
                        {isEnabled ? (
                          <span className="inline-flex items-center justify-center size-5 rounded-full bg-emerald-500/10 text-emerald-400">
                            <Check size={12} strokeWidth={3} />
                          </span>
                        ) : (
                          <span className="inline-flex items-center justify-center size-5 rounded-full bg-surface-2 text-text-muted">
                            <X size={12} />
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

      {/* ── Create / Edit Plan Modal ──────────────────────── */}
      {showPlanModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="bg-card border border-border rounded-lg max-w-md w-full p-6 space-y-4 shadow-xl">
            <h3 className="text-base font-bold text-text-primary">
              {editingPlan ? `Edit Plan: ${editingPlan.name}` : 'Create Subscription Plan'}
            </h3>
            <form onSubmit={handleSavePlan} className="space-y-4 text-xs">
              <div>
                <label className="block text-text-secondary font-medium mb-1">Plan Display Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Enterprise Advanced"
                  value={planName}
                  onChange={(e) => setPlanName(e.target.value)}
                  className="w-full px-3 py-2 bg-surface-1 border border-border rounded text-text-primary focus:outline-none focus:border-primary"
                />
              </div>

              <div>
                <label className="block text-text-secondary font-medium mb-1">Pricing Tier</label>
                <select
                  value={planTier}
                  onChange={(e) => setPlanTier(e.target.value)}
                  className="w-full px-3 py-2 bg-surface-1 border border-border rounded text-text-primary focus:outline-none focus:border-primary"
                >
                  <option value="FREE">FREE</option>
                  <option value="PRO">PRO</option>
                  <option value="TEAM">TEAM</option>
                  <option value="ENTERPRISE">ENTERPRISE</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-text-secondary font-medium mb-1">Max Seats</label>
                  <input
                    type="number"
                    min="1"
                    value={maxSeats}
                    onChange={(e) => setMaxSeats(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-surface-1 border border-border rounded text-text-primary font-mono focus:outline-none focus:border-primary"
                  />
                </div>
                <div>
                  <label className="block text-text-secondary font-medium mb-1">Monthly Scans</label>
                  <input
                    type="number"
                    min="0"
                    value={maxScans}
                    onChange={(e) => setMaxScans(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-surface-1 border border-border rounded text-text-primary font-mono focus:outline-none focus:border-primary"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowPlanModal(false)}
                  className="px-3 py-1.5 text-xs rounded border border-border hover:bg-surface-2 transition text-text-secondary"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createPlanMutation.isPending || updatePlanMutation.isPending}
                  className="px-4 py-1.5 text-xs rounded bg-primary text-primary-foreground font-medium hover:bg-primary/90 transition"
                >
                  {createPlanMutation.isPending || updatePlanMutation.isPending ? 'Saving...' : 'Save Plan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── Configure Entitlements Modal ──────────────────── */}
      {selectedPlanForEntitlements && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="bg-card border border-border rounded-lg max-w-lg w-full p-6 space-y-4 shadow-xl">
            <h3 className="text-base font-bold text-text-primary">
              Configure Feature Entitlements: {selectedPlanForEntitlements.name}
            </h3>
            <p className="text-xs text-text-muted">
              Toggle the feature gates provisioned for organizations subscribed to this plan tier.
            </p>

            <div className="space-y-2 max-h-[50vh] overflow-y-auto pr-1">
              {KNOWN_FEATURES.map((feat) => {
                const checked = activeEntitlements[feat.code] ?? false;
                return (
                  <label
                    key={feat.code}
                    className="flex items-center justify-between p-2.5 rounded bg-surface-1 border border-border hover:border-border-strong cursor-pointer text-xs transition"
                  >
                    <div>
                      <div className="font-medium text-text-primary">{feat.label}</div>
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
                      className="size-4 rounded border-border text-primary focus:ring-0"
                    />
                  </label>
                );
              })}
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-border">
              <button
                type="button"
                onClick={() => setSelectedPlanForEntitlements(null)}
                className="px-3 py-1.5 text-xs rounded border border-border hover:bg-surface-2 transition text-text-secondary"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveEntitlements}
                disabled={updateEntitlementsMutation.isPending}
                className="px-4 py-1.5 text-xs rounded bg-primary text-primary-foreground font-medium hover:bg-primary/90 transition"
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
