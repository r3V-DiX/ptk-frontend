// src/features/assets/drawer/Drawer.tsx
// Main drawer component with animation, focus trap, body scroll lock, escape key handling

'use client';

import { useEffect, useRef, useCallback, useState } from 'react';
import { X, Server, LayoutDashboard, AlertTriangle, Activity, Globe, Brain, Clock, GitBranch } from 'lucide-react';
import type { DrawerPanel } from '../types';

interface DrawerProps {
  isOpen: boolean;
  onClose: () => void;
  panel: DrawerPanel;
  assetId: string | null;
  onPanelChange: (panel: DrawerPanel) => void;
  children: React.ReactNode;
}

export function Drawer({
  isOpen,
  onClose,
  panel,
  assetId,
  onPanelChange,
  children,
}: DrawerProps) {
  const drawerRef = useRef<HTMLDivElement>(null);
  const previousActiveElement = useRef<HTMLElement | null>(null);
  const focusableElementsRef = useRef<HTMLElement[]>([]);
  const [width, setWidth] = useState(480);

  // Update focusable elements for focus trap
  const updateFocusableElements = useCallback(() => {
    if (!drawerRef.current) return;
    const focusable = drawerRef.current.querySelectorAll<HTMLElement>(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
    );
    focusableElementsRef.current = Array.from(focusable).filter((el) => {
      const isDisabled = 'disabled' in el && (el as HTMLButtonElement | HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement).disabled;
      return !isDisabled && el.offsetParent !== null && el.style.visibility !== 'hidden';
    });
  }, []);

  // Body scroll lock
  useEffect(() => {
    if (isOpen) {
      const scrollY = window.scrollY;
      document.body.style.position = 'fixed';
      document.body.style.top = `-${scrollY}px`;
      document.body.style.width = '100%';
      document.body.style.overflow = 'hidden';

      // Store the previously focused element
      previousActiveElement.current = document.activeElement as HTMLElement;

      // Focus the drawer after a brief delay for animation
      setTimeout(() => {
        drawerRef.current?.focus();
        updateFocusableElements();
      }, 50);
    } else {
      const scrollY = parseInt(document.body.style.top || '0', 10) * -1;
      document.body.style.position = '';
      document.body.style.top = '';
      document.body.style.width = '';
      document.body.style.overflow = '';
      window.scrollTo(0, scrollY);

      // Return focus to the element that opened the drawer
      previousActiveElement.current?.focus();
    }

    return () => {
      const scrollY = parseInt(document.body.style.top || '0', 10) * -1;
      document.body.style.position = '';
      document.body.style.top = '';
      document.body.style.width = '';
      document.body.style.overflow = '';
      window.scrollTo(0, scrollY);
    };
  }, [isOpen, updateFocusableElements]);

  // Responsive width calculation
  useEffect(() => {
    const updateWidth = () => {
      const viewportWidth = window.innerWidth;
      if (viewportWidth < 640) {
        setWidth(Math.max(280, viewportWidth - 24));
      } else if (viewportWidth < 1024) {
        setWidth(400);
      } else if (viewportWidth < 1440) {
        setWidth(480);
      } else {
        setWidth(520);
      }
    };
    updateWidth();
    window.addEventListener('resize', updateWidth);
    return () => window.removeEventListener('resize', updateWidth);
  }, []);

  // Focus trap
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }

      if (e.key !== 'Tab') return;

      updateFocusableElements();
      const focusable = focusableElementsRef.current;
      if (focusable.length === 0) return;

      const first = focusable[0];
      const last = focusable[focusable.length - 1];

      if (e.shiftKey) {
        if (document.activeElement === first) {
          e.preventDefault();
          last.focus();
        }
      } else {
        if (document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose, updateFocusableElements]);

  // Panel navigation tabs
  const panels: { id: DrawerPanel; label: string; icon: React.ReactNode }[] = [
    { id: 'overview', label: 'Overview', icon: <LayoutDashboard size={14} strokeWidth={2} /> },
    { id: 'findings', label: 'Findings', icon: <AlertTriangle size={14} strokeWidth={2} /> },
    { id: 'scans', label: 'Scans', icon: <Activity size={14} strokeWidth={2} /> },
    { id: 'attack-surface', label: 'Attack Surface', icon: <Globe size={14} strokeWidth={2} /> },
    { id: 'intelligence', label: 'Intelligence', icon: <Brain size={14} strokeWidth={2} /> },
    { id: 'activity', label: 'Activity', icon: <Clock size={14} strokeWidth={2} /> },
    { id: 'relationships', label: 'Relationships', icon: <GitBranch size={14} strokeWidth={2} /> },
  ];

  if (!isOpen) return null;

  return (
    <>
      {/* Backdrop */}
      <div
        className="asset-drawer-backdrop"
        onClick={onClose}
        style={{
          position: 'fixed', inset: 0, zIndex: 999,
          backgroundColor: 'rgba(0, 0, 0, 0.4)',
          opacity: 1,
          transition: 'opacity 0.15s ease-out',
        }}
        aria-hidden="true"
      />

      {/* Drawer panel */}
      <div
        ref={drawerRef}
        className="asset-drawer"
        role="dialog"
        aria-modal="true"
        aria-label={`Asset details: ${assetId}`}
        tabIndex={-1}
        style={{
          position: 'fixed',
          top: 0,
          right: 0,
          height: '100%',
          zIndex: 1000,
          backgroundColor: 'var(--bg-primary)',
          borderLeft: '1px solid var(--border-default)',
          display: 'flex',
          flexDirection: 'column',
          maxWidth: '100vw',
          width: width,
          transform: 'translateX(0)',
          transition: 'transform 0.15s ease-out',
          boxShadow: 'var(--shadow-xl)',
        }}
        onClick={e => e.stopPropagation()}
        onAnimationEnd={updateFocusableElements}
      >
        {/* Drawer header */}
        <div style={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          padding: '14px 16px', borderBottom: '1px solid var(--border-default)',
          backgroundColor: 'var(--bg-elevated)', flexShrink: 0,
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{
              width: 36, height: 36, borderRadius: 'var(--radius-md)',
              backgroundColor: 'var(--accent-primary-muted)',
              border: '1px solid var(--accent-primary)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              <Server size={16} strokeWidth={2} style={{ color: 'var(--accent-primary)' }} />
            </div>
            <div>
              <h2 style={{
                fontSize: 14, fontWeight: 600, color: 'var(--text-primary)',
                fontFamily: 'var(--font-sans)', margin: 0,
              }}>
                Asset Details
              </h2>
              <span style={{
                fontSize: 11, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)',
              }}>
                {assetId ?? '—'}
              </span>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Close drawer"
            style={{
              padding: 6, display: 'flex', alignItems: 'center', justifyContent: 'center',
              background: 'none', border: '1px solid var(--border-default)',
              borderRadius: 'var(--radius-sm)', cursor: 'pointer',
              color: 'var(--text-muted)', transition: 'all 0.12s',
            }}
            onMouseEnter={e => {
              e.currentTarget.style.borderColor = 'var(--accent-primary)';
              e.currentTarget.style.color = 'var(--accent-primary)';
              e.currentTarget.style.backgroundColor = 'var(--accent-primary-muted)';
            }}
            onMouseLeave={e => {
              e.currentTarget.style.borderColor = 'var(--border-default)';
              e.currentTarget.style.color = 'var(--text-muted)';
              e.currentTarget.style.backgroundColor = 'transparent';
            }}
          >
            <X size={16} strokeWidth={2} />
          </button>
        </div>

        {/* Panel tabs */}
        <div
          role="tablist"
          aria-label="Asset detail panels"
          style={{
            display: 'flex', gap: 2, padding: '8px 12px',
            borderBottom: '1px solid var(--border-default)',
            backgroundColor: 'var(--bg-elevated)', flexShrink: 0,
            overflowX: 'auto', scrollbarWidth: 'none',
          }}
        >
          {panels.map(p => (
            <button
              key={p.id}
              role="tab"
              aria-selected={panel === p.id}
              aria-controls={`panel-${p.id}`}
              id={`tab-${p.id}`}
              onClick={() => onPanelChange(p.id)}
              style={{
                padding: '6px 10px', fontSize: 11, fontWeight: 500,
                fontFamily: 'var(--font-sans)', whiteSpace: 'nowrap',
                color: panel === p.id ? 'var(--accent-primary)' : 'var(--text-muted)',
                backgroundColor: panel === p.id ? 'var(--accent-primary-muted)' : 'transparent',
                border: panel === p.id ? '1px solid var(--accent-primary)' : '1px solid transparent',
                borderRadius: 'var(--radius-sm)', cursor: 'pointer',
                display: 'flex', alignItems: 'center', gap: 6,
                transition: 'all 0.12s', flexShrink: 0,
              }}
              onMouseEnter={e => {
                if (panel !== p.id) {
                  e.currentTarget.style.color = 'var(--text-secondary)';
                  e.currentTarget.style.borderColor = 'var(--border-default)';
                }
              }}
              onMouseLeave={e => {
                if (panel !== p.id) {
                  e.currentTarget.style.color = 'var(--text-muted)';
                  e.currentTarget.style.borderColor = 'transparent';
                }
              }}
            >
              <span style={{ display: 'flex', alignItems: 'center' }}>{p.icon}</span>
              <span>{p.label}</span>
            </button>
          ))}
        </div>

        {/* Panel content */}
        <div
          role="tabpanel"
          id={`panel-${panel}`}
          aria-labelledby={`tab-${panel}`}
          style={{
            flex: 1, overflowY: 'auto', minHeight: 0,
            padding: '16px 16px 24px',
          }}
        >
          {children}
        </div>
      </div>
    </>
  );
}