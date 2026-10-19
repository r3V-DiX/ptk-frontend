'use client';

import React, { useEffect, useId } from 'react';
import { Power, AlertTriangle, Building, X } from 'lucide-react';
import { useFocusTrap } from '@/hooks/use-focus-trap';
import type { PlatformPlan } from '@/features/platform-admin/types';

interface DeactivatePlanModalProps {
  plan: PlatformPlan | null;
  planList: PlatformPlan[];
  onClose: () => void;
  onConfirm: () => Promise<void> | void;
  isLoading?: boolean;
  lifecycleReason: string;
  onLifecycleReasonChange: (value: string) => void;
  replacementDefaultPlanId: string;
  onReplacementDefaultPlanIdChange: (value: string) => void;
}

export function DeactivatePlanModal({
  plan,
  planList,
  onClose,
  onConfirm,
  isLoading = false,
  lifecycleReason,
  onLifecycleReasonChange,
  replacementDefaultPlanId,
  onReplacementDefaultPlanIdChange,
}: DeactivatePlanModalProps) {
  const trapRef = useFocusTrap(!!plan);
  const titleId = useId();
  const descId = useId();

  useEffect(() => {
    if (!plan) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isLoading) onClose();
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [plan, isLoading, onClose]);

  if (!plan) return null;

  const availableReplacements = planList.filter(
    (p) => p.id !== plan.id && p.is_active !== false && p.audience === plan.audience
  );

  const hasAvailableReplacements = availableReplacements.length > 0;
  const hasValidReplacement = availableReplacements.some((p) => p.id === replacementDefaultPlanId);

  // Frontend guard: a default plan may only be deactivated with a selected,
  // active replacement. The backend validation remains the authoritative check.
  const isDisabled =
    isLoading ||
    (plan.is_default && !hasValidReplacement);

  return (
    <div className="fixed inset-0 z-[1100] flex items-center justify-center p-4 bg-[var(--bg-overlay)]">
      <div
        ref={trapRef as React.Ref<HTMLDivElement>}
        className="w-full max-w-[640px] max-h-[90vh] bg-[var(--bg-card)] rounded-[12px] border border-[var(--border-default)] shadow-2xl overflow-hidden flex flex-col"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descId}
      >
        {/* Header */}
        <div className="flex items-start gap-4 p-6 pb-5 border-b border-[var(--border-default)]">
          <div className="flex-shrink-0 w-10 h-10 rounded-[10px] border border-amber-500/20 bg-amber-500/10 flex items-center justify-center text-amber-500">
            <Power size={20} strokeWidth={1.5} />
          </div>
          <div className="flex-1 min-w-0">
            <h2 id={titleId} className="m-0 text-[17px] font-semibold leading-6 text-[var(--text-primary)]">
              Deactivate Plan: {plan.name}
            </h2>
            <p className="m-0 text-xs text-[var(--text-muted)] mt-1">
              Irreversible lifecycle action
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isLoading}
            className="flex-shrink-0 p-1 -mr-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-hover)] rounded-lg transition disabled:opacity-50"
            aria-label="Close"
          >
            <X size={16} strokeWidth={2} />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-6 space-y-4">
          {/* Description */}
          <div className="p-4 rounded-[10px] border border-[var(--border-default)] bg-[var(--bg-elevated)]">
            <p id={descId} className="m-0 text-sm text-[var(--text-secondary)] leading-relaxed font-medium">
              This plan will no longer be available for new assignments. Existing organizations currently using it will remain on the plan without disruption.
            </p>
            <div className="flex items-center gap-2 mt-3 pt-3 border-t border-[var(--border-default)]">
              <Building size={13} className="text-[var(--text-muted)] flex-shrink-0" />
              <span className="text-xs text-[var(--text-secondary)]">
                <strong className="font-semibold text-[var(--text-primary)]">{plan.organizations_count ?? plan.active_org_count ?? 0} organization(s)</strong> currently use this plan
              </span>
            </div>
          </div>

          {/* Default Plan Guard */}
          {plan.is_default && (
            <div className="p-4 rounded-[10px] border border-amber-500/25 bg-amber-500/10 space-y-3">
              <div className="flex items-start gap-2">
                <AlertTriangle size={14} className="text-amber-500 flex-shrink-0 mt-0.5" />
                <div>
                  <div className="font-semibold text-xs text-amber-500">Default Plan Deactivation Guard</div>
                  <p className="m-0 text-xs text-[var(--text-secondary)] leading-relaxed mt-1">
                    &quot;{plan.name}&quot; is currently the default plan for the <strong>{plan.audience}</strong> audience. Please designate an active replacement default plan before deactivating.
                  </p>
                </div>
              </div>

              {hasAvailableReplacements ? (
                <div>
                  <label className="block text-xs font-semibold text-[var(--text-primary)] mb-2">
                    Replacement Default Plan:
                  </label>
                  <select
                    value={replacementDefaultPlanId}
                    onChange={(e) => onReplacementDefaultPlanIdChange(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-amber-500/30 bg-[var(--bg-input)] text-[var(--text-primary)] font-medium text-xs focus:outline-none focus:border-amber-500"
                  >
                    {!hasValidReplacement && (
                      <option value="" disabled>Select a replacement plan</option>
                    )}
                    {availableReplacements.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({p.tier} · ${p.price_monthly ?? 0}/mo)
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-xs text-rose-500 font-semibold">
                  No other active plans exist for the {plan.audience} audience. Please create or activate another plan before deactivating this default.
                </div>
              )}
            </div>
          )}

          {/* Administrative Reason */}
          <div>
            <label className="block text-xs font-semibold text-[var(--text-primary)] mb-2">
              Administrative Reason (Recorded in audit logs)
            </label>
            <input
              type="text"
              value={lifecycleReason}
              onChange={(e) => onLifecycleReasonChange(e.target.value)}
              placeholder="e.g. Deprecating legacy tier in favor of Business Pro"
              className="w-full px-3 py-2 rounded-lg border border-[var(--border-default)] bg-[var(--bg-input)] text-[var(--text-primary)] placeholder:text-[var(--text-faint)] focus:outline-none focus:border-[var(--border-focus)] text-xs font-medium"
            />
          </div>
        </div>

        {/* Footer */}
        <div className="flex-shrink-0 border-t border-[var(--border-default)] bg-[var(--bg-elevated)]">
          <div className="flex flex-col sm:flex-row gap-2 p-6 sm:justify-end">
            <button
              type="button"
              onClick={onClose}
              disabled={isLoading}
              className="h-10 px-4 text-sm font-medium rounded-lg border border-[var(--border-default)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] transition disabled:opacity-50 cursor-pointer order-2 sm:order-1"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={onConfirm}
              disabled={isDisabled}
              className="h-10 px-[18px] text-sm font-medium rounded-lg border border-amber-600 bg-amber-600 text-white hover:bg-amber-700 transition disabled:opacity-50 cursor-pointer order-1 sm:order-2 whitespace-nowrap"
            >
              {isLoading ? 'Deactivating...' : 'Confirm Deactivation'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
