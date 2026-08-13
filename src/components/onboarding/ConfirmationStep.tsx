'use client';

/**
 * src/components/onboarding/ConfirmationStep.tsx
 *
 * FE-ONB-V2-1 — the final confirmation step of the onboarding setup flow.
 * GET /auth/session is the source of truth: a successful context POST alone is
 * not proof the context is ready, so the orchestrator reads the session and
 * verifies the resolved identity + organization + workspace before calling
 * onComplete. This step renders the verification in flight, the error + retry
 * state, and the success state.
 */

import { Loader2, RefreshCw } from 'lucide-react';

import { Button } from '@/features/auth/components/buttons';
import { FormAlert } from '@/features/auth/components/feedback';
import { AuthActions, AuthContent, AuthPanel, AuthSection, AuthenticationShell } from '@/features/auth/layouts';

export interface ConfirmationStepProps {
  confirmed: boolean;
  error: string | null;
  orgName: string | null;
  workspaceName: string | null;
  onRetry: () => void;
}

export function ConfirmationStep({ confirmed, error, orgName, workspaceName, onRetry }: ConfirmationStepProps) {
  return (
    <AuthenticationShell mode="centered">
      <AuthContent>
        <AuthPanel>
          <AuthSection>
            {confirmed ? (
              <>
                <div className="flex flex-col gap-1">
                  <h1 className="text-2xl font-bold tracking-tight text-foreground">You’re all set</h1>
                  <p className="text-sm text-muted-foreground">
                    Your {workspaceName ? `${workspaceName} workspace` : 'Pentoolkit'} context is ready.
                  </p>
                </div>
                <FormAlert variant="success" title="Context confirmed">
                  {orgName ?? 'Your account'}
                  {workspaceName ? ` · ${workspaceName}` : ' · No organization'} — verified by your session.
                </FormAlert>
              </>
            ) : error ? (
              <>
                <div className="flex flex-col gap-1">
                  <h1 className="text-2xl font-bold tracking-tight text-foreground">Almost there</h1>
                  <p className="text-sm text-muted-foreground">Confirming your workspace context…</p>
                </div>
                <FormAlert variant="error" title="Could not confirm your context">
                  {error}
                </FormAlert>
                <AuthActions
                  primary={
                    <Button variant="primary" size="lg" fullWidth icon={RefreshCw} onClick={onRetry}>
                      Try again
                    </Button>
                  }
                />
              </>
            ) : (
              <div className="flex items-center gap-3">
                <Loader2 size={20} className="animate-spin text-muted-foreground" aria-hidden="true" />
                <div className="flex flex-col gap-0.5">
                  <p className="text-sm font-medium text-foreground">Confirming your workspace context…</p>
                  <p className="text-xs text-muted-foreground">
                    Reading your session to verify the resolved organization and workspace.
                  </p>
                </div>
              </div>
            )}
          </AuthSection>
        </AuthPanel>
      </AuthContent>
    </AuthenticationShell>
  );
}
