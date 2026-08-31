'use client';

import React from 'react';
import {
  ArrowLeft,
  X,
  Mail,
  Bell,
  Users,
  Calendar,
  User,
  CheckCircle2,
  ExternalLink,
  ShieldAlert,
  AlertTriangle,
  Sparkles,
  Info,
  Layers,
  Send,
  Zap,
  Shield,
  FileText,
  Clock,
} from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import type { PlatformAnnouncement } from '@/features/platform-admin/types';

interface AnnouncementInlineDetailProps {
  announcement: PlatformAnnouncement | null;
  onClose: () => void;
}

export function AnnouncementInlineDetail({
  announcement,
  onClose,
}: AnnouncementInlineDetailProps) {
  if (!announcement) return null;

  const sev = String(announcement.severity || 'info').toLowerCase();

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

  const deliveryRate =
    announcement.recipients_count > 0
      ? Math.round(
          (((announcement.emails_sent_count || 0) + (announcement.inapp_sent_count || 0)) /
            (announcement.recipients_count *
              ((announcement.send_email ? 1 : 0) + (announcement.send_in_app ? 1 : 0) || 1))) *
            100
        )
      : 100;

  const formattedDate = announcement.sent_at || announcement.created_at
    ? new Date(announcement.sent_at || announcement.created_at).toLocaleDateString('en-GB', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
      })
    : 'Pending';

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
    return Layers;
  };

  return (
    <div className="space-y-6 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] p-6 sm:p-7 shadow-xs animate-fadeIn">
      {/* Top Navigation & Status Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[var(--border-default)] pb-5">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[var(--bg-elevated)] border border-[var(--border-default)] hover:border-[var(--border-strong)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-all cursor-pointer shadow-2xs mr-1"
            >
              <ArrowLeft size={13} /> Back to Compose
            </button>
            <span
              style={{
                backgroundColor: config.badgeBg,
                color: config.badgeColor,
              }}
              className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider shadow-2xs"
            >
              <SevIcon size={11} /> {config.label}
            </span>
          </div>

          <h2 className="text-lg sm:text-xl font-extrabold text-[var(--text-primary)] tracking-tight">
            {announcement.title}
          </h2>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <button
            type="button"
            onClick={onClose}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-[var(--bg-elevated)] border border-[var(--border-default)] hover:border-[var(--border-strong)] text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
          >
            <X size={14} /> Close Inspection
          </button>
        </div>
      </div>

      {/* KPI Stats Row (4 Metric Cards) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Metric 1: Recipients */}
        <div className="p-4 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)] space-y-1">
          <div className="flex items-center justify-between text-[var(--text-muted)]">
            <span className="text-[10px] font-bold uppercase tracking-wider">TOTAL RECIPIENTS</span>
            <Users size={14} />
          </div>
          <p className="text-2xl font-extrabold text-[var(--text-primary)] tracking-tight">
            {announcement.recipients_count.toLocaleString()}
          </p>
          <span className="text-[11px] text-[var(--text-muted)] block">
            {announcement.target_type === 'ALL_USERS' ? 'All active users' : 'Selected users'}
          </span>
        </div>

        {/* Metric 2: Delivered Emails */}
        <div className="p-4 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)] space-y-1">
          <div className="flex items-center justify-between text-emerald-500">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">DELIVERED EMAILS</span>
            <Mail size={14} />
          </div>
          <p className="text-2xl font-extrabold text-emerald-500 tracking-tight">
            {(announcement.emails_sent_count || 0).toLocaleString()}
          </p>
          <span className="text-[11px] text-[var(--text-muted)] block">
            {announcement.send_email ? 'Resend broadcast' : 'Channel disabled'}
          </span>
        </div>

        {/* Metric 3: In-App Delivered */}
        <div className="p-4 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)] space-y-1">
          <div className="flex items-center justify-between text-blue-500">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">IN-APP NOTIFICATIONS</span>
            <Bell size={14} />
          </div>
          <p className="text-2xl font-extrabold text-blue-500 tracking-tight">
            {(announcement.inapp_sent_count || 0).toLocaleString()}
          </p>
          <span className="text-[11px] text-[var(--text-muted)] block">
            {announcement.send_in_app ? 'TopNav bell delivery' : 'Channel disabled'}
          </span>
        </div>

        {/* Metric 4: Delivery Rate */}
        <div className="p-4 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)] space-y-1">
          <div className="flex items-center justify-between text-purple-600 dark:text-purple-400">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">DELIVERY SUCCESS</span>
            <CheckCircle2 size={14} />
          </div>
          <p className="text-2xl font-extrabold text-purple-600 dark:text-purple-400 tracking-tight">
            {deliveryRate}%
          </p>
          <span className="text-[11px] text-[var(--text-muted)] block">
            Status: {announcement.status}
          </span>
        </div>
      </div>

      {/* Main Split: Left Metadata & Right Rendered Content */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Delivery & Metadata (5 columns) */}
        <div className="lg:col-span-5 space-y-4">
          <div className="p-5 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-default)] space-y-3.5 text-xs">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)] block pb-1 border-b border-[var(--border-subtle)]">
              Broadcast Delivery Metadata
            </span>

            <div className="flex items-center justify-between">
              <span className="text-[var(--text-muted)] flex items-center gap-1.5">
                <Calendar size={13} /> Sent Date
              </span>
              <span className="font-mono text-[var(--text-primary)] font-medium">
                {formattedDate}
              </span>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-[var(--text-muted)] flex items-center gap-1.5">
                <User size={13} /> Broadcasted By
              </span>
              <span className="font-mono text-[var(--text-primary)] font-medium">
                {announcement.created_by_email || announcement.created_by_user_id}
              </span>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-[var(--text-muted)] flex items-center gap-1.5">
                <Users size={13} /> Target Audience
              </span>
              <span className="font-bold text-[var(--text-primary)]">
                {announcement.target_type === 'ALL_USERS' ? 'All Active Users' : 'Selected Specific Users'}
              </span>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-[var(--text-muted)]">Active Channels</span>
              <div className="flex items-center gap-1.5">
                {announcement.send_email && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-500/10 text-emerald-500 border border-emerald-500/20">
                    <Mail size={10} /> Email
                  </span>
                )}
                {announcement.send_in_app && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold bg-blue-500/10 text-blue-500 border border-blue-500/20">
                    <Bell size={10} /> In-App
                  </span>
                )}
              </div>
            </div>

            {announcement.cta_url && (
              <div className="pt-2 border-t border-[var(--border-subtle)] space-y-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                  Attached CTA Link
                </span>
                <a
                  href={announcement.cta_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between p-2.5 rounded-xl bg-[var(--bg-card)] border border-[var(--border-default)] text-purple-600 dark:text-purple-400 hover:border-purple-500/40 transition-colors"
                >
                  <span className="font-semibold truncate">{announcement.cta_label || 'View Details'}</span>
                  <ExternalLink size={12} className="shrink-0 ml-1.5" />
                </a>
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Full Formatted Announcement Content (7 columns) */}
        <div className="lg:col-span-7 space-y-3">
          <div className="p-5 sm:p-6 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-default)] space-y-4">
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                Broadcast Content Preview
              </span>
              <span className="text-[10px] font-mono text-[var(--text-muted)]">
                ID: {announcement.id}
              </span>
            </div>

            <div className="text-xs text-[var(--text-primary)] leading-relaxed prose prose-sm max-w-none prose-p:my-2 prose-ul:my-2 prose-li:my-0.5">
              <ReactMarkdown
                remarkPlugins={[remarkGfm]}
                components={{
                  p: ({ children }) => (
                    <p className="text-xs text-[var(--text-primary)] leading-relaxed my-2">
                      {children}
                    </p>
                  ),
                  h3: ({ children }) => (
                    <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text-primary)] mt-4 mb-2">
                      {children}
                    </h3>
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
                          <ItemIcon size={15} />
                        </div>
                        <div className="text-xs text-[var(--text-secondary)] leading-relaxed flex-1">
                          {children}
                        </div>
                      </div>
                    );
                  },
                  strong: ({ children }) => (
                    <span className="font-bold text-[var(--text-primary)]">
                      {children}
                    </span>
                  ),
                }}
              >
                {announcement.body}
              </ReactMarkdown>
            </div>

            {announcement.cta_label && announcement.cta_url && (
              <div className="pt-3 border-t border-[var(--border-subtle)]">
                <a
                  href={announcement.cta_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl text-xs font-bold bg-purple-600 hover:bg-purple-700 text-white transition-all shadow-xs"
                >
                  {announcement.cta_label} <ExternalLink size={13} />
                </a>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
