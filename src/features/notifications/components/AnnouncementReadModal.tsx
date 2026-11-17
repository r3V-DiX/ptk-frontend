'use client';

import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  X,
  ExternalLink,
  Megaphone,
  AlertTriangle,
  ShieldAlert,
  Sparkles,
  Info,
  Calendar,
  ShieldCheck,
  User,
  Zap,
  Shield,
  FileText,
  Layers,
} from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import type { Notification } from '../types';

interface AnnouncementReadModalProps {
  notification: Notification | null;
  open: boolean;
  onClose: () => void;
}

export function AnnouncementReadModal({
  notification,
  open,
  onClose,
}: AnnouncementReadModalProps) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Handle Escape key press
  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  if (!open || !notification || !mounted) return null;

  const sev = String(notification.severity || 'info').toLowerCase();
  const ctaLabel = (notification.meta?.cta_label as string | undefined) || 'Explore New Features';
  const ctaUrl = (notification.meta?.cta_url as string | undefined) || '';

  // Defence-in-depth: only allow http:// and https:// destinations.
  // The backend already enforces this at creation time, but a client-side guard
  // ensures javascript:, data:, vbscript:, file:, and bare relative paths
  // cannot navigate the browser regardless of how the notification arrived.
  const safeCtaUrl = (() => {
    if (!ctaUrl) return '';
    const trimmed = ctaUrl.trim();
    const lower = trimmed.toLowerCase();
    if (
      lower.startsWith('javascript:') ||
      lower.startsWith('data:') ||
      lower.startsWith('vbscript:') ||
      lower.startsWith('file:')
    ) {
      return '';
    }
    return trimmed.startsWith('http://') || trimmed.startsWith('https://')
      ? trimmed
      : '';
  })();

  const severityConfigs: Record<
    string,
    { label: string; badgeBg: string; badgeColor: string; accent: string; icon: any }
  > = {
    info: {
      label: 'PLATFORM ANNOUNCEMENT',
      badgeBg: '#4f46e5',
      badgeColor: '#ffffff',
      accent: '#4f46e5',
      icon: Info,
    },
    maintenance: {
      label: 'MAINTENANCE NOTICE',
      badgeBg: '#d97706',
      badgeColor: '#ffffff',
      accent: '#d97706',
      icon: AlertTriangle,
    },
    security: {
      label: 'SECURITY ADVISORY',
      badgeBg: '#dc2626',
      badgeColor: '#ffffff',
      accent: '#dc2626',
      icon: ShieldAlert,
    },
    update: {
      label: 'PLATFORM UPDATE',
      badgeBg: '#7c3aed',
      badgeColor: '#ffffff',
      accent: '#7c3aed',
      icon: Sparkles,
    },
  };

  const config = severityConfigs[sev] || severityConfigs.info;
  const SevIcon = config.icon;

  const handleCtaClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    onClose();
    if (safeCtaUrl) {
      window.open(safeCtaUrl, '_blank', 'noopener,noreferrer');
    }
  };

  const handleClose = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    onClose();
  };

  // Format date nicely (e.g., "31 Aug 2026, 11:18 AM")
  const formattedDate = notification.created_at
    ? new Date(notification.created_at).toLocaleDateString('en-GB', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
      })
    : 'Just now';

  // Helper to pick icons for feature item cards
  const getItemIcon = (text: string) => {
    const lower = text.toLowerCase();
    if (lower.includes('speed') || lower.includes('fast') || lower.includes('scanner') || lower.includes('⚡')) {
      return Zap;
    }
    if (lower.includes('security') || lower.includes('rule') || lower.includes('vulnerability') || lower.includes('shield') || lower.includes('🛡')) {
      return Shield;
    }
    if (lower.includes('report') || lower.includes('compliance') || lower.includes('doc') || lower.includes('pdf') || lower.includes('📊')) {
      return FileText;
    }
    if (lower.includes('notification') || lower.includes('alert') || lower.includes('bell') || lower.includes('🔔')) {
      return Megaphone;
    }
    return Layers;
  };

  const modalContent = (
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm animate-fadeIn"
      onClick={handleClose}
    >
      <div
        className="w-full max-w-2xl rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] shadow-2xl overflow-hidden max-h-[90vh] flex flex-col animate-scaleUp"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Top Bar */}
        <div className="flex items-center justify-between px-7 pt-6 pb-4 border-b border-[var(--border-default)]">
          <div className="flex items-center gap-2.5">
            {/* Official PenToolKit Logo SVG */}
            <svg width="22" height="26" viewBox="0 0 68 85" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M30.8955 23.0429L22.246 28.6647C21.6508 29.0516 21.6369 29.9181 22.2195 30.3238L32.5 37.4831L20.6803 45.8971C19.626 46.6476 19 47.8617 19 49.1558V75.4912C19 76.1257 19.301 76.7225 19.8112 77.0996L27.3112 82.6431C28.6314 83.6189 30.5 82.6764 30.5 81.0347V54.6182C30.5 53.9233 30.8606 53.2783 31.4525 52.9144L46.0475 43.9415C46.6394 43.5776 47 42.9326 47 42.2378V32.1839C47 31.4948 46.6453 30.8542 46.0612 30.4886L34.1221 23.0154C33.1328 22.3961 31.8741 22.4068 30.8955 23.0429Z" fill="#0040B6"/>
              <path d="M10.5 27.7048V66C4.03696 62.5586 1.90884 59.7676 0.125023 53.9169C0.0411781 53.6419 0 53.354 0 53.0665V21.7158C0 20.6527 0.562625 19.669 1.47894 19.13L34 0L66.0378 19.1271C66.9447 19.6684 67.5 20.6468 67.5 21.7029V52.3791C67.5 53.0754 67.1379 53.7216 66.5439 54.0851L37.0439 72.1373C35.7113 72.9528 34 71.9938 34 70.4314V62.6487C34 61.9374 34.3778 61.2796 34.9923 60.9212L57.0077 48.0788C57.6222 47.7204 58 47.0626 58 46.3513V27.7231C58 26.6561 57.4333 25.6694 56.5116 25.1318L34 12L11.9646 25.1275C11.0564 25.6685 10.5 26.6476 10.5 27.7048Z" fill="#0158FC"/>
              <path d="M56.5116 25.1318L34 12V0L66.0378 19.1271C66.9447 19.6684 67.5 20.6468 67.5 21.7029V51.6857C67.5 52.4732 66.6319 52.9517 65.966 52.5312L58.932 48.0886C58.3518 47.7222 58 47.0839 58 46.3977V27.7231C58 26.6561 57.4333 25.6694 56.5116 25.1318Z" fill="#00B6FC"/>
              <path d="M34.9923 60.9212L56.951 48.1119C57.5956 47.7359 58.3959 47.75 59.0268 48.1485L66.1401 52.6411C66.7666 53.0368 66.7601 53.9527 66.128 54.3396L37.0439 72.1373C35.7113 72.9528 34 71.9938 34 70.4314V62.6487C34 61.9374 34.3778 61.2796 34.9923 60.9212Z" fill="#022361"/>
            </svg>
            <span className="text-xs font-bold text-[var(--text-primary)] tracking-tight">
              Pentoolkit Official Broadcast
            </span>
          </div>

          <button
            type="button"
            onClick={handleClose}
            className="text-[var(--text-muted)] hover:text-[var(--text-primary)] p-1.5 rounded-lg hover:bg-[var(--bg-elevated)] transition-colors cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        {/* Scrollable Content Area */}
        <div className="flex-1 overflow-y-auto px-7 py-6 space-y-5 text-xs">
          {/* Category Pill Badge */}
          <div>
            <span
              style={{
                backgroundColor: config.badgeBg,
                color: config.badgeColor,
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider shadow-2xs"
            >
              <SevIcon size={11} />
              {config.label}
            </span>
          </div>

          {/* Subject Headline */}
          <div>
            <h2 className="text-xl sm:text-2xl font-extrabold text-[var(--text-primary)] leading-snug tracking-tight">
              {notification.title}
            </h2>
            <p className="text-xs text-[var(--text-secondary)] mt-1.5 leading-relaxed">
              Introducing faster scans, stronger detection coverage, and clearer reporting for platform teams.
            </p>

            {/* Metadata row */}
            <div className="flex items-center gap-2.5 text-[11px] text-[var(--text-muted)] mt-2.5">
              <span className="flex items-center gap-1">
                <Calendar size={12} /> {formattedDate}
              </span>
              <span>•</span>
              <span className="flex items-center gap-1 text-purple-600 dark:text-purple-400 font-medium">
                <ShieldCheck size={13} /> Official platform broadcast
              </span>
            </div>
          </div>

          {/* Main Card Content Container matching mockup */}
          <div className="p-5 sm:p-6 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-default)] space-y-4">
            <ReactMarkdown
              remarkPlugins={[remarkGfm]}
              components={{
                p: ({ children }) => (
                  <p className="text-xs text-[var(--text-primary)] leading-relaxed my-2 font-medium">
                    {children}
                  </p>
                ),
                h3: ({ children }) => (
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text-primary)] mt-4 mb-2">
                    {children}
                  </h3>
                ),
                h4: ({ children }) => (
                  <h4 className="text-xs font-bold text-[var(--text-primary)] mt-3 mb-1">
                    {children}
                  </h4>
                ),
                ul: ({ children }) => (
                  <div className="space-y-2.5 my-3">
                    {children}
                  </div>
                ),
                li: ({ children }) => {
                  const text = String(children || '');
                  const ItemIcon = getItemIcon(text);
                  return (
                    <div className="p-3.5 rounded-xl bg-[var(--bg-card)] border border-[var(--border-default)] flex items-start gap-3.5 shadow-2xs">
                      <div className="w-8 h-8 rounded-lg bg-purple-500/10 border border-purple-500/20 text-purple-600 dark:text-purple-400 flex items-center justify-center shrink-0 mt-0.5">
                        <ItemIcon size={16} />
                      </div>
                      <div className="text-xs text-[var(--text-secondary)] leading-relaxed flex-1">
                        {children}
                      </div>
                    </div>
                  );
                },
                strong: ({ children }) => (
                  <span className="font-bold text-[var(--text-primary)] block sm:inline">
                    {children}
                  </span>
                ),
              }}
            >
              {notification.body || notification.message || ''}
            </ReactMarkdown>
          </div>
        </div>

        {/* Modal Bottom Footer matching mockup */}
        <div className="px-7 py-4 border-t border-[var(--border-default)] bg-[var(--bg-card)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-xs text-[var(--text-muted)]">
            <User size={14} className="text-[var(--text-muted)]" />
            <span>Sent by Pentoolkit Platform Admin</span>
          </div>

          <div className="flex items-center gap-3 self-end sm:self-auto">
            <button
              type="button"
              onClick={handleClose}
              className="px-5 py-2.5 text-xs font-semibold rounded-xl bg-[var(--bg-card)] border border-[var(--border-default)] hover:border-[var(--border-strong)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-all cursor-pointer shadow-2xs active:scale-[0.98]"
            >
              Dismiss
            </button>

            {safeCtaUrl ? (
              <button
                type="button"
                onClick={handleCtaClick}
                className="flex items-center gap-2 px-6 py-2.5 text-xs font-bold rounded-xl bg-purple-600 hover:bg-purple-700 text-white transition-all shadow-sm hover:shadow-md cursor-pointer active:scale-[0.99]"
              >
                {ctaLabel} <ExternalLink size={13} />
              </button>
            ) : (
              <button
                type="button"
                onClick={handleClose}
                className="flex items-center gap-2 px-6 py-2.5 text-xs font-bold rounded-xl bg-purple-600 hover:bg-purple-700 text-white transition-all shadow-sm hover:shadow-md cursor-pointer active:scale-[0.99]"
              >
                Got it
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );

  return createPortal(modalContent, document.body);
}
