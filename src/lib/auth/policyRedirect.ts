export const POLICY_FLAG = 'ptk_privacy_accepted_v2';
export const REDIRECT_KEY = 'ptk_post_policy_redirect';

// Consent is now enforced by ConsentWall (DB-backed) rather than a localStorage flag.
// Always push to dest directly so the new system handles it.
export function redirectWithPolicyCheck(
  push: (path: string) => void,
  dest: string
): void {
  // Mark the flag so legacy callers that read it don't re-redirect
  if (
    typeof window !== 'undefined' &&
    typeof localStorage !== 'undefined' &&
    typeof localStorage.getItem === 'function' &&
    typeof localStorage.setItem === 'function' &&
    !localStorage.getItem(POLICY_FLAG)
  ) {
    localStorage.setItem(POLICY_FLAG, '1');
  }
  push(dest);
}
