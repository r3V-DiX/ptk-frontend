'use client';

import React, { useRef } from 'react';
import {
  Megaphone,
  Mail,
  Bell,
  Globe,
  Users,
  Send,
  Bold,
  Italic,
  Strikethrough,
  Link as LinkIcon,
  Heading1,
  Heading2,
  ListOrdered,
  List,
  Quote,
  Code,
  Table,
  Eye,
  Maximize2,
  Sparkles,
  ShieldAlert,
  AlertTriangle,
  Info,
  Check,
  Edit3,
} from 'lucide-react';
import { AnnouncementUserPicker } from './AnnouncementUserPicker';
import type { AnnouncementSeverity, AnnouncementTargetType } from '@/features/platform-admin/types';

interface AnnouncementComposerProps {
  title: string;
  setTitle: (v: string) => void;
  body: string;
  setBody: (v: string) => void;
  severity: AnnouncementSeverity;
  setSeverity: (v: AnnouncementSeverity) => void;
  targetType: AnnouncementTargetType;
  setTargetType: (v: AnnouncementTargetType) => void;
  selectedUserIds: string[];
  setSelectedUserIds: (ids: string[]) => void;
  sendEmail: boolean;
  setSendEmail: (v: boolean) => void;
  sendInApp: boolean;
  setSendInApp: (v: boolean) => void;
  ctaLabel: string;
  setCtaLabel: (v: string) => void;
  ctaUrl: string;
  setCtaUrl: (v: string) => void;
  onOpenConfirm: () => void;
  activeUsersCount?: number;
}

