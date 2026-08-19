'use client';

import { useState, useEffect, useCallback } from 'react';
import { orgService, type Org, type OrgStats, type OrgActivityEvent } from '../services/org.service';
import { ActivityTimeline, type ActivityFilterId } from './OrgOverviewActivity';
import { OrgSecurityPosture } from './OrgSecurityPosture';
import { OrgSecurityMetrics } from './OrgSecurityMetrics';
import { OrgQuickActions } from './OrgQuickActions';
import { useOrganizationPolicy } from '@/features/entitlements/hooks/use-organization-policy';

export function OrgOverviewTab({
  org,
  onTabChange,
}: {
  org:          Org;
  onTabChange?: (tab: string) => void;
}) {
  const [stats,      setStats]      = useState<OrgStats | null>(null);
  const [activity,   setActivity]   = useState<OrgActivityEvent[] | null>(null);
  const [loading,    setLoading]    = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filter,     setFilter]     = useState<ActivityFilterId>('all');

  const { data: policy } = useOrganizationPolicy(org.id);

  useEffect(() => {
    if (!org.id) return;
    let dead = false;
    setLoading(true);
    Promise.all([
      orgService.getStats(org.id),
      orgService.getActivity(org.id, 25),
    ])
      .then(([s, a]) => {
        if (!dead) {
          setStats(s);
          setActivity(a);
        }
      })
      .catch(() => {
        if (!dead) {
          setStats(null);
          setActivity([]);
        }
      })
      .finally(() => {
        if (!dead) setLoading(false);
      });
    return () => {
      dead = true;
    };
  }, [org.id]);

  const doRefresh = useCallback(() => {
    if (!org.id) return;
    setRefreshing(true);
    orgService.getActivity(org.id, 25)
      .then(setActivity)
      .finally(() => setRefreshing(false));
  }, [org.id]);

  return (
    <div className="space-y-6">
      {/* 1. Primary Security Posture & Live Telemetry Surface */}
      <OrgSecurityPosture
        stats={stats}
        policy={policy}
        loading={loading}
      />

      {/* 2. Hierarchical Security & Asset Metrics */}
      <OrgSecurityMetrics stats={stats} loading={loading} />

      {/* 3. Lower Operations Grid: Activity Stream & Contextual Quick Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column (8 cols): Security Activity Audit Stream */}
        <div className="lg:col-span-8">
          <ActivityTimeline
            events={activity}
            orgId={org.id}
            orgName={org.name}
            loading={loading}
            filter={filter}
            setFilter={setFilter}
            onRefresh={doRefresh}
            refreshing={refreshing}
          />
        </div>

        {/* Right Column (4 cols): Contextual Actions & Restrained Quota Indicator */}
        <div className="lg:col-span-4">
          <OrgQuickActions
            org={org}
            stats={stats}
            policy={policy}
            onTabChange={onTabChange}
          />
        </div>
      </div>
    </div>
  );
}

export default OrgOverviewTab;
