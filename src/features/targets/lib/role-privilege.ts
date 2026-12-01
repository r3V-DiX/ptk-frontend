// src/features/targets/lib/role-privilege.ts
// Shared role-name rules and privilege-level metadata for target credentials.
// Mirrors ptk-backend `app/utils/role_privilege.py` — keep both in sync.
//
//   role_name        identifies the account
//   privilege_level  describes its expected access (low | elevated | read_only)
//   privilege_source builtin | declared | legacy

export type PrivilegeLevel = 'low' | 'elevated' | 'read_only';
export type PrivilegeSource = 'declared' | 'builtin' | 'legacy';

export interface PrivilegeLevelOption {
  id: PrivilegeLevel;
  label: string;
  description: string;
}

export const PRIVILEGE_LEVEL_OPTIONS: readonly PrivilegeLevelOption[] = [
  { id: 'low', label: 'Low', description: 'Normal account permissions.' },
  { id: 'elevated', label: 'Elevated', description: 'Admin or higher permissions.' },
  { id: 'read_only', label: 'Read-only', description: 'Can view but cannot modify.' },
] as const;

export const BUILTIN_ROLE_PRIVILEGE: Readonly<Record<string, PrivilegeLevel>> = {
  user: 'low',
  admin: 'elevated',
  platformadmin: 'elevated',
  auditor: 'read_only',
};

export const RESERVED_ROLE_NAMES: readonly string[] = [
  'unauthenticated',
  'none',
  'public',
  'anonymous',
  'guest',
  'unauth',
  'attacker',
  'probe',
  'secondary',
];

export const ROLE_NAME_PATTERN = /^[a-z][a-z0-9_-]{1,31}$/;
export const ROLE_NAME_MAX_LENGTH = 32;

/** strip + NFKC + lowercase (same normalization as the backend). */
export function normalizeRoleName(raw: string): string {
  return (raw ?? '').normalize('NFKC').trim().toLowerCase();
}

export function isBuiltinRole(raw: string): boolean {
  return Object.prototype.hasOwnProperty.call(BUILTIN_ROLE_PRIVILEGE, normalizeRoleName(raw));
}

/** Returns an error message for an invalid (custom) role name, or null when valid. */
export function validateRoleName(raw: string): string | null {
  const name = normalizeRoleName(raw);
  if (!name) return 'Enter a role name.';
  if (RESERVED_ROLE_NAMES.includes(name)) return `"${name}" is reserved. Choose another name.`;
  if (!ROLE_NAME_PATTERN.test(name)) {
    return 'Use 2–32 characters: start with a letter, then lowercase letters, digits, _ or -.';
  }
  return null;
}

export function privilegeLevelLabel(level: string | null | undefined): string {
  return PRIVILEGE_LEVEL_OPTIONS.find((o) => o.id === level)?.label ?? 'Low';
}

export function isPrivilegeLevel(value: unknown): value is PrivilegeLevel {
  return value === 'low' || value === 'elevated' || value === 'read_only';
}

/**
 * Text shown next to a credential. Legacy credentials have no trusted level: the engine keeps
 * inferring privilege from the role name until the user sets one explicitly.
 */
export function privilegeBadgeText(
  level: string | null | undefined,
  source: string | null | undefined,
): string {
  if (source === 'legacy' || !isPrivilegeLevel(level)) return 'Not set (legacy)';
  return privilegeLevelLabel(level);
}
