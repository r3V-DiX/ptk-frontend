'use client';

import { X } from 'lucide-react';

/**
 * Shared admin detail drawer shell.
 * Renders the overlay + slide-in panel + header with title/subtitle + close button.
 * Children go in the scrollable body area.
 */
export function DetailDrawer({ title, subtitle, onClose, width = 420, children }: {
  title: string;
  subtitle?: string;
  onClose: () => void;
  width?: number;
  children: React.ReactNode;
}) {
  return (
    <div style={{
      position: 'fixed', inset: 0, zIndex: 'var(--z-modal)',
      display: 'flex', alignItems: 'flex-end', justifyContent: 'flex-end',
    }}>
      {/* Backdrop */}
      <div
        onClick={onClose}
        style={{ position: 'absolute', inset: 0, background: 'var(--admin-overlay)' }}
      />

      {/* Drawer panel */}
      <div
        className="admin-drawer"
        style={{
          position: 'relative', zIndex: 'var(--z-modal)',
          width, maxWidth: '100vw', height: '100vh',
          background: 'var(--admin-bg)',
          borderLeft: '1px solid var(--admin-border-ui)',
          display: 'flex', flexDirection: 'column', overflowY: 'auto',
        }}
      >
        {/* Header */}
        <div style={{
          padding: '20px 24px', borderBottom: '1px solid var(--admin-border)',
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          flexShrink: 0,
        }}>
          <div>
            <div style={{
              fontSize: 'var(--text-base)', fontWeight: 'var(--font-semibold)',
              color: 'var(--admin-text-primary)',
            }}>
              {title}
            </div>
            {subtitle && (
              <div style={{
                fontSize: 'var(--text-xs)', color: 'var(--admin-text-faint)',
                marginTop: 3,
              }}>
                {subtitle}
              </div>
            )}
          </div>
          <button
            onClick={onClose}
            style={{
              background: 'none', border: 'none', cursor: 'pointer',
              color: 'var(--admin-text-faint)', padding: 4,
              borderRadius: 'var(--radius-sm)', display: 'flex',
              alignItems: 'center', justifyContent: 'center',
            }}
            onMouseEnter={e => { (e.currentTarget as HTMLElement).style.color = 'var(--admin-text-primary)'; }}
            onMouseLeave={e => { (e.currentTarget as HTMLElement).style.color = 'var(--admin-text-faint)'; }}
          >
            <X size={16} strokeWidth={1.5} />
          </button>
        </div>

        {/* Body */}
        <div style={{ flex: 1, overflowY: 'auto' }}>
          {children}
        </div>
      </div>
    </div>
  );
}

/**
 * Reusable detail field row — label above, value below, with a bottom border.
 */
export function DetailField({ label, value, mono }: {
  label: string;
  value: string;
  mono?: boolean;
}) {
  return (
    <div style={{
      padding: '13px 24px', borderBottom: '1px solid var(--admin-border)',
      display: 'flex', flexDirection: 'column', gap: 4,
    }}>
      <span style={{
        fontSize: 'var(--text-xs)', fontWeight: 'var(--font-semibold)',
        color: 'var(--admin-text-disabled)', letterSpacing: '0.05em',
        textTransform: 'uppercase',
      }}>
        {label}
      </span>
      <span style={{
        fontSize: 'var(--text-sm)', color: 'var(--admin-text-secondary)',
        wordBreak: 'break-all',
        fontFamily: mono ? 'var(--font-mono)' : undefined,
      }}>
        {value}
      </span>
    </div>
  );
}
