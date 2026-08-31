'use client';

import React from 'react';
import { X, Mail, Bell, Users, Calendar, User, CheckCircle2, AlertCircle, ExternalLink } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import type { PlatformAnnouncement } from '@/features/platform-admin/types';

interface AnnouncementDetailDrawerProps {
  announcement: PlatformAnnouncement | null;
  onClose: () => void;
}

export function AnnouncementDetailDrawer({
  announcement,
  onClose,
}: AnnouncementDetailDrawerProps) {
  if (!announcement) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-black/50 backdrop-blur-xs animate-fadeIn">
      <div className="absolute inset-y-0 right-0 max-w-full flex pl-10">
        <div className="w-screen max-w-xl bg-[var(--bg-card)] border-l border-[var(--border-strong)] p-6 shadow-2xl flex flex-col space-y-6 overflow-y-auto">
          {/* Header */}
          <div className="flex items-center justify-between border-b border-[var(--border-default)] pb-4">
            <div>
              <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-[var(--accent-primary)]">
                Announcement Telemetry
              </span>
              <h2 className="text-base font-bold text-[var(--text-primary)] mt-0.5 truncate max-w-md">
                {announcement.title}
              </h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="text-[var(--text-muted)] hover:text-[var(--text-primary)] p-1.5 rounded-lg hover:bg-[var(--bg-hover)] transition-colors"
            >
              <X size={18} />
            </button>
          </div>

          {/* KPI Summary Row */}
          <div className="grid grid-cols-3 gap-3">
            <div className="p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)] text-center">
              <span className="text-[10px] uppercase tracking-wider text-[var(--text-muted)]">Recipients</span>
              <p className="text-lg font-bold text-[var(--text-primary)] mt-0.5">
                {announcement.recipients_count}
              </p>
            </div>
            <div className="p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)] text-center">
              <span className="text-[10px] uppercase tracking-wider text-[var(--text-muted)]">Emails Sent</span>
              <p className="text-lg font-bold text-emerald-400 mt-0.5">
                {announcement.emails_sent_count}
              </p>
            </div>
            <div className="p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)] text-center">
              <span className="text-[10px] uppercase tracking-wider text-[var(--text-muted)]">In-App Delivered</span>
              <p className="text-lg font-bold text-blue-400 mt-0.5">
                {announcement.inapp_sent_count}
              </p>
            </div>
          </div>

          {/* Delivery & Meta Information */}
          <div className="p-4 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)] space-y-2.5 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-[var(--text-muted)] flex items-center gap-1.5">
                <Calendar size={13} /> Sent Date
              </span>
              <span className="font-mono text-[var(--text-primary)]">
                {announcement.sent_at ? new Date(announcement.sent_at).toLocaleString() : 'Pending'}
              </span>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-[var(--text-muted)] flex items-center gap-1.5">
                <User size={13} /> Broadcasted By
              </span>
              <span className="font-mono text-[var(--text-primary)]">
                {announcement.created_by_email || announcement.created_by_user_id}
              </span>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-[var(--text-muted)] flex items-center gap-1.5">
                <Users size={13} /> Audience Target
              </span>
              <span className="font-semibold text-[var(--text-primary)]">
                {announcement.target_type === 'ALL_USERS' ? 'All Active Users' : 'Selected Specific Users'}
              </span>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-[var(--text-muted)]">Channels</span>
              <div className="flex items-center gap-1.5">
                {announcement.send_email && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                    <Mail size={10} /> Email
                  </span>
                )}
                {announcement.send_in_app && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold bg-blue-500/10 text-blue-400 border border-blue-500/20">
                    <Bell size={10} /> In-App
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Body Content */}
          <div className="space-y-2 flex-1">
            <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-primary)]">
              Broadcast Message Content
            </span>
            <div className="p-4 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)] text-xs text-[var(--text-primary)] leading-relaxed prose prose-sm max-w-none">
              <ReactMarkdown remarkPlugins={[remarkGfm]}>
                {announcement.body}
              </ReactMarkdown>
            </div>
          </div>

          {/* CTA Link if present */}
          {announcement.cta_label && announcement.cta_url && (
            <div className="p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)] flex items-center justify-between text-xs">
              <div>
                <span className="text-[10px] text-[var(--text-muted)] uppercase tracking-wider">CTA Button</span>
                <p className="font-bold text-[var(--text-primary)]">{announcement.cta_label}</p>
              </div>
              <a
                href={announcement.cta_url}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-1 text-[var(--accent-primary)] hover:underline text-xs"
              >
                {announcement.cta_url} <ExternalLink size={12} />
              </a>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
