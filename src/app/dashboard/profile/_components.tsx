'use client';
import React, { useState } from 'react';
import { Check, AlertTriangle, Trash2, Mail } from 'lucide-react';
import { useAuth } from '@/contexts/auth-context';
import { getFullName } from '@/features/auth/services/auth.service';

export function formatDate(dateStr?: string | null, short = false): string {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return '—';
  if (short) return d.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
  return d.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
}

export function Field({ label, hint, error, children }: {
  label: string; hint?: string; error?: string; children: React.ReactNode;
}) {
  return (
    <div>
      <label style={{ display: 'block', fontFamily: 'var(--font-sans)', fontSize: 12, fontWeight: 500, color: 'var(--text-muted)', marginBottom: 6 }}>
        {label}
      </label>
      {children}
      {hint && !error && <p style={{ fontFamily: 'var(--font-sans)', fontSize: 11, color: 'var(--text-muted)', margin: '6px 0 0' }}>{hint}</p>}
      {error && <p style={{ fontFamily: 'var(--font-sans)', fontSize: 11, color: 'var(--danger)', margin: '6px 0 0' }}>✗ {error}</p>}
    </div>
  );
}

export function FormInput(props: React.InputHTMLAttributes<HTMLInputElement>) {
  const [focused, setFocused] = React.useState(false);
  return (
    <input
      {...props}
      style={{
        width: '100%', padding: '9px 12px', fontSize: 13,
        backgroundColor: props.disabled ? 'transparent' : 'var(--bg-input)',
        border: `1px solid ${focused ? 'var(--border-focus)' : 'var(--border-default)'}`,
        color: props.disabled ? 'var(--text-muted)' : 'var(--text-primary)',
        borderRadius: 'var(--radius-sm)', outline: 'none',
        cursor: props.disabled ? 'not-allowed' : 'text',
        opacity: props.disabled ? 0.55 : 1,
        transition: 'border-color var(--transition-fast)',
        fontFamily: 'var(--font-sans)',
      }}
      onFocus={e => { setFocused(true); props.onFocus?.(e); }}
      onBlur={e => { setFocused(false); props.onBlur?.(e); }}
    />
  );
}

export function Card({ title, subtitle, accent = false, danger = false, style, bodyStyle, headingLevel = 'h3', children }: {
  title: string; subtitle: string; accent?: boolean; danger?: boolean; style?: React.CSSProperties; bodyStyle?: React.CSSProperties; headingLevel?: 'h2' | 'h3'; children: React.ReactNode;
}) {
  const borderColor = danger ? 'var(--danger-border)' : accent ? 'var(--accent-border)' : 'var(--border-default)';
  const headingStyle: React.CSSProperties = { fontFamily: 'var(--font-sans)', fontSize: 13, fontWeight: 600, color: danger ? 'var(--danger)' : accent ? 'var(--accent-primary)' : 'var(--text-primary)', margin: 0 };
  return (
    <div style={{ backgroundColor: 'var(--bg-card)', border: `1px solid ${borderColor}`, borderRadius: 'var(--radius-md)', overflow: 'hidden', ...style }}>
      <div style={{ padding: '14px 20px', borderBottom: `1px solid ${borderColor}`, background: 'var(--bg-elevated)' }}>
        {headingLevel === 'h2'
          ? <h2 style={headingStyle}>{title}</h2>
          : <h3 style={headingStyle}>{title}</h3>
        }
        <p style={{ fontFamily: 'var(--font-sans)', fontSize: 11, color: 'var(--text-muted)', margin: '2px 0 0' }}>{subtitle}</p>
      </div>
      <div style={{ padding: 16, ...bodyStyle }}>{children}</div>
    </div>
  );
}

export function ActionBtn({ loading, disabled, label, loadingLabel, variant = 'accent', onClick, type = 'submit' }: {
  loading: boolean; disabled: boolean; label: string; loadingLabel: string;
  variant?: 'accent' | 'neutral' | 'danger'; onClick?: () => void; type?: 'submit' | 'button';
}) {
  const colors = {
    accent:  { color: 'var(--accent-primary)', bg: 'var(--accent-subtle)',  border: 'var(--accent-border)'  },
    neutral: { color: 'var(--text-primary)',   bg: 'var(--bg-elevated)',    border: 'var(--border-strong)'  },
    danger:  { color: 'var(--danger)',         bg: 'var(--danger-dim)',     border: 'var(--danger-border)'  },
  }[variant];
  return (
    <button type={type} disabled={disabled || loading} onClick={onClick} style={{
      display: 'inline-flex', alignItems: 'center', gap: 8,
      padding: '8px 16px', fontSize: 12, fontWeight: 600,
      borderRadius: 'var(--radius-sm)', color: colors.color,
      backgroundColor: colors.bg, border: `1px solid ${colors.border}`,
      cursor: disabled || loading ? 'not-allowed' : 'pointer',
      opacity: disabled || loading ? 0.4 : 1,
      transition: 'opacity var(--transition-fast)', fontFamily: 'var(--font-sans)',
    }}>
      {loading && <span style={{ width: 12, height: 12, borderRadius: '50%', border: `1.5px solid ${colors.color}`, borderTopColor: 'transparent', display: 'inline-block', animation: 'spin 0.7s linear infinite' }} />}
      {loading ? loadingLabel : label}
    </button>
  );
}

