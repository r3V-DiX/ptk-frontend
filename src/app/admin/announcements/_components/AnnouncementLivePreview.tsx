'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Mail,
  Bell,
  ExternalLink,
  Megaphone,
  ShieldAlert,
  AlertTriangle,
  Sparkles,
  Monitor,
  Smartphone,
  Maximize2,
  X,
} from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import type { AnnouncementSeverity } from '@/features/platform-admin/types';
import { getAnnouncementSeverityStyle } from '../_lib/announcement-metrics';

interface AnnouncementLivePreviewProps {
  title: string;
  body: string;
  severity: AnnouncementSeverity;
  ctaLabel?: string;
  ctaUrl?: string;
  sendEmail: boolean;
  sendInApp: boolean;
  previewHtml?: string;
  audienceLabel?: string;
}

const SEVERITY_ICONS = {
  info: Megaphone,
  maintenance: AlertTriangle,
  security: ShieldAlert,
  update: Sparkles,
} as const;

/**
 * Adapts the backend email HTML for the compact inline preview pane so it renders
 * edge-to-edge under the envelope header without a nested gray moat or double card border.
 * Real outbound emails sent by the backend are never modified.
 */
function adaptPreviewHtml(html: string, mode: 'inline-desktop' | 'inline-mobile' | 'expanded-desktop'): string {
  const css =
    mode === 'expanded-desktop'
      ? `
    body > table { padding: 24px 16px !important; }
    body > table > tbody > tr > td[align="center"] { padding: 0 !important; }`
      : mode === 'inline-mobile'
      ? `
    html, body { background: #ffffff !important; margin: 0 !important; padding: 0 !important; }
    body > table { padding: 0 !important; margin: 0 !important; background: #ffffff !important; width: 100% !important; }
    body > table > tbody > tr > td { padding: 0 !important; }
    body > table > tbody > tr > td > table {
      max-width: 100% !important;
      width: 100% !important;
      border: 0 !important;
      border-radius: 0 !important;
      box-shadow: none !important;
    }
    body > table > tbody > tr > td > table > tbody > tr > td {
      padding-left: 16px !important;
      padding-right: 16px !important;
    }`
      : `
    html, body { background: #ffffff !important; margin: 0 !important; padding: 0 !important; }
    body > table { padding: 0 !important; margin: 0 !important; background: #ffffff !important; width: 100% !important; }
    body > table > tbody > tr > td { padding: 0 !important; }
    body > table > tbody > tr > td > table {
      max-width: 100% !important;
      width: 100% !important;
      border: 0 !important;
      border-radius: 0 !important;
      box-shadow: none !important;
    }
    body > table > tbody > tr > td > table > tbody > tr:first-child > td {
      padding: 16px 24px !important;
    }
    body > table > tbody > tr > td > table > tbody > tr:nth-child(2) > td {
      padding: 20px 24px 24px !important;
    }
    body > table > tbody > tr > td > table > tbody > tr:last-child > td {
      padding: 16px 24px !important;
    }`;

  const override = `<style data-ptk-preview-trim="${mode}">${css}</style>`;
  if (/<\/head>/i.test(html)) {
    return html.replace(/<\/head>/i, `${override}</head>`);
  }
  return `${override}${html}`;
}

