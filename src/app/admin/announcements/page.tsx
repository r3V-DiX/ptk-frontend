'use client';

import React, { useState, useMemo, useEffect } from 'react';
import {
  Megaphone,
  RefreshCw,
  Edit3,
  History,
  LayoutGrid,
  ChevronRight,
  CheckCircle2,
  Clock,
  AlertCircle,
} from 'lucide-react';
import {
  usePlatformAnnouncements,
  useCreatePlatformAnnouncement,
  useDeletePlatformAnnouncement,
  usePlatformOverview,
  usePlatformUsers,
  useAnnouncementPreview,
  useAnnouncementPromoTemplates,
  useAnnouncementRecipientsSummary,
  useSendTestAnnouncement,
} from '@/features/platform-admin/hooks/use-platform-admin';
import {
  AnnouncementSeverity,
  AnnouncementTargetType,
  PlatformAnnouncement,
} from '@/features/platform-admin/types';
import { useAdminLiveAnnouncements } from '@/features/platform-admin/hooks/use-admin-live-stream';
import { useToast } from '@/contexts/toast-context';
import { extractApiError } from '@/lib/utils/api-error';
import { AnnouncementComposer } from './_components/AnnouncementComposer';
import { AnnouncementLivePreview } from './_components/AnnouncementLivePreview';
import { AnnouncementHistoryTable } from './_components/AnnouncementHistoryTable';
import { AnnouncementConfirmModal } from './_components/AnnouncementConfirmModal';
import { AnnouncementDetailModal } from './_components/AnnouncementDetailModal';
import { AnnouncementDeleteModal } from './_components/AnnouncementDeleteModal';
import {
  buildAnnouncementSparklines,
  formatCompactMetric,
  getBroadcastStatusStyle,
} from './_lib/announcement-metrics';