export function Toast({ msg, type }: { msg: string; type: 'success' | 'error' }) {
  return (
    <div style={{
      position: 'fixed', bottom: 24, right: 24, padding: '10px 16px',
      borderRadius: 'var(--radius-md)', fontSize: 12, fontWeight: 500, zIndex: 50,
      display: 'flex', alignItems: 'center', gap: 8, fontFamily: 'var(--font-sans)',
      backgroundColor: type === 'success' ? 'var(--accent-subtle)' : 'var(--danger-dim)',
      border: `1px solid ${type === 'success' ? 'var(--accent-border)' : 'var(--danger-border)'}`,
      color: type === 'success' ? 'var(--accent-primary)' : 'var(--danger)',
      boxShadow: 'var(--shadow-lg)',
    }}>
      {type === 'success' ? <Check size={13} /> : <AlertTriangle size={13} />}
      {msg}
    </div>
  );
}

export function Avatar({ user }: { user: NonNullable<ReturnType<typeof useAuth>['user']> }) {
  const [imgError, setImgError] = useState(false);
  const fullName = getFullName(user);
  const initials = fullName.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) || '?';
  const showImage = !!user.profileImage && !imgError;
  return (
    <div style={{ width: 80, height: 80, borderRadius: 'var(--radius-md)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, overflow: 'hidden', backgroundColor: 'var(--accent-subtle)', border: '2px solid var(--accent-border)' }}>
      {showImage
        ? <img src={user.profileImage!} alt={fullName} style={{ width: '100%', height: '100%', objectFit: 'cover' }} onError={() => setImgError(true)} />
        : <span style={{ fontSize: 28, fontWeight: 800, color: 'var(--accent-primary)', fontFamily: 'var(--font-sans)' }}>{initials}</span>
      }
    </div>
  );
}

const STATUS_COLORS: Record<string, string> = {
  pending:    'var(--text-muted)',
  processing: 'var(--accent-primary)',
  completed:  'var(--status-success, #22c55e)',
  rejected:   'var(--danger)',
  granted:    'var(--status-success, #22c55e)',
  withdrawn:  'var(--danger)',
};

export function StatusBadge({ status }: { status: string }) {
  const color = STATUS_COLORS[status] ?? 'var(--text-muted)';
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, padding: '2px 8px', borderRadius: 20, fontSize: 10, fontWeight: 600, color, backgroundColor: `${color}15`, border: `1px solid ${color}30`, fontFamily: 'var(--font-sans)', textTransform: 'capitalize' }}>
      <span style={{ width: 4, height: 4, borderRadius: '50%', backgroundColor: color }} />
      {status}
    </span>
  );
}

