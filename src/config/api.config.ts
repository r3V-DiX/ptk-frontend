// Path: src/config/api.config.ts

export const API_CONFIG = {
    AUTH_URL: process.env.NEXT_PUBLIC_AUTH_URL || 'http://localhost:5000',
    PTK_URL: process.env.NEXT_PUBLIC_PTK_URL || 'http://localhost:8000',
    TIMEOUT: 30000,
    HEADERS: { 'Content-Type': 'application/json' },
} as const;

export const API_ENDPOINTS = {

    AUTH: {
        ME: '/api/auth/me',
        VALIDATE: '/api/auth/validate',
        LOGOUT: '/api/auth/logout',
        LOGOUT_ALL: '/api/auth/logout-all',
        SESSIONS: '/api/auth/sessions',
        OTP: {
            REQUEST: '/api/auth/otp/request',
            VERIFY: '/api/auth/otp/verify',
        },
        REGISTER: {
            OTP_REQUEST: '/api/auth/register/otp/request',
            OTP_VERIFY: '/api/auth/register/otp/verify',
        },
        GOOGLE: {
            AUTHORIZE: '/api/auth/google',
            CALLBACK: '/api/auth/google/callback',
        },
        LOGS: {
            ALL: '/api/auth/logs',       // Admin only
            ME: '/api/auth/logs/me',     // Own logs
        },
    },

    USERS: {
        ME: '/api/users/me',
        LIST: '/api/users',
        GET: (id: string) => `/api/users/${id}`,
        UPDATE_ME: '/api/users/me',
        UPDATE: (id: string) => `/api/users/${id}`,
        DELETE: (id: string) => `/api/users/${id}`,
        UPDATE_STATUS: (id: string) => `/api/users/${id}/status`,
    },

    SCANS: {
        LIST: '/api/v1/scans',
        CREATE: '/api/v1/scans',
        GET: (id: string) => `/api/v1/scans/${id}`,
        UPDATE: (id: string) => `/api/v1/scans/${id}`,
        DELETE: (id: string) => `/api/v1/scans/${id}`,
        STATUS: (id: string) => `/api/v1/scans/${id}/status`,
        CANCEL: (id: string) => `/api/v1/scans/${id}/cancel`,
        FINDINGS: (id: string) => `/api/v1/scans/${id}/findings`,
        REPORT: (id: string) => `/api/v1/reports/${id}`,
        EXPORT: (id: string) => `/api/v1/reports/${id}/export`,
    },

    REPORTS: {
        GET: (id: string) => `/api/v1/reports/${id}`,
        URL: (id: string) => `/api/v1/scans/${id}/report-status`,
        EXPORT: (id: string) => `/api/v1/reports/${id}/export`,
    },

    BULK_SCANS: {
        LIST: '/api/v1/bulk-scans',
        CREATE: '/api/v1/bulk-scans',
        UPLOAD: '/api/v1/bulk-scans/upload',
        GET: (id: string) => `/api/v1/bulk-scans/${id}`,
        STATUS: (id: string) => `/api/v1/bulk-scans/${id}/status`,
        SCANS: (id: string) => `/api/v1/bulk-scans/${id}/scans`,
        CANCEL: (id: string) => `/api/v1/bulk-scans/${id}/cancel`,
        DELETE: (id: string) => `/api/v1/bulk-scans/${id}`,
        REPORT: (id: string) => `/api/v1/bulk-scans/${id}/report`,
        EXPORT: (id: string, format: string) => `/api/v1/bulk-scans/${id}/export?format=${format}`,
    },

    FINDINGS: {
        LIST: '/api/v1/findings',
        GET: (id: string) => `/api/v1/findings/${id}`,
        UPDATE: (id: string) => `/api/v1/findings/${id}`,
        FALSE_POSITIVE: (id: string) => `/api/v1/findings/${id}/false-positive`,
        LIST_WITH_ORIGIN: (origin: 'manual' | 'bulk' | 'scheduled') =>
            `/api/v1/findings?scan_origin=${origin}`,
    },

    DASHBOARD: {
        STATS: '/api/v1/dashboard/stats',
        INSIGHTS: '/api/v1/dashboard/insights',
    },

    SCHEDULED_SCANS: {
        LIST: '/api/v1/scheduled-scans',
        CREATE: '/api/v1/scheduled-scans',
        GET: (id: string) => `/api/v1/scheduled-scans/${id}`,
        UPDATE: (id: string) => `/api/v1/scheduled-scans/${id}`,
        DELETE: (id: string) => `/api/v1/scheduled-scans/${id}`,
        TOGGLE: (id: string) => `/api/v1/scheduled-scans/${id}/toggle`,
        PRESETS: '/api/v1/scheduled-scans/presets',
    },

    TOOLS: { LIST: '/api/v1/tools' },

    ADMIN_LOGS: {
        LIST: '/api/v1/admin/logs',
        STATS: '/api/v1/admin/logs/stats',
        PURGE: '/api/v1/admin/logs/purge',
    },

    NOTIFICATIONS: {
        LIST: '/api/notifications',
        MARK_READ: (id: string) => `/api/notifications/${id}/read`,
        MARK_ALL_READ: '/api/notifications/mark-all-read',
        DELETE: (id: string) => `/api/notifications/${id}`,
        DELETE_BULK: '/api/notifications/bulk',
        DELETE_ALL: '/api/notifications/all',
    },

} as const;

export const buildAuthUrl = (endpoint: string): string => `${API_CONFIG.AUTH_URL}${endpoint}`;
export const buildPtkUrl = (endpoint: string): string => `${API_CONFIG.PTK_URL}${endpoint}`;

export const buildUrlWithParams = (endpoint: string, params?: Record<string, any>): string => {
    if (!params || Object.keys(params).length === 0) return endpoint;
    const q = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
        if (v !== undefined && v !== null && v !== '') q.append(k, v.toString());
    });
    const qs = q.toString();
    return qs ? `${endpoint}?${qs}` : endpoint;
};