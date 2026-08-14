'use client';

/**
 * src/components/onboarding/ConfirmationStep.tsx
 *
 * FE-ONB-V2-1 — Final confirmation step.
 * Hallmark-grade UI: single clean card surface, verified state.
 */

import React from 'react';
import { CheckCircle2, Loader2, RefreshCw } from 'lucide-react';

import { Button } from '@/features/auth/components/buttons';
import { FormAlert } from '@/features/auth/components/feedback';
import { AuthActions, AuthPanel, AuthSection } from '@/features/auth/layouts';

export interface ConfirmationStepProps {
  confirmed: boolean;
  error: string | null;
  orgName: string | null;
  workspaceName: string | null;
  onRetry: () => void;
}

export function ConfirmationStep({ confirmed, error, orgName, workspaceName, onRetry }: ConfirmationStepProps) {
  return (
    <AuthPanel className="p-5 sm:p-6 shadow-xl border-[var(--border-default)]">
      <AuthSection className="gap-3 sm:gap-4">
        {confirmed ? (
          <>
            <div className="flex flex-col gap-1 text-center sm:text-left">
              <div className="flex items-center gap-1.5 justify-center sm:justify-start text-[var(--success-text)]">
                <CheckCircle2 size={18} />
                <span className="text-[10px] font-bold uppercase tracking-wider">
                  Environment Ready
                </span>
              </div>
              <h1 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">You’re all set</h1>
              <p className="text-xs text-muted-foreground">
                Your {workspaceName ? `${workspaceName} workspace` : 'Pentoolkit'} context is active and verified.
              </p>
            </div>
            <FormAlert variant="success" title="Context confirmed" className="py-2 text-xs">
              {orgName ?? 'Your account'}
              {workspaceName ? ` · ${workspaceName}` : ' · Solo workspace'} — verified by session.
            </FormAlert>
          </>
        ) : error ? (
          <>
            <div className="flex flex-col gap-1 text-center sm:text-left">
              <h1 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">Almost there</h1>
              <p className="text-xs text-muted-foreground">Confirming your workspace context…</p>
            </div>
            <FormAlert variant="error" title="Could not confirm context" className="py-2 text-xs">
              {error}
            </FormAlert>
            <AuthActions
              className="mt-1"
              primary={
                <Button variant="primary" size="md" fullWidth icon={RefreshCw} onClick={onRetry}>
                  Try again
                </Button>
              }
            />
          </>
        ) : (
          <div className="flex items-center gap-3 py-6">
            <Loader2 size={22} className="animate-spin text-[var(--accent-primary)] shrink-0" aria-hidden="true" />
            <div className="flex flex-col gap-0.5">
              <p className="text-sm font-semibold text-foreground">Confirming workspace context…</p>
              <p className="text-xs text-muted-foreground">
                Verifying organization and workspace credentials with security server.
              </p>
            </div>
          </div>
        )}
      </AuthSection>
    </AuthPanel>
  );
}

export default ConfirmationStep;
