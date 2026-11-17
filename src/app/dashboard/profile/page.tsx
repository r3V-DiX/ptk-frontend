'use client';
// src/app/dashboard/profile/page.tsx
// Authoritative Pentoolkit V2 User Profile & Account Settings Coordinator

import React, { useState, useEffect, useCallback, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/auth-context';
import { ptkClient } from '@/lib/api/client';
import { Loader2, User, Bell } from 'lucide-react';
import { API } from '@/config/api.config';
import { ProfileHeader } from './profile-header';
import { ProfileEditForm } from './profile-edit-form';
import { ProfileAuthMethods } from './profile-auth-methods';
import { ProfilePrivacyRights, type ConsentStatus, type PrivacyRequest } from './profile-privacy-rights';
import { ProfileSessionManagement } from './profile-session-management';
import { NotificationPreferencesPanel } from '@/features/settings/components/NotificationPreferencesPanel';
import { logger } from '@/lib/utils/logger';
import { cn } from '@/lib/cn';

function ProfilePageInner() {
  const { user, refreshUser } = useAuth();
  const searchParams = useSearchParams();
  const router = useRouter();

  const tabParam = searchParams.get('tab');
  const [activeTab, setActiveTab] = useState<'identity' | 'notifications'>(
    tabParam === 'notifications' ? 'notifications' : 'identity'
  );

  useEffect(() => {
    if (tabParam === 'notifications') {
      setActiveTab('notifications');
    } else if (tabParam === 'identity') {
      setActiveTab('identity');
    }
  }, [tabParam]);

  const handleTabChange = (newTab: 'identity' | 'notifications') => {
    setActiveTab(newTab);
    const params = new URLSearchParams(searchParams.toString());
    params.set('tab', newTab);
    router.replace(`/dashboard/profile?${params.toString()}`, { scroll: false });
  };

  const [consentStatus, setConsentStatus] = useState<ConsentStatus | null>(null);
  const [privacyReqs, setPrivacyReqs] = useState<PrivacyRequest[]>([]);
  const [privacyLoading, setPrivacyLoading] = useState(true);

  const loadPrivacy = useCallback(async () => {
    setPrivacyLoading(true);
    try {
      const [statusRes, reqsRes] = await Promise.all([
        ptkClient.get(API.PRIVACY_V2.CONSENT.STATUS),
        ptkClient.get(API.PRIVACY_V2.REQUESTS.LIST),
      ]);
      setConsentStatus(statusRes.data);
      const rawReqs = reqsRes.data;
      if (Array.isArray(rawReqs)) {
        setPrivacyReqs(rawReqs);
      } else if (
        rawReqs &&
        typeof rawReqs === 'object' &&
        Array.isArray((rawReqs as { requests?: PrivacyRequest[] }).requests)
      ) {
        setPrivacyReqs((rawReqs as { requests: PrivacyRequest[] }).requests);
      } else {
        setPrivacyReqs([]);
      }
    } catch (err) {
      // Privacy section fails gracefully without blocking profile management
      logger.warn('[ProfilePage] Failed to fetch privacy settings and requests', { err });
    } finally {
      setPrivacyLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPrivacy();
  }, [loadPrivacy]);

  if (!user) {
    return (
      <div className="flex flex-col items-center justify-center p-32 gap-3 text-center">
        <Loader2 size={32} className="animate-spin text-indigo-500" />
        <span className="text-xs sm:text-sm text-[var(--text-muted)] font-medium">
          Loading user profile…
        </span>
      </div>
    );
  }

  const reqList = Array.isArray(privacyReqs) ? privacyReqs : [];
  const deletePending = reqList.some(
    (r) => r.request_type === 'delete' && ['pending', 'processing'].includes(r.status)
  );

  return (
    <div className="w-full max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 space-y-6 pb-24 animate-fadeUp">
      {/* 1. Profile Hero Header */}
      <ProfileHeader user={user} />

      {/* 2. Top Navigation Pill Bar */}
      <div className="flex items-center gap-2 p-1.5 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] shadow-xs overflow-x-auto no-scrollbar">
        <button
          type="button"
          onClick={() => handleTabChange('identity')}
          className={cn(
            'flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer whitespace-nowrap',
            activeTab === 'identity'
              ? 'bg-[var(--accent-primary)] text-[var(--text-inverse)] shadow-md shadow-[var(--accent-primary)]/20'
              : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)]'
          )}
        >
          <User size={15} />
          <span>Profile &amp; Identity</span>
        </button>

        <button
          type="button"
          onClick={() => handleTabChange('notifications')}
          className={cn(
            'flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer whitespace-nowrap',
            activeTab === 'notifications'
              ? 'bg-[var(--accent-primary)] text-[var(--text-inverse)] shadow-md shadow-[var(--accent-primary)]/20'
              : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)]'
          )}
        >
          <Bell size={15} />
          <span>Notification Preferences</span>
          <span
            className={cn(
              'px-1.5 py-0.2 rounded text-[10px] font-mono font-bold',
              activeTab === 'notifications'
                ? 'bg-white/20 text-white'
                : 'bg-indigo-500/10 text-indigo-400 border border-indigo-500/20'
            )}
          >
            Alerts
          </span>
        </button>
      </div>

      {/* 3. Tab Content */}
      {activeTab === 'identity' ? (
        /* Responsive 2-Column Core Layout */
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
          {/* Left Column: Personal Identity & Authentication */}
          <div className="space-y-6">
            <ProfileEditForm user={user} onUserUpdated={refreshUser} />
            <ProfileAuthMethods user={user} />
          </div>

          {/* Right Column: DPDP Privacy Rights & Session Security */}
          <div className="space-y-6">
            <ProfilePrivacyRights
              consentStatus={consentStatus}
              privacyReqs={privacyReqs}
              privacyLoading={privacyLoading}
              onRefreshPrivacy={loadPrivacy}
            />
            <ProfileSessionManagement
              deletePending={deletePending}
              onDeletionRequested={loadPrivacy}
            />
          </div>
        </div>
      ) : (
        /* Notification Preferences Panel */
        <NotificationPreferencesPanel />
      )}
    </div>
  );
}

export default function ProfilePage() {
  return (
    <Suspense
      fallback={
        <div className="flex flex-col items-center justify-center p-32 gap-3 text-center">
          <Loader2 size={32} className="animate-spin text-indigo-500" />
          <span className="text-xs sm:text-sm text-[var(--text-muted)] font-medium">
            Loading user profile…
          </span>
        </div>
      }
    >
      <ProfilePageInner />
    </Suspense>
  );
}
