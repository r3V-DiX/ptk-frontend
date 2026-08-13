'use client';

/**
 * src/components/onboarding/OrgSelector.tsx
 *
 * FE-ONB-V2-1 — the organization-selection step of the onboarding setup flow.
 * Pure presentation over the V2 org list: it receives the caller's accessible
 * organizations (GET /api/v2/organizations) and renders professional selection
 * cards, the Personal no-org state, and loading / error / retry states. The
 * actual POST /auth/context/organization call lives in the orchestrator.
 */

import { ArrowRight, Building2, Check, Loader2, RefreshCw, User } from 'lucide-react';

import { Button } from '@/features/auth/components/buttons';
import { FormAlert } from '@/features/auth/components/feedback';
import { AuthActions, AuthContent, AuthPanel, AuthSection, AuthenticationShell } from '@/features/auth/layouts';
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
    <AuthenticationShell mode="centered">
      <AuthContent>
        <AuthPanel>
          <AuthSection>
            <div className="flex flex-col gap-1">
              <h1 className="text-2xl font-bold tracking-tight text-foreground">Choose your organization</h1>
              <p className="text-sm text-muted-foreground">
                Select the organization you’ll work in. Your granted workspace is set up next.
              </p>
            </div>

            {selectError && (
              <FormAlert variant="error" title="Could not switch organization">
                {contextErrorText(selectError)}
              </FormAlert>
            )}

            {isLoading && (
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Loader2 size={16} className="animate-spin" aria-hidden="true" />
                Loading your organizations…
              </div>
            )}

            {isError && (
              <FormAlert variant="error" title="Could not load organizations">
                {contextErrorText(error)}
              </FormAlert>
            )}

            {!isLoading && !isError && !hasItems && <PersonalOrgEmptyState onContinue={onContinuePersonal} />}

            {!isLoading && !isError && hasItems && (
              <>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {items.map((item) => (
                    <OrgCard
                      key={item.organization.id}
                      item={item}
                      busy={busyOrgId === item.organization.id}
                      onSelect={onSelect}
                    />
                  ))}
                </div>
                <p className="text-xs text-muted-foreground">
                  Need a different organization? Ask an administrator to add you as a member first.
                </p>
              </>
            )}

            {isError && (
              <AuthActions
                primary={
                  <Button variant="primary" size="lg" fullWidth icon={RefreshCw} onClick={onRetry}>
                    Retry
                  </Button>
                }
              />
            )}
          </AuthSection>
        </AuthPanel>
      </AuthContent>
    </AuthenticationShell>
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
      className="group flex w-full flex-col gap-3 rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] p-5 text-left transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--bg-hover)] disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[var(--accent-subtle)] text-[var(--accent-primary)]">
            <Building2 size={18} strokeWidth={1.5} aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-foreground">{org.name}</p>
            <p className="truncate font-mono text-xs text-muted-foreground">{org.slug}</p>
          </div>
        </div>
        {busy ? (
          <Loader2 size={16} className="animate-spin text-muted-foreground" aria-hidden="true" />
        ) : (
          <ArrowRight
            size={16}
            className="shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5"
            aria-hidden="true"
          />
        )}
      </div>

      <div className="flex flex-col gap-1.5 border-t border-[var(--border-default)] pt-3">
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1 rounded-full bg-[var(--success-dim)] px-2 py-0.5 text-[10px] font-medium text-[var(--success-text)]">
            <Check size={10} strokeWidth={2.5} aria-hidden="true" />
            {membership.status}
          </span>
          <span>{roleLabel(membership.role_id)}</span>
        </div>
        <p className="truncate font-mono text-[11px] text-muted-foreground">
          Workspace {membership.workspace_id ?? '—'}
        </p>
      </div>
    </button>
  );
}

// ─── Personal empty state ────────────────────────────────────────────────────

function PersonalOrgEmptyState({ onContinue }: { onContinue: () => void }) {
  return (
    <div className="flex flex-col gap-4 rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-elevated)] p-6">
      <div className="flex items-start gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[var(--accent-subtle)] text-[var(--accent-primary)]">
          <User size={18} strokeWidth={1.5} aria-hidden="true" />
        </span>
        <div className="flex flex-col gap-1">
          <p className="text-sm font-semibold text-foreground">No organization yet — that’s fine</p>
          <p className="text-sm text-muted-foreground">
            You can use Pentoolkit on your own without creating an organization. You can set one up later
            whenever you’re ready to collaborate.
          </p>
        </div>
      </div>
      <Button variant="secondary" size="lg" fullWidth icon={ArrowRight} onClick={onContinue}>
        Continue without an organization
      </Button>
    </div>
  );
}
