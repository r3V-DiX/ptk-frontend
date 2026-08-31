'use client';

import React, { useState } from 'react';
import {
  Mail,
  Bell,
  ExternalLink,
  Megaphone,
  ShieldAlert,
  AlertTriangle,
  Sparkles,
  Globe,
  Linkedin,
  Twitter,
} from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import type { AnnouncementSeverity } from '@/features/platform-admin/types';

interface AnnouncementLivePreviewProps {
  title: string;
  body: string;
  severity: AnnouncementSeverity;
  ctaLabel?: string;
  ctaUrl?: string;
  sendEmail: boolean;
  sendInApp: boolean;
  previewHtml?: string;
}

export function AnnouncementLivePreview({
  title,
  body,
  severity,
  ctaLabel,
  ctaUrl,
  sendEmail,
  sendInApp,
}: AnnouncementLivePreviewProps) {
  const [activeTab, setActiveTab] = useState<'email' | 'inapp'>('email');

  const severityConfigs = {
    info: {
      label: 'PLATFORM ANNOUNCEMENT',
      badgeBg: '#4f46e5',
      badgeColor: '#ffffff',
      accentColor: '#4f46e5',
      priorityName: 'Info Priority',
      icon: Megaphone,
    },
    maintenance: {
      label: 'MAINTENANCE NOTICE',
      badgeBg: '#d97706',
      badgeColor: '#ffffff',
      accentColor: '#d97706',
      priorityName: 'Maintenance Priority',
      icon: AlertTriangle,
    },
    security: {
      label: 'SECURITY ADVISORY',
      badgeBg: '#dc2626',
      badgeColor: '#ffffff',
      accentColor: '#dc2626',
      priorityName: 'Security Priority',
      icon: ShieldAlert,
    },
    update: {
      label: 'PLATFORM UPDATE',
      badgeBg: '#7c3aed',
      badgeColor: '#ffffff',
      accentColor: '#7c3aed',
      priorityName: 'Update Priority',
      icon: Sparkles,
    },
  };

  const config = severityConfigs[severity] || severityConfigs.info;
  const SevIcon = config.icon;

  return (
    <div className="flex flex-col rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] overflow-hidden shadow-xs">
      {/* Header & Tab Selector */}
      <div className="flex items-center justify-between px-5 py-3.5 border-b border-[var(--border-default)] bg-[var(--bg-elevated)]">
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 shadow-xs shadow-emerald-500/50" />
          <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-primary)]">
            LIVE PREVIEW
          </span>
        </div>

        <div className="flex items-center gap-1 bg-[var(--bg-card)] p-1 rounded-xl border border-[var(--border-default)]">
          <button
            type="button"
            onClick={() => setActiveTab('email')}
            className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
              activeTab === 'email'
                ? 'bg-purple-600 text-white shadow-xs'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <Mail size={13} /> Email Preview
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('inapp')}
            className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
              activeTab === 'inapp'
                ? 'bg-purple-600 text-white shadow-xs'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <Bell size={13} /> In-App Card
          </button>
        </div>
      </div>

      {/* Preview Content Area */}
      <div className="p-5 overflow-y-auto bg-[var(--bg-base)] min-h-[440px] flex items-center justify-center">
        {activeTab === 'email' ? (
          <div className="w-full max-w-[580px] rounded-xl overflow-hidden border border-slate-200 bg-white shadow-md text-slate-800 font-sans">
            {/* Top Navy Accent Bar */}
            <div style={{ backgroundColor: '#0f172a', height: '4px' }} />

            {/* Email Header with Official PenToolKit Logo */}
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-white">
              <div className="flex items-center gap-2.5">
                {/* Official Logo SVG Icon */}
                <svg width="22" height="26" viewBox="0 0 68 85" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M30.8955 23.0429L22.246 28.6647C21.6508 29.0516 21.6369 29.9181 22.2195 30.3238L32.5 37.4831L20.6803 45.8971C19.626 46.6476 19 47.8617 19 49.1558V75.4912C19 76.1257 19.301 76.7225 19.8112 77.0996L27.3112 82.6431C28.6314 83.6189 30.5 82.6764 30.5 81.0347V54.6182C30.5 53.9233 30.8606 53.2783 31.4525 52.9144L46.0475 43.9415C46.6394 43.5776 47 42.9326 47 42.2378V32.1839C47 31.4948 46.6453 30.8542 46.0612 30.4886L34.1221 23.0154C33.1328 22.3961 31.8741 22.4068 30.8955 23.0429Z" fill="#0040B6"/>
                  <path d="M10.5 27.7048V66C4.03696 62.5586 1.90884 59.7676 0.125023 53.9169C0.0411781 53.6419 0 53.354 0 53.0665V21.7158C0 20.6527 0.562625 19.669 1.47894 19.13L34 0L66.0378 19.1271C66.9447 19.6684 67.5 20.6468 67.5 21.7029V52.3791C67.5 53.0754 67.1379 53.7216 66.5439 54.0851L37.0439 72.1373C35.7113 72.9528 34 71.9938 34 70.4314V62.6487C34 61.9374 34.3778 61.2796 34.9923 60.9212L57.0077 48.0788C57.6222 47.7204 58 47.0626 58 46.3513V27.7231C58 26.6561 57.4333 25.6694 56.5116 25.1318L34 12L11.9646 25.1275C11.0564 25.6685 10.5 26.6476 10.5 27.7048Z" fill="#0158FC"/>
                  <path d="M56.5116 25.1318L34 12V0L66.0378 19.1271C66.9447 19.6684 67.5 20.6468 67.5 21.7029V51.6857C67.5 52.4732 66.6319 52.9517 65.966 52.5312L58.932 48.0886C58.3518 47.7222 58 47.0839 58 46.3977V27.7231C58 26.6561 57.4333 25.6694 56.5116 25.1318Z" fill="#00B6FC"/>
                  <path d="M34.9923 60.9212L56.951 48.1119C57.5956 47.7359 58.3959 47.75 59.0268 48.1485L66.1401 52.6411C66.7666 53.0368 66.7601 53.9527 66.128 54.3396L37.0439 72.1373C35.7113 72.9528 34 71.9938 34 70.4314V62.6487C34 61.9374 34.3778 61.2796 34.9923 60.9212Z" fill="#022361"/>
                </svg>
                <span className="font-bold text-slate-900 tracking-tight text-base">Pentoolkit</span>
              </div>
              <span className="text-[10px] font-mono font-semibold uppercase tracking-wider text-slate-400">
                OFFICIAL BROADCAST
              </span>
            </div>

            {/* Email Body */}
            <div className="px-6 py-6 space-y-4">
              {/* Solid Category Badge matching mockup */}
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

              {/* Subject Title */}
              <h2 className="text-lg font-bold text-slate-900 leading-snug">
                {title.trim() || 'Announcement Subject Title'}
              </h2>

              <p className="text-xs text-slate-600 font-medium">
                Hello Security Lead,
              </p>

              {/* Formatted Content */}
              <div className="text-xs text-slate-700 leading-relaxed prose prose-sm max-w-none prose-p:my-2 prose-ul:my-2 prose-li:my-0.5">
                {body.trim() ? (
                  <ReactMarkdown remarkPlugins={[remarkGfm]}>
                    {body}
                  </ReactMarkdown>
                ) : (
                  <p className="text-slate-400 italic">
                    Type your announcement content in the composer to see the live formatted preview...
                  </p>
                )}
              </div>

              {/* Optional Call to Action Button */}
              {(ctaUrl || ctaLabel) && (
                <div className="pt-2 pb-1">
                  <span
                    style={{ backgroundColor: config.accentColor }}
                    className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-lg text-white font-semibold text-xs shadow-xs"
                  >
                    {ctaLabel || 'View Details'} <ExternalLink size={12} />
                  </span>
                </div>
              )}

              <p className="text-[11px] text-slate-400 pt-3 border-t border-slate-100">
                This is an official administrative broadcast from the Pentoolkit Security & Platform Team.
              </p>
            </div>

            {/* Footer with Social Icons, Copyright & Links */}
            <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 text-[11px] text-slate-500 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5 text-slate-400">
                  <Linkedin size={13} className="hover:text-slate-700 cursor-pointer" />
                  <Globe size={13} className="hover:text-slate-700 cursor-pointer" />
                  <Twitter size={13} className="hover:text-slate-700 cursor-pointer" />
                </div>
                <span className="text-[11px] text-slate-400">&copy; {new Date().getFullYear()} Pentoolkit</span>
              </div>

              <div className="flex items-center justify-center gap-3 text-[11px] text-slate-400 pt-1 border-t border-slate-200/50">
                <span className="hover:underline cursor-pointer">Privacy Policy</span>
                <span>&bull;</span>
                <span className="hover:underline cursor-pointer">Security Center</span>
                <span>&bull;</span>
                <span className="hover:underline cursor-pointer">Support</span>
              </div>
            </div>
          </div>
        ) : (
          /* In-App Notification Bell Card Simulation */
          <div className="w-full max-w-[400px] space-y-3">
            <div className="text-[11px] font-semibold text-[var(--text-muted)] uppercase tracking-wider">
              Preview inside Notification Bell:
            </div>
            <div className="p-4 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)] shadow-xs space-y-3">
              <div className="flex items-start gap-3">
                <div
                  className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
                  style={{
                    backgroundColor: severity === 'security' ? 'rgba(239, 68, 68, 0.15)' : severity === 'maintenance' ? 'rgba(245, 158, 11, 0.15)' : 'rgba(124, 58, 237, 0.15)',
                    color: config.accentColor,
                  }}
                >
                  <Megaphone size={16} />
                </div>
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[var(--text-primary)] truncate">
                      {title.trim() || 'Announcement Title'}
                    </span>
                    <span className="text-[10px] font-mono text-[var(--text-muted)] shrink-0">Just now</span>
                  </div>
                  <p className="text-xs text-[var(--text-secondary)] line-clamp-3 leading-relaxed">
                    {body.trim() || 'Announcement content description...'}
                  </p>

                  {(ctaUrl || ctaLabel) && (
                    <div className="pt-2">
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md text-[11px] font-semibold bg-purple-500/10 text-purple-600 dark:text-purple-400 border border-purple-500/20">
                        {ctaLabel || 'View Details'} &rarr;
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Footer Status Indicators */}
      <div className="px-5 py-3 bg-[var(--bg-elevated)] border-t border-[var(--border-default)] flex items-center justify-between text-xs text-[var(--text-secondary)]">
        <div className="flex items-center gap-4">
          <span className="flex items-center gap-1.5 text-xs">
            <span className={`w-2 h-2 rounded-full ${sendEmail ? 'bg-emerald-500' : 'bg-slate-400'}`} />
            Email: {sendEmail ? 'Enabled' : 'Disabled'}
          </span>
          <span className="flex items-center gap-1.5 text-xs">
            <span className={`w-2 h-2 rounded-full ${sendInApp ? 'bg-emerald-500' : 'bg-slate-400'}`} />
            In-App: {sendInApp ? 'Enabled' : 'Disabled'}
          </span>
        </div>
        <span className="text-xs font-medium text-[var(--text-muted)]">
          {config.priorityName}
        </span>
      </div>
    </div>
  );
}
