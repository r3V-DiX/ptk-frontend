'use client';

/**
 * src/components/onboarding/WorkspaceStep.tsx
 *
 * FE-ONB-V2-1 — Workspace confirmation step.
 * Hallmark-grade UI: single clean card surface, balanced hierarchy.
 */

import React from 'react';
import { ArrowRight, Check, Layers } from 'lucide-react';

import { Button } from '@/features/auth/components/buttons';
import { FormAlert } from '@/features/auth/components/feedback';
import { AuthActions, AuthPanel, AuthSection } from '@/features/auth/layouts';
import { contextErrorText } from './setupShared';

import type { V2Workspace } from '@/features/auth/types/v2';

function ownerKindLabel(kind: string | null | undefined): string {
  return kind === 'IDENTITY' ? 'Personal workspace' : 'Team workspace';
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
    <AuthPanel className="p-5 sm:p-6 shadow-xl border-[var(--border-default)]">
      <AuthSection className="gap-3 sm:gap-4">
        <div className="flex flex-col gap-1 text-center sm:text-left">
          <div className="flex items-center gap-1.5 justify-center sm:justify-start text-[var(--accent-primary)]">
            <Layers size={18} />
            <span className="text-[10px] font-bold uppercase tracking-wider">
              Workspace Confirmation
            </span>
          </div>
          <h1 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
            Your workspace in {orgName}
          </h1>
          <p className="text-xs text-muted-foreground">
            Confirm your assigned security workspace to initialize your target scan environment.
          </p>
        </div>

        {error && (
          <FormAlert variant="error" title="Could not switch workspace">
            {contextErrorText(error)}
          </FormAlert>
        )}

        {workspace ? (
          <div className="flex flex-col gap-3 rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] p-4 my-1">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[var(--accent-subtle)] text-[var(--accent-primary)] border border-[var(--accent-border)]">
                <Layers size={18} strokeWidth={1.75} aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-foreground">{workspace.name}</p>
                <p className="truncate font-mono text-[11px] text-muted-foreground">@{workspace.slug}</p>
              </div>
            </div>
            <div className="flex items-center justify-between border-t border-[var(--border-default)] pt-2.5 text-xs text-muted-foreground">
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1 rounded-full bg-[var(--success-dim)] px-2 py-0.5 text-[10px] font-medium text-[var(--success-text)]">
                  <Check size={10} strokeWidth={2.5} aria-hidden="true" />
                  {workspace.status}
                </span>
                <span className="text-[11px] font-medium text-foreground">{ownerKindLabel(workspace.owner_kind)}</span>
              </div>
              <span className="font-mono text-[10px] text-muted-foreground">{workspace.id.slice(0, 14)}…</span>
            </div>
          </div>
        ) : (
          <FormAlert variant="info" title="Default workspace ready">
            Your membership in {orgName} will use the default security workspace.
          </FormAlert>
        )}

        <AuthActions
          className="mt-1"
          primary={
            <Button
              variant="primary"
              size="md"
              fullWidth
              icon={ArrowRight}
              loading={isPending}
              onClick={onConfirm}
            >
              Confirm and proceed to Plans
            </Button>
          }
          secondary={
            <Button variant="secondary" size="md" fullWidth onClick={onBack} disabled={isPending}>
              Back to organizations
            </Button>
          }
        />
      </AuthSection>
    </AuthPanel>
  );
}

export default WorkspaceStep;
