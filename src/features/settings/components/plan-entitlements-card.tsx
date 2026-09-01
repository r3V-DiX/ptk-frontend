'use client';
// src/features/settings/components/plan-entitlements-card.tsx
// Authoritative Pentoolkit V2 Feature Entitlements Card

import React from 'react';
import { Shield } from '@phosphor-icons/react';
import { Card } from './SettingsUiPrimitives';

interface PlanEntitlementsCardProps {
  isPlatformAdmin: boolean;
  entitlements: Record<string, boolean>;
  planTier: string;
}

export function PlanEntitlementsCard({
  isPlatformAdmin,
  entitlements,
  planTier,
}: PlanEntitlementsCardProps) {
  const features = [
    { name: 'Core Scanning Tools (Port Scanner, Vulnerability Scanner, SSL/TLS, Web Scanner)', enabled: true },
    { name: 'Live HTML Reports', enabled: true },
    {
      name: 'PDF Report Export',
      enabled: Boolean(
        isPlatformAdmin ||
          entitlements['reports.export_pdf'] ||
          entitlements['export_reports'] ||
          planTier !== 'FREE'
      ),
    },
    { name: 'CSV Data Export', enabled: true },
    {
      name: 'AI Findings Remediation',
      enabled: Boolean(isPlatformAdmin || entitlements['ai_features'] || planTier !== 'FREE'),
    },
    {
      name: 'Scheduled Automated Scans',
      enabled: Boolean(isPlatformAdmin || entitlements['scheduled_scans'] || planTier !== 'FREE'),
    },
    {
      name: 'Bulk Multi-Target Scans',
      enabled: Boolean(isPlatformAdmin || entitlements['bulk_scans'] || planTier === 'ENTERPRISE'),
    },
  ];

  return (
    <Card icon={<Shield size={16} />} title="Feature Entitlements" subtitle="Capabilities activated for your account">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {features.map((feat) => (
          <div
            key={feat.name}
            className="flex items-center gap-2.5 p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)] shadow-2xs"
          >
            <span
              className={`text-xs font-bold ${
                feat.enabled ? 'text-[var(--status-success)]' : 'text-[var(--text-muted)]'
              }`}
            >
              {feat.enabled ? '✓' : '✕'}
            </span>
            <span
              className={`text-xs sm:text-sm font-medium ${
                feat.enabled ? 'text-[var(--text-primary)]' : 'text-[var(--text-muted)]'
              }`}
            >
              {feat.name}
            </span>
          </div>
        ))}
      </div>
    </Card>
  );
}
