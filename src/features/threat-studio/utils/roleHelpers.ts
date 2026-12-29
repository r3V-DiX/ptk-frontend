/**
 * Role gating helpers mirroring ptk-backend/app/api/v2/threat_models/deps.py.
 */

export function canCreate(orgRole?: string | null, isAdmin?: boolean): boolean {
  if (isAdmin) return true;
  return String(orgRole || '').trim().toLowerCase() !== 'viewer';
}

export function canLinkTarget(orgRole?: string | null, isAdmin?: boolean): boolean {
  if (isAdmin) return true;
  return String(orgRole || '').trim().toLowerCase() !== 'viewer';
}

export function canVerify(
  orgRole?: string | null,
  isAdmin?: boolean,
  isOwner?: boolean
): boolean {
  if (isAdmin || isOwner) return true;
  const role = String(orgRole || '').trim().toLowerCase();
  return role === 'owner' || role === 'admin';
}

export function canPublish(
  orgRole?: string | null,
  isAdmin?: boolean,
  isOwner?: boolean
): boolean {
  return canVerify(orgRole, isAdmin, isOwner);
}

export function canDeleteModel(
  orgRole?: string | null,
  isAdmin?: boolean,
  isOwner?: boolean
): boolean {
  return canVerify(orgRole, isAdmin, isOwner);
}

export function countOpenAssumptions(assumptions: Array<{ status?: string }> | undefined | null): number {
  if (!Array.isArray(assumptions)) return 0;
  return assumptions.filter((a) => !a?.status || a.status === 'open' || a.status === 'pending').length;
}
