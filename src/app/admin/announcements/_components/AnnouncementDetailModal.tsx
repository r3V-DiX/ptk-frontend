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
  CheckCircle2,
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

  const severityConfigs: Record<
    string,
    { label: string; badgeBg: string; badgeColor: string; icon: any }
  > = {
    security: {
      label: 'SECURITY ADVISORY',
      badgeBg: 'bg-red-500/10 text-red-500 border-red-500/20',
      badgeColor: '#dc2626',
      icon: ShieldAlert,
    },
    maintenance: {
      label: 'MAINTENANCE NOTICE',
      badgeBg: 'bg-amber-500/10 text-amber-500 border-amber-500/20',
      badgeColor: '#d97706',
      icon: AlertTriangle,
    },
    update: {
      label: 'PLATFORM UPDATE',
      badgeBg: 'bg-purple-500/10 text-purple-500 border-purple-500/20',
      badgeColor: '#7c3aed',
      icon: Sparkles,
    },
    info: {
      label: 'PLATFORM BROADCAST',
      badgeBg: 'bg-blue-500/10 text-blue-500 border-blue-500/20',
      badgeColor: '#0284c7',
      icon: Info,
    },
  };

  const config = severityConfigs[sev] || severityConfigs.info;
  const SevIcon = config.icon;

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
      className="fixed inset-0 z-[1200] overflow-y-auto bg-slate-950/70 backdrop-blur-md flex items-center justify-center p-4 sm:p-6 animate-fadeIn"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-3xl bg-[var(--bg-card)] border border-[var(--border-default)] rounded-2xl shadow-2xl flex flex-col max-h-[90vh] overflow-hidden animate-scaleIn"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="p-5 sm:p-6 border-b border-[var(--border-default)] bg-[var(--bg-elevated)] space-y-3 shrink-0">
          <div className="flex items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider border ${config.badgeBg}`}>
                <SevIcon size={11} /> {config.label}
              </span>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-emerald-500/10 text-emerald-500 border border-emerald-500/20">
                <CheckCircle2 size={11} /> {announcement.status || 'SENT'}
              </span>
              <div className="flex items-center gap-1.5 text-xs text-[var(--text-muted)] ml-1">
                {announcement.send_email && (
                  <span title="Email channel active" className="text-emerald-500">
                    <Mail size={13} />
                  </span>
                )}
                {announcement.send_in_app && (
                  <span title="In-App bell channel active" className="text-blue-500">
                    <Bell size={13} />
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
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-purple-500/10 hover:bg-purple-500/20 text-purple-600 dark:text-purple-400 border border-purple-500/25 transition-all cursor-pointer shadow-2xs"
                >
                  <Copy size={12} />
                  <span>Clone to Composer</span>
                </button>
              )}
              {onDeleteAnnouncement && (
                <button
                  type="button"
                  onClick={() => onDeleteAnnouncement(announcement.id, announcement.title)}
                  title="Delete Announcement Record"
                  className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-red-500 hover:bg-red-500/10 transition-colors cursor-pointer"
                >
                  <Trash2 size={15} />
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors cursor-pointer ml-1"
              >
                <X size={18} />
              </button>
            </div>
          </div>

          <div>
            <h2 className="text-lg sm:text-xl font-bold text-[var(--text-primary)] leading-snug break-words">
              {announcement.title}
            </h2>
            <div className="flex flex-wrap items-center gap-y-1 gap-x-4 text-xs text-[var(--text-muted)] mt-1.5">
              <span className="flex items-center gap-1 font-mono text-[11px]">
                <Calendar size={12} /> {formattedDate}
              </span>
              <span className="flex items-center gap-1 font-mono text-[11px]">
                <User size={12} /> {announcement.created_by_email || 'Central Admin'}
              </span>
              <span className="flex items-center gap-1">
                <Users size={12} /> {announcement.target_type === 'ALL_USERS' ? 'All Active Users' : 'Selected Users'}
              </span>
            </div>
          </div>

          {/* Navigation Tabs */}
          <div className="flex items-center gap-2 pt-2 border-t border-[var(--border-subtle)]">
            <button
              type="button"
              onClick={() => setActiveTab('content')}
              className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
                activeTab === 'content'
                  ? 'bg-purple-600 text-white shadow-xs'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-card)]'
              }`}
            >
              <FileText size={13} /> Advisory Content
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('email')}
              className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
                activeTab === 'email'
                  ? 'bg-purple-600 text-white shadow-xs'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-card)]'
              }`}
            >
              <Monitor size={13} /> Email Layout
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('telemetry')}
              className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
                activeTab === 'telemetry'
                  ? 'bg-purple-600 text-white shadow-xs'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-card)]'
              }`}
            >
              <BarChart3 size={13} /> Delivery Telemetry
            </button>
          </div>
        </div>

        {/* Modal Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5">
          {activeTab === 'content' && (
            <div className="space-y-4">
              {/* Attached CTA Banner */}
              {announcement.cta_url && (
                <div className="p-4 rounded-xl bg-purple-500/10 border border-purple-500/25 flex items-center justify-between gap-4">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-purple-600 dark:text-purple-400">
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
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold bg-purple-600 hover:bg-purple-700 text-white transition-all shadow-xs shrink-0"
                  >
                    <span>Visit Target</span>
                    <ExternalLink size={12} />
                  </a>
                </div>
              )}

              {/* Formatted Markdown Advisory Content */}
              <div className="p-5 sm:p-6 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-default)]">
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
                        <code className="font-mono text-[11px] bg-[var(--bg-card)] px-1.5 py-0.5 rounded border border-[var(--border-default)] text-purple-600 dark:text-purple-400 font-medium">
                          {children}
                        </code>
                      ),
                      pre: ({ children }) => (
                        <pre className="bg-slate-900 text-slate-100 p-4 rounded-xl border border-slate-800 text-[11px] font-mono leading-relaxed overflow-x-auto my-3">
                          {children}
                        </pre>
                      ),
                      blockquote: ({ children }) => (
                        <blockquote className="border-l-3 border-purple-500 bg-purple-500/5 px-4 py-2 rounded-r-xl text-xs text-[var(--text-secondary)] italic my-2.5">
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
            <div className="space-y-4">
              <div className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden text-slate-800 font-sans max-w-2xl mx-auto">
                {/* Top Navy Accent Bar */}
                <div style={{ backgroundColor: '#0f172a', height: '4px' }} />

                {/* Email Header with Official Logo */}
                <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-white">
                  <div className="flex items-center gap-2.5">
                    <span className="font-bold text-slate-900 tracking-tight text-base">Pentoolkit</span>
                    <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider border-l border-slate-200 pl-2">
                      Security Research
                    </span>
                  </div>
                  <span className="text-[10px] font-mono font-semibold uppercase tracking-wider text-slate-400">
                    OFFICIAL BROADCAST
                  </span>
                </div>

                {/* Body */}
                <div className="px-6 py-6 space-y-4">
                  <div>
                    <span
                      style={{
                        backgroundColor: config.badgeColor,
                        color: '#ffffff',
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider"
                    >
                      <SevIcon size={11} />
                      {config.label}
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
                        style={{ backgroundColor: config.badgeColor }}
                        className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-lg text-white font-semibold text-xs shadow-xs"
                      >
                        {announcement.cta_label || 'View Details'} <ExternalLink size={12} />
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
                      <span className="hover:underline cursor-pointer">Dashboard</span>
                      <span>&bull;</span>
                      <span className="hover:underline cursor-pointer">Privacy Policy</span>
                      <span>&bull;</span>
                      <span className="hover:underline cursor-pointer">Preferences</span>
                      <span>&bull;</span>
                      <span className="hover:underline cursor-pointer">Support</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'telemetry' && (
            <div className="space-y-6">
              {/* 4 Metric Cards */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-4 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)] space-y-1">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)] block">
                    AUDIENCE
                  </span>
                  <p className="text-2xl font-extrabold text-[var(--text-primary)]">
                    {announcement.recipients_count.toLocaleString()}
                  </p>
                  <span className="text-[10px] text-[var(--text-muted)]">Targeted users</span>
                </div>

                <div className="p-4 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)] space-y-1">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-500 block">
                    EMAILS
                  </span>
                  <p className="text-2xl font-extrabold text-emerald-500">
                    {(announcement.emails_sent_count || 0).toLocaleString()}
                  </p>
                  <span className="text-[10px] text-[var(--text-muted)]">Sent via Resend</span>
                </div>

                <div className="p-4 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)] space-y-1">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-blue-500 block">
                    IN-APP
                  </span>
                  <p className="text-2xl font-extrabold text-blue-500">
                    {(announcement.inapp_sent_count || 0).toLocaleString()}
                  </p>
                  <span className="text-[10px] text-[var(--text-muted)]">Bell notifications</span>
                </div>

                <div className="p-4 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)] space-y-1">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-purple-600 dark:text-purple-400 block">
                    SUCCESS
                  </span>
                  <p className="text-2xl font-extrabold text-purple-600 dark:text-purple-400">
                    {deliveryRate}%
                  </p>
                  <span className="text-[10px] text-[var(--text-muted)]">Delivery rate</span>
                </div>
              </div>

              {/* Detailed Delivery Audit */}
              <div className="p-5 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-default)] space-y-3.5 text-xs">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)] block pb-1 border-b border-[var(--border-subtle)]">
                  Audit Specifications & Metadata
                </span>

                <div className="flex items-center justify-between">
                  <span className="text-[var(--text-muted)]">Broadcast Identifier</span>
                  <span className="font-mono text-[var(--text-primary)] font-medium text-[11px]">
                    {announcement.id}
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-[var(--text-muted)]">Broadcast Created</span>
                  <span className="font-mono text-[var(--text-primary)] font-medium">
                    {announcement.created_at ? new Date(announcement.created_at).toLocaleString() : '—'}
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-[var(--text-muted)]">Broadcast Finalized</span>
                  <span className="font-mono text-[var(--text-primary)] font-medium">
                    {formattedDate}
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-[var(--text-muted)]">Admin Email</span>
                  <span className="font-mono text-[var(--text-primary)] font-medium">
                    {announcement.created_by_email || 'System Platform Admin'}
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-[var(--text-muted)]">Target Scope</span>
                  <span className="font-bold text-[var(--text-primary)]">
                    {announcement.target_type === 'ALL_USERS' ? 'All Active Users' : 'Selected Specific Users'}
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-[var(--text-muted)]">Delivery Channels</span>
                  <div className="flex items-center gap-1.5">
                    {announcement.send_email && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-500/10 text-emerald-500 border border-emerald-500/20">
                        <Mail size={10} /> Email (Resend)
                      </span>
                    )}
                    {announcement.send_in_app && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold bg-blue-500/10 text-blue-500 border border-blue-500/20">
                        <Bell size={10} /> In-App (Nav Bell)
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="p-4 sm:p-5 border-t border-[var(--border-default)] bg-[var(--bg-elevated)] flex items-center justify-between gap-3 shrink-0">
          <span className="text-[11px] text-[var(--text-muted)] font-mono">
            ID: {announcement.id.slice(0, 18)}...
          </span>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-semibold bg-[var(--bg-card)] border border-[var(--border-default)] hover:border-[var(--border-strong)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-all cursor-pointer"
            >
              Close
            </button>
            {onCloneAnnouncement && (
              <button
                type="button"
                onClick={() => onCloneAnnouncement(announcement)}
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-purple-600 hover:bg-purple-700 text-white transition-all cursor-pointer shadow-xs"
              >
                <Copy size={13} />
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
