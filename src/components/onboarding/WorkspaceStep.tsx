'use client';

/**
 * src/components/onboarding/WorkspaceStep.tsx
 *
 * FE-ONB-V2-1 — the workspace-confirmation step of the onboarding setup flow.
 * Pure presentation over the resolved context: it shows the caller's GRANTED
 * workspace in the selected org (from the POST /auth/context/organization
 * response) and lets them confirm it. Only the membership's granted workspace
 * is ever presented — arbitrary workspace ids are never fetched. The actual
 * POST /auth/context/workspace call lives in the orchestrator.
 */

import { ArrowRight, Check, Layers } from 'lucide-react';

import { Button } from '@/features/auth/components/buttons';
import { FormAlert } from '@/features/auth/components/feedback';
import { AuthActions, AuthContent, AuthPanel, AuthSection, AuthenticationShell } from '@/features/auth/layouts';
import { contextErrorText } from './setupShared';

import type { V2Workspace } from '@/features/auth/types/v2';

function ownerKindLabel(kind: string | null | undefined): string {
  return kind === 'IDENTITY' ? 'Personal workspace' : 'Organization workspace';
}

export interface WorkspaceStepProps {
  orgName: string;
  workspace: V2Workspace | null;
  isPending: boolean;
  /** Error from the POST /auth/context/workspace mutation, if any. */
  error: Error | null;
  onConfirm: () => void;
  onBack: () => void;
}

export function WorkspaceStep({ orgName, workspace, isPending, error, onConfirm, onBack }: WorkspaceStepProps) {
  return (
    <AuthenticationShell mode="centered">
      <AuthContent>
        <AuthPanel>
          <AuthSection>
            <div className="flex flex-col gap-1">
              <h1 className="text-2xl font-bold tracking-tight text-foreground">
                Your workspace in {orgName}
              </h1>
              <p className="text-sm text-muted-foreground">
                This is the workspace granted to your membership. Confirm it to finish setting up your
                context.
              </p>
            </div>

            {error && (
              <FormAlert variant="error" title="Could not switch workspace">
                {contextErrorText(error)}
              </FormAlert>
            )}

            {workspace ? (
              <div className="flex flex-col gap-3 rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] p-5">
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[var(--accent-subtle)] text-[var(--accent-primary)]">
                    <Layers size={18} strokeWidth={1.5} aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-base font-semibold text-foreground">{workspace.name}</p>
                    <p className="truncate font-mono text-xs text-muted-foreground">{workspace.slug}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2 border-t border-[var(--border-default)] pt-3 text-xs text-muted-foreground">
                  <span className="inline-flex items-center gap-1 rounded-full bg-[var(--success-dim)] px-2 py-0.5 text-[10px] font-medium text-[var(--success-text)]">
                    <Check size={10} strokeWidth={2.5} aria-hidden="true" />
                    {workspace.status}
                  </span>
                  <span>{ownerKindLabel(workspace.owner_kind)}</span>
                  <span className="ml-auto font-mono text-[11px]">{workspace.id}</span>
                </div>
              </div>
            ) : (
              <FormAlert variant="info" title="No workspace is granted for this organization">
                Your membership in {orgName} has no workspace yet. You can continue with just the organization.
              </FormAlert>
            )}

            <AuthActions
              primary={
                <Button
                  variant="primary"
                  size="lg"
                  fullWidth
                  icon={ArrowRight}
                  loading={isPending}
                  onClick={onConfirm}
                >
                  Confirm workspace
                </Button>
              }
              secondary={
                <Button variant="ghost" size="lg" fullWidth onClick={onBack} disabled={isPending}>
                  Back to organizations
                </Button>
              }
            />
          </AuthSection>
        </AuthPanel>
      </AuthContent>
    </AuthenticationShell>
  );
}
