'use client';
// src/features/scans/components/ScanPriorityGroup.tsx

import React from 'react';
import { AlertTriangle, Calendar, Eye } from 'lucide-react';
import type { Finding } from '@/features/findings/services/findings.service';
import ScanFindingCard from './ScanFindingCard';

export type PriorityGroupId = 'fixnow' | 'plan' | 'monitor';

interface GroupConfig {
    title: string;
    subtitle: string;
    icon: React.ReactNode;
    iconBg: string;
    iconColor: string;
}

const GROUP_CONFIGS: Record<PriorityGroupId, GroupConfig> = {
    fixnow: {
        title: 'Fix now',
        subtitle: 'Critical & High severity — recommended within 7 days',
        icon: <AlertTriangle size={16} strokeWidth={2.2} />,
        iconBg: 'var(--sev-high-bg, rgba(234, 88, 12, 0.12))',
        iconColor: 'var(--sev-high, #ea580c)',
    },
    plan: {
        title: 'Plan and schedule',
        subtitle: 'Medium severity — recommended within 30 days',
        icon: <Calendar size={16} strokeWidth={2.2} />,
        iconBg: 'var(--sev-medium-bg, rgba(217, 119, 6, 0.12))',
        iconColor: 'var(--sev-medium, #d97706)',
    },
    monitor: {
        title: 'Monitor',
        subtitle: 'Low severity and informational — verify and keep an eye on',
        icon: <Eye size={16} strokeWidth={2.2} />,
        iconBg: 'var(--sev-info-bg, rgba(107, 114, 128, 0.12))',
        iconColor: 'var(--sev-info, #6b7280)',
    },
};

interface Props {
    groupId: PriorityGroupId;
    findings: Finding[];
    onSelectFinding: (finding: Finding) => void;
}

export default function ScanPriorityGroup({ groupId, findings, onSelectFinding }: Props) {
    if (findings.length === 0) return null;

    const config = GROUP_CONFIGS[groupId];

    return (
        <div className="flex flex-col gap-3">
            {/* Group Header */}
            <div className="flex items-center gap-3 py-2 px-1">
                <div
                    className="size-8 rounded-lg flex items-center justify-center shrink-0 border border-current/20 shadow-2xs"
                    style={{ backgroundColor: config.iconBg, color: config.iconColor }}
                >
                    {config.icon}
                </div>
                <div className="flex flex-col">
                    <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-[var(--text-primary)]">
                            {config.title}
                        </span>
                        <span className="font-mono text-xs font-semibold text-[var(--text-muted)]">
                            {findings.length} {findings.length === 1 ? 'issue' : 'issues'}
                        </span>
                    </div>
                    <span className="text-xs text-[var(--text-muted)]">
                        {config.subtitle}
                    </span>
                </div>
            </div>

            {/* List of Finding Cards */}
            <div className="flex flex-col gap-2.5">
                {findings.map((f) => (
                    <ScanFindingCard
                        key={f.id}
                        finding={f}
                        onSelectFinding={onSelectFinding}
                    />
                ))}
            </div>
        </div>
    );
}
