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
            {/* Clean Section Divider & Header */}
            <div className="flex items-center justify-between gap-3 pt-2 pb-1 px-1">
                <div className="flex items-center gap-2.5 min-w-0">
                    <div
                        className="size-7 rounded-lg flex items-center justify-center shrink-0 shadow-2xs"
                        style={{ backgroundColor: config.iconBg, color: config.iconColor }}
                    >
                        {config.icon}
                    </div>
                    <div className="flex items-baseline gap-2 min-w-0 flex-wrap">
                        <span className="text-sm font-bold text-[var(--text-primary)] tracking-tight">
                            {config.title}
                        </span>
                        <span
                            className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-bold"
                            style={{
                                backgroundColor: config.iconBg,
                                color: config.iconColor,
                            }}
                        >
                            {findings.length} {findings.length === 1 ? 'issue' : 'issues'}
                        </span>
                        <span className="text-xs text-[var(--text-muted)] hidden sm:inline">
                            · {config.subtitle}
                        </span>
                    </div>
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
