'use client';

/**
 * src/components/onboarding/OrgSelector.tsx
 *
 * FE-ONB-V2-1 — Organization-selection step.
 * Hallmark-grade UI: Clean container proportions, rich organization cards,
 * responsive typography and balanced visual hierarchy.
 */

import React from 'react';
import { ArrowRight, Building2, Check, Loader2, RefreshCw, User } from 'lucide-react';

import { Button } from '@/features/auth/components/buttons';
import { FormAlert } from '@/features/auth/components/feedback';
import { AuthActions, AuthPanel, AuthSection } from '@/features/auth/layouts';
import { cn } from '@/lib/cn';
import { contextErrorText } from './setupShared';

import type { V2OrganizationListItem } from '@/features/auth/types/v2';

const ROLE_LABELS: Record<string, string> = {
  role_owner: 'Owner',
  role_admin: 'Admin',
  role_member: 'Member',
  role_analyst: 'Analyst',
  role_viewer: 'Viewer',
};

function roleLabel(roleId: string | null | undefined): string {
  return (roleId && ROLE_LABELS[roleId]) || 'Member';
}

export interface OrgSelectorProps {
  items: V2OrganizationListItem[];
  isLoading: boolean;
  isError: boolean;
  error: Error | null;
  /** The org id currently being selected (drives the card spinner + disabled). */
  busyOrgId: string | null;
  /** Error from the POST /auth/context/organization mutation, if any. */
  selectError: Error | null;
  onRetry: () => void;
  onSelect: (item: V2OrganizationListItem) => void;
  /** Personal user with zero organizations — continue without an org. */
  onContinuePersonal: () => void;
}

export function OrgSelector({
  items,
  isLoading,
  isError,
  error,
  busyOrgId,
  selectError,
  onRetry,
  onSelect,
  onContinuePersonal,
}: OrgSelectorProps) {
  const hasItems = items.length > 0;

  return (
    <AuthPanel className="p-5 sm:p-6 shadow-xl border-[var(--border-default)]">
      <AuthSection className="gap-3 sm:gap-4">
        <div className="flex flex-col gap-1 text-center sm:text-left">
          <div className="flex items-center gap-1.5 justify-center sm:justify-start text-[var(--accent-primary)]">
            <Building2 size={18} />
            <span className="text-[10px] font-bold uppercase tracking-wider">
              Workspace & Team
            </span>
          </div>
          <h1 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
            Choose your organization
          </h1>
          <p className="text-xs text-muted-foreground">
            Select the organization you’ll work in. Your workspace will be configured next.
          </p>
        </div>

        {selectError && (
          <FormAlert variant="error" title="Could not switch organization">
            {contextErrorText(selectError)}
          </FormAlert>
        )}

        {isLoading && (
          <div className="flex items-center justify-center gap-2.5 py-8 text-sm text-muted-foreground">
            <Loader2 size={18} className="animate-spin text-[var(--accent-primary)]" aria-hidden="true" />
            <span>Loading organizations…</span>
          </div>
        )}

        {isError && (
          <FormAlert variant="error" title="Could not load organizations">
            {contextErrorText(error)}
          </FormAlert>
        )}

        {!isLoading && !isError && !hasItems && <PersonalOrgEmptyState onContinue={onContinuePersonal} />}

        {!isLoading && !isError && hasItems && (
          <div className="flex flex-col gap-3 my-1">
            {items.map((item) => (
              <OrgCard
                key={item.organization.id}
                item={item}
                busy={busyOrgId === item.organization.id}
                onSelect={onSelect}
              />
            ))}
            <p className="text-[11px] text-muted-foreground text-center sm:text-left pt-1">
              Need a different organization? Ask an administrator to invite you.
            </p>
          </div>
        )}

        {isError && (
          <AuthActions
            className="mt-2"
            primary={
              <Button variant="primary" size="md" fullWidth icon={RefreshCw} onClick={onRetry}>
                Retry
              </Button>
            }
          />
        )}
      </AuthSection>
    </AuthPanel>
  );
}

// ─── Org card ────────────────────────────────────────────────────────────────

function OrgCard({
  item,
  busy,
  onSelect,
}: {
  item: V2OrganizationListItem;
  busy: boolean;
  onSelect: (item: V2OrganizationListItem) => void;
}) {
  const org = item.organization;
  const membership = item.membership;

  return (
    <button
      type="button"
      disabled={busy}
      onClick={() => onSelect(item)}
      className={cn(
        'group flex w-full flex-col gap-3 rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] p-4 text-left transition-all duration-150',
        'hover:border-[var(--accent-primary)] hover:bg-[var(--bg-hover)] hover:shadow-md',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]',
        'disabled:cursor-not-allowed disabled:opacity-60'
      )}
    >
      <div className="flex items-center justify-between gap-3 w-full">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[var(--accent-subtle)] text-[var(--accent-primary)] border border-[var(--accent-border)]">
            <Building2 size={20} strokeWidth={1.75} aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-bold text-foreground group-hover:text-[var(--accent-primary)] transition-colors">
              {org.name}
            </p>
            <p className="truncate font-mono text-[11px] text-muted-foreground">@{org.slug}</p>
          </div>
        </div>

        {busy ? (
          <Loader2 size={18} className="animate-spin text-[var(--accent-primary)] shrink-0" aria-hidden="true" />
        ) : (
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--accent-primary)] shrink-0">
            <span>Continue</span>
            <ArrowRight
              size={14}
              className="transition-transform group-hover:translate-x-1"
              aria-hidden="true"
            />
          </div>
        )}
      </div>

      <div className="flex items-center justify-between border-t border-[var(--border-default)] pt-2.5 text-xs text-muted-foreground w-full">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1 rounded-full bg-[var(--success-dim)] px-2 py-0.5 text-[10px] font-medium text-[var(--success-text)]">
            <Check size={10} strokeWidth={2.5} aria-hidden="true" />
            {membership.status}
          </span>
          <span className="text-[11px] font-medium text-foreground">{roleLabel(membership.role_id)}</span>
        </div>
        <p className="truncate font-mono text-[10px] text-muted-foreground">
          Workspace: {membership.workspace_id ? membership.workspace_id.slice(0, 14) + '…' : 'Default'}
        </p>
      </div>
    </button>
  );
}

// ─── Personal empty state ────────────────────────────────────────────────────

function PersonalOrgEmptyState({ onContinue }: { onContinue: () => void }) {
  return (
    <div className="flex flex-col gap-3 rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-elevated)] p-4 text-left">
      <div className="flex items-start gap-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[var(--accent-subtle)] text-[var(--accent-primary)] border border-[var(--border-default)]">
          <User size={18} strokeWidth={1.5} aria-hidden="true" />
        </span>
        <div className="flex flex-col gap-0.5">
          <p className="text-sm font-semibold text-foreground">Solo Workspace</p>
          <p className="text-xs text-muted-foreground leading-relaxed">
            You can use Pentoolkit individually. Team workspaces can be created anytime later.
          </p>
        </div>
      </div>
      <Button variant="secondary" size="md" fullWidth icon={ArrowRight} onClick={onContinue}>
        Continue with Solo Workspace
      </Button>
    </div>
  );
}

export default OrgSelector;
