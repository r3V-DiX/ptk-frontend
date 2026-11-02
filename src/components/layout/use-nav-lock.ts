'use client';

import { useAuth } from '@/contexts/auth-context';
import { useOrganizationPolicy } from '@/features/entitlements/hooks/use-organization-policy';
import type { NavLinkConfig } from './nav-config';

/**
 * Whether a nav link's feature is locked for the viewer. Reads the shared
 * organization-policy query (already used by the sidebar), so it adds no request.
 * A UI hint only — each page still enforces its own entitlement gate.
 */
export function useIsNavLinkLocked(): (link: NavLinkConfig) => boolean {
  const { isPlatformAdmin } = useAuth();
  const { data: policy } = useOrganizationPolicy();
  const entitlements = policy?.entitlements;
  return (link) => !isPlatformAdmin && !!entitlements && !!link.lockedBy && !entitlements[link.lockedBy];
}
