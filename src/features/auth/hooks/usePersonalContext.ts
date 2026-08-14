'use client';

import { useAuth } from './use-auth';
import { useMemo } from 'react';

/**
 * Personal context detection for V2.
 *
 * A "personal" user is an identity that has NO organization membership.
 * This is detected by: activeOrgId === null && activeWorkspaceId === null
 *
 * The backend (Part 1) already returns:
 * - 200 + empty list for list endpoints
 * - 404 NOT_FOUND for detail/mutation endpoints
 *
 * This hook centralizes that detection so every consumer (Targets, Findings,
 * Scans pages, OrgSwitcher, Sidebar) uses the same logic.
 */
export function usePersonalContext() {
  const { activeOrgId, activeWorkspaceId, hasV2Session, identityId } = useAuth();

  // Personal user = V2 session exists BUT no org/workspace context
  const isPersonal = useMemo(
    () => hasV2Session && activeOrgId === null && activeWorkspaceId === null,
    [hasV2Session, activeOrgId, activeWorkspaceId]
  );

  // Member user = V2 session exists AND has org context (regardless of workspace)
  const isOrgMember = useMemo(
    () => hasV2Session && activeOrgId !== null,
    [hasV2Session, activeOrgId]
  );

  // No session at all (should redirect to sign-in, but handled upstream)
  const hasNoSession = !hasV2Session;

  // Convenience: should we show empty states (personal user viewing list pages)
  const shouldShowEmptyState = isPersonal;

  // Convenience: should we hide org-level UI (OrgSwitcher, org settings, member mgmt)
  const shouldHideOrgUI = isPersonal;

  return {
    // Raw values
    activeOrgId,
    activeWorkspaceId,
    identityId,
    hasV2Session,

    // Derived flags
    isPersonal,
    isOrgMember,
    hasNoSession,
    shouldShowEmptyState,
    shouldHideOrgUI,
  };
}

export default usePersonalContext;