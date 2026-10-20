'use client';

import React, { useState } from 'react';
import { Building } from 'lucide-react';
import ActionConfirmModal from '@/components/ui/ActionConfirmModal';
import type { PlatformPlan } from '@/features/platform-admin/types';

interface DeletePlanModalProps {
  plan: PlatformPlan | null;
  onClose: () => void;
  onConfirm: () => Promise<void> | void;
  isLoading?: boolean;
}

export function DeletePlanModal({ plan, onClose, onConfirm, isLoading = false }: DeletePlanModalProps) {
  // `plan` going null is how the caller signals success and is what drives
  // `open` below — but returning null here the same instant would unmount
  // ActionConfirmModal outright, skipping its close animation entirely.
  // Keep rendering from the last known plan while it plays that out.
  const [displayPlan, setDisplayPlan] = useState<PlatformPlan | null>(plan);
  if (plan && plan !== displayPlan) {
    setDisplayPlan(plan);
  }

  if (!displayPlan) return null;

  return (
    <ActionConfirmModal
      open={!!plan}
      intent="danger"
      title={`Delete Plan: ${displayPlan.name}`}
      description="This action will permanently delete the plan configuration. Organizations currently on this plan will automatically be migrated to the default Free tier for their audience."
      infoCard={
        <div className="p-4 rounded-[10px] border border-[var(--border-default)] bg-[var(--bg-elevated)] space-y-3">
          <div className="flex items-center gap-3">
            <div className="size-9 rounded-lg bg-[var(--status-error-bg)] border border-[var(--status-failed-border)] text-[var(--status-error)] flex items-center justify-center shrink-0">
              <Building size={16} strokeWidth={1.5} />
            </div>
            <div className="min-w-0 flex-1">
              <div className="font-semibold text-sm text-[var(--text-primary)]">
                {displayPlan.organizations_count ?? displayPlan.active_org_count ?? 0} organization(s) will be migrated
              </div>
              <div className="text-[11px] text-[var(--text-muted)] mt-0.5">
                They will be moved to the default {displayPlan.audience} plan
              </div>
            </div>
          </div>
        </div>
      }
      consequences={[
        { icon: 'lose', text: 'Plan configuration will be permanently deleted' },
        { icon: 'lose', text: `${displayPlan.organizations_count ?? displayPlan.active_org_count ?? 0} organization(s) will be migrated to default tier` },
        { icon: 'lose', text: 'All plan-specific entitlements and pricing will be removed' },
        { icon: 'neutral', text: 'This action cannot be undone' },
      ]}
      confirmLabel="Confirm Delete"
      cancelLabel="Cancel"
      onConfirm={onConfirm}
      onCancel={onClose}
      onOpenChange={(isOpen) => !isOpen && onClose()}
      loading={isLoading}
      footnote="Action is recorded in tenant audit logs for compliance tracking."
    />
  );
}
