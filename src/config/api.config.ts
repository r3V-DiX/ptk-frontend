// Path: src/config/api.config.ts

const BASE_URL = process.env.NEXT_PUBLIC_PTK_URL || 'http://localhost:8000';

export const API_CONFIG = {
    AUTH_URL: BASE_URL,
    PTK_URL:  BASE_URL,
    TIMEOUT: 30000,
    HEADERS: { 'Content-Type': 'application/json' },
} as const;

export const API_ENDPOINTS = {

    AUTH: {
        ME: '/api/v1/auth/me',
        LOGOUT: '/api/v1/auth/logout',
        LOGOUT_ALL: '/api/v1/auth/logout-all',
        SESSIONS: '/api/v1/auth/sessions',
        OTP: {
            REQUEST: '/api/v1/auth/otp/request',
            VERIFY: '/api/v1/auth/otp/verify',
        },
        REGISTER: {
            OTP_REQUEST: '/api/v1/auth/register/otp/request',
            OTP_VERIFY: '/api/v1/auth/register/otp/verify',
        },
        GOOGLE: {
            AUTHORIZE: '/api/v1/auth/google',
            CALLBACK: '/api/v1/auth/google/callback',
        },
        MICROSOFT: {
            AUTHORIZE: '/api/v1/auth/microsoft',
            CALLBACK: '/api/v1/auth/microsoft/callback',
        },
    },

    USERS: {
        ME: '/api/v1/auth/me',
        LIST: '/api/v1/admin/users',
        GET: (id: string) => `/api/v1/admin/users/${id}`,
        UPDATE_ME: '/api/v1/auth/me',
        UPDATE: (id: string) => `/api/v1/admin/users/${id}`,
        DELETE: (id: string) => `/api/v1/admin/users/${id}`,
        UPDATE_STATUS: (id: string) => `/api/v1/admin/users/${id}/status`,
        UPDATE_ROLE:   (id: string) => `/api/v1/admin/users/${id}/role`,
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
    },

    REPORTS: {
        GET: (id: string) => `/api/v1/reports/${id}`,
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
        BASE:     '/api/v1/dashboard',
        INSIGHTS: '/api/v1/dashboard/insights',
        BRIEFING: '/api/v1/dashboard/briefing',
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

    TARGETS: {
        LIST:       '/api/v1/targets',
        QUICK_ADD:  '/api/v1/targets/quick-add',
        STATS:      '/api/v1/scans/stats/summary',
    },

    TOOLS: { LIST: '/api/v1/tools' },

    ADMIN_LOGS: {
        LIST: '/api/v1/admin/logs',
        STATS: '/api/v1/admin/logs/stats',
        PURGE: '/api/v1/admin/logs',
    },

    NOTIFICATIONS: {
        LIST:         '/api/v1/notifications/',
        COUNT:        '/api/v1/notifications/count',
        MARK_READ:    '/api/v1/notifications/mark-read',
        STREAM:       '/api/v1/notifications/stream',
    },

    ORGS: {
        LIST:              '/api/v1/organizations',
        CREATE:            '/api/v1/organizations',
        GET:               (id: string) => `/api/v1/organizations/${id}`,
        UPDATE:            (id: string) => `/api/v1/organizations/${id}`,
        DELETE:            (id: string) => `/api/v1/organizations/${id}`,
        BY_SLUG:           (slug: string) => `/api/v1/organizations/by-slug/${slug}`,
        TRANSFER:          (id: string) => `/api/v1/organizations/${id}/transfer-ownership`,
        MEMBERS:           (id: string) => `/api/v1/organizations/${id}/members`,
        MEMBER_ROLE:       (id: string, userId: string) => `/api/v1/organizations/${id}/members/${userId}/role`,
        REMOVE_MEMBER:     (id: string, userId: string) => `/api/v1/organizations/${id}/members/${userId}`,
        LEAVE:             (id: string) => `/api/v1/organizations/${id}/leave`,
        INVITE:            (id: string) => `/api/v1/organizations/${id}/invite`,
        INVITATIONS:       (id: string) => `/api/v1/organizations/${id}/invitations`,
        REVOKE_INVITATION: (id: string, invId: string) => `/api/v1/organizations/${id}/invitations/${invId}`,
        ACCEPT_INVITATION:  '/api/v1/organizations/invitations/accept',
        PREVIEW_INVITATION: (token: string) => `/api/v1/organizations/invitations/preview?token=${encodeURIComponent(token)}`,
        STATS:              (id: string) => `/api/v1/organizations/${id}/stats`,
        ACTIVITY:           (id: string, limit = 10) => `/api/v1/organizations/${id}/activity?limit=${limit}`,
        RESEND_INVITATION:  (id: string, invId: string) => `/api/v1/organizations/${id}/invitations/${invId}/resend`,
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