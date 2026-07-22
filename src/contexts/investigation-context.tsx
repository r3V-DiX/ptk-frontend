'use client';
// src/contexts/investigation-context.tsx
// Shared investigation state for the 3-panel workspace.
// Eliminates prop drilling across FindingInvestigation, DrawerHeader, DrawerDetail, DrawerIntel.

import React, { createContext, useContext, useState, useCallback, useMemo } from 'react';
import type { Finding } from '@/lib/types/index';

// ── Types ─────────────────────────────────────────────────────────────────────

export interface TimelineEvent {
    id:         string;
    type:       string;
    label:      string;
    timestamp:  string;
    color?:     string;
    meta?:      Record<string, string>;
}

interface InvestigationState {
    finding:       Finding | null;
    // status lifecycle
    currentStatus: Finding['status'];
    updating:      boolean;
    statusError:   string | null;
    justUpdated:   string | null;
    // AI loading
    insightLoading: boolean;
    remediationLoading: boolean;
    // derived timeline from finding dates
    timeline: TimelineEvent[];
}

interface InvestigationActions {
    openFinding:  (finding: Finding) => void;
    closeFinding: () => void;
    updateStatus: (newStatus: Finding['status']) => Promise<{ success: boolean; error?: string }>;
}

interface InvestigationContextValue extends InvestigationState, InvestigationActions {
    onStatusChange: (id: string, status: Finding['status']) => Promise<{ success: boolean; error?: string }>;
}

// ── Context ───────────────────────────────────────────────────────────────────

const InvestigationContext = createContext<InvestigationContextValue | null>(null);

export function useInvestigation(): InvestigationContextValue {
    const ctx = useContext(InvestigationContext);
    if (!ctx) throw new Error('useInvestigation must be used inside InvestigationProvider');
    return ctx;
}

// ── Timeline builder ──────────────────────────────────────────────────────────

function buildTimeline(finding: Finding): TimelineEvent[] {
    const events: TimelineEvent[] = [];
    const firstDate = finding.first_seen ?? finding.created_at;

    if (firstDate) {
        events.push({ id: 'created', type: 'finding_created', label: 'First detected', timestamp: firstDate, color: 'var(--sev-high-text)' });
    }
    if (finding.scan_info?.scan_date) {
        events.push({ id: 'scan', type: 'scan_completed', label: 'Last scan', timestamp: finding.scan_info.scan_date, color: 'var(--accent-primary-text)' });
    }
    if (finding.last_seen && finding.last_seen !== firstDate) {
        events.push({ id: 'last_seen', type: 'last_seen', label: 'Last seen', timestamp: finding.last_seen, color: 'var(--sev-medium-text)' });
    }
    if (finding.status === 'fixed' && finding.updated_at) {
        events.push({ id: 'fixed', type: 'status_updated', label: 'Marked fixed', timestamp: finding.updated_at, color: 'var(--status-success)' });
    }
    return events;
}

// ── Provider ──────────────────────────────────────────────────────────────────

interface ProviderProps {
    children:       React.ReactNode;
    onStatusChange: (id: string, status: Finding['status']) => Promise<{ success: boolean; error?: string }>;
    initialFinding?: Finding | null;
}

export function InvestigationProvider({ children, onStatusChange, initialFinding = null }: ProviderProps) {
    const [finding,       setFinding]       = useState<Finding | null>(initialFinding);
    const [currentStatus, setCurrentStatus] = useState<Finding['status']>(initialFinding?.status ?? 'open');
    const [updating,      setUpdating]      = useState(false);
    const [statusError,   setStatusError]   = useState<string | null>(null);
    const [justUpdated,   setJustUpdated]   = useState<string | null>(null);

    const openFinding = useCallback((f: Finding) => {
        setFinding(f);
        setCurrentStatus(f.status);
        setStatusError(null);
        setJustUpdated(null);
    }, []);

    const closeFinding = useCallback(() => {
        setFinding(null);
        setStatusError(null);
        setJustUpdated(null);
    }, []);

    const updateStatus = useCallback(async (newStatus: Finding['status']) => {
        if (!finding || updating || currentStatus === newStatus) {
            return { success: false, error: 'No active finding' };
        }
        setUpdating(true);
        setStatusError(null);
        const result = await onStatusChange(finding.id, newStatus);
        if (result.success) {
            setCurrentStatus(newStatus);
            setJustUpdated(newStatus);
            setFinding(prev => prev ? { ...prev, status: newStatus } : null);
            setTimeout(() => setJustUpdated(null), 800);
        } else {
            setStatusError(result.error ?? 'Failed to update status');
        }
        setUpdating(false);
        return result;
    }, [finding, updating, currentStatus, onStatusChange]);

    const timeline = useMemo(() => (finding ? buildTimeline(finding) : []), [finding]);

    const value: InvestigationContextValue = {
        finding,
        currentStatus,
        updating,
        statusError,
        justUpdated,
        insightLoading:     false,
        remediationLoading: false,
        timeline,
        openFinding,
        closeFinding,
        updateStatus,
        onStatusChange,
    };

    return (
        <InvestigationContext.Provider value={value}>
            {children}
        </InvestigationContext.Provider>
    );
}
