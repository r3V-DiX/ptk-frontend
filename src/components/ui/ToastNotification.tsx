'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { CheckCircle2, XCircle, X } from 'lucide-react';
import type { AppNotification } from '@/hooks/use-notifications';

const AUTO_DISMISS_MS = 5000;

interface Props {
  notification: AppNotification;
  onDismiss: () => void;
}

export default function ToastNotification({ notification, onDismiss }: Props) {
  const timerRef   = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [progress, setProgress] = useState(100);
  const startRef   = useRef<number>(Date.now());
  const rafRef     = useRef<number>(0);

  useEffect(() => {
    startRef.current = Date.now();

    // Animate the progress bar
    const tick = () => {
      const elapsed  = Date.now() - startRef.current;
      const remaining = Math.max(0, 100 - (elapsed / AUTO_DISMISS_MS) * 100);
      setProgress(remaining);
      if (remaining > 0) {
        rafRef.current = requestAnimationFrame(tick);
      }
    };
    rafRef.current = requestAnimationFrame(tick);

    timerRef.current = setTimeout(onDismiss, AUTO_DISMISS_MS);

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      cancelAnimationFrame(rafRef.current);
    };
  }, [notification.id, onDismiss]);

  const isSuccess   = notification.type === 'scan_completed';
  const Icon        = isSuccess ? CheckCircle2 : XCircle;
  const accentColor = isSuccess ? '#22c55e' : '#ef4444';
  const iconBg      = isSuccess ? 'rgba(34,197,94,0.12)' : 'rgba(239,68,68,0.12)';

  return (
    <div
      style={{
        position:     'fixed',
        bottom:       24,
        right:        24,
        zIndex:       9999,
        width:        340,
        background:   'var(--bg-card)',
        border:       '1px solid var(--border-default)',
        borderRadius: 'var(--radius-lg)',
        boxShadow:    '0 8px 24px rgba(0,0,0,0.12), 0 2px 6px rgba(0,0,0,0.08)',
        overflow:     'hidden',
        animation:    'toast-slide-in 0.3s cubic-bezier(0.34,1.56,0.64,1)',
      }}
    >
      {/* Progress bar */}
      <div style={{
        height:          2,
        backgroundColor: 'var(--border-default)',
        position:        'relative',
      }}>
        <div style={{
          position:        'absolute',
          top:             0,
          left:            0,
          height:          '100%',
          width:           `${progress}%`,
          backgroundColor: accentColor,
          transition:      'width 0.1s linear',
          borderRadius:    1,
        }} />
      </div>

      {/* Body */}
      <div style={{
        display:    'flex',
        alignItems: 'flex-start',
        gap:        12,
        padding:    '13px 14px 13px',
      }}>
        {/* Icon */}
        <div style={{
          width:           34,
          height:          34,
          borderRadius:    'var(--radius-md)',
          backgroundColor: iconBg,
          display:         'flex',
          alignItems:      'center',
          justifyContent:  'center',
          flexShrink:      0,
          marginTop:       1,
        }}>
          <Icon size={15} style={{ color: accentColor }} />
        </div>

        {/* Text */}
        <div style={{ flex: 1, minWidth: 0 }}>
          <p style={{
            margin:      0,
            fontSize:    13,
            fontWeight:  600,
            color:       'var(--text-primary)',
            fontFamily:  'var(--font-sans)',
            lineHeight:  1.4,
            letterSpacing: '-0.01em',
          }}>
            {notification.title}
          </p>
          {notification.body && (
            <p style={{
              margin:     '3px 0 0',
              fontSize:   12,
              color:      'var(--text-muted)',
              fontFamily: 'var(--font-sans)',
              lineHeight: 1.5,
            }}>
              {notification.body}
            </p>
          )}
          {notification.scan_id && (
            <Link
              href={`/dashboard/scans/${notification.scan_id}`}
              onClick={onDismiss}
              style={{
                display:        'inline-flex',
                alignItems:     'center',
                marginTop:      7,
                fontSize:       11,
                fontWeight:     600,
                color:          accentColor,
                fontFamily:     'var(--font-sans)',
                textDecoration: 'none',
                letterSpacing:  '0.01em',
              }}
            >
              View scan →
            </Link>
          )}
        </div>

        {/* Close */}
        <button
          onClick={onDismiss}
          aria-label="Dismiss"
          style={{
            background:   'none',
            border:       'none',
            cursor:       'pointer',
            padding:      '2px',
            color:        'var(--text-muted)',
            flexShrink:   0,
            display:      'flex',
            borderRadius: 'var(--radius-xs)',
            marginTop:    1,
            transition:   'color var(--transition-fast)',
          }}
          onMouseEnter={e => { (e.currentTarget as HTMLElement).style.color = 'var(--text-primary)'; }}
          onMouseLeave={e => { (e.currentTarget as HTMLElement).style.color = 'var(--text-muted)'; }}
        >
          <X size={13} />
        </button>
      </div>

      <style>{`
        @keyframes toast-slide-in {
          from { transform: translateX(110%) scale(0.95); opacity: 0; }
          to   { transform: translateX(0)   scale(1);    opacity: 1; }
        }
      `}</style>
    </div>
  );
}