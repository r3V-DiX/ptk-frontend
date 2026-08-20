'use client';

import { useAuth } from './use-auth';
import { useMemo } from 'react';

/**
 * Authoritative Personal vs. Organization Multi-Context hook for V2.
 *
 * Distinguishes:
 * 1. PERSONAL identity with no organization memberships
 * 2. PERSONAL identity with one or more organization memberships
 * 3. BUSINESS identity with organization membership
 * 4. BUSINESS identity without organization membership / onboarding
 *
 * Core rule:
 * account_type != active organization context.
 * A PERSONAL identity can hold organization memberships and switch to an org
 * context without mutating account_type.
 *
 * Active context:
 * - activeOrgId === null => Personal Context (activeWorkspaceId = personal workspace)
 * - activeOrgId !== null => Organization Context (activeWorkspaceId = org workspace)
 */
export function usePersonalContext() {
  const { activeOrgId, activeWorkspaceId, hasV2Session, identityId, user } = useAuth();

  const rawAccountType = user?.accountType ?? null;
  const isPersonalIdentity = useMemo(
    () => rawAccountType === null || rawAccountType.toUpperCase() === 'PERSONAL' || rawAccountType.toLowerCase() === 'individual',
    [rawAccountType]
  );
  const isBusinessIdentity = useMemo(
    () => rawAccountType !== null && (rawAccountType.toUpperCase() === 'BUSINESS' || rawAccountType.toLowerCase() === 'business'),
    [rawAccountType]
  );

  const memberships = useMemo(() => user?.memberships ?? [], [user?.memberships]);
  const activeMemberships = useMemo(
    () => memberships.filter(m => m.status === 'ACTIVE' || (m as any).status === 'active'),
    [memberships]
  );
  const hasOrgMemberships = useMemo(() => activeMemberships.length > 0, [activeMemberships]);

  // Context-level flags (current active selection)
  const isPersonalContext = useMemo(
    () => hasV2Session && activeOrgId === null,
    [hasV2Session, activeOrgId]
  );
  const isOrgContext = useMemo(
    () => hasV2Session && activeOrgId !== null,
    [hasV2Session, activeOrgId]
  );

  // Identity + Membership combinations
  const isPersonalOnly = useMemo(
    () => isPersonalIdentity && !hasOrgMemberships,
    [isPersonalIdentity, hasOrgMemberships]
  );
  const isPersonalWithOrg = useMemo(
    () => isPersonalIdentity && hasOrgMemberships,
    [isPersonalIdentity, hasOrgMemberships]
  );
  const isBusinessWithOrg = useMemo(
    () => isBusinessIdentity && hasOrgMemberships,
    [isBusinessIdentity, hasOrgMemberships]
  );
  const isBusinessNoOrg = useMemo(
    () => isBusinessIdentity && !hasOrgMemberships,
    [isBusinessIdentity, hasOrgMemberships]
  );

  // UI display helpers
  const shouldShowOrgSwitcher = useMemo(
    () => hasV2Session && hasOrgMemberships,
    [hasV2Session, hasOrgMemberships]
  );
  const shouldHideOrgUI = useMemo(
    () => isPersonalContext,
    [isPersonalContext]
  );

  // Backwards compatibility flags for existing callers
  const isPersonal = isPersonalContext;
  const isOrgMember = isOrgContext;
  const hasNoSession = !hasV2Session;
  const shouldShowEmptyState = isPersonalContext;

  return {
    // Raw values
    activeOrgId,
    activeWorkspaceId,
    identityId,
    hasV2Session,
    accountType: rawAccountType,
    memberships,

    // Identity flags
    isPersonalIdentity,
    isBusinessIdentity,
    hasOrgMemberships,

    // Active Context flags
    isPersonalContext,
    isOrgContext,

    // Compound states
    isPersonalOnly,
    isPersonalWithOrg,
    isBusinessWithOrg,
    isBusinessNoOrg,

    // UI visibility helpers
    shouldShowOrgSwitcher,
    shouldHideOrgUI,

    // Legacy compatibility aliases
    isPersonal,
    isOrgMember,
    hasNoSession,
    shouldShowEmptyState,
  };
}

export default usePersonalContext;