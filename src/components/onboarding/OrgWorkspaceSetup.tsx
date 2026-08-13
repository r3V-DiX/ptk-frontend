'use client';

/**
 * src/components/onboarding/OrgWorkspaceSetup.tsx
 *
 * FE-ONB-V2-1 (Part 1 of 3) — V2 organization + workspace context setup for the
 * onboarding flow, built entirely on the EXISTING V2 surface:
 *
 *   1. Load the caller's accessible orgs   GET  /api/v2/organizations
 *   2. Select the organization             POST /api/v2/auth/context/organization
 *   3. Confirm the granted workspace       POST /api/v2/auth/context/workspace
 *   4. Source-of-truth confirmation        GET  /api/v2/auth/session
 *
 * Every API call is V2-only — no V1 organization/workspace/context endpoint is
 * wired to this flow. The workspace step only ever presents the membership's
 * granted workspace (the resolved context from the org-selection response), so
 * arbitrary workspace ids are never fetched.
 *
 * Personal users with zero organizations are NOT blocked: the org step offers
 * "continue without an organization", and the final session confirmation
 * accepts a context with organization: null (source "none").
 *
 * Part 2 seam: this component is mounted by the centralized OnboardingGate
 * (src/features/onboarding/OnboardingGate.tsx). When onComplete fires with a
 * resolved context, the gate advances to the dummy plan step (Part 2); a
 * personal continue-without-org goes straight to the application. The plan
 * step therefore comes AFTER this component completes — the gate owns the
 * step ordering, not this orchestrator.
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';

import { authServiceV2 } from '@/features/auth/services/auth.service.v2';
import { useV2SwitchOrganization, useV2SwitchWorkspace } from '@/features/auth/hooks/use-auth-queries';
import { sessionStore } from '@/lib/store/sessionStore';
import { ONBOARDING_ORGS_KEY } from '@/features/onboarding/onboardingTypes';
import { ConfirmationStep } from './ConfirmationStep';
import { OrgSelector } from './OrgSelector';
import { WorkspaceStep } from './WorkspaceStep';
import { contextErrorText } from './setupShared';

import type {
  V2OrganizationListResponse,
  V2OrganizationListItem,
  V2ResolvedContext,
  V2SessionResponse,
} from '@/features/auth/types/v2';

export interface OrgWorkspaceSetupProps {
  /** Called once the resolved context is confirmed by GET /auth/session. */
  onComplete: (session: V2SessionResponse) => void;
}

type SetupStep = 'organization' | 'workspace' | 'confirm';

// Shared with the OnboardingGate (same React Query cache entry) so the gate's
// initial read is reused here instead of a second network call.
const ORGS_QUERY_KEY = ONBOARDING_ORGS_KEY;

export function OrgWorkspaceSetup({ onComplete }: OrgWorkspaceSetupProps) {
  const [step, setStep] = useState<SetupStep>('organization');
  const [selectedOrg, setSelectedOrg] = useState<V2OrganizationListItem | null>(null);
  const [resolvedCtx, setResolvedCtx] = useState<V2ResolvedContext | null>(null);
  const [confirmError, setConfirmError] = useState<string | null>(null);
  const [confirmed, setConfirmed] = useState(false);
  const confirmStarted = useRef(false);

  const identityId = sessionStore.getIdentityId();

  // 1) The caller's accessible organizations — GET /api/v2/organizations.
  const orgQuery = useQuery<V2OrganizationListResponse, Error>({
    queryKey: ORGS_QUERY_KEY,
    queryFn: () => authServiceV2.listV2Organizations(),
    retry: 1,
  });

  // 2) POST /auth/context/organization — resolves + applies the org context.
  const selectOrg = useV2SwitchOrganization();
  // 3) POST /auth/context/workspace — resolves + applies the workspace context.
  const selectWs = useV2SwitchWorkspace();

  const handleSelectOrg = useCallback(
    (item: V2OrganizationListItem) => {
      setSelectedOrg(item);
      setConfirmError(null);
      selectOrg.mutate(
        {
          identity_id: identityId ?? '',
          org_id: item.organization.id,
          remembered_workspace_id: null,
        },
        {
          onSuccess: (ctx) => {
            setResolvedCtx(ctx);
            setStep('workspace');
          },
        },
      );
    },
    [identityId, selectOrg],
  );

  const backToOrgs = useCallback(() => {
    setSelectedOrg(null);
    setResolvedCtx(null);
    setStep('organization');
  }, []);

  const handleConfirmWorkspace = useCallback(() => {
    const orgId = resolvedCtx?.active_org_id ?? selectedOrg?.organization.id;
    const workspaceId = resolvedCtx?.active_workspace_id ?? null;
    setConfirmError(null);

    // A membership may carry no workspace grant (workspace_id is nullable) —
    // the org context alone is then the valid end state.
    if (!orgId || !workspaceId) {
      setStep('confirm');
      return;
    }

    selectWs.mutate(
      { identity_id: identityId ?? '', org_id: orgId, workspace_id: workspaceId },
      { onSuccess: () => setStep('confirm') },
    );
  }, [identityId, resolvedCtx, selectedOrg, selectWs]);

  // 4) GET /auth/session — the source of truth AFTER the context is set. A
  //    successful POST alone is not proof the context is ready; the session
  //    must confirm the resolved identity + organization + workspace.
  const runConfirmation = useCallback(async () => {
    setConfirmError(null);
    try {
      const s = await authServiceV2.getV2Session();
      const orgMatches = selectedOrg ? s.organization?.id === selectedOrg.organization.id : true;
      const wsMatches = resolvedCtx?.active_workspace_id
        ? s.workspace?.id === resolvedCtx.active_workspace_id
        : true;
      if (!s.authenticated || !orgMatches || !wsMatches) {
        setConfirmError('Pentoolkit could not confirm your workspace context. Please try again.');
        return;
      }
      sessionStore.applyContext({
        active_org_id: s.organization?.id ?? null,
        active_workspace_id: s.workspace?.id ?? null,
      });
      setConfirmed(true);
      onComplete(s);
    } catch (err) {
      setConfirmError(contextErrorText(err));
    }
  }, [onComplete, resolvedCtx, selectedOrg]);

  // Auto-run the confirmation the moment the workspace step completes.
  useEffect(() => {
    if (step !== 'confirm' || confirmStarted.current) return;
    confirmStarted.current = true;
    // Defer to avoid setState-in-effect warning; runConfirmation may call setConfirmError/setConfirmed/onComplete.
    const timer = setTimeout(() => void runConfirmation(), 0);
    return () => clearTimeout(timer);
  }, [runConfirmation, step]);

  const retryConfirmation = useCallback(() => {
    confirmStarted.current = false;
    void runConfirmation();
  }, [runConfirmation]);

  if (step === 'organization') {
    return (
      <OrgSelector
        items={orgQuery.data?.items ?? []}
        isLoading={orgQuery.isLoading}
        isError={orgQuery.isError}
        error={orgQuery.error}
        busyOrgId={selectOrg.isPending ? (selectOrg.variables?.org_id ?? null) : null}
        selectError={selectOrg.error}
        onRetry={() => orgQuery.refetch()}
        onSelect={handleSelectOrg}
        onContinuePersonal={() => {
          setSelectedOrg(null);
          setResolvedCtx(null);
          setStep('confirm');
        }}
      />
    );
  }

  if (step === 'workspace') {
    return (
      <WorkspaceStep
        orgName={selectedOrg?.organization.name ?? resolvedCtx?.organization?.name ?? 'this organization'}
        workspace={resolvedCtx?.workspace ?? null}
        isPending={selectWs.isPending}
        error={selectWs.error}
        onConfirm={handleConfirmWorkspace}
        onBack={backToOrgs}
      />
    );
  }

  return (
    <ConfirmationStep
      confirmed={confirmed}
      error={confirmError}
      orgName={resolvedCtx?.organization?.name ?? null}
      workspaceName={resolvedCtx?.workspace?.name ?? null}
      onRetry={retryConfirmation}
    />
  );
}

export default OrgWorkspaceSetup;
