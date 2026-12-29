// Path: src/config/api.config.ts

export const API_ENDPOINTS = {

    // ── Auth (v2 session-driven endpoints) ──────────────────────────────────
    AUTH: {
        ME: '/api/v2/auth/me',
        LOGOUT: '/api/v2/sessions',
        LOGOUT_ALL: '/api/v2/sessions',
        SESSIONS: '/api/v2/sessions',
    },

    // ── Auth V2 (FI-A3.0) — bearer-token API under /api/v2 ───────────────────
    // Mirrors ptk-backend/app/api/v2/auth/{router,schemas}.py and app/api/v2/sessions.py.
    AUTH_V2: {
        VERSION: '/api/v2/auth/version',
        LOGIN: {
            BEGIN: '/api/v2/auth/login/begin',
            COMPLETE: '/api/v2/auth/login/complete',
        },
        REGISTER: {
            BEGIN: '/api/v2/auth/register/begin',
            COMPLETE: '/api/v2/auth/register/complete',
        },
        OAUTH: {
            GOOGLE_URL: '/api/v2/auth/oauth/google/url',
            GOOGLE: '/api/v2/auth/oauth/google',
            MICROSOFT_URL: '/api/v2/auth/oauth/microsoft/url',
            MICROSOFT: '/api/v2/auth/oauth/microsoft',
            LINK: '/api/v2/auth/oauth/link',
            UNLINK: '/api/v2/auth/oauth/unlink',
        },
        ME: '/api/v2/auth/me',
        SESSION: '/api/v2/auth/session',
        FEATURES: '/api/v2/auth/features',
        CONTEXT: {
            ORGANIZATION: '/api/v2/auth/context/organization',
            WORKSPACE: '/api/v2/auth/context/workspace',
        },
        // GET /api/v2/organizations — the caller's accessible orgs (ONB-V2-2,
        // mounted under the organizations router, NOT under /auth).
        ORGANIZATIONS: '/api/v2/organizations',
        SESSIONS: {
            LIST: '/api/v2/sessions',
            REVOKE: (id: string) => `/api/v2/sessions/${id}`,
            REVOKE_ALL: '/api/v2/sessions',
        },
    },

    // ── Public Contact V2 ───────────────────────────────────────────────────
    CONTACT_V2: {
        INQUIRY: '/api/v2/contact/inquiry',
    },

    // ── Platform Admin V2 (FE-V2-PLATFORM-ADMIN-2 & FE-V2-ADMIN-PARITY-1) ──
    ADMIN_V2: {
        OVERVIEW: '/api/v2/admin/overview',
        USERS: {
            LIST: '/api/v2/admin/users',
            GET: (id: string) => `/api/v2/admin/users/${id}`,
            UPDATE_STATUS: (id: string) => `/api/v2/admin/users/${id}/status`,
            UPDATE_ROLE: (id: string) => `/api/v2/admin/users/${id}/role`,
            UPDATE_PLATFORM_ROLE: (id: string) => `/api/v2/admin/users/${id}/platform-role`,
            SESSIONS: (id: string) => `/api/v2/admin/users/${id}/sessions`,
            REVOKE_SESSION: (userId: string, sessionId: string) => `/api/v2/admin/users/${userId}/sessions/${sessionId}`,
            REVOKE_ALL_SESSIONS: (id: string) => `/api/v2/admin/users/${id}/sessions/revoke-all`,
            LOGIN_HISTORY: (id: string) => `/api/v2/admin/users/${id}/login-history`,
            SCANS: (id: string) => `/api/v2/admin/users/${id}/scans`,
        },
        ORGS: {
            LIST: '/api/v2/admin/orgs',
            GET: (id: string) => `/api/v2/admin/orgs/${id}`,
            UPDATE_STATUS: (id: string) => `/api/v2/admin/orgs/${id}/status`,
            UPDATE_PLAN: (id: string) => `/api/v2/admin/orgs/${id}/plan`,
            UPDATE_QUOTAS: (id: string) => `/api/v2/admin/orgs/${id}/quotas`,
            TRANSFER_OWNERSHIP: (id: string) => `/api/v2/admin/orgs/${id}/transfer-ownership`,
            ARCHIVE: (id: string) => `/api/v2/admin/orgs/${id}/archive`,
            RESTORE: (id: string) => `/api/v2/admin/orgs/${id}/restore`,
            ADD_MEMBER: (id: string) => `/api/v2/admin/orgs/${id}/members`,
            UPDATE_MEMBER: (id: string, userId: string) => `/api/v2/admin/orgs/${id}/members/${userId}`,
            REMOVE_MEMBER: (id: string, userId: string) => `/api/v2/admin/orgs/${id}/members/${userId}`,
        },
        TOOLS: {
            LIST: '/api/v2/admin/tools',
            UPDATE: (toolId: string) => `/api/v2/admin/tools/${toolId}`,
        },
        PLANS: {
            LIST: '/api/v2/admin/plans',
            CREATE: '/api/v2/admin/plans',
            UPDATE: (planId: string) => `/api/v2/admin/plans/${planId}`,
            UPDATE_STATUS: (planId: string) => `/api/v2/admin/plans/${planId}/status`,
            UPDATE_ENTITLEMENTS: (planId: string) => `/api/v2/admin/plans/${planId}/entitlements`,
            DELETE: (planId: string) => `/api/v2/admin/plans/${planId}`,
        },
        BILLING: {
            METRICS: '/api/v2/admin/billing/metrics',
            TRANSACTIONS: '/api/v2/admin/billing/transactions',
            LOGS: '/api/v2/admin/billing/logs',
        },
        SCANS: {
            LIST: '/api/v2/admin/scans',
        },
        SCHEDULED_SCANS: {
            LIST: '/api/v2/admin/scheduled-scans',
            STATS: '/api/v2/admin/scheduled-scans/stats',
            ANALYTICS: '/api/v2/admin/scheduled-scans/analytics',
            GET: (id: string) => `/api/v2/admin/scheduled-scans/${encodeURIComponent(id)}`,
            UPDATE_STATUS: (id: string) => `/api/v2/admin/scheduled-scans/${encodeURIComponent(id)}/status`,
            RUN_NOW: (id: string) => `/api/v2/admin/scheduled-scans/${encodeURIComponent(id)}/run-now`,
            DELETE: (id: string) => `/api/v2/admin/scheduled-scans/${encodeURIComponent(id)}`,
            HISTORY: (id: string) => `/api/v2/admin/scheduled-scans/${encodeURIComponent(id)}/history`,
            FORCE_DISPATCH: '/api/v2/admin/scheduled-scans/force-dispatch',
            CLEAR_LOCKS: '/api/v2/admin/scheduled-scans/clear-locks',
            FAST_FORWARD_OVERDUE: '/api/v2/admin/scheduled-scans/fast-forward-overdue',
            REAP_STALE: '/api/v2/admin/scheduled-scans/reap-stale',
            CONFIG: '/api/v2/admin/scheduled-scans/config',
            RESET_CONFIG: '/api/v2/admin/scheduled-scans/config/reset',
            EMERGENCY_PAUSE: '/api/v2/admin/scheduled-scans/emergency-pause',
        },
        SEVERITY_RULES: {
            LIST: '/api/v2/admin/severity-rules',
            CREATE: '/api/v2/admin/severity-rules',
            UPDATE: (ruleId: string) => `/api/v2/admin/severity-rules/${encodeURIComponent(ruleId)}`,
            DELETE: (ruleId: string) => `/api/v2/admin/severity-rules/${encodeURIComponent(ruleId)}`,
            APPLY: (scanId: string) => `/api/v2/admin/severity-rules/apply/${encodeURIComponent(scanId)}`,
        },
        LLM_OBSERVABILITY: {
            SUMMARY: '/api/v2/admin/llm-observability/summary',
            TIMESERIES: '/api/v2/admin/llm-observability/timeseries',
            BY_MODEL: '/api/v2/admin/llm-observability/by-model',
            BY_FEATURE: '/api/v2/admin/llm-observability/by-feature',
            SPANS: '/api/v2/admin/llm-observability/spans',
            TRACE: (traceId: string) => `/api/v2/admin/llm-observability/traces/${encodeURIComponent(traceId)}`,
            REVEAL_PAYLOAD: (traceId: string, spanId: string) =>
                `/api/v2/admin/llm-observability/traces/${encodeURIComponent(traceId)}/spans/${encodeURIComponent(spanId)}/payload/reveal`,
        },
        PRIVACY: {
            LIST: '/api/v2/admin/privacy/requests',
            GET: (id: string) => `/api/v2/admin/privacy/requests/${encodeURIComponent(id)}`,
            UPDATE: (id: string) => `/api/v2/admin/privacy/requests/${encodeURIComponent(id)}`,
            PROCESS: (id: string) => `/api/v2/admin/privacy/requests/${encodeURIComponent(id)}/process`,
            STATS: '/api/v2/admin/privacy/stats',
        },
        AUDIT_LOGS: {
            LIST: '/api/v2/admin/audit-logs',
            STATS: '/api/v2/admin/audit-logs/stats',
            EXPORT: '/api/v2/admin/audit-logs/export',
        },
        SYSTEM_LOGS: {
            LIST: '/api/v2/admin/system-logs',
            DOWNLOAD: '/api/v2/admin/system-logs/download',
            LEVELS: '/api/v2/admin/system-logs/levels',
        },
        HEALTH: '/api/v2/admin/health',
        ANNOUNCEMENTS: {
            LIST: '/api/v2/admin/announcements',
            CREATE: '/api/v2/admin/announcements',
            PREVIEW: '/api/v2/admin/announcements/preview',
            RECIPIENTS_SUMMARY: '/api/v2/admin/announcements/recipients-summary',
            GET: (id: string) => `/api/v2/admin/announcements/${encodeURIComponent(id)}`,
            DELETE: (id: string) => `/api/v2/admin/announcements/${encodeURIComponent(id)}`,
        },
        INQUIRIES: {
            LIST: '/api/v2/admin/inquiries',
            GET: (id: string) => `/api/v2/admin/inquiries/${encodeURIComponent(id)}`,
            UPDATE: (id: string) => `/api/v2/admin/inquiries/${encodeURIComponent(id)}`,
            DELETE: (id: string) => `/api/v2/admin/inquiries/${encodeURIComponent(id)}`,
        },
        FIRMWARE: {
            OVERVIEW: '/api/v2/admin/firmware/overview',
            AUDITS: '/api/v2/admin/firmware/audits',
            AUDIT_DETAIL: (id: string) => `/api/v2/admin/firmware/audits/${encodeURIComponent(id)}`,
            CANCEL_AUDIT: (id: string) => `/api/v2/admin/firmware/audits/${encodeURIComponent(id)}/cancel`,
            RETRY_AUDIT: (id: string) => `/api/v2/admin/firmware/audits/${encodeURIComponent(id)}/retry`,
            ASSETS: '/api/v2/admin/firmware/assets',
            DELETE_ASSET: (id: string) => `/api/v2/admin/firmware/assets/${encodeURIComponent(id)}`,
            FINDINGS: '/api/v2/admin/firmware/findings',
            SBOM: '/api/v2/admin/firmware/sbom',
            SYSTEM: '/api/v2/admin/firmware/system',
            RUN_JANITOR: '/api/v2/admin/firmware/maintenance/janitor',
        },
    },

    // ── Entitlements & Policy V2 (FE-V2-ENTITLEMENTS-2) ─────────────────────
    ENTITLEMENTS_V2: {
        POLICY: (orgId: string) => `/api/v2/organizations/${encodeURIComponent(orgId)}/policy`,
        ENTITLEMENTS: (orgId: string) => `/api/v2/organizations/${encodeURIComponent(orgId)}/entitlements`,
    },

    SCANS: {
        LIST: '/api/v2/scans',
        CREATE: '/api/v2/scans',
        GET: (id: string) => `/api/v2/scans/${id}`,
        UPDATE: (id: string) => `/api/v2/scans/${id}`,
        DELETE: (id: string) => `/api/v2/scans/${id}`,
        STATUS: (id: string) => `/api/v2/scans/${id}/status`,
        CANCEL: (id: string) => `/api/v2/scans/${id}/cancel`,
        FINDINGS: (id: string) => `/api/v2/scans/${encodeURIComponent(id)}/findings`,
        REPORT: (id: string) => `/api/v2/scans/${encodeURIComponent(id)}/generate-report`,
        REPORT_STATUS: (id: string) => `/api/v2/scans/${encodeURIComponent(id)}/report-status`,
        PRESETS: '/api/v2/scans/presets',
        STATS: '/api/v2/scans/stats/summary',
    },

    // ── Reports V2 (FE-V2-REPORTS-1) ──────────────────────────────────────────
    // Asynchronous report generation pipeline with Celery execution
    REPORTS_V2: {
        GENERATE: (scanId: string) => `/api/v2/scans/${encodeURIComponent(scanId)}/generate-report`,
        STATUS:   (scanId: string) => `/api/v2/scans/${encodeURIComponent(scanId)}/report-status`,
        PROGRESS: (scanId: string) => `/api/v2/scans/${encodeURIComponent(scanId)}/report-progress`,
        LIST:     '/api/v2/reports',
        SUMMARY:  '/api/v2/reports/summary',
    },

    BULK_SCANS: {
        LIST: '/api/v2/bulk-scans',
        CREATE: '/api/v2/bulk-scans',
        UPLOAD: '/api/v2/bulk-scans/upload',
        GET: (id: string) => `/api/v2/bulk-scans/${id}`,
        STATUS: (id: string) => `/api/v2/bulk-scans/${id}/status`,
        SCANS: (id: string) => `/api/v2/bulk-scans/${id}/scans`,
        CANCEL: (id: string) => `/api/v2/bulk-scans/${id}/cancel`,
        DELETE: (id: string) => `/api/v2/bulk-scans/${id}`,
        REPORT: (id: string) => `/api/v2/bulk-scans/${id}/report`,
        EXPORT: (id: string, format: string) => `/api/v2/bulk-scans/${id}/export?format=${format}`,
    },

    FINDINGS: {
        LIST: '/api/v2/findings',
        GET: (id: string) => `/api/v2/findings/${id}`,
        UPDATE: (id: string) => `/api/v2/findings/${id}`,
        FALSE_POSITIVE: (id: string) => `/api/v2/findings/${id}/false-positive`,
        LIST_WITH_ORIGIN: (origin: 'manual' | 'bulk' | 'scheduled') =>
            `/api/v2/findings?scan_origin=${origin}`,
    },

    DASHBOARD: {
        BASE:          '/api/v2/dashboard',
        INSIGHTS:      '/api/v2/dashboard/insights',
        BRIEFING:      '/api/v2/dashboard/briefing',
        BRIEFING_CHAT: '/api/v2/dashboard/briefing/chat',
    },

    SCHEDULED_SCANS: {
        LIST:    '/api/v2/scheduled-scans',
        CREATE:  '/api/v2/scheduled-scans',
        PRESETS: '/api/v2/scheduled-scans/presets',
        GET:     (id: string) => `/api/v2/scheduled-scans/${id}`,
        UPDATE:  (id: string) => `/api/v2/scheduled-scans/${id}`,
        DELETE:  (id: string) => `/api/v2/scheduled-scans/${id}`,
        PAUSE:   (id: string) => `/api/v2/scheduled-scans/${id}/pause`,
        RESUME:  (id: string) => `/api/v2/scheduled-scans/${id}/resume`,
        RUN_NOW: (id: string) => `/api/v2/scheduled-scans/${id}/run-now`,
        HISTORY: (id: string) => `/api/v2/scheduled-scans/${id}/history`,
        HINT_CLAIM: '/api/v2/scheduled-scans/hint/claim',
    },

    TARGETS: {
        LIST:           '/api/v2/targets',
        CREATE:         '/api/v2/targets',
        QUICK_ADD:      '/api/v2/targets/quick-add',
        BULK:           '/api/v2/targets/bulk',
        DETAIL:         (id: string) => `/api/v2/targets/${id}`,
        UPDATE:         (id: string) => `/api/v2/targets/${id}`,
        DELETE:         (id: string) => `/api/v2/targets/${id}`,
        SUMMARY:        (id: string) => `/api/v2/targets/${id}/summary`,
        SCANS:          (id: string) => `/api/v2/targets/${id}/scans`,
        FINDINGS:       (id: string) => `/api/v2/targets/${id}/findings`,
        CHILDREN:       (id: string) => `/api/v2/targets/${id}/children`,
        INTELLIGENCE:   (id: string) => `/api/v2/targets/${id}/intelligence`,
        SCAN:           (id: string) => `/api/v2/targets/${id}/scan`,
        SUGGEST_PRESET: (id: string) => `/api/v2/targets/${id}/suggest-preset`,
        AI_SUMMARY:     (id: string) => `/api/v2/targets/${id}/ai-summary`,
        STATS:          '/api/v2/scans/stats/summary',
    },

    TOOLS: {
        LIST: '/api/v2/tools',
        GROUPED: '/api/v2/tools/grouped',
        GET: (id: string) => `/api/v2/tools/${encodeURIComponent(id)}`,
    },

    NOTIFICATIONS_V2: {
        LIST:          '/api/v2/notifications',
        UNREAD_COUNT:  '/api/v2/notifications/unread-count',
        MARK_READ:     (id: string) => `/api/v2/notifications/${encodeURIComponent(id)}/read`,
        MARK_ALL_READ: '/api/v2/notifications/read-all',
        DELETE:        (id: string) => `/api/v2/notifications/${encodeURIComponent(id)}`,
        DELETE_ALL:    '/api/v2/notifications',
    },

    // ── Memberships V2 (FE-V2-ORGS-MEMBERS-1) ──────────────────────────────────
    MEMBERSHIPS_V2: {
        LIST: (orgId: string, limit = 100, offset = 0) =>
            `/api/v2/memberships?scope=org&scope_id=${encodeURIComponent(orgId)}&limit=${limit}&offset=${offset}`,
        GET: (id: string) => `/api/v2/memberships/${encodeURIComponent(id)}`,
        CREATE: (orgId: string) => `/api/v2/memberships?scope_id=${encodeURIComponent(orgId)}`,
        UPDATE_ROLE: (id: string) => `/api/v2/memberships/${encodeURIComponent(id)}`,
        DELETE: (id: string) => `/api/v2/memberships/${encodeURIComponent(id)}`,
    },

    // ── Invitations V2 (FE-V2-ORGS-INVITATIONS-1) ──────────────────────────────
    INVITATIONS_V2: {
        CREATE: (orgId: string) =>
            `/api/v2/organizations/${encodeURIComponent(orgId)}/invitations`,
        LIST: (orgId: string, limit = 50, offset = 0, status?: string) =>
            `/api/v2/organizations/${encodeURIComponent(orgId)}/invitations?limit=${limit}&offset=${offset}${status ? `&status=${encodeURIComponent(status)}` : ''}`,
        REVOKE: (orgId: string, inviteId: string) =>
            `/api/v2/organizations/${encodeURIComponent(orgId)}/invitations/${encodeURIComponent(inviteId)}`,
        RESEND: (orgId: string, inviteId: string) =>
            `/api/v2/organizations/${encodeURIComponent(orgId)}/invitations/${encodeURIComponent(inviteId)}/resend`,
        PREVIEW: (token: string) =>
            `/api/v2/invitations/preview?token=${encodeURIComponent(token)}`,
        ACCEPT: '/api/v2/invitations/accept',
        DECLINE: '/api/v2/invitations/decline',
    },

    ORGS: {
        LIST:              '/api/v2/organizations',
        CREATE:            '/api/v2/organizations',
        GET:               (id: string) => `/api/v2/organizations/${encodeURIComponent(id)}`,
        UPDATE:            (id: string) => `/api/v2/organizations/${encodeURIComponent(id)}`,
        DELETE:            (id: string) => `/api/v2/organizations/${encodeURIComponent(id)}`,
        TRANSFER:          (id: string) => `/api/v2/organizations/${encodeURIComponent(id)}/transfer-ownership`,
        ARCHIVE:           (id: string) => `/api/v2/organizations/${encodeURIComponent(id)}/archive`,
        SUSPEND:           (id: string) => `/api/v2/organizations/${encodeURIComponent(id)}/suspend`,
        REACTIVATE:        (id: string) => `/api/v2/organizations/${encodeURIComponent(id)}/reactivate`,
        RESTORE:           (id: string) => `/api/v2/organizations/${encodeURIComponent(id)}/reactivate`,
        LEAVE:             (id: string) => `/api/v2/organizations/${encodeURIComponent(id)}/leave`,
        STATS:              (id: string) => `/api/v2/organizations/${encodeURIComponent(id)}/stats`,
        ACTIVITY:           (id: string, limit = 25, offset = 0, category?: string) =>
            `/api/v2/organizations/${encodeURIComponent(id)}/activity?limit=${limit}&offset=${offset}${category ? `&category=${encodeURIComponent(category)}` : ''}`,
    },

    // ── User Preferences V2 ──────────────────────────────────────────────────
    PREFERENCES_V2: {
        GET:    '/api/v2/preferences',
        UPDATE: '/api/v2/preferences',
        RESET:  '/api/v2/preferences',
    },

    // ── User Privacy & DPDP Rights V2 ────────────────────────────────────────
    PRIVACY_V2: {
        CONSENT: {
            STATUS:   '/api/v2/privacy/consent/status',
            ACCEPT:   '/api/v2/privacy/consent/accept',
            WITHDRAW: '/api/v2/privacy/consent/withdraw',
            HISTORY:  '/api/v2/privacy/consent/history',
        },
        REQUESTS: {
            LIST:                '/api/v2/privacy/requests',
            CREATE:              '/api/v2/privacy/requests',
            EXPORT:              '/api/v2/privacy/export',
            CANCEL_DELETE:       '/api/v2/privacy/requests/cancel-delete',
            CANCEL_DELETE_TOKEN: (token: string) => `/api/v2/privacy/requests/cancel-delete/token/${encodeURIComponent(token)}`,
            DEACTIVATE:          '/api/v2/privacy/deactivate',
        },
    },

} as const;

export const API = API_ENDPOINTS;
export const API_ROUTES = API_ENDPOINTS;