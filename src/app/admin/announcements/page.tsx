'use client';

import React, { useState, useMemo, useEffect } from 'react';
import {
  Megaphone,
  Mail,
  Bell,
  Users,
  RefreshCw,
  Sparkles,
} from 'lucide-react';
import {
  usePlatformAnnouncements,
  useCreatePlatformAnnouncement,
  useDeletePlatformAnnouncement,
  usePlatformOverview,
  usePlatformUsers,
  useAnnouncementPreview,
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

export default function AdminAnnouncementsPage() {
  const { success, error: showError, info: showInfo } = useToast();

  // Form State
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [severity, setSeverity] = useState<AnnouncementSeverity>('info');
  const [targetType, setTargetType] = useState<AnnouncementTargetType>('ALL_USERS');
  const [selectedUserIds, setSelectedUserIds] = useState<string[]>([]);
  const [sendEmail, setSendEmail] = useState(true);
  const [sendInApp, setSendInApp] = useState(true);
  const [ctaLabel, setCtaLabel] = useState('');
  const [ctaUrl, setCtaUrl] = useState('');

  // Modals & Drawers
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
    refetch: refetchAnnouncements,
    isRefetching,
  } = usePlatformAnnouncements({ limit: 50 });

  const { data: overviewData } = usePlatformOverview();
  const { data: usersData } = usePlatformUsers({ limit: 1, status: 'ACTIVE' });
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

  // Mutations
  const createMutation = useCreatePlatformAnnouncement();
  const deleteMutation = useDeletePlatformAnnouncement();
  const previewMutation = useAnnouncementPreview();
  const [previewHtml, setPreviewHtml] = useState<string>('');

  // Authoritative live preview generator (debounced 350ms)
  useEffect(() => {
    const timer = setTimeout(() => {
      previewMutation.mutate(
        {
          title: title.trim() || 'Announcement Subject Title',
          body: body.trim() || 'Type your announcement content in the composer to see the live formatted preview...',
          severity,
          cta_label: ctaLabel.trim() || undefined,
          cta_url: ctaUrl.trim() || undefined,
        },
        {
          onSuccess: (data) => {
            if (data?.html) {
              setPreviewHtml(data.html);
            }
          },
        }
      );
    }, 350);

    return () => clearTimeout(timer);
  }, [title, body, severity, ctaLabel, ctaUrl]);

  const handleBroadcast = async () => {
    try {
      await createMutation.mutateAsync({
        title: title.trim(),
        body: body.trim(),
        severity,
        target_type: targetType,
        target_user_ids: targetType === 'SPECIFIC_USERS' ? selectedUserIds : undefined,
        send_email: sendEmail,
        send_in_app: sendInApp,
        cta_label: ctaLabel.trim() || undefined,
        cta_url: ctaUrl.trim() || undefined,
      });

      success(`Announcement "${title}" successfully queued for broadcast!`);
      setConfirmOpen(false);

      // Reset Form
      setTitle('');
      setBody('');
      setCtaLabel('');
      setCtaUrl('');
      setSelectedUserIds([]);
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
    showInfo(`Announcement "${a.title}" cloned into composer.`);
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
    <div className="space-y-6 pb-12">
      {/* Top Header matching mockup */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-xl font-bold text-[var(--text-primary)]">
              Platform Announcements & Broadcast Control
            </h1>
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-purple-500/10 text-purple-600 dark:text-purple-400 border border-purple-500/20">
              CENTRAL AUTHORITY
            </span>
          </div>
          <p className="text-xs text-[var(--text-secondary)] mt-1">
            Publish branded multi-channel administrative notifications and emails to platform users.
          </p>
        </div>

        <div className="flex items-center gap-3 self-start sm:self-auto">
          {/* Live WebSocket Stream Badge */}
          {isWsLive ? (
            <div
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-purple-500/25 bg-purple-500/10 text-purple-400 text-xs font-semibold shadow-2xs cursor-default"
              title={lastEventAt ? `Live WebSocket Connected (Last Event: ${lastEventAt.toLocaleTimeString()})` : 'Live WebSocket Connected'}
            >
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-purple-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-purple-500"></span>
              </span>
              <span>Live Broadcast</span>
            </div>
          ) : (
            <div
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] text-[var(--text-muted)] text-xs font-semibold shadow-2xs cursor-default"
              title="WebSocket disconnected, polling fallback active"
            >
              <span className="size-2 rounded-full bg-[var(--text-muted)]" />
              <span>Broadcast Offline</span>
            </div>
          )}

          <button
            type="button"
            onClick={() => refetchAnnouncements()}
            className="flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-xl bg-[var(--bg-card)] border border-[var(--border-default)] hover:border-[var(--border-strong)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-all cursor-pointer shadow-2xs"
          >
            <RefreshCw size={14} className={isRefetching ? 'animate-spin' : ''} />
            Refresh
          </button>
        </div>
      </div>

      {/* KPI Cards Row (4 clean cards matching mockup) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Total Broadcasts */}
        <div className="p-5 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] shadow-xs flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
              TOTAL BROADCASTS
            </span>
            <p className="text-3xl font-extrabold text-[var(--text-primary)] tracking-tight">
              {announcements.length}
            </p>
            <span className="text-[11px] text-[var(--text-muted)] block">All time</span>
          </div>
          <div className="w-12 h-12 rounded-xl bg-purple-500/10 border border-purple-500/20 flex items-center justify-center text-purple-600 dark:text-purple-400 shrink-0">
            <Megaphone size={20} />
          </div>
        </div>

        {/* Card 2: Delivered Emails */}
        <div className="p-5 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] shadow-xs flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
              DELIVERED EMAILS
            </span>
            <p className="text-3xl font-extrabold text-emerald-500 tracking-tight">
              {totalEmailsSent.toLocaleString()}
            </p>
            <span className="text-[11px] text-[var(--text-muted)] block">All time</span>
          </div>
          <div className="w-12 h-12 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-500 shrink-0">
            <Mail size={20} />
          </div>
        </div>

        {/* Card 3: In-App Notifications */}
        <div className="p-5 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] shadow-xs flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
              IN-APP NOTIFICATIONS
            </span>
            <p className="text-3xl font-extrabold text-blue-500 tracking-tight">
              {totalInAppSent.toLocaleString()}
            </p>
            <span className="text-[11px] text-[var(--text-muted)] block">All time</span>
          </div>
          <div className="w-12 h-12 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-500 shrink-0">
            <Bell size={20} />
          </div>
        </div>

        {/* Card 4: Active Audience */}
        <div className="p-5 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] shadow-xs flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
              ACTIVE AUDIENCE
            </span>
            <p className="text-3xl font-extrabold text-[var(--text-primary)] tracking-tight">
              {activeUsersCount.toLocaleString()}
            </p>
            <span className="text-[11px] text-[var(--text-muted)] block">Registered users</span>
          </div>
          <div className="w-12 h-12 rounded-xl bg-purple-500/10 border border-purple-500/20 flex items-center justify-center text-purple-600 dark:text-purple-400 shrink-0">
            <Users size={20} />
          </div>
        </div>
      </div>

      {/* Main Authoring Workspace: Composer (Left) + Live Preview (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Composer */}
        <div className="lg:col-span-7">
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
            sendEmail={sendEmail}
            setSendEmail={setSendEmail}
            sendInApp={sendInApp}
            setSendInApp={setSendInApp}
            ctaLabel={ctaLabel}
            setCtaLabel={setCtaLabel}
            ctaUrl={ctaUrl}
            setCtaUrl={setCtaUrl}
            onOpenConfirm={() => setConfirmOpen(true)}
            activeUsersCount={activeUsersCount}
          />
        </div>

        {/* Right Column: Live Preview */}
        <div className="lg:col-span-5 lg:sticky lg:top-6">
          <AnnouncementLivePreview
            title={title}
            body={body}
            severity={severity}
            ctaLabel={ctaLabel}
            ctaUrl={ctaUrl}
            sendEmail={sendEmail}
            sendInApp={sendInApp}
            previewHtml={previewHtml}
          />
        </div>
      </div>

      {/* Broadcast History Table */}
      <AnnouncementHistoryTable
        announcements={announcements}
        isLoading={isAnnouncementsLoading}
        onSelectAnnouncement={(a) => setSelectedAnnouncement(a)}
        onCloneAnnouncement={handleCloneAnnouncement}
        onDeleteAnnouncement={handleDeleteClick}
      />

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
        activeUsersCount={activeUsersCount}
        sendEmail={sendEmail}
        sendInApp={sendInApp}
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
