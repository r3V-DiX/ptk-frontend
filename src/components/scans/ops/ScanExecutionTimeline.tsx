'use client';

import React, { useState } from 'react';
import { ScanPipeline }     from './ScanPipeline';
import { ScanActivityFeed } from './ScanActivityFeed';
import { ScanLogViewer }    from './ScanLogViewer';
import type { Finding }     from '@/features/findings/services/findings.service';
import type { ScanDetail }  from '@/features/scans/hooks/use-scan-detail';
import type { ToolStatus }  from '@/features/scans/hooks/use-scan-polling';

type Tab = 'pipeline' | 'activity' | 'logs';

interface Props {
    scan:          ScanDetail;
    findings:      Finding[];
    tools:         string[];
    toolStatuses?: Record<string, ToolStatus>;
    currentTool?:  string | null;
    scanStatus:    string;
}

export function ScanExecutionTimeline({
    scan, findings, tools, toolStatuses, currentTool, scanStatus,
}: Props) {
    const hasPipeline = tools.length > 0;
    const defaultTab: Tab = scanStatus === 'running' && hasPipeline ? 'pipeline' : 'activity';
    const [activeTab, setActiveTab] = useState<Tab>(defaultTab);

    const tabs = ([
        hasPipeline ? { key: 'pipeline' as Tab, label: 'Pipeline' } : null,
        { key: 'activity' as Tab, label: 'Activity' },
        { key: 'logs'    as Tab, label: 'Logs'     },
    ] as const).filter((t): t is { key: Tab; label: string } => t !== null);

    return (
        <div style={{ display: 'flex', flexDirection: 'column' }}>

            {/* Tab strip */}
            <div style={{
                display: 'flex', background: 'var(--bg-elevated)',
                borderBottom: '1px solid var(--border-default)',
            }}>
                {tabs.map(tab => (
                    <button
                        key={tab.key}
                        onClick={() => setActiveTab(tab.key)}
                        style={{
                            padding: '8px 14px', fontSize: 11, fontFamily: 'var(--font-sans)',
                            fontWeight: activeTab === tab.key ? 700 : 500,
                            color: activeTab === tab.key ? 'var(--text-primary)' : 'var(--text-muted)',
                            background: 'transparent', border: 'none', cursor: 'pointer',
                            letterSpacing: '0.03em', transition: 'color 0.1s',
                            borderBottom: activeTab === tab.key
                                ? '2px solid var(--accent-primary)'
                                : '2px solid transparent',
                            marginBottom: -1,
                        }}
                    >
                        {tab.label}
                    </button>
                ))}
            </div>

            {/* Pipeline */}
            {activeTab === 'pipeline' && hasPipeline && (
                <div style={{ padding: '12px 14px' }}>
                    <ScanPipeline
                        tools={tools} toolStatuses={toolStatuses}
                        currentTool={currentTool} scanStatus={scanStatus}
                        compact
                    />
                </div>
            )}

            {/* Activity */}
            {activeTab === 'activity' && (
                <div style={{ padding: '12px 16px' }}>
                    <ScanActivityFeed
                        scan={scan} findings={findings}
                        toolStatuses={toolStatuses} currentTool={currentTool}
                        scanStatus={scanStatus} compact
                    />
                </div>
            )}

            {/* Logs */}
            {activeTab === 'logs' && (
                <ScanLogViewer
                    scan={scan} toolStatuses={toolStatuses}
                    scanStatus={scanStatus} maxHeight={280}
                />
            )}
        </div>
    );
}