export default function AdminAnnouncementsPage() {
  const { success, error: showError, info: showInfo } = useToast();

  // Form State
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [severity, setSeverity] = useState<AnnouncementSeverity>('info');
  const [targetType, setTargetType] = useState<AnnouncementTargetType>('ALL_USERS');
  const [selectedUserIds, setSelectedUserIds] = useState<string[]>([]);
  const [externalEmails, setExternalEmails] = useState<string[]>([]);
  const [sendEmail, setSendEmail] = useState(true);
  const [sendInApp, setSendInApp] = useState(true);
  const [ctaLabel, setCtaLabel] = useState('');
  const [ctaUrl, setCtaUrl] = useState('');
  const [templateId, setTemplateId] = useState('');
  const [templateTheme, setTemplateTheme] = useState<'light' | 'dark'>('light');

  // Modals & Drawers
  const [workspaceTab, setWorkspaceTab] = useState<'overview' | 'compose' | 'history'>('overview');
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [selectedAnnouncement, setSelectedAnnouncement] = useState<PlatformAnnouncement | null>(null);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [announcementToDelete, setAnnouncementToDelete] = useState<{ id: string; title: string } | null>(null);

  // Live WebSocket Announcement Broadcast stream
  const { isLive: isWsLive, lastEventAt } = useAdminLiveAnnouncements();

  // Queries
  const {
    data: announcementsData,
    isLoading: isAnnouncementsLoading,
    isError: isAnnouncementsError,
    refetch: refetchAnnouncements,
    isRefetching,
  } = usePlatformAnnouncements({ limit: 50 });

  const { data: overviewData } = usePlatformOverview();
  const { data: usersData } = usePlatformUsers({ limit: 1, status: 'ACTIVE' });
  const { data: promoTemplates = [] } = useAnnouncementPromoTemplates();
  const { data: externalSummary } = useAnnouncementRecipientsSummary(
    targetType,
    targetType === 'SPECIFIC_USERS' ? selectedUserIds : undefined,
    targetType === 'EXTERNAL_EMAILS' ? externalEmails : undefined,
  );
  const activeUsersCount = usersData?.total ?? overviewData?.metrics?.active_users ?? 0;

  const announcements = useMemo(() => announcementsData?.items ?? [], [announcementsData]);

  // Total metrics
  const totalEmailsSent = useMemo(
    () => announcements.reduce((acc, a) => acc + (a.emails_sent_count || 0), 0),
    [announcements]
  );
  const totalInAppSent = useMemo(
    () => announcements.reduce((acc, a) => acc + (a.inapp_sent_count || 0), 0),
    [announcements]
  );
  const issueBroadcastsCount = useMemo(
    () =>
      announcements.filter((a) => {
        const st = (a.status || '').toUpperCase();
        return st === 'FAILED' || st === 'PARTIALLY_SENT';
      }).length,
    [announcements]
  );
  const sparklines = useMemo(
    () => buildAnnouncementSparklines(announcements, 7),
    [announcements]
  );

  // Mutations
  const createMutation = useCreatePlatformAnnouncement();
  const deleteMutation = useDeletePlatformAnnouncement();
  const previewMutation = useAnnouncementPreview();
  const sendTestMutation = useSendTestAnnouncement();
  const [previewHtml, setPreviewHtml] = useState<string>('');

  const handleSendTest = async () => {
    try {
      const res = await sendTestMutation.mutateAsync({
        title: title.trim(),
        body: body.trim(),
        severity,
        cta_label: ctaLabel.trim() || undefined,
        cta_url: ctaUrl.trim() || undefined,
        template_id: templateId || undefined,
        template_theme: templateId ? templateTheme : undefined,
      });
      success(`Test email sent to ${res?.sent_to || 'your inbox'}.`);
    } catch (err) {
      showError(extractApiError(err, 'Failed to send test email.'));
    }
  };

  // Authoritative live preview generator (debounced 350ms, guarded against stale responses)
  useEffect(() => {
    let cancelled = false;
    const timer = setTimeout(() => {
      previewMutation.mutate(
        {
          title: title.trim() || 'Announcement Subject Title',
          body: body.trim() || 'Type your announcement content in the composer to see the live formatted preview...',
          severity,
          cta_label: ctaLabel.trim() || undefined,
          cta_url: ctaUrl.trim() || undefined,
          template_id: templateId || undefined,
          template_theme: templateId ? templateTheme : undefined,
        },
        {
          onSuccess: (data) => {
            if (!cancelled && data?.html) {
              setPreviewHtml(data.html);
            }
          },
        }
      );
    }, 350);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [title, body, severity, ctaLabel, ctaUrl, templateId, templateTheme]);

  const handleBroadcast = async () => {
    try {
      await createMutation.mutateAsync({
        title: title.trim(),
        body: body.trim(),
        severity,
        target_type: targetType,
        target_user_ids: targetType === 'SPECIFIC_USERS' ? selectedUserIds : undefined,
        external_emails: targetType === 'EXTERNAL_EMAILS' ? externalEmails : undefined,
        send_email: targetType === 'EXTERNAL_EMAILS' ? true : sendEmail,
        send_in_app: targetType === 'EXTERNAL_EMAILS' ? false : sendInApp,
        cta_label: ctaLabel.trim() || undefined,
        cta_url: ctaUrl.trim() || undefined,
        template_id: templateId || undefined,
        template_theme: templateId ? templateTheme : undefined,
      });

      success(`Announcement "${title}" successfully queued for broadcast!`);
      setConfirmOpen(false);

      // Reset Form and navigate to History so admin sees the queued broadcast
      setTitle('');
      setBody('');
      setCtaLabel('');
      setCtaUrl('');
      setSelectedUserIds([]);
      setExternalEmails([]);
      setTemplateId('');
      setSeverity('info');
      setWorkspaceTab('history');
    } catch (err) {
      showError(extractApiError(err, 'Failed to broadcast announcement.'));
    }
  };

  const handleCloneAnnouncement = (a: PlatformAnnouncement) => {
    if (
      (title.trim().length > 5 || body.trim().length > 20) &&
      (title.trim() !== a.title.trim() || body.trim() !== a.body.trim())
    ) {
      const confirmed = window.confirm(
        'Replace your current announcement draft with this cloned announcement? Any unsaved edits will be lost.'
      );
      if (!confirmed) {
        return;
      }
    }
    setTitle(a.title);
    setBody(a.body);
    setSeverity(a.severity);
    setCtaLabel(a.cta_label || '');
    setCtaUrl(a.cta_url || '');
    const meta = (a.meta || {}) as Record<string, unknown>;
    const clonedTpl = typeof meta.template_id === 'string' ? meta.template_id : '';
    const clonedTheme = meta.template_theme === 'dark' ? 'dark' : 'light';
    setTemplateId(clonedTpl);
    setTemplateTheme(clonedTheme);
    if (a.target_type === 'EXTERNAL_EMAILS') {
      setTargetType('EXTERNAL_EMAILS');
      setExternalEmails(Array.isArray(a.external_emails) ? a.external_emails : []);
      setSendEmail(true);
      setSendInApp(false);
    } else if (targetType === 'EXTERNAL_EMAILS') {
      // Switching back from External Emails to an internal announcement restores normal channels
      setTargetType('ALL_USERS');
      setExternalEmails([]);
      setSendEmail(true);
      setSendInApp(true);
    }
    showInfo(`Announcement "${a.title}" cloned into composer.`);
    setWorkspaceTab('compose');
    const el = document.getElementById('announcement-composer');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleDeleteClick = (id: string, title: string) => {
    setAnnouncementToDelete({ id, title });
    setDeleteOpen(true);
  };

  const handleDelete = async () => {
    if (!announcementToDelete) return;
    try {
      await deleteMutation.mutateAsync(announcementToDelete.id);
      setDeleteOpen(false);
      setAnnouncementToDelete(null);
      showInfo('Announcement record removed from history.');
    } catch (err) {
      showError(extractApiError(err, 'Failed to delete announcement record.'));
    }
  };

  return (
    <div className="ann-page space-y-5 pb-12">
      <style>{ANN_PAGE_CSS}</style>
      {/* Compact single-row header strip (Targets Overview style) */}
      <header
        className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 py-3.5 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)]"
        style={{ boxShadow: 'var(--shadow-xs)' }}
      >
        <div className="flex flex-wrap items-center gap-2.5 min-w-0">
          <h1 className="text-[20px] font-semibold tracking-[-0.02em] text-[var(--text-primary)] leading-tight">
            Announcements
          </h1>
          <span className="text-[13px] font-medium text-[var(--text-muted)]">
            Central Authority
          </span>
          <span className="text-[var(--border-strong)]" aria-hidden="true">·</span>
          {isWsLive ? (
            <span
              className="inline-flex items-center gap-1.5 text-[13px] font-medium"
              style={{ color: 'var(--ann-header-live-text)' }}
              title={
                lastEventAt
                  ? `Live WebSocket Connected (Last Event: ${lastEventAt.toLocaleTimeString()})`
                  : 'Live WebSocket Connected'
              }
            >
              <span
                className="w-1.5 h-1.5 rounded-full"
                style={{ backgroundColor: 'var(--ann-header-live-dot)' }}
                aria-hidden="true"
              />
              <span>Live</span>
            </span>
          ) : (
            <span
              className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[var(--text-muted)]"
              title="WebSocket disconnected, polling fallback active"
            >
              <span
                className="w-1.5 h-1.5 rounded-full"
                style={{ backgroundColor: 'var(--status-neutral)' }}
                aria-hidden="true"
              />
              <span>Offline</span>
            </span>
          )}
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto shrink-0">
          {workspaceTab !== 'compose' && (
            <button
              type="button"
              onClick={() => {
                setWorkspaceTab('compose');
                setTimeout(() => {
                  document.getElementById('announcement-composer')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }, 40);
              }}
              className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg text-[13px] font-semibold transition-all active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)] cursor-pointer hover:opacity-95"
              style={{
                backgroundColor: 'var(--accent-primary)',
                color: 'var(--text-inverse)',
              }}
            >
              <Megaphone size={13} aria-hidden="true" />
              <span>New Broadcast</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => refetchAnnouncements()}
            disabled={isRefetching}
            className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg text-[13px] font-medium bg-[var(--bg-card)] border border-[var(--border-default)] hover:bg-[var(--bg-hover)] hover:border-[var(--border-strong)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)] disabled:opacity-60 disabled:cursor-not-allowed transition-all cursor-pointer"
          >
            <RefreshCw size={13} className={isRefetching ? 'animate-spin' : ''} aria-hidden="true" />
            <span>{isRefetching ? 'Refreshing…' : 'Refresh'}</span>
          </button>
        </div>
      </header>

      {/* Targets-style Underline Tab Bar (directly below header strip) */}
      <nav aria-label="Announcements workspace views" className="border-b border-[var(--border-default)] overflow-x-auto">
        <div role="tablist" className="flex items-center gap-6 min-w-max">
          {(
            [
              { key: 'overview', label: 'Overview', Icon: LayoutGrid, count: undefined },
              { key: 'compose', label: 'Compose', Icon: Edit3, count: undefined },
              { key: 'history', label: 'History', Icon: History, count: announcements.length },
            ] as const
          ).map((tab, idx, arr) => {
            const active = workspaceTab === tab.key;
            const TabIcon = tab.Icon;
            return (
              <button
                key={tab.key}
                id={`workspace-tab-${tab.key}`}
                type="button"
                role="tab"
                aria-selected={active}
                aria-controls={`workspace-panel-${tab.key}`}
                tabIndex={active ? 0 : -1}
                onClick={() => setWorkspaceTab(tab.key)}
                onKeyDown={(e) => {
                  if (e.key === 'ArrowRight') {
                    e.preventDefault();
                    setWorkspaceTab(arr[(idx + 1) % arr.length].key);
                  } else if (e.key === 'ArrowLeft') {
                    e.preventDefault();
                    setWorkspaceTab(arr[(idx - 1 + arr.length) % arr.length].key);
                  }
                }}
                className={`inline-flex items-center gap-2 py-3 text-[14px] font-medium border-b-2 transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--accent-primary)] ${
                  active
                    ? 'border-[var(--accent-primary)] text-[var(--accent-text)] font-semibold'
                    : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <TabIcon size={14} aria-hidden="true" />
                <span>{tab.label}</span>
                {typeof tab.count === 'number' && (
                  <span
                    className="text-[11px] tabular-nums text-[var(--text-muted)]"
                    style={{ fontFamily: 'var(--font-mono)' }}
                  >
                    {tab.count}
                  </span>
                )}
                {tab.key === 'history' && issueBroadcastsCount > 0 && (
                  <span
                    className="px-1.5 py-0.5 rounded-full text-[11px] font-semibold tabular-nums leading-none"
                    style={{
                      fontFamily: 'var(--font-mono)',
                      backgroundColor: 'var(--sev-critical-bg)',
                      color: 'var(--sev-critical-text)',
                    }}
                    title={`${issueBroadcastsCount} broadcast(s) failed or partially sent`}
                  >
                    {issueBroadcastsCount}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </nav>

      {workspaceTab === 'overview' && (() => {
        const recent = announcements.slice(0, 5);
        const isExt = targetType === 'EXTERNAL_EMAILS';
        const audienceCount =
          targetType === 'ALL_USERS'
            ? activeUsersCount
            : isExt
            ? typeof externalSummary?.valid_external_count === 'number'
              ? externalSummary.valid_external_count
              : externalEmails.length
            : selectedUserIds.length;
        const setupSteps = [
          {
            label: 'Audience & channels',
            sub: `${audienceCount.toLocaleString()} recipients · ${
              [isExt ? true : sendEmail ? 'Email' : null, !isExt && sendInApp ? 'In-App' : null]
                .filter(Boolean)
                .join(' + ') || 'None'
            }`,
            done: audienceCount > 0 && (isExt ? true : sendEmail || sendInApp),
            cta: 'Edit',
          },
          {
            label: 'Design template or Markdown',
            sub: templateId
              ? `${templateTheme === 'dark' ? 'Dark Hero' : 'Light Theme'} HTML template`
              : body.trim()
              ? 'Custom Markdown drafted'
              : 'Choose a template or write Markdown',
            done: Boolean(templateId) || body.trim().length >= 2,
            cta: 'Choose',
          },
          {
            label: 'Subject line',
            sub: title.trim() ? title.trim() : 'Add a clear announcement headline',
            done: title.trim().length >= 2,
            cta: 'Write',
          },
          {
            label: 'Review & send broadcast',
            sub: 'Preview on desktop & mobile before dispatching',
            done: false,
            cta: 'Open composer',
          },
        ];
        const doneCount = setupSteps.filter((s) => s.done).length;
        const ringPct = Math.round((doneCount / setupSteps.length) * 100);
        const ringR = 14;
        const ringC = 2 * Math.PI * ringR;
        const ringOffset = ringC - (ringPct / 100) * ringC;

        return (
          <div
            id="workspace-panel-overview"
            role="tabpanel"
            aria-labelledby="workspace-tab-overview"
            className="space-y-4"
          >
            {/* Key Numbers Card (Targets Overview style: quiet inner tiles) */}
            <section
              aria-label="Key numbers"
              className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-5"
              style={{ boxShadow: 'var(--shadow-xs)' }}
            >
              <h2 className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--text-secondary)] mb-3">
                Key Numbers
              </h2>
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] px-4 py-4">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--text-muted)]">
                    Total Broadcasts
                  </p>
                  <p
                    className="text-[26px] font-bold tracking-[-0.025em] leading-tight text-[var(--text-primary)] mt-1.5 tabular-nums"
                    style={{ fontFamily: 'var(--font-mono)' }}
                  >
                    {formatCompactMetric(announcements.length)}
                  </p>
                  <p className="text-[13px] text-[var(--text-secondary)] mt-1 tabular-nums">
                    {sparklines.recentBroadcastCount > 0
                      ? `${sparklines.recentBroadcastCount} in last ${sparklines.windowDays}d`
                      : 'All time'}
                  </p>
                </div>

                <div className="rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] px-4 py-4">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--text-muted)]">
                    Delivered Emails
                  </p>
                  <p
                    className="text-[26px] font-bold tracking-[-0.025em] leading-tight text-[var(--text-primary)] mt-1.5 tabular-nums"
                    style={{ fontFamily: 'var(--font-mono)' }}
                  >
                    {formatCompactMetric(totalEmailsSent)}
                  </p>
                  <p className="text-[13px] text-[var(--text-secondary)] mt-1">
                    Sent via Resend
                  </p>
                </div>

                <div className="rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] px-4 py-4">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--text-muted)]">
                    In-App Notifications
                  </p>
                  <p
                    className="text-[26px] font-bold tracking-[-0.025em] leading-tight text-[var(--text-primary)] mt-1.5 tabular-nums"
                    style={{ fontFamily: 'var(--font-mono)' }}
                  >
                    {formatCompactMetric(totalInAppSent)}
                  </p>
                  <p className="text-[13px] text-[var(--text-secondary)] mt-1">
                    Bell notifications
                  </p>
                </div>

                <div
                  className="rounded-xl bg-[var(--bg-elevated)] border px-4 py-4"
                  style={{ borderColor: 'var(--accent-border)' }}
                >
                  <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--text-muted)]">
                    Active Users
                  </p>
                  <p
                    className="text-[26px] font-bold tracking-[-0.025em] leading-tight mt-1.5 tabular-nums"
                    style={{
                      fontFamily: 'var(--font-mono)',
                      color: 'var(--accent-text)',
                    }}
                  >
                    {formatCompactMetric(activeUsersCount)}
                  </p>
                  <p className="text-[13px] text-[var(--text-secondary)] mt-1">
                    Reachable accounts
                  </p>
                </div>
              </div>
            </section>

            {/* Operational 2-Column Row: Recent Broadcasts + Broadcast Setup */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
              {/* Left: Recent Broadcasts (matches Recent scans) */}
              <section
                aria-label="Recent broadcasts"
                className="lg:col-span-7 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-5 flex flex-col"
                style={{ boxShadow: 'var(--shadow-xs)' }}
              >
                <div className="flex items-center justify-between gap-3 mb-3">
                  <div>
                    <h2 className="text-[15px] font-semibold tracking-[-0.015em] text-[var(--text-primary)]">
                      Recent broadcasts
                    </h2>
                    <p className="text-[13px] text-[var(--text-muted)] mt-0.5">
                      Latest five dispatches
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setWorkspaceTab('history')}
                    className="inline-flex items-center gap-1 h-8 px-3 rounded-lg text-[12px] font-semibold border border-[var(--border-default)] bg-[var(--bg-card)] hover:bg-[var(--bg-hover)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
                  >
                    <span>View all {announcements.length}</span>
                    <ChevronRight size={12} aria-hidden="true" />
                  </button>
                </div>

                {isAnnouncementsLoading ? (
                  <p className="text-xs text-[var(--text-muted)] py-8 text-center">
                    Loading recent broadcasts…
                  </p>
                ) : isAnnouncementsError ? (
                  <div className="py-8 text-center space-y-2">
                    <p className="text-xs font-medium" style={{ color: 'var(--sev-critical-text)' }}>
                      Failed to load recent broadcasts.
                    </p>
                    <button
                      type="button"
                      onClick={() => refetchAnnouncements()}
                      className="inline-flex items-center gap-1.5 h-7 px-3 rounded-lg text-xs font-semibold border border-[var(--border-default)] bg-[var(--bg-card)] hover:bg-[var(--bg-hover)] text-[var(--text-primary)] cursor-pointer"
                    >
                      <RefreshCw size={12} aria-hidden="true" />
                      Retry
                    </button>
                  </div>
                ) : recent.length === 0 ? (
                  <p className="text-xs text-[var(--text-muted)] py-8 text-center">
                    No announcements sent yet. Create your first broadcast in Compose.
                  </p>
                ) : (
                  <ul className="divide-y divide-[var(--border-subtle)] flex-1">
                    {recent.map((item) => {
                      const st = getBroadcastStatusStyle(item.status);
                      const raw = item.sent_at || item.created_at;
                      const d = raw ? new Date(raw) : null;
                      const dateLabel =
                        d && !isNaN(d.getTime())
                          ? d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
                          : '—';
                      return (
                        <li key={item.id}>
                          <button
                            type="button"
                            onClick={() => setSelectedAnnouncement(item)}
                            className="w-full flex items-center justify-between gap-4 py-3 px-2 -mx-2 rounded-lg hover:bg-[var(--bg-hover)] text-left transition-colors cursor-pointer"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <span
                                className="inline-flex items-center gap-1.5 text-xs font-semibold shrink-0 min-w-[66px]"
                                style={{ color: st.textVar }}
                              >
                                {st.label === 'SENT' ? (
                                  <CheckCircle2 size={14} aria-hidden="true" />
                                ) : st.label === 'FAILED' ? (
                                  <AlertCircle size={14} aria-hidden="true" />
                                ) : (
                                  <Clock size={14} aria-hidden="true" />
                                )}
                                <span className="truncate">{st.label === 'PARTIALLY_SENT' ? 'Partial' : st.label.charAt(0) + st.label.slice(1).toLowerCase()}</span>
                              </span>
                              <span className="text-[13.5px] font-medium text-[var(--text-primary)] truncate">
                                {item.title}
                              </span>
                            </div>
                            <div className="flex items-center gap-4 shrink-0 text-[12px] text-[var(--text-muted)] tabular-nums" style={{ fontFamily: 'var(--font-mono)' }}>
                              <span className="hidden sm:inline">{dateLabel}</span>
                              <span className="font-semibold text-[var(--text-secondary)]">
                                {(item.recipients_count ?? 0).toLocaleString()} sent
                              </span>
                            </div>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </section>

              {/* Right: Broadcast Setup Card (matches Security setup 3/5) */}
              <section
                aria-label="Broadcast setup"
                className="lg:col-span-5 relative overflow-hidden rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-5 flex flex-col"
                style={{ boxShadow: 'var(--shadow-xs)' }}
              >
                <div
                  aria-hidden="true"
                  className="absolute top-0 left-0 right-0 h-[3px]"
                  style={{ backgroundColor: 'var(--accent-primary)' }}
                />
                <div className="flex items-center justify-between gap-3 mb-3">
                  <div>
                    <h2 className="text-[15px] font-semibold tracking-[-0.015em] text-[var(--text-primary)]">
                      Draft setup
                    </h2>
                    <p className="text-[13px] text-[var(--text-muted)] mt-0.5 tabular-nums">
                      {doneCount} of {setupSteps.length} steps ready
                    </p>
                  </div>
                  <div className="relative w-9 h-9 shrink-0 flex items-center justify-center">
                    <svg className="w-9 h-9 -rotate-90" viewBox="0 0 36 36" aria-hidden="true">
                      <circle
                        cx="18"
                        cy="18"
                        r={ringR}
                        fill="none"
                        stroke="var(--border-default)"
                        strokeWidth="2.5"
                      />
                      <circle
                        cx="18"
                        cy="18"
                        r={ringR}
                        fill="none"
                        stroke="var(--accent-primary)"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                        strokeDasharray={ringC}
                        strokeDashoffset={ringOffset}
                      />
                    </svg>
                    <span
                      className="absolute text-[11px] font-semibold text-[var(--text-primary)] tabular-nums"
                      style={{ fontFamily: 'var(--font-mono)' }}
                    >
                      {doneCount}/{setupSteps.length}
                    </span>
                  </div>
                </div>

                <ul className="divide-y divide-[var(--border-subtle)] flex-1">
                  {setupSteps.map((step, i) => (
                    <li key={step.label} className="flex items-center justify-between gap-3 py-3">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className="w-5 h-5 rounded-full text-[11px] font-semibold flex items-center justify-center shrink-0 border"
                          style={
                            step.done
                              ? {
                                  backgroundColor: 'var(--ann-status-sent-bg)',
                                  borderColor: 'var(--ann-status-sent-border)',
                                  color: 'var(--ann-status-sent-text)',
                                }
                              : {
                                  backgroundColor: 'var(--bg-elevated)',
                                  borderColor: 'var(--border-default)',
                                  color: 'var(--text-muted)',
                                  fontFamily: 'var(--font-mono)',
                                }
                          }
                          aria-hidden="true"
                        >
                          {step.done ? '✓' : i + 1}
                        </span>
                        <div className="min-w-0">
                          <p className="text-[13.5px] font-semibold text-[var(--text-primary)] truncate">
                            {step.label}
                          </p>
                          <p className="text-[12.5px] text-[var(--text-secondary)] truncate mt-0.5">
                            {step.sub}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setWorkspaceTab('compose')}
                        className="shrink-0 h-8 px-3 rounded-lg text-[12px] font-semibold border transition-colors cursor-pointer hover:bg-[var(--bg-hover)]"
                        style={
                          step.done
                            ? {
                                backgroundColor: 'var(--bg-card)',
                                borderColor: 'var(--border-default)',
                                color: 'var(--text-secondary)',
                              }
                            : {
                                backgroundColor: 'var(--accent-subtle)',
                                borderColor: 'var(--accent-border)',
                                color: 'var(--accent-text)',
                              }
                        }
                      >
                        {step.cta}
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            </div>
          </div>
        );
      })()}

      {workspaceTab === 'compose' ? (
        /* Main Authoring Workspace: Balanced 6/6 stretched split (zero dead pocket under preview) */
        <div
          id="workspace-panel-compose"
          role="tabpanel"
          aria-labelledby="workspace-tab-compose"
          className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch"
        >
        {/* Left Column: Composer */}
        <div className="lg:col-span-6">
          <AnnouncementComposer
            title={title}
            setTitle={setTitle}
            body={body}
            setBody={setBody}
            severity={severity}
            setSeverity={setSeverity}
            targetType={targetType}
            setTargetType={setTargetType}
            selectedUserIds={selectedUserIds}
            setSelectedUserIds={setSelectedUserIds}
            externalEmails={externalEmails}
            setExternalEmails={setExternalEmails}
            sendEmail={sendEmail}
            setSendEmail={setSendEmail}
            sendInApp={sendInApp}
            setSendInApp={setSendInApp}
            ctaLabel={ctaLabel}
            setCtaLabel={setCtaLabel}
            ctaUrl={ctaUrl}
            setCtaUrl={setCtaUrl}
            promoTemplates={promoTemplates}
            templateId={templateId}
            setTemplateId={setTemplateId}
            templateTheme={templateTheme}
            setTemplateTheme={setTemplateTheme}
            onOpenConfirm={() => setConfirmOpen(true)}
            onSendTest={handleSendTest}
            isSendingTest={sendTestMutation.isPending}
            externalSummary={targetType === 'EXTERNAL_EMAILS' ? externalSummary ?? null : null}
            activeUsersCount={activeUsersCount}
          />
        </div>

        {/* Right Column: Dedicated Live Preview */}
        <div className="lg:col-span-6 flex flex-col">
          <AnnouncementLivePreview
            title={title}
            body={body}
            severity={severity}
            ctaLabel={ctaLabel}
            ctaUrl={ctaUrl}
            sendEmail={sendEmail}
            sendInApp={sendInApp}
            previewHtml={previewHtml}
            audienceLabel={
              targetType === 'ALL_USERS'
                ? `All active users (${activeUsersCount.toLocaleString()})`
                : targetType === 'EXTERNAL_EMAILS'
                ? `External recipients (${(typeof externalSummary?.valid_external_count === 'number'
                    ? externalSummary.valid_external_count
                    : externalEmails.length
                  ).toLocaleString()})`
                : `${selectedUserIds.length.toLocaleString()} selected user${selectedUserIds.length === 1 ? '' : 's'}`
            }
          />
        </div>
      </div>
      ) : workspaceTab === 'history' ? (
        /* Broadcast History Table */
        <div
          id="workspace-panel-history"
          role="tabpanel"
          aria-labelledby="workspace-tab-history"
        >
          <AnnouncementHistoryTable
            announcements={announcements}
            isLoading={isAnnouncementsLoading}
            isError={isAnnouncementsError}
            onRetry={() => refetchAnnouncements()}
            onSelectAnnouncement={(a) => setSelectedAnnouncement(a)}
            onCloneAnnouncement={handleCloneAnnouncement}
            onDeleteAnnouncement={handleDeleteClick}
          />
        </div>
      ) : null}

      {/* Broadcast Confirmation Modal */}
      <AnnouncementConfirmModal
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={handleBroadcast}
        isPending={createMutation.isPending}
        title={title}
        severity={severity}
        targetType={targetType}
        selectedCount={selectedUserIds.length}
        externalEmailsCount={
          targetType === 'EXTERNAL_EMAILS' && typeof externalSummary?.valid_external_count === 'number'
            ? externalSummary.valid_external_count
            : externalEmails.length
        }
        suppressedExternalCount={
          targetType === 'EXTERNAL_EMAILS' ? externalSummary?.suppressed_external_count ?? 0 : 0
        }
        activeUsersCount={activeUsersCount}
        sendEmail={targetType === 'EXTERNAL_EMAILS' ? true : sendEmail}
        sendInApp={targetType === 'EXTERNAL_EMAILS' ? false : sendInApp}
      />

      {/* Delete Announcement Confirmation Modal */}
      <AnnouncementDeleteModal
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={handleDelete}
        isPending={deleteMutation.isPending}
        title={announcementToDelete?.title || ''}
      />

      {/* Centered Modal: Announcement Telemetry & Advisory Dialog */}
      <AnnouncementDetailModal
        announcement={selectedAnnouncement}
        onClose={() => setSelectedAnnouncement(null)}
        onCloneAnnouncement={(a) => {
          handleCloneAnnouncement(a);
          setSelectedAnnouncement(null);
        }}
        onDeleteAnnouncement={(id, title) => {
          setSelectedAnnouncement(null);
          handleDeleteClick(id, title);
        }}
      />
    </div>
  );
}

const ANN_PAGE_CSS = `
.ann-lift {
  transition: transform 180ms cubic-bezier(0.22, 1, 0.36, 1), box-shadow 180ms ease;
}
.ann-seg-pill {
  position: absolute;
  top: 3px;
  bottom: 3px;
  left: 3px;
  width: calc((100% - 6px) / var(--n));
  border-radius: 0.45rem;
  background: var(--bg-card);
  box-shadow: 0 1px 2px rgba(15, 23, 42, 0.08), 0 1px 1px rgba(15, 23, 42, 0.04);
  transform: translateX(calc(var(--idx) * 100%));
  transition: transform 200ms cubic-bezier(0.22, 1, 0.36, 1);
  pointer-events: none;
}
@media (prefers-reduced-motion: no-preference) {
  .ann-lift:hover {
    transform: translateY(-2px);
    box-shadow: var(--shadow-md);
  }
}
@media (prefers-reduced-motion: reduce) {
  .ann-seg-pill, .ann-lift {
    transition: none;
  }
}
`;
