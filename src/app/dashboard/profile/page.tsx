'use client';
// src/app/dashboard/profile/page.tsx
// Authoritative Pentoolkit V2 User Profile & Account Settings Coordinator

import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '@/contexts/auth-context';
import { ptkClient } from '@/lib/api/client';
import { API } from '@/config/api.config';
import { Skeleton, SkeletonContainer } from '@/lib/ui/Skeleton';
import { ProfileHeader } from './profile-header';
import { ProfileEditForm } from './profile-edit-form';
import { ProfileAuthMethods } from './profile-auth-methods';
import { ProfilePrivacyRights, type ConsentStatus, type PrivacyRequest } from './profile-privacy-rights';
import { ProfileSessionManagement } from './profile-session-management';
import { logger } from '@/lib/utils/logger';

export default function ProfilePage() {
  const { user, refreshUser } = useAuth();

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
      <SkeletonContainer label="Loading user profile" className="w-full max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 space-y-6 pb-24">
        <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-6 flex items-center gap-4">
          <Skeleton width={56} height={56} radius={999} />
          <div className="space-y-2">
            <Skeleton width={180} height={20} />
            <Skeleton width={220} height={12} />
          </div>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {[0, 1].map((col) => (
            <div key={col} className="space-y-6">
              <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-6 space-y-4">
                <Skeleton width={150} height={16} />
                <Skeleton width="100%" height={40} radius={8} />
                <Skeleton width="100%" height={40} radius={8} />
              </div>
              <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-6 space-y-3">
                <Skeleton width={170} height={16} />
                <Skeleton width="100%" height={64} radius={8} />
              </div>
            </div>
          ))}
        </div>
      </SkeletonContainer>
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

      {/* 2. Responsive 2-Column Core Layout */}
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
    </div>
  );
}
