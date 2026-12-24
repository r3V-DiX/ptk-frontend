'use client';

import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  X,
  Mail,
  Bell,
  Users,
  Calendar,
  User,
  AlertTriangle,
  ExternalLink,
  Copy,
  Trash2,
  FileText,
  ShieldAlert,
  Sparkles,
  Info,
  BarChart3,
  Monitor,
} from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import type { PlatformAnnouncement } from '@/features/platform-admin/types';
import {
  getAnnouncementSeverityStyle,
  getBroadcastStatusStyle,
} from '../_lib/announcement-metrics';

interface AnnouncementDetailModalProps {
  announcement: PlatformAnnouncement | null;
  onClose: () => void;
  onCloneAnnouncement?: (announcement: PlatformAnnouncement) => void;
  onDeleteAnnouncement?: (id: string, title: string) => void;
}

export function AnnouncementDetailModal({
  announcement,
  onClose,
  onCloneAnnouncement,
  onDeleteAnnouncement,
}: AnnouncementDetailModalProps) {
  const [mounted, setMounted] = useState(false);
  const [activeTab, setActiveTab] = useState<'content' | 'email' | 'telemetry'>('content');

  useEffect(() => {
    setMounted(true);
  }, []);

  // Reset tab when inspecting a different announcement
  useEffect(() => {
    if (announcement) {
      setActiveTab('content');
    }
  }, [announcement?.id]);

  // Lock body scroll and listen for Escape key when modal is open
  useEffect(() => {
    if (!announcement) return;
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [announcement, onClose]);

  if (!mounted || !announcement) return null;

  const sev = String(announcement.severity || 'info').toLowerCase();

  const safeCtaUrl = (() => {
    if (!announcement.cta_url || !announcement.cta_url.trim()) return '';
    const trimmed = announcement.cta_url.trim();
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
      : `https://${trimmed}`;
  })();

  const sevStyle = getAnnouncementSeverityStyle(sev);
  const statusStyle = getBroadcastStatusStyle(announcement.status || 'SENT');
  const sevIconMap = {
    security: ShieldAlert,
    maintenance: AlertTriangle,
    update: Sparkles,
    info: Info,
  } as const;
  const SevIcon = sevIconMap[sev as keyof typeof sevIconMap] || Info;

  const sevBadgeVars = {
    security: {
      bg: 'var(--sev-critical-bg)',
      border: 'var(--sev-critical-border)',
      text: 'var(--sev-critical-text)',
    },
    maintenance: {
      bg: 'var(--sev-medium-bg)',
      border: 'var(--sev-medium-border)',
      text: 'var(--sev-medium-text)',
    },
    update: {
      bg: 'var(--ann-icon-inapp-bg)',
      border: 'var(--ann-icon-inapp-border)',
      text: 'var(--ann-icon-inapp-text)',
    },
    info: {
      bg: 'var(--ann-icon-users-bg)',
      border: 'var(--ann-icon-users-border)',
      text: 'var(--ann-icon-users-text)',
    },
  } as const;
  const sevBadge = sevBadgeVars[sev as keyof typeof sevBadgeVars] || sevBadgeVars.info;

  const targetScopeLabel =
    announcement.target_type === 'ALL_USERS'
      ? 'All Active Users'
      : announcement.target_type === 'EXTERNAL_EMAILS'
      ? 'External Emails'
      : 'Selected Specific Users';

  const modalTabs = ['content', 'email', 'telemetry'] as const;
  const handleTabKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    const idx = modalTabs.indexOf(activeTab);
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      setActiveTab(modalTabs[(idx + 1) % modalTabs.length]);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      setActiveTab(modalTabs[(idx - 1 + modalTabs.length) % modalTabs.length]);
    }
  };

  const deliveryRate =
    announcement.recipients_count > 0
      ? Math.min(
          100,
          Math.round(
            (((announcement.emails_sent_count || 0) + (announcement.inapp_sent_count || 0)) /
              (announcement.recipients_count *
                ((announcement.send_email ? 1 : 0) + (announcement.send_in_app ? 1 : 0) || 1))) *
              100
          )
        )
      : 100;

  const formattedDate = (() => {
    const raw = announcement.sent_at || announcement.created_at;
    if (!raw) return 'Pending';
    const d = new Date(raw);
    return isNaN(d.getTime())
      ? raw
      : d.toLocaleDateString('en-GB', {
          day: 'numeric',
          month: 'short',
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
          hour12: true,
        });
  })();

  return createPortal(
    <div
      className="fixed inset-0 z-[1200] overflow-y-auto backdrop-blur-md flex items-center justify-center p-4 sm:p-6 animate-fadeIn"
      style={{ backgroundColor: 'var(--bg-overlay)' }}
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="announcement-detail-title"
        className="relative w-full max-w-3xl bg-[var(--bg-card)] border border-[var(--border-default)] rounded-2xl flex flex-col max-h-[90vh] overflow-hidden animate-scaleIn"
        style={{ boxShadow: 'var(--shadow-modal)' }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div
          className="px-5 pt-5 pb-0 border-b border-[var(--border-subtle)] space-y-3 shrink-0"
          style={{ backgroundColor: 'var(--bg-card)' }}
        >
          <div className="flex items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border"
                style={{
                  backgroundColor: sevBadge.bg,
                  borderColor: sevBadge.border,
                  color: sevBadge.text,
                }}
              >
                <SevIcon size={11} aria-hidden="true" /> {sevStyle.label}
              </span>
              <span
                className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border"
                style={{
                  backgroundColor: statusStyle.bgVar,
                  borderColor: statusStyle.borderVar,
                  color: statusStyle.textVar,
                  fontFamily: 'var(--font-mono)',
                }}
              >
                <span aria-hidden="true">{statusStyle.symbol}</span> {statusStyle.label}
              </span>
              <div className="flex items-center gap-1.5 text-xs text-[var(--text-muted)] ml-1">
                {announcement.send_email && (
                  <span title="Email channel active" style={{ color: 'var(--ann-icon-email-text)' }}>
                    <Mail size={13} aria-hidden="true" />
                  </span>
                )}
                {announcement.send_in_app && (
                  <span title="In-App bell channel active" style={{ color: 'var(--ann-icon-users-text)' }}>
                    <Bell size={13} aria-hidden="true" />
                  </span>
                )}
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              {onCloneAnnouncement && (
                <button
                  type="button"
                  onClick={() => onCloneAnnouncement(announcement)}
                  title="Clone into Composer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all cursor-pointer active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)]"
                  style={{
                    backgroundColor: 'var(--accent-subtle)',
                    borderColor: 'var(--accent-border)',
                    color: 'var(--accent-text)',
                  }}
                >
                  <Copy size={12} aria-hidden="true" />
                  <span>Clone to Composer</span>
                </button>
              )}
              {onDeleteAnnouncement && (
                <button
                  type="button"
                  aria-label={`Delete ${announcement.title}`}
                  onClick={() => onDeleteAnnouncement(announcement.id, announcement.title)}
                  title="Delete Announcement Record"
                  className="p-1.5 rounded-lg border border-transparent hover:border-[var(--sev-critical-border)] hover:bg-[var(--sev-critical-bg)] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)]"
                  style={{ color: 'var(--sev-critical-text)' }}
                >
                  <Trash2 size={15} aria-hidden="true" />
                </button>
              )}
              <button
                type="button"
                aria-label="Close announcement details"
                onClick={onClose}
                className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors cursor-pointer ml-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)]"
              >
                <X size={18} aria-hidden="true" />
              </button>
            </div>
          </div>

          <div>
            <h2
              id="announcement-detail-title"
              className="text-lg sm:text-xl font-bold text-[var(--text-primary)] leading-snug break-words"
            >
              {announcement.title}
            </h2>
            <div className="flex flex-wrap items-center gap-y-1 gap-x-4 text-xs text-[var(--text-muted)] mt-1.5">
              <span
                className="flex items-center gap-1 text-[11px] tabular-nums"
                style={{ fontFamily: 'var(--font-mono)' }}
              >
                <Calendar size={12} aria-hidden="true" /> {formattedDate}
              </span>
              <span
                className="flex items-center gap-1 text-[11px]"
                style={{ fontFamily: 'var(--font-mono)' }}
              >
                <User size={12} aria-hidden="true" /> {announcement.created_by_email || 'Central Admin'}
              </span>
              <span className="flex items-center gap-1">
                <Users size={12} aria-hidden="true" /> {targetScopeLabel}
              </span>
            </div>
          </div>

          {/* Accessible Underline Navigation Tabs */}
          <div role="tablist" aria-label="Announcement detail sections" className="flex items-center gap-6 pt-1">
            <button
              id="detail-tab-content"
              type="button"
              role="tab"
              aria-selected={activeTab === 'content'}
              aria-controls="detail-panel-content"
              tabIndex={activeTab === 'content' ? 0 : -1}
              onKeyDown={handleTabKeyDown}
              onClick={() => setActiveTab('content')}
              className={`inline-flex items-center gap-1.5 py-2.5 text-xs font-semibold border-b-2 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--accent-primary)] ${
                activeTab === 'content'
                  ? 'border-[var(--accent-primary)] text-[var(--accent-text)]'
                  : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <FileText size={13} aria-hidden="true" /> Advisory Content
            </button>
            <button
              id="detail-tab-email"
              type="button"
              role="tab"
              aria-selected={activeTab === 'email'}
              aria-controls="detail-panel-email"
              tabIndex={activeTab === 'email' ? 0 : -1}
              onKeyDown={handleTabKeyDown}
              onClick={() => setActiveTab('email')}
              className={`inline-flex items-center gap-1.5 py-2.5 text-xs font-semibold border-b-2 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--accent-primary)] ${
                activeTab === 'email'
                  ? 'border-[var(--accent-primary)] text-[var(--accent-text)]'
                  : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Monitor size={13} aria-hidden="true" /> Email Layout
            </button>
            <button
              id="detail-tab-telemetry"
              type="button"
              role="tab"
              aria-selected={activeTab === 'telemetry'}
              aria-controls="detail-panel-telemetry"
              tabIndex={activeTab === 'telemetry' ? 0 : -1}
              onKeyDown={handleTabKeyDown}
              onClick={() => setActiveTab('telemetry')}
              className={`inline-flex items-center gap-1.5 py-2.5 text-xs font-semibold border-b-2 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--accent-primary)] ${
                activeTab === 'telemetry'
                  ? 'border-[var(--accent-primary)] text-[var(--accent-text)]'
                  : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <BarChart3 size={13} aria-hidden="true" /> Delivery Telemetry
            </button>
          </div>
        </div>

        {/* Modal Scrollable Body */}
        <div
          className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5"
          style={{ backgroundColor: 'var(--ann-surface-soft)' }}
        >
          {activeTab === 'content' && (
            <div
              id="detail-panel-content"
              role="tabpanel"
              aria-labelledby="detail-tab-content"
              className="space-y-4"
            >
              {/* Attached CTA Banner */}
              {announcement.cta_url && (
                <div
                  className="p-4 rounded-xl border flex items-center justify-between gap-4"
                  style={{
                    backgroundColor: 'var(--accent-subtle)',
                    borderColor: 'var(--accent-border)',
                  }}
                >
                  <div>
                    <span
                      className="text-[10px] font-bold uppercase tracking-wider"
                      style={{ color: 'var(--accent-text)' }}
                    >
                      Attached Call to Action
                    </span>
                    <p className="text-xs font-bold text-[var(--text-primary)] mt-0.5">
                      {announcement.cta_label || 'View Advisory'}
                    </p>
                  </div>
                  <a
                    href={safeCtaUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold transition-all shrink-0 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)]"
                    style={{
                      backgroundColor: 'var(--accent-primary)',
                      color: 'var(--text-inverse)',
                    }}
                  >
                    <span>Visit Target</span>
                    <ExternalLink size={12} aria-hidden="true" />
                  </a>
                </div>
              )}

              {/* Formatted Markdown Advisory Content */}
              <div className="p-5 sm:p-6 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)]">
                <div className="text-xs text-[var(--text-primary)] leading-relaxed space-y-3">
                  <ReactMarkdown
                    remarkPlugins={[remarkGfm]}
                    components={{
                      h1: ({ children }) => (
                        <h1 className="text-base font-bold text-[var(--text-primary)] mt-4 mb-2 pb-1.5 border-b border-[var(--border-subtle)]">
                          {children}
                        </h1>
                      ),
                      h2: ({ children }) => (
                        <h2 className="text-sm font-bold text-[var(--text-primary)] mt-3.5 mb-1.5">
                          {children}
                        </h2>
                      ),
                      h3: ({ children }) => (
                        <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text-primary)] mt-3 mb-1">
                          {children}
                        </h3>
                      ),
                      p: ({ children }) => (
                        <p className="text-xs text-[var(--text-secondary)] leading-relaxed my-2">
                          {children}
                        </p>
                      ),
                      ul: ({ children }) => (
                        <ul className="list-disc pl-5 space-y-1.5 my-2.5 text-xs text-[var(--text-secondary)] leading-relaxed">
                          {children}
                        </ul>
                      ),
                      ol: ({ children }) => (
                        <ol className="list-decimal pl-5 space-y-1.5 my-2.5 text-xs text-[var(--text-secondary)] leading-relaxed">
                          {children}
                        </ol>
                      ),
                      li: ({ children }) => (
                        <li className="text-xs text-[var(--text-secondary)] leading-relaxed">
                          {children}
                        </li>
                      ),
                      strong: ({ children }) => (
                        <strong className="font-bold text-[var(--text-primary)]">
                          {children}
                        </strong>
                      ),
                      code: ({ children }) => (
                        <code
                          className="text-[11px] bg-[var(--bg-elevated)] px-1.5 py-0.5 rounded border border-[var(--border-default)] font-medium"
                          style={{
                            fontFamily: 'var(--font-mono)',
                            color: 'var(--accent-text)',
                          }}
                        >
                          {children}
                        </code>
                      ),
                      pre: ({ children }) => (
                        <pre
                          className="bg-[var(--bg-primary)] text-[var(--text-primary)] p-4 rounded-xl border border-[var(--border-default)] text-[11px] leading-relaxed overflow-x-auto my-3"
                          style={{ fontFamily: 'var(--font-mono)' }}
                        >
                          {children}
                        </pre>
                      ),
                      blockquote: ({ children }) => (
                        <blockquote
                          className="border-l-2 px-4 py-2 rounded-r-xl text-xs text-[var(--text-secondary)] italic my-2.5"
                          style={{
                            borderColor: 'var(--accent-primary)',
                            backgroundColor: 'var(--accent-subtle)',
                          }}
                        >
                          {children}
                        </blockquote>
                      ),
                      table: ({ children }) => (
                        <div className="overflow-x-auto my-3 rounded-lg border border-[var(--border-default)]">
                          <table className="w-full text-left text-xs border-collapse">
                            {children}
                          </table>
                        </div>
                      ),
                      th: ({ children }) => (
                        <th className="py-2 px-3 bg-[var(--bg-card)] font-bold text-[var(--text-primary)] border-b border-[var(--border-default)] text-[11px] uppercase tracking-wider">
                          {children}
                        </th>
                      ),
                      td: ({ children }) => (
                        <td className="py-2 px-3 border-b border-[var(--border-subtle)] text-[var(--text-secondary)]">
                          {children}
                        </td>
                      ),
                    }}
                  >
                    {announcement.body}
                  </ReactMarkdown>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'email' && (
            <div
              id="detail-panel-email"
              role="tabpanel"
              aria-labelledby="detail-tab-email"
              className="space-y-4"
            >
              <div className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden text-slate-800 font-sans max-w-2xl mx-auto">
                {/* Top Navy Accent Bar */}
                <div className="h-1 bg-slate-900" />

                {/* Email Header */}
                <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-white">
                  <div className="flex items-center gap-2.5">
                    <span className="font-bold text-slate-900 tracking-tight text-base">Pentoolkit</span>
                    <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider border-l border-slate-200 pl-2">
                      Security Research
                    </span>
                  </div>
                  <span
                    className="text-[10px] font-semibold uppercase tracking-wider text-slate-400"
                    style={{ fontFamily: 'var(--font-mono)' }}
                  >
                    OFFICIAL BROADCAST
                  </span>
                </div>

                {/* Body */}
                <div className="px-6 py-6 space-y-4">
                  <div>
                    <span
                      style={{
                        backgroundColor: sevStyle.bgVar,
                        color: sevStyle.textVar,
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider"
                    >
                      <SevIcon size={11} aria-hidden="true" />
                      {sevStyle.label}
                    </span>
                  </div>

                  <h2 className="text-lg font-bold text-slate-900 leading-snug">
                    {announcement.title}
                  </h2>

                  <p className="text-xs text-slate-600 font-medium">
                    Hello Security Lead,
                  </p>

                  <div className="text-xs text-slate-700 leading-relaxed prose prose-sm max-w-none">
                    <ReactMarkdown remarkPlugins={[remarkGfm]}>
                      {announcement.body}
                    </ReactMarkdown>
                  </div>

                  {announcement.cta_url && (
                    <div className="pt-2 pb-1">
                      <a
                        href={safeCtaUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{
                          backgroundColor: sevStyle.bgVar,
                          color: sevStyle.textVar,
                        }}
                        className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-lg font-semibold text-xs shadow-xs"
                      >
                        {announcement.cta_label || 'View Details'} <ExternalLink size={12} aria-hidden="true" />
                      </a>
                    </div>
                  )}

                  <div className="pt-3 border-t border-slate-100 text-[11px] text-slate-500 space-y-2">
                    <p className="text-[11px] text-slate-600 m-0">
                      Published by PenToolKit Security Research | Rivedix Technology Solutions
                    </p>
                    <div className="flex flex-wrap items-center gap-2 text-[10px] text-slate-400 m-0">
                      <span>&copy; {new Date().getFullYear()} Pentoolkit</span>
                      <span>&bull;</span>
                      <span>Dashboard</span>
                      <span>&bull;</span>
                      <span>Privacy Policy</span>
                      <span>&bull;</span>
                      <span>Preferences</span>
                      <span>&bull;</span>
                      <span>Support</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'telemetry' && (
            <div
              id="detail-panel-telemetry"
              role="tabpanel"
              aria-labelledby="detail-tab-telemetry"
              className="space-y-5"
            >
              {/* 4 Metric Cards */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-4 rounded-xl bg-[var(--bg-card)] border border-[var(--border-default)] space-y-1">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)] block">
                    AUDIENCE
                  </span>
                  <p
                    className="text-2xl font-bold text-[var(--text-primary)] tabular-nums"
                    style={{ fontFamily: 'var(--font-mono)' }}
                  >
                    {announcement.recipients_count.toLocaleString()}
                  </p>
                  <span className="text-[10px] text-[var(--text-muted)]">Targeted recipients</span>
                </div>

                <div className="p-4 rounded-xl bg-[var(--bg-card)] border border-[var(--border-default)] space-y-1">
                  <span
                    className="text-[10px] font-bold uppercase tracking-wider block"
                    style={{ color: 'var(--ann-icon-email-text)' }}
                  >
                    EMAILS
                  </span>
                  <p
                    className="text-2xl font-bold tabular-nums"
                    style={{
                      color: 'var(--ann-icon-email-text)',
                      fontFamily: 'var(--font-mono)',
                    }}
                  >
                    {(announcement.emails_sent_count || 0).toLocaleString()}
                  </p>
                  <span className="text-[10px] text-[var(--text-muted)]">Sent via Resend</span>
                </div>

                <div className="p-4 rounded-xl bg-[var(--bg-card)] border border-[var(--border-default)] space-y-1">
                  <span
                    className="text-[10px] font-bold uppercase tracking-wider block"
                    style={{ color: 'var(--ann-icon-users-text)' }}
                  >
                    IN-APP
                  </span>
                  <p
                    className="text-2xl font-bold tabular-nums"
                    style={{
                      color: 'var(--ann-icon-users-text)',
                      fontFamily: 'var(--font-mono)',
                    }}
                  >
                    {(announcement.inapp_sent_count || 0).toLocaleString()}
                  </p>
                  <span className="text-[10px] text-[var(--text-muted)]">Bell notifications</span>
                </div>

                <div className="p-4 rounded-xl bg-[var(--bg-card)] border border-[var(--border-default)] space-y-1">
                  <span
                    className="text-[10px] font-bold uppercase tracking-wider block"
                    style={{ color: 'var(--ann-icon-brand-text)' }}
                  >
                    SUCCESS
                  </span>
                  <p
                    className="text-2xl font-bold tabular-nums"
                    style={{
                      color: 'var(--ann-icon-brand-text)',
                      fontFamily: 'var(--font-mono)',
                    }}
                  >
                    {deliveryRate}%
                  </p>
                  <span className="text-[10px] text-[var(--text-muted)]">Delivery rate</span>
                </div>
              </div>

              {/* Detailed Delivery Audit */}
              <div className="p-5 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] space-y-3.5 text-xs">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)] block pb-2 border-b border-[var(--border-subtle)]">
                  Audit Specifications &amp; Metadata
                </span>

                <div className="flex items-center justify-between gap-2">
                  <span className="text-[var(--text-muted)]">Broadcast Identifier</span>
                  <span
                    className="text-[var(--text-primary)] font-medium text-[11px] truncate"
                    style={{ fontFamily: 'var(--font-mono)' }}
                  >
                    {announcement.id}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <span className="text-[var(--text-muted)]">Broadcast Created</span>
                  <span
                    className="text-[var(--text-primary)] font-medium tabular-nums"
                    style={{ fontFamily: 'var(--font-mono)' }}
                  >
                    {announcement.created_at ? new Date(announcement.created_at).toLocaleString() : '—'}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <span className="text-[var(--text-muted)]">Broadcast Finalized</span>
                  <span
                    className="text-[var(--text-primary)] font-medium tabular-nums"
                    style={{ fontFamily: 'var(--font-mono)' }}
                  >
                    {formattedDate}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <span className="text-[var(--text-muted)]">Admin Email</span>
                  <span
                    className="text-[var(--text-primary)] font-medium"
                    style={{ fontFamily: 'var(--font-mono)' }}
                  >
                    {announcement.created_by_email || 'System Platform Admin'}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <span className="text-[var(--text-muted)]">Target Scope</span>
                  <span className="font-bold text-[var(--text-primary)]">
                    {targetScopeLabel}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <span className="text-[var(--text-muted)]">Delivery Channels</span>
                  <div className="flex items-center gap-1.5">
                    {announcement.send_email && (
                      <span
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold border"
                        style={{
                          backgroundColor: 'var(--ann-icon-email-bg)',
                          borderColor: 'var(--ann-icon-email-border)',
                          color: 'var(--ann-icon-email-text)',
                        }}
                      >
                        <Mail size={10} aria-hidden="true" /> Email (Resend)
                      </span>
                    )}
                    {announcement.send_in_app && (
                      <span
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold border"
                        style={{
                          backgroundColor: 'var(--ann-icon-users-bg)',
                          borderColor: 'var(--ann-icon-users-border)',
                          color: 'var(--ann-icon-users-text)',
                        }}
                      >
                        <Bell size={10} aria-hidden="true" /> In-App (Nav Bell)
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="p-4 sm:p-5 border-t border-[var(--border-subtle)] bg-[var(--bg-card)] flex items-center justify-between gap-3 shrink-0">
          <span
            className="text-[11px] text-[var(--text-muted)]"
            style={{ fontFamily: 'var(--font-mono)' }}
          >
            ID: {announcement.id.slice(0, 18)}…
          </span>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-semibold bg-[var(--bg-card)] border border-[var(--border-default)] hover:bg-[var(--bg-hover)] hover:border-[var(--border-strong)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)] transition-all cursor-pointer"
            >
              Close
            </button>
            {onCloneAnnouncement && (
              <button
                type="button"
                onClick={() => onCloneAnnouncement(announcement)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)]"
                style={{
                  backgroundColor: 'var(--accent-primary)',
                  color: 'var(--text-inverse)',
                }}
              >
                <Copy size={13} aria-hidden="true" />
                <span>Clone to Composer</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