export function AnnouncementComposer({
  title,
  setTitle,
  body,
  setBody,
  severity,
  setSeverity,
  targetType,
  setTargetType,
  selectedUserIds,
  setSelectedUserIds,
  sendEmail,
  setSendEmail,
  sendInApp,
  setSendInApp,
  ctaLabel,
  setCtaLabel,
  ctaUrl,
  setCtaUrl,
  onOpenConfirm,
  activeUsersCount = 55,
}: AnnouncementComposerProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const handleInsertMarkdown = (prefix: string, suffix: string = '') => {
    if (!textareaRef.current) return;
    const el = textareaRef.current;
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const selected = body.substring(start, end);
    const replacement = `${prefix}${selected || 'text'}${suffix}`;
    const newBody = body.substring(0, start) + replacement + body.substring(end);
    setBody(newBody);

    setTimeout(() => {
      el.focus();
      el.setSelectionRange(start + prefix.length, start + prefix.length + (selected.length || 4));
    }, 0);
  };

  const isFormValid =
    title.trim().length >= 2 &&
    body.trim().length >= 2 &&
    (sendEmail || sendInApp) &&
    (targetType === 'ALL_USERS' || selectedUserIds.length > 0);

  const channelsCount = (sendEmail ? 1 : 0) + (sendInApp ? 1 : 0);
  const channelsList = [sendEmail ? 'Email' : null, sendInApp ? 'In-App' : null]
    .filter(Boolean)
    .join(', ');

  return (
    <div className="space-y-6 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] p-6 shadow-xs">
      {/* Header with Category Pills */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[var(--border-default)] pb-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-purple-500/10 border border-purple-500/20 flex items-center justify-center text-purple-500 shrink-0">
            <Megaphone size={18} />
          </div>
          <div>
            <h2 className="text-base font-bold text-[var(--text-primary)] flex items-center gap-2">
              Compose Announcement
            </h2>
            <p className="text-xs text-[var(--text-secondary)] mt-0.5">
              Create and broadcast administrative notices across email and in-app channels.
            </p>
          </div>
        </div>

        {/* Severity / Category Selector Pills */}
        <div className="flex flex-wrap items-center gap-1.5 bg-[var(--bg-elevated)] p-1 rounded-xl border border-[var(--border-default)] self-start sm:self-auto">
          {(
            [
              { key: 'info', label: 'General', icon: Info, color: 'text-blue-500' },
              { key: 'maintenance', label: 'Maintenance', icon: AlertTriangle, color: 'text-amber-500' },
              { key: 'security', label: 'Security', icon: ShieldAlert, color: 'text-red-500' },
              { key: 'update', label: 'Update', icon: Sparkles, color: 'text-purple-500' },
            ] as const
          ).map((item) => {
            const isSelected = severity === item.key;
            const ItemIcon = item.icon;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setSeverity(item.key)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-[var(--bg-card)] text-purple-600 dark:text-purple-400 border border-purple-500/40 shadow-xs ring-1 ring-purple-500/20'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-transparent'
                }`}
              >
                <ItemIcon size={13} className={item.color} />
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Target Audience Controls */}
      <div className="space-y-2.5">
        <label className="block text-[11px] font-bold uppercase tracking-wider text-[var(--text-primary)]">
          Target Audience
        </label>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          {/* Option 1: Broadcast to All Users */}
          <button
            type="button"
            onClick={() => setTargetType('ALL_USERS')}
            className={`relative flex items-start gap-3.5 p-4 rounded-xl border text-left transition-all cursor-pointer ${
              targetType === 'ALL_USERS'
                ? 'bg-purple-50/60 dark:bg-purple-950/20 border-purple-500/60 shadow-xs ring-1 ring-purple-500/30'
                : 'bg-[var(--bg-elevated)] border-[var(--border-default)] hover:border-[var(--border-strong)]'
            }`}
          >
            <div className="w-8 h-8 rounded-lg bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0 mt-0.5">
              <Globe size={16} />
            </div>
            <div className="pr-6">
              <p className="text-xs font-bold text-[var(--text-primary)]">Broadcast to All Users</p>
              <p className="text-[11px] text-[var(--text-secondary)] mt-0.5 leading-relaxed">
                Delivers to all {activeUsersCount} registered active users across the platform.
              </p>
            </div>
            {targetType === 'ALL_USERS' && (
              <div className="absolute top-3.5 right-3.5 w-5 h-5 rounded-full bg-purple-600 text-white flex items-center justify-center shadow-xs">
                <Check size={12} strokeWidth={3} />
              </div>
            )}
          </button>

          {/* Option 2: Select Specific Users */}
          <button
            type="button"
            onClick={() => setTargetType('SPECIFIC_USERS')}
            className={`relative flex items-start gap-3.5 p-4 rounded-xl border text-left transition-all cursor-pointer ${
              targetType === 'SPECIFIC_USERS'
                ? 'bg-purple-50/60 dark:bg-purple-950/20 border-purple-500/60 shadow-xs ring-1 ring-purple-500/30'
                : 'bg-[var(--bg-elevated)] border-[var(--border-default)] hover:border-[var(--border-strong)]'
            }`}
          >
            <div className="w-8 h-8 rounded-lg bg-purple-500/10 text-purple-600 dark:text-purple-400 flex items-center justify-center shrink-0 mt-0.5">
              <Users size={16} />
            </div>
            <div className="pr-6">
              <p className="text-xs font-bold text-[var(--text-primary)]">Select Specific Users</p>
              <p className="text-[11px] text-[var(--text-secondary)] mt-0.5 leading-relaxed">
                Choose individual users, search by email, or filter by platform role.
              </p>
            </div>
            {targetType === 'SPECIFIC_USERS' && (
              <div className="absolute top-3.5 right-3.5 w-5 h-5 rounded-full bg-purple-600 text-white flex items-center justify-center shadow-xs">
                <Check size={12} strokeWidth={3} />
              </div>
            )}
          </button>
        </div>

        {/* User Picker when SPECIFIC_USERS */}
        {targetType === 'SPECIFIC_USERS' && (
          <div className="pt-2 animate-fadeIn">
            <AnnouncementUserPicker
              selectedUserIds={selectedUserIds}
              onChangeSelectedUserIds={setSelectedUserIds}
            />
          </div>
        )}
      </div>

      {/* Delivery Channels */}
      <div className="space-y-2.5">
        <label className="block text-[11px] font-bold uppercase tracking-wider text-[var(--text-primary)]">
          Delivery Channels
        </label>
        <div className="flex flex-wrap gap-4">
          <label className={`flex items-center gap-2.5 px-4 py-2.5 rounded-xl border transition-all cursor-pointer ${
            sendEmail
              ? 'bg-emerald-50/50 dark:bg-emerald-950/20 border-emerald-500/40 text-[var(--text-primary)]'
              : 'bg-[var(--bg-elevated)] border-[var(--border-default)] text-[var(--text-secondary)]'
          }`}>
            <input
              type="checkbox"
              checked={sendEmail}
              onChange={(e) => setSendEmail(e.target.checked)}
              className="rounded border-[var(--border-strong)] text-emerald-500 focus:ring-0 w-4 h-4 cursor-pointer"
            />
            <div className="flex items-center gap-1.5 text-xs font-semibold">
              <Mail size={15} className="text-emerald-500" />
              Branded Email Broadcast (Resend)
            </div>
          </label>

          <label className={`flex items-center gap-2.5 px-4 py-2.5 rounded-xl border transition-all cursor-pointer ${
            sendInApp
              ? 'bg-blue-50/50 dark:bg-blue-950/20 border-blue-500/40 text-[var(--text-primary)]'
              : 'bg-[var(--bg-elevated)] border-[var(--border-default)] text-[var(--text-secondary)]'
          }`}>
            <input
              type="checkbox"
              checked={sendInApp}
              onChange={(e) => setSendInApp(e.target.checked)}
              className="rounded border-[var(--border-strong)] text-blue-500 focus:ring-0 w-4 h-4 cursor-pointer"
            />
            <div className="flex items-center gap-1.5 text-xs font-semibold">
              <Bell size={15} className="text-blue-500" />
              In-App Notification (TopNav Bell)
            </div>
          </label>
        </div>
      </div>

      {/* Subject Line */}
      <div className="space-y-1.5">
        <label className="block text-[11px] font-bold uppercase tracking-wider text-[var(--text-primary)]">
          Subject Line / Headline <span className="text-red-500">*</span>
        </label>
        <input
          type="text"
          placeholder="e.g., Scheduled Platform Maintenance & Engine Upgrades on Sunday"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="w-full px-3.5 py-2.5 rounded-xl text-xs bg-[var(--bg-elevated)] border border-[var(--border-default)] focus:border-purple-500 text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none transition-all font-medium"
        />
      </div>

      {/* Main Announcement Content with Full Rich Toolbar */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <label className="block text-[11px] font-bold uppercase tracking-wider text-[var(--text-primary)]">
            Main Announcement Content <span className="text-red-500">*</span>
          </label>
          <span className="text-[11px] text-[var(--text-muted)]">
            Markdown supported
          </span>
        </div>

        {/* Toolbar matching mockup */}
        <div className="flex flex-wrap items-center gap-1 p-2 rounded-t-xl bg-[var(--bg-elevated)] border border-b-0 border-[var(--border-default)] text-[var(--text-secondary)]">
          <button
            type="button"
            onClick={() => handleInsertMarkdown('**', '**')}
            title="Bold"
            className="p-1.5 rounded hover:bg-[var(--bg-card)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
          >
            <Bold size={14} />
          </button>
          <button
            type="button"
            onClick={() => handleInsertMarkdown('*', '*')}
            title="Italic"
            className="p-1.5 rounded hover:bg-[var(--bg-card)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
          >
            <Italic size={14} />
          </button>
          <button
            type="button"
            onClick={() => handleInsertMarkdown('~~', '~~')}
            title="Strikethrough"
            className="p-1.5 rounded hover:bg-[var(--bg-card)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
          >
            <Strikethrough size={14} />
          </button>
          <button
            type="button"
            onClick={() => handleInsertMarkdown('[Link Text](', 'https://example.com)')}
            title="Link"
            className="p-1.5 rounded hover:bg-[var(--bg-card)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
          >
            <LinkIcon size={14} />
          </button>

          <span className="w-px h-4 bg-[var(--border-default)] mx-1" />

          <button
            type="button"
            onClick={() => handleInsertMarkdown('\n# ', '')}
            title="Heading 1"
            className="p-1.5 rounded hover:bg-[var(--bg-card)] hover:text-[var(--text-primary)] transition-colors cursor-pointer text-xs font-bold font-mono"
          >
            H1
          </button>
          <button
            type="button"
            onClick={() => handleInsertMarkdown('\n## ', '')}
            title="Heading 2"
            className="p-1.5 rounded hover:bg-[var(--bg-card)] hover:text-[var(--text-primary)] transition-colors cursor-pointer text-xs font-bold font-mono"
          >
            H2
          </button>
          <button
            type="button"
            onClick={() => handleInsertMarkdown('\n1. ', '')}
            title="Numbered List"
            className="p-1.5 rounded hover:bg-[var(--bg-card)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
          >
            <ListOrdered size={14} />
          </button>
          <button
            type="button"
            onClick={() => handleInsertMarkdown('\n- ', '')}
            title="Bullet List"
            className="p-1.5 rounded hover:bg-[var(--bg-card)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
          >
            <List size={14} />
          </button>
          <button
            type="button"
            onClick={() => handleInsertMarkdown('\n> ', '')}
            title="Quote"
            className="p-1.5 rounded hover:bg-[var(--bg-card)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
          >
            <Quote size={14} />
          </button>
          <button
            type="button"
            onClick={() => handleInsertMarkdown('`', '`')}
            title="Code block"
            className="p-1.5 rounded hover:bg-[var(--bg-card)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
          >
            <Code size={14} />
          </button>
          <button
            type="button"
            onClick={() => handleInsertMarkdown('\n| Column 1 | Column 2 |\n|---|---|\n| Item 1 | Item 2 |\n', '')}
            title="Table"
            className="p-1.5 rounded hover:bg-[var(--bg-card)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
          >
            <Table size={14} />
          </button>

          <span className="w-px h-4 bg-[var(--border-default)] mx-1 ml-auto" />

          <button
            type="button"
            onClick={() => {
              if (textareaRef.current) textareaRef.current.focus();
            }}
            title="Focus Editor"
            className="p-1.5 rounded hover:bg-[var(--bg-card)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
          >
            <Eye size={14} />
          </button>
        </div>

        <textarea
          ref={textareaRef}
          rows={7}
          placeholder={`Write your announcement message here...\n\nExample:\nWe are excited to announce our upcoming security scanner upgrades.\n\n- Improved accuracy & lower false positives\n- Fast vulnerability detection`}
          value={body}
          onChange={(e) => setBody(e.target.value)}
          className="w-full p-3.5 rounded-b-xl text-xs bg-[var(--bg-elevated)] border border-[var(--border-default)] focus:border-purple-500 text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none transition-all font-mono leading-relaxed resize-y"
        />
      </div>

      {/* CTA Button Label & Link URL (Side-by-side) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <label className="block text-[11px] font-bold uppercase tracking-wider text-[var(--text-primary)]">
            CTA Button Label <span className="text-[10px] text-[var(--text-muted)] font-normal">(Optional)</span>
          </label>
          <input
            type="text"
            placeholder="e.g., View Status Dashboard"
            value={ctaLabel}
            onChange={(e) => setCtaLabel(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl text-xs bg-[var(--bg-elevated)] border border-[var(--border-default)] focus:border-purple-500 text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none transition-all"
          />
        </div>

        <div className="space-y-1.5">
          <label className="block text-[11px] font-bold uppercase tracking-wider text-[var(--text-primary)]">
            CTA Link URL <span className="text-[10px] text-[var(--text-muted)] font-normal">(Optional)</span>
          </label>
          <input
            type="text"
            placeholder="e.g., https://pentoolkit.com/status"
            value={ctaUrl}
            onChange={(e) => setCtaUrl(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl text-xs bg-[var(--bg-elevated)] border border-[var(--border-default)] focus:border-purple-500 text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none transition-all"
          />
        </div>
      </div>

      {/* Bottom Action Footer */}
      <div className="pt-4 border-t border-[var(--border-default)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-purple-500/10 text-purple-600 dark:text-purple-400 flex items-center justify-center shrink-0">
            <Users size={15} />
          </div>
          <div>
            <p className="text-xs font-semibold text-[var(--text-primary)]">
              Broadcasting to <span className="font-bold">{targetType === 'ALL_USERS' ? `all ${activeUsersCount} active users` : `${selectedUserIds.length} selected users`}</span>
            </p>
            <p className="text-[11px] text-[var(--text-muted)]">
              via {channelsCount} channel(s): {channelsList || 'None selected'}
            </p>
          </div>
        </div>

        <button
          type="button"
          disabled={!isFormValid}
          onClick={onOpenConfirm}
          className={`flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl text-xs font-bold tracking-wide transition-all shadow-sm ${
            isFormValid
              ? 'bg-purple-600 hover:bg-purple-700 text-white cursor-pointer hover:shadow-md active:scale-[0.99]'
              : 'bg-[var(--bg-elevated)] text-[var(--text-muted)] border border-[var(--border-default)] cursor-not-allowed opacity-60'
          }`}
        >
          <Send size={14} /> Broadcast Announcement
        </button>
      </div>
    </div>
  );
}
