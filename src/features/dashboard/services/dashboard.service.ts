// Path: src/features/dashboard/services/dashboard.service.ts
// Moved from src/lib/api/dashboard.ts — fixed user shape to match shared-service

import { ptkClient } from '@/lib/api/client';

export interface DashboardUser {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
    isEmailVerified: boolean;
    role: string;
    createdAt: string;
    lastLogin: string | null;
}

export interface DashboardData {
    user: DashboardUser;
    scan_stats: {
        total_scans: number;
        this_week: number;
        this_month: number;
        active_scans: number;
        completed_scans: number;
        failed_scans: number;
        pending_scans: number;
    };
    vulnerability_stats: {
        total_vulnerabilities: number;
        by_severity: {
            critical: number;
            high: number;
            medium: number;
            low: number;
            info: number;
        };
        fixed_vulnerabilities: number;
        new_this_week: number;
    };
    recent_scans: {
        id: string;
        target: string;
        status: string;
        vulnerabilities_found: number;
        started_at: string;
        completed_at: string | null;
        duration_seconds: number | null;
        tools_used: string[];
    }[];
    quick_insights: {
        most_common_vulnerability: string | null;
        most_scanned_domain: string | null;
        avg_scan_duration_minutes: number;
        security_score: number;
        trend: 'improving' | 'declining' | 'worsening' | 'stable';
    };
    activity_trend: {
        date: string;
        scans: number;
        vulnerabilities: number;
    }[];
}

export const dashboardService = {
    getDashboard: async (): Promise<DashboardData> => {
        const res = await ptkClient.get<DashboardData>('/api/v2/dashboard');
        return res.data;
    },

    getScanStats: async (): Promise<DashboardData['scan_stats']> => {
        const res = await ptkClient.get<DashboardData['scan_stats']>('/api/v1/dashboard/scan-stats');
        return res.data;
    },

    getVulnerabilityStats: async (): Promise<DashboardData['vulnerability_stats']> => {
        const res = await ptkClient.get<DashboardData['vulnerability_stats']>('/api/v1/dashboard/vulnerability-stats');
        return res.data;
    },

    getInsights: async (): Promise<DashboardData['quick_insights']> => {
        const res = await ptkClient.get<DashboardData['quick_insights']>('/api/v1/dashboard/insights');
        return res.data;
    },
};