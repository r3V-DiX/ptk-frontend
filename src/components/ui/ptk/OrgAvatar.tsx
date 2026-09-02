'use client';

import { useState, useEffect } from 'react';

// ── OrgAvatar ─────────────────────────────────────────────────────────────────

interface OrgAvatarProps {
  /** Organization display name — first character used as the avatar initial fallback */
  name: string;
  /** Custom logo image URL (or base64 data URI) */
  logoUrl?: string | null;
  /** Size in pixels (width = height). Default: 42 */
  size?: number;
  /** Show the active status dot. Default: true */
  showDot?: boolean;
  /** Optional extra CSS class */
  className?: string;
}

/**
 * Enterprise avatar showing either the organization's custom logo image
 * or falling back gracefully to the first initial of the org name.
 * All colours and typography are sourced from design tokens — no hardcoded hex values.
 */
export function OrgAvatar({
  name,
  logoUrl,
  size = 42,
  showDot = true,
  className = '',
}: OrgAvatarProps) {
  const [imgError, setImgError] = useState(false);

  // Reset image error state if logoUrl changes
  useEffect(() => {
    setImgError(false);
  }, [logoUrl]);

  const initial = (name || '?')[0].toUpperCase();
  const hasLogo = Boolean(logoUrl && logoUrl.trim() && !imgError);

  return (
    <div
      className={`relative inline-flex items-center justify-center flex-shrink-0 select-none overflow-hidden ${className}`}
      style={{
        width: size,
        height: size,
        borderRadius: size <= 28 ? 'var(--radius-sm)' : 'var(--radius-md)',
        background: 'linear-gradient(135deg, var(--bg-elevated), var(--bg-card))',
        border: '1px solid var(--border-default)',
        boxShadow: 'var(--shadow-xs)',
      }}
      title={name}
    >
      {hasLogo ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={logoUrl!}
          alt={name}
          onError={() => setImgError(true)}
          className="w-full h-full object-contain p-1 rounded-[inherit]"
          loading="lazy"
        />
      ) : (
        <span
          style={{
            color: 'var(--accent-primary)',
            fontWeight: 800,
            fontSize: size * 0.44,
            fontFamily: 'var(--font-sans)',
            lineHeight: 1,
          }}
        >
          {initial}
        </span>
      )}

      {showDot && (
        <span
          style={{
            position: 'absolute',
            bottom: -1,
            right: -1,
            width: Math.max(6, Math.round(size * 0.2)),
            height: Math.max(6, Math.round(size * 0.2)),
            borderRadius: '50%',
            background: 'var(--status-success)',
            border: '1.5px solid var(--bg-card)',
            boxShadow: '0 0 4px rgba(0,0,0,0.2)',
          }}
          title="Active Organization Context"
          aria-hidden="true"
        />
      )}
    </div>
  );
}

export default OrgAvatar;
