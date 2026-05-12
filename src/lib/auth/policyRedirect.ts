export const POLICY_FLAG = 'ptk_privacy_accepted_v2';
export const REDIRECT_KEY = 'ptk_post_policy_redirect';

export function redirectWithPolicyCheck(
  push: (path: string) => void,
  dest: string
): void {
  const accepted =
    typeof window !== 'undefined'
      ? localStorage.getItem(POLICY_FLAG)
      : null;
  if (!accepted) {
    if (typeof window !== 'undefined') {
      sessionStorage.setItem(REDIRECT_KEY, dest);
    }
    push('/policy');
  } else {
    push(dest);
  }
}
