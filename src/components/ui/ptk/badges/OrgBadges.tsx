import { Crown, Shield, Eye } from '@phosphor-icons/react';

// ── RoleBadge ─────────────────────────────────────────────────────────────────

interface RoleBadgeProps {
  role: string;
}

/**
 * Displays a role pill (owner / admin / analyst / viewer / member).
 * Colors are 100% token-driven — no hardcoded hex values.
 */
export function RoleBadge({ role }: RoleBadgeProps) {
  const normalized = (role || '').toLowerCase().trim();
  const isOwner  = normalized === 'owner' || normalized === 'role_owner';
  const isAdmin  = normalized === 'admin' || normalized === 'role_admin';
  const displayRole = normalized === 'role_member' ? 'member' : normalized.startsWith('role_') ? normalized.replace('role_', '') : role;

  const color      = isOwner ? 'var(--status-warning)'   : isAdmin ? 'var(--accent-primary)'    : 'var(--text-secondary)';
  const background = isOwner ? 'var(--warning-dim)'      : isAdmin ? 'var(--accent-subtle)'      : 'var(--bg-elevated)';
  const border     = isOwner ? 'var(--warning-border)'   : isAdmin ? 'var(--accent-border)'      : 'var(--border-default)';

  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 4,
        padding: '3px 9px',
        borderRadius: 'var(--radius-pill)',
        fontSize: 11,
        fontWeight: 600,
        textTransform: 'capitalize',
        color,
        background,
        border: `1px solid ${border}`,
        whiteSpace: 'nowrap',
      }}
    >
      {isOwner && <Crown  size={12} weight="fill" />}
      {isAdmin && <Shield size={12} weight="fill" />}
      {!isOwner && !isAdmin && <Eye size={12} />}
      {displayRole}
    </span>
  );
}

// ── PlanBadge ─────────────────────────────────────────────────────────────────

interface PlanBadgeProps {
  plan: string;
  planName?: string;
}

/**
 * Displays a plan badge (FREE / PRO / ENTERPRISE etc.).
 * Colors are 100% token-driven — no hardcoded hex values.
 */
export function PlanBadge({ plan, planName }: PlanBadgeProps) {
  const isFree  = plan.toLowerCase() === 'free' && (!planName || planName.toLowerCase().includes('free'));
  const label   = planName || plan;

  const color      = !isFree ? 'var(--accent-primary)'  : 'var(--text-muted)';
  const background = !isFree ? 'var(--accent-subtle)'   : 'var(--bg-elevated)';
  const border     = !isFree ? 'var(--accent-border)'   : 'var(--border-default)';

  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        padding: '3px 9px',
        borderRadius: 'var(--radius-sm)',
        fontSize: 10,
        fontWeight: 700,
        letterSpacing: '0.06em',
        textTransform: 'uppercase',
        color,
        background,
        border: `1px solid ${border}`,
      }}
    >
      {label}
    </span>
  );
}
