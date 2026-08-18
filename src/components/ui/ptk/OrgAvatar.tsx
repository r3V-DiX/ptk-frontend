// ── OrgAvatar ─────────────────────────────────────────────────────────────────

interface OrgAvatarProps {
  /** Organization display name — first character used as the avatar initial */
  name: string;
  /** Size in pixels (width = height). Default: 42 */
  size?: number;
  /** Show the active status dot. Default: true */
  showDot?: boolean;
}

/**
 * Square avatar showing the first initial of the org name.
 * All colours are sourced from design tokens — no hardcoded hex values.
 */
export function OrgAvatar({ name, size = 42, showDot = true }: OrgAvatarProps) {
  const initial = (name || '?')[0].toUpperCase();

  return (
    <div
      style={{
        position: 'relative',
        width: size,
        height: size,
        borderRadius: 'var(--radius-md)',
        background: 'linear-gradient(135deg, var(--bg-elevated), var(--bg-card))',
        border: '1px solid var(--border-default)',
        boxShadow: 'var(--shadow-xs)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
        color: 'var(--accent-primary)',
        fontWeight: 800,
        fontSize: size * 0.44,
        fontFamily: 'var(--font-sans)',
      }}
    >
      {initial}

      {showDot && (
        <span
          style={{
            position: 'absolute',
            bottom: -2,
            right: -2,
            width: 8,
            height: 8,
            borderRadius: '50%',
            background: 'var(--status-success)',
            border: '1.5px solid var(--bg-base)',
          }}
          title="Active Organization Context"
          aria-hidden="true"
        />
      )}
    </div>
  );
}