export function DeleteConfirmModal({ onConfirm, onCancel, loading }: {
  onConfirm: () => void; onCancel: () => void; loading: boolean;
}) {
  const [typed, setTyped] = useState('');
  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 200, backgroundColor: 'rgba(0,0,0,0.7)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
      <div style={{ backgroundColor: 'var(--bg-card)', border: '1px solid var(--danger-border)', borderRadius: 'var(--radius-md)', padding: 28, maxWidth: 420, width: '100%', boxShadow: 'var(--shadow-lg)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
          <Trash2 size={18} style={{ color: 'var(--danger)', flexShrink: 0 }} />
          <h3 style={{ fontFamily: 'var(--font-sans)', fontSize: 15, fontWeight: 700, color: 'var(--danger)', margin: 0 }}>Delete Account</h3>
        </div>
        <p style={{ fontFamily: 'var(--font-sans)', fontSize: 13, color: 'var(--text-secondary)', margin: '0 0 12px', lineHeight: 1.6 }}>
          This will permanently delete your account and all associated data — scans, findings, targets, and reports.
        </p>
        <div style={{ backgroundColor: 'var(--danger-dim)', border: '1px solid var(--danger-border)', borderRadius: 'var(--radius-sm)', padding: '10px 14px', marginBottom: 20 }}>
          <p style={{ fontFamily: 'var(--font-sans)', fontSize: 12, color: 'var(--danger)', margin: 0, fontWeight: 600 }}>
            Your account will be scheduled for deletion and fully erased within 45 days.
          </p>
          <p style={{ fontFamily: 'var(--font-sans)', fontSize: 11, color: 'var(--text-muted)', margin: '6px 0 0' }}>
            You can cancel this request from your profile within 45 days. You will receive an email with a cancel link. After that, it cannot be undone.
          </p>
        </div>
        <label style={{ fontFamily: 'var(--font-sans)', fontSize: 12, fontWeight: 500, color: 'var(--text-muted)', display: 'block', marginBottom: 6 }}>
          Type <strong style={{ color: 'var(--text-primary)' }}>DELETE</strong> to confirm
        </label>
        <input
          value={typed} onChange={e => setTyped(e.target.value)} placeholder="DELETE"
          style={{ width: '100%', padding: '9px 12px', fontSize: 13, backgroundColor: 'var(--bg-input)', border: `1px solid ${typed === 'DELETE' ? 'var(--danger)' : 'var(--border-default)'}`, color: 'var(--text-primary)', borderRadius: 'var(--radius-sm)', outline: 'none', fontFamily: 'var(--font-mono)', boxSizing: 'border-box', marginBottom: 20 }}
        />
        <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
          <button onClick={onCancel} disabled={loading} style={{ padding: '8px 16px', fontSize: 12, fontWeight: 600, borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-default)', backgroundColor: 'var(--bg-elevated)', color: 'var(--text-muted)', cursor: 'pointer', fontFamily: 'var(--font-sans)' }}>
            Cancel
          </button>
          <button onClick={onConfirm} disabled={typed !== 'DELETE' || loading} style={{ padding: '8px 20px', fontSize: 12, fontWeight: 700, borderRadius: 'var(--radius-sm)', border: '1px solid var(--danger-border)', backgroundColor: 'var(--danger-dim)', color: 'var(--danger)', cursor: typed !== 'DELETE' || loading ? 'not-allowed' : 'pointer', opacity: typed !== 'DELETE' ? 0.4 : 1, fontFamily: 'var(--font-sans)', display: 'inline-flex', alignItems: 'center', gap: 8 }}>
            {loading && <span style={{ width: 12, height: 12, borderRadius: '50%', border: '1.5px solid var(--danger)', borderTopColor: 'transparent', display: 'inline-block', animation: 'spin 0.7s linear infinite' }} />}
            {loading ? 'Submitting…' : 'Delete My Account'}
          </button>
        </div>
      </div>
    </div>
  );
}

export function AuthMethodRow({ icon, name, detail, linked }: {
  icon: React.ReactNode; name: string; detail: string; linked: boolean;
}) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 14px', borderRadius: 'var(--radius-sm)', backgroundColor: linked ? 'var(--accent-subtle)' : 'var(--bg-elevated)', border: `1px solid ${linked ? 'var(--accent-border)' : 'var(--border-default)'}`, transition: 'background var(--transition-fast)' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0, flex: 1 }}>
        <div style={{ width: 30, height: 30, borderRadius: 'var(--radius-sm)', display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-default)', flexShrink: 0 }}>
          {icon}
        </div>
        <div style={{ minWidth: 0 }}>
          <p style={{ fontFamily: 'var(--font-sans)', fontSize: 13, fontWeight: 600, color: linked ? 'var(--text-primary)' : 'var(--text-secondary)', margin: 0 }}>{name}</p>
          <p style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--text-muted)', margin: '1px 0 0', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{detail}</p>
        </div>
      </div>
      <span style={{ fontSize: 11, fontWeight: 600, padding: '3px 10px', borderRadius: 20, fontFamily: 'var(--font-sans)', flexShrink: 0, marginLeft: 12, color: linked ? 'var(--accent-primary)' : 'var(--text-muted)', border: `1px solid ${linked ? 'var(--accent-border)' : 'var(--border-default)'}`, backgroundColor: linked ? 'var(--bg-card)' : 'transparent' }}>
        {linked ? 'Linked' : 'Not linked'}
      </span>
    </div>
  );
}

export const GoogleIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24">
    <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
    <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
    <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
    <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
  </svg>
);

export const MicrosoftIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24">
    <path fill="#F25022" d="M1 1h10v10H1z" />
    <path fill="#00A4EF" d="M13 1h10v10H13z" />
    <path fill="#7FBA00" d="M1 13h10v10H1z" />
    <path fill="#FFB900" d="M13 13h10v10H13z" />
  </svg>
);
