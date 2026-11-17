/**
 * useTargetScanPolicy
 *
 * Single source of truth for scan-permission logic on the frontend.
 * Mirrors the backend policy in `target_verification_service.py`:
 *   OWNERSHIP_REQUIRED_PRESETS = {"adaptive"}
 *
 * Only the 'adaptive' preset and the AI PenTest pipeline require the target
 * to be ownership-verified. All other scan types are unrestricted.
 *
 * Usage:
 *   const policy = useTargetScanPolicy(target.is_verified, selectedPreset);
 *   if (policy.isBlocked) showToast(policy.blockReason);
 */

// Presets that require target ownership verification.
// Keep in sync with backend: app/services/target_verification_service.py
// OWNERSHIP_REQUIRED_PRESETS
const OWNERSHIP_REQUIRED_PRESETS = new Set(['adaptive']);

export interface TargetScanPolicy {
  /** True when this preset requires ownership verification regardless of target state. */
  requiresOwnership: boolean;
  /** True when requiresOwnership is true AND the target is not yet verified. */
  isBlocked: boolean;
  /** Human-readable reason shown in toasts/tooltips when isBlocked is true, else null. */
  blockReason: string | null;
  /** Short label for a disabled button tooltip. */
  disabledTitle: string | null;
}

/**
 * @param isVerified  - target.is_verified from the API response
 * @param preset      - the currently selected/default preset id (e.g. 'quick', 'adaptive')
 */
export function useTargetScanPolicy(
  isVerified: boolean,
  preset: string | null | undefined,
): TargetScanPolicy {
  const requiresOwnership = !!preset && OWNERSHIP_REQUIRED_PRESETS.has(preset.toLowerCase());
  const isBlocked         = requiresOwnership && !isVerified;

  return {
    requiresOwnership,
    isBlocked,
    blockReason: isBlocked
      ? 'The Adaptive AI preset requires ownership verification. Go to the Ownership tab to verify this target first.'
      : null,
    disabledTitle: isBlocked
      ? 'Adaptive AI requires ownership verification'
      : null,
  };
}