export function AnnouncementLivePreview({
  title,
  body,
  severity,
  ctaLabel,
  ctaUrl,
  sendEmail,
  sendInApp,
  previewHtml,
  audienceLabel = 'All active users',
}: AnnouncementLivePreviewProps) {
  const [activeTab, setActiveTab] = useState<'email' | 'inapp'>('email');
  const [viewport, setViewport] = useState<'desktop' | 'mobile'>('desktop');
  const [expanded, setExpanded] = useState(false);

  const inlineDesktopHtml = useMemo(
    () => (previewHtml ? adaptPreviewHtml(previewHtml, 'inline-desktop') : undefined),
    [previewHtml]
  );
  const inlineMobileHtml = useMemo(
    () => (previewHtml ? adaptPreviewHtml(previewHtml, 'inline-mobile') : undefined),
    [previewHtml]
  );
  const expandedDesktopHtml = useMemo(
    () => (previewHtml ? adaptPreviewHtml(previewHtml, 'expanded-desktop') : undefined),
    [previewHtml]
  );

  useEffect(() => {
    if (!expanded) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setExpanded(false);
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [expanded]);

  const sevStyle = getAnnouncementSeverityStyle(severity);
  const SevIcon = SEVERITY_ICONS[severity] || Megaphone;

  const handleTabKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault();
      setActiveTab((prev) => (prev === 'email' ? 'inapp' : 'email'));
    }
  };

  return (
    <div
      className="flex h-full flex-col rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] overflow-hidden"
      style={{ boxShadow: 'var(--ann-card-shadow)' }}
    >
      {/* Clean Underline Tab Header */}
      <div className="flex items-center justify-between px-4 border-b border-[var(--border-subtle)] bg-[var(--bg-card)]">
        <div role="tablist" aria-label="Preview channel" className="flex items-center gap-6">
          <button
            id="preview-tab-email"
            type="button"
            role="tab"
            aria-selected={activeTab === 'email'}
            aria-controls="preview-panel-email"
            tabIndex={activeTab === 'email' ? 0 : -1}
            onKeyDown={handleTabKeyDown}
            onClick={() => setActiveTab('email')}
            className={`inline-flex items-center gap-2 py-3 text-[14px] font-medium border-b-2 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--accent-primary)] ${
              activeTab === 'email'
                ? 'border-[var(--accent-primary)] text-[var(--accent-text)] font-semibold'
                : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <Mail size={14} aria-hidden="true" />
            <span>Email Preview</span>
          </button>

          <button
            id="preview-tab-inapp"
            type="button"
            role="tab"
            aria-selected={activeTab === 'inapp'}
            aria-controls="preview-panel-inapp"
            tabIndex={activeTab === 'inapp' ? 0 : -1}
            onKeyDown={handleTabKeyDown}
            onClick={() => setActiveTab('inapp')}
            className={`inline-flex items-center gap-2 py-3 text-[14px] font-medium border-b-2 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--accent-primary)] ${
              activeTab === 'inapp'
                ? 'border-[var(--accent-primary)] text-[var(--accent-text)] font-semibold'
                : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <Bell size={14} aria-hidden="true" />
            <span>In-App Preview</span>
          </button>
        </div>

        {activeTab === 'email' && (
          <button
            type="button"
            onClick={() => setExpanded(true)}
            aria-label="Expand preview"
            title="Expand Preview"
            className="inline-flex items-center gap-1.5 h-7 px-2.5 rounded-lg text-[11px] font-semibold border border-[var(--border-default)] bg-[var(--bg-card)] hover:bg-[var(--bg-hover)] hover:border-[var(--border-strong)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)] shrink-0"
          >
            <Maximize2 size={12} aria-hidden="true" />
            <span className="hidden sm:inline">Expand</span>
          </button>
        )}
      </div>

      {/* Viewport Control Bar (Email Mode) */}
      {activeTab === 'email' && (
        <div className="flex items-center justify-between gap-2 px-4 py-2 border-b border-[var(--border-subtle)] bg-[var(--bg-card)]">
          <div
            role="group"
            aria-label="Email preview viewport"
            className="relative inline-grid grid-cols-2 p-[3px] rounded-[10px]"
            style={
              {
                backgroundColor: 'var(--bg-subtle)',
                '--n': 2,
                '--idx': viewport === 'mobile' ? 1 : 0,
              } as React.CSSProperties
            }
          >
            <span className="ann-seg-pill" aria-hidden="true" />
            <button
              type="button"
              aria-pressed={viewport === 'desktop'}
              onClick={() => setViewport('desktop')}
              className="relative z-10 inline-flex items-center justify-center gap-1.5 h-7 px-3 rounded-lg text-xs font-semibold transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)] whitespace-nowrap"
              style={{
                color:
                  viewport === 'desktop'
                    ? 'var(--accent-text)'
                    : 'var(--text-secondary)',
              }}
            >
              <Monitor size={12} aria-hidden="true" />
              <span>Desktop</span>
            </button>
            <button
              type="button"
              aria-pressed={viewport === 'mobile'}
              onClick={() => setViewport('mobile')}
              className="relative z-10 inline-flex items-center justify-center gap-1.5 h-7 px-3 rounded-lg text-xs font-semibold transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)] whitespace-nowrap"
              style={{
                color:
                  viewport === 'mobile'
                    ? 'var(--accent-text)'
                    : 'var(--text-secondary)',
              }}
            >
              <Smartphone size={12} aria-hidden="true" />
              <span>Mobile</span>
            </button>
          </div>

          <span
            className="text-[11px] text-[var(--text-muted)] tabular-nums"
            style={{ fontFamily: 'var(--font-mono)' }}
          >
            {viewport === 'mobile' ? '375px' : '620px'}
          </span>
        </div>
      )}

      {/* Preview Content Area */}
      <div
        id={activeTab === 'email' ? 'preview-panel-email' : 'preview-panel-inapp'}
        role="tabpanel"
        aria-labelledby={activeTab === 'email' ? 'preview-tab-email' : 'preview-tab-inapp'}
        className={`flex-1 overflow-y-auto min-h-[520px] flex flex-col items-center justify-start ${
          activeTab === 'email' && previewHtml && viewport === 'desktop' ? 'p-0' : 'p-4'
        }`}
        style={{
          backgroundColor:
            activeTab === 'email' && previewHtml && viewport === 'desktop'
              ? 'var(--bg-card)'
              : 'var(--ann-surface-soft)',
        }}
      >
        {activeTab === 'email' ? (
          <div className="w-full flex-1 flex flex-col items-center">
            {previewHtml ? (
              viewport === 'mobile' ? (
                /* Mobile Phone Frame Simulation (375px) */
                <div className="shrink-0 w-full max-w-[375px] rounded-[32px] border-[5px] border-[var(--border-strong)] bg-[var(--text-primary)] p-2 shadow-lg transition-all my-auto">
                  <div className="w-16 h-1 bg-[var(--bg-card)]/30 rounded-full mx-auto mb-2" />
                  <div className="rounded-[22px] overflow-hidden bg-white flex flex-col">
                    <div className="shrink-0 px-3.5 py-2.5 border-b border-slate-100 bg-slate-50/90 flex items-center gap-2.5 text-[11px]">
                      <span
                        className="w-7 h-7 rounded-full flex items-center justify-center font-semibold text-white shrink-0"
                        style={{ backgroundColor: 'var(--accent-primary)' }}
                        aria-hidden="true"
                      >
                        PT
                      </span>
                      <div className="min-w-0 flex-1 space-y-0.5">
                        <p className="font-semibold text-slate-900 truncate">
                          {title.trim() || 'No subject yet'}
                        </p>
                        <p className="text-slate-500 truncate">
                          To: {audienceLabel}
                        </p>
                      </div>
                    </div>
                    <iframe
                      srcDoc={inlineMobileHtml}
                      title="Authoritative Mobile Email Broadcast Preview"
                      sandbox="allow-same-origin allow-popups allow-popups-to-escape-sandbox"
                      className="w-full h-[540px] min-h-[540px] shrink-0 bg-white border-0 overflow-y-auto block"
                    />
                  </div>
                  <div className="w-24 h-1 bg-[var(--bg-card)]/30 rounded-full mx-auto mt-2" />
                </div>
              ) : (
                /* Desktop Full-Bleed Mail-Client Canvas (no double border or nested gray frame) */
                <div className="w-full flex-1 flex flex-col bg-white">
                  <div className="px-4 py-2.5 border-b border-[var(--border-subtle)] bg-[var(--bg-card)] flex items-center gap-3 shrink-0">
                    <span
                      className="w-7 h-7 rounded-full flex items-center justify-center text-[11px] font-semibold text-white shrink-0"
                      style={{ backgroundColor: 'var(--accent-primary)' }}
                      aria-hidden="true"
                    >
                      PT
                    </span>
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <p className="text-xs font-semibold text-[var(--text-primary)] truncate">
                        {title.trim() || 'No subject yet'}
                      </p>
                      <div className="flex flex-wrap items-center gap-x-2 text-[11px] text-[var(--text-muted)]">
                        <span className="truncate">
                          PenToolKit Security Research &lt;security@pentoolkit.com&gt;
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="truncate font-medium" style={{ color: 'var(--accent-text)' }}>
                          To: {audienceLabel}
                        </span>
                      </div>
                    </div>
                  </div>
                  <iframe
                    srcDoc={inlineDesktopHtml}
                    title="Authoritative Email Broadcast Preview"
                    sandbox="allow-same-origin allow-popups allow-popups-to-escape-sandbox"
                    className="w-full flex-1 min-h-[540px] bg-white border-0 block"
                  />
                </div>
              )
            ) : (
              <div className="w-full max-w-[580px] rounded-xl overflow-hidden border border-slate-200 bg-white shadow-sm text-slate-800 font-sans">
                {/* Top Navy Accent Bar */}
                <div className="h-1 bg-slate-900" />

                {/* Email Header with Official PenToolKit Logo */}
                <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-white">
                  <div className="flex items-center gap-2.5">
                    <svg width="22" height="26" viewBox="0 0 68 85" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
                      <path d="M30.8955 23.0429L22.246 28.6647C21.6508 29.0516 21.6369 29.9181 22.2195 30.3238L32.5 37.4831L20.6803 45.8971C19.626 46.6476 19 47.8617 19 49.1558V75.4912C19 76.1257 19.301 76.7225 19.8112 77.0996L27.3112 82.6431C28.6314 83.6189 30.5 82.6764 30.5 81.0347V54.6182C30.5 53.9233 30.8606 53.2783 31.4525 52.9144L46.0475 43.9415C46.6394 43.5776 47 42.9326 47 42.2378V32.1839C47 31.4948 46.6453 30.8542 46.0612 30.4886L34.1221 23.0154C33.1328 22.3961 31.8741 22.4068 30.8955 23.0429Z" fill="#0040B6" />
                      <path d="M10.5 27.7048V66C4.03696 62.5586 1.90884 59.7676 0.125023 53.9169C0.0411781 53.6419 0 53.354 0 53.0665V21.7158C0 20.6527 0.562625 19.669 1.47894 19.13L34 0L66.0378 19.1271C66.9447 19.6684 67.5 20.6468 67.5 21.7029V52.3791C67.5 53.0754 67.1379 53.7216 66.5439 54.0851L37.0439 72.1373C35.7113 72.9528 34 71.9938 34 70.4314V62.6487C34 61.9374 34.3778 61.2796 34.9923 60.9212L57.0077 48.0788C57.6222 47.7204 58 47.0626 58 46.3513V27.7231C58 26.6561 57.4333 25.6694 56.5116 25.1318L34 12L11.9646 25.1275C11.0564 25.6685 10.5 26.6476 10.5 27.7048Z" fill="#0158FC" />
                      <path d="M56.5116 25.1318L34 12V0L66.0378 19.1271C66.9447 19.6684 67.5 20.6468 67.5 21.7029V51.6857C67.5 52.4732 66.6319 52.9517 65.966 52.5312L58.932 48.0886C58.3518 47.7222 58 47.0839 58 46.3977V27.7231C58 26.6561 57.4333 25.6694 56.5116 25.1318Z" fill="#00B6FC" />
                      <path d="M34.9923 60.9212L56.951 48.1119C57.5956 47.7359 58.3959 47.75 59.0268 48.1485L66.1401 52.6411C66.7666 53.0368 66.7601 53.9527 66.128 54.3396L37.0439 72.1373C35.7113 72.9528 34 71.9938 34 70.4314V62.6487C34 61.9374 34.3778 61.2796 34.9923 60.9212Z" fill="#022361" />
                    </svg>
                    <span className="font-bold text-slate-900 tracking-tight text-base">Pentoolkit</span>
                  </div>
                  <span
                    className="text-[11px] font-semibold uppercase tracking-[0.06em] text-slate-400"
                    style={{ fontFamily: 'var(--font-mono)' }}
                  >
                    OFFICIAL BROADCAST
                  </span>
                </div>

                {/* Email Body */}
                <div className="px-6 py-6 space-y-4">
                  <div>
                    <span
                      style={{
                        backgroundColor: sevStyle.bgVar,
                        color: sevStyle.textVar,
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md text-[11px] font-semibold uppercase tracking-[0.06em]"
                    >
                      <SevIcon size={11} aria-hidden="true" />
                      {sevStyle.label}
                    </span>
                  </div>

                  <h2 className="text-lg font-bold text-slate-900 leading-snug">
                    {title.trim() || 'Announcement Subject Title'}
                  </h2>

                  <p className="text-xs text-slate-600 font-medium">
                    Hello Security Lead,
                  </p>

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

                  {(ctaUrl || ctaLabel) && (
                    <div className="pt-2 pb-1">
                      <span
                        style={{
                          backgroundColor: sevStyle.bgVar,
                          color: sevStyle.textVar,
                        }}
                        className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-lg font-semibold text-xs"
                      >
                        {ctaLabel || 'View Details'} <ExternalLink size={12} aria-hidden="true" />
                      </span>
                    </div>
                  )}

                  <p className="text-[11px] text-slate-400 pt-3 border-t border-slate-100">
                    This is an official administrative broadcast from the Pentoolkit Security &amp; Platform Team.
                  </p>
                </div>

                {/* Research Footer */}
                <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 text-[11px] text-slate-500 space-y-2">
                  <p className="text-[11px] text-slate-600 m-0">
                    Published by PenToolKit Security Research | Rivedix Technology Solutions
                  </p>
                  <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-400 m-0">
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
            )}
          </div>
        ) : (
          /* In-App Notification Bell Card Simulation */
          <div className="w-full max-w-[380px] space-y-3">
            <p className="text-[11px] font-semibold text-[var(--text-muted)] uppercase tracking-wider">
              Notification Bell Preview
            </p>
            <div
              className="p-4 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] space-y-3"
              style={{ boxShadow: 'var(--ann-card-shadow)' }}
            >
              <div className="flex items-start gap-3">
                <div
                  className="w-8 h-8 rounded-lg border flex items-center justify-center shrink-0"
                  style={{
                    backgroundColor:
                      severity === 'security'
                        ? 'var(--sev-critical-bg)'
                        : severity === 'maintenance'
                        ? 'var(--sev-medium-bg)'
                        : 'var(--ann-icon-brand-bg)',
                    borderColor:
                      severity === 'security'
                        ? 'var(--sev-critical-border)'
                        : severity === 'maintenance'
                        ? 'var(--sev-medium-border)'
                        : 'var(--ann-icon-brand-border)',
                    color: sevStyle.accentVar,
                  }}
                  aria-hidden="true"
                >
                  <SevIcon size={15} />
                </div>
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[var(--text-primary)] truncate">
                      {title.trim() || 'Announcement Title'}
                    </span>
                    <span
                      className="text-[11px] text-[var(--text-muted)] shrink-0"
                      style={{ fontFamily: 'var(--font-mono)' }}
                    >
                      Just now
                    </span>
                  </div>
                  <p className="text-xs text-[var(--text-secondary)] line-clamp-3 leading-relaxed">
                    {body.trim() || 'Stay informed with the latest updates and enhancements.'}
                  </p>

                  {(ctaUrl || ctaLabel) && (
                    <div className="pt-2">
                      <span
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-semibold border"
                        style={{
                          backgroundColor: 'var(--bg-elevated)',
                          borderColor: 'var(--border-default)',
                          color: 'var(--text-primary)',
                        }}
                      >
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
      <div className="px-4 py-2.5 bg-[var(--bg-card)] border-t border-[var(--border-subtle)] flex items-center justify-between gap-2 text-xs text-[var(--text-secondary)]">
        <div className="flex items-center gap-4">
          <span className="inline-flex items-center gap-1.5" style={{ color: sendEmail ? 'var(--text-primary)' : 'var(--text-muted)' }}>
            <span
              className="w-1.5 h-1.5 rounded-full"
              style={{
                backgroundColor: sendEmail ? 'var(--status-success)' : 'var(--border-strong)',
              }}
              aria-hidden="true"
            />
            <span>Email</span>
          </span>
          <span className="inline-flex items-center gap-1.5" style={{ color: sendInApp ? 'var(--text-primary)' : 'var(--text-muted)' }}>
            <span
              className="w-1.5 h-1.5 rounded-full"
              style={{
                backgroundColor: sendInApp ? 'var(--status-success)' : 'var(--border-strong)',
              }}
              aria-hidden="true"
            />
            <span>In-App</span>
          </span>
        </div>
        <span className="text-[11px] font-medium text-[var(--text-muted)]">
          {sevStyle.priorityName}
        </span>
      </div>

      {/* Expanded Full-Screen Preview Modal */}
      {expanded &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-[1200] flex items-center justify-center p-4 sm:p-6 backdrop-blur-md animate-fadeIn"
            style={{ backgroundColor: 'var(--bg-overlay)' }}
            onClick={() => setExpanded(false)}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-label="Expanded announcement preview"
              className="w-full max-w-5xl max-h-[92vh] rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] flex flex-col overflow-hidden"
              style={{ boxShadow: 'var(--shadow-modal)' }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between gap-3 px-5 py-3 border-b border-[var(--border-subtle)]">
                <div className="flex items-center gap-3 min-w-0">
                  <span className="text-xs font-bold text-[var(--text-primary)] truncate">
                    {title.trim() || 'Announcement Preview'}
                  </span>
                  {activeTab === 'email' && (
                    <div
                      role="group"
                      aria-label="Expanded preview viewport"
                      className="inline-flex items-center p-0.5 rounded-lg border border-[var(--border-default)] bg-[var(--bg-card)] shrink-0"
                    >
                      <button
                        type="button"
                        aria-pressed={viewport === 'desktop'}
                        onClick={() => setViewport('desktop')}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-semibold cursor-pointer"
                        style={
                          viewport === 'desktop'
                            ? { backgroundColor: 'var(--accent-subtle)', color: 'var(--accent-text)' }
                            : { color: 'var(--text-secondary)' }
                        }
                      >
                        <Monitor size={12} aria-hidden="true" /> Desktop
                      </button>
                      <button
                        type="button"
                        aria-pressed={viewport === 'mobile'}
                        onClick={() => setViewport('mobile')}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-semibold cursor-pointer"
                        style={
                          viewport === 'mobile'
                            ? { backgroundColor: 'var(--accent-subtle)', color: 'var(--accent-text)' }
                            : { color: 'var(--text-secondary)' }
                        }
                      >
                        <Smartphone size={12} aria-hidden="true" /> Mobile
                      </button>
                    </div>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setExpanded(false)}
                  aria-label="Close expanded preview"
                  className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--accent-primary)]"
                >
                  <X size={18} aria-hidden="true" />
                </button>
              </div>
              <div
                className="flex-1 overflow-y-auto p-6 flex items-start justify-center"
                style={{ backgroundColor: 'var(--ann-surface-soft)' }}
              >
                {activeTab === 'email' && previewHtml ? (
                  viewport === 'mobile' ? (
                    <div className="shrink-0 w-full max-w-[390px] rounded-[32px] border-[5px] border-[var(--border-strong)] bg-[var(--text-primary)] p-2 shadow-xl">
                      <div className="w-16 h-1 bg-[var(--bg-card)]/30 rounded-full mx-auto mb-2" />
                      <iframe
                        srcDoc={inlineMobileHtml}
                        title="Expanded Mobile Email Preview"
                        sandbox="allow-same-origin allow-popups allow-popups-to-escape-sandbox"
                        className="w-full h-[640px] min-h-[640px] shrink-0 rounded-[22px] bg-white border-0 block"
                      />
                      <div className="w-24 h-1 bg-[var(--bg-card)]/30 rounded-full mx-auto mt-2" />
                    </div>
                  ) : (
                    <iframe
                      srcDoc={expandedDesktopHtml}
                      title="Expanded Desktop Email Preview"
                      sandbox="allow-same-origin allow-popups allow-popups-to-escape-sandbox"
                      className="w-full max-w-[760px] h-[74vh] min-h-[560px] rounded-xl border border-[var(--border-default)] bg-white shadow-sm block"
                    />
                  )
                ) : (
                  <p className="text-xs text-[var(--text-muted)] py-12">
                    Switch to Email Preview with content to inspect the expanded layout.
                  </p>
                )}
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
