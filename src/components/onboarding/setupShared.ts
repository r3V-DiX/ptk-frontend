/**
 * src/components/onboarding/setupShared.ts
 *
 * Shared helpers for the FE-ONB-V2-1 onboarding setup flow
 * (OrgWorkspaceSetup + its step components).
 */

import { getErrorStatus, getErrorMessage } from '@/features/auth/utils/auth-errors';

/** Map a V2 context API error to a human message for the setup flow. */
export function contextErrorText(err: unknown): string {
  if (getErrorStatus(err) === 401) {
    return 'Your session has expired. Please sign in again.';
  }
  return getErrorMessage(err, 'Something went wrong. Please try again.');
}
