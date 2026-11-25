// Path: src/features/targets/services/targets.service.ts
// Authoritative V2 Targets service layer (FE-V2-TARGETS-1)

import { ptkClient } from '@/lib/api/client';
import type { Finding } from '@/features/findings/services/findings.service';
import type {
    AssetIntelligenceProfile,
    AssetAISummary,
    AssetRisk,
    IntelligenceData,
    AssetRelationships,
    IntelOpenPort,
    IntelTech,
    IntelSubdomain,
} from '../intelligence/types';

// Re-export intelligence types for convenience
export type {
    AssetIntelligenceProfile,
    AssetAISummary,
    AssetRisk,
    IntelligenceData,
    AssetRelationships,
    IntelOpenPort,
    IntelTech,
    IntelSubdomain,
};

// ─────────────────────────────────────────────────────────────────────────────
// TYPES
// ─────────────────────────────────────────────────────────────────────────────

export interface TargetStats {
    total_scans:      number;
    open_findings:    number;
    total_findings:   number;
    fixed_findings:   number;
    score:            number;
    by_severity:      Record<string, number>;
    open_by_severity: Record<string, number>;
    last_scan_status: string | null;
    child_count?:     number;
    children_at_risk?: {
        id:            string;
        host:          string;
        score:         number;
        open_critical: number;
        open_high:     number;
    }[];
}

export interface ApiTarget {
    id:                   string;
    user_id:              string;
    host:                 string;
    name:                 string | null;
    tags:                 string[];
    notes:                string | null;
    is_active:            boolean;
    is_group:             boolean;
    parent_id:            string | null;
    parent?:              { id: string; host: string; name: string | null } | null;
    created_at:           string;
    updated_at:           string | null;
    last_scanned_at:      string | null;
    type:                 string;
    default_preset?:      string | null;
    stats?:               TargetStats;
    // Ownership verification fields (added migration 20261015000001)
    is_verified:          boolean;
    verified_at:          string | null;
    verification_method:  string | null;
}

export type ChallengeType = 'DNS_TXT' | 'HTTP_WELL_KNOWN';

export interface OwnershipChallenge {
    id:                    string;
    target_id:             string;
    org_id:                string;
    canonical_host:        string;
    challenge_type:        ChallengeType;
    token_secret?:         string;    // only present on creation response
    expected_record_name:  string;
    status:                'PENDING' | 'VERIFIED' | 'EXPIRED' | 'REVOKED' | 'EXHAUSTED';
    attempts:              number;
    max_attempts:          number;
    created_at:            string;
    expires_at:            string;
    verified_at:           string | null;
    error_message:         string | null;
}

export interface CreateChallengeResponse {
    // Flat shape returned by POST /api/v2/targets/{id}/verification/challenge
    challenge_id:          string;
    target_id:             string;
    canonical_host:        string;
    challenge_type:        ChallengeType;
    token_secret:          string;
    expected_record_name:  string | null;  // DNS_TXT only
    expected_record_value: string | null;  // DNS_TXT only — "ptk-verification={token}"
    http_well_known_path:  string | null;  // HTTP_WELL_KNOWN only
    expires_at:            string;
}

export interface VerificationStatusResponse {
    is_verified:         boolean;
    verified_at:         string | null;
    verification_method: string | null;
    latest_challenge:    OwnershipChallenge | null;
}

// ─── Continuous Attack Surface Management (ASM) Types ───────────────────────

export type DiscoveredAssetType = 'subdomain' | 'cloud_bucket' | 'ip' | 'service';
export type DiscoveredAssetStatus = 'DISCOVERED' | 'APPROVED' | 'DISMISSED' | 'DORMANT';

export interface DiscoveredAssetTechItem {
    name: string;
    version?: string;
    cpe?: string;
}

export interface DiscoveredAssetPortItem {
    port: number;
    service?: string;
    state?: string;
    protocol?: string;
}

export interface DiscoveredAsset {
    id:                   string;
    org_id:               string;
    root_target_id:       string;
    asset_type:           DiscoveredAssetType;
    identifier:           string;
    status:               DiscoveredAssetStatus;
    dns_records:          Record<string, unknown>;
    ip_addresses:         string[];
    asn:                  string | null;
    http_status:          number | null;
    http_title:           string | null;
    technologies:         (string | DiscoveredAssetTechItem)[];
    open_ports:           (number | DiscoveredAssetPortItem)[];
    takeover_risk:        boolean;
    takeover_service:     string | null;
    discovery_source:     string;
    confidence_score:     number;
    extra_metadata:       Record<string, unknown>;
    first_seen_at:        string;
    last_seen_at:         string;
    promoted_target_id:   string | null;
}

export interface AsmSummary {
    target_id:         string;
    root_domain:       string;
    is_verified?:      boolean;
    asm_enabled:       boolean;
    asm_last_run_at:   string | null;
    total_assets:      number;
    staged_for_review: number;
    staged_count?:     number;
    approved_targets:  number;
    cloud_buckets:     number;
    takeover_risks:    number;
}

export interface AsmListResponse {
    target_id:   string;
    root_domain: string;
    total:       number;
    limit:       number;
    offset:      number;
    has_more:    boolean;
    items:       DiscoveredAsset[];
}

export interface AsmDiscoverRequest {
    enable_http_probe?:     boolean;
    enable_cloud_discovery?: boolean;
    enable_takeover_check?:  boolean;
    async_mode?:             boolean;
}

export interface AsmDiscoverResponse {
    target_id?:            string;
    root_domain?:          string;
    subdomains_found?:     number;
    active_http_hosts?:    number;
    cloud_buckets_found?:  number;
    takeovers_detected?:   number;
    assets_created?:       number;
    assets_updated?:       number;
    duration_seconds?:     number;
    queued?:               boolean;
    task_id?:              string;
    message?:              string;
}

export interface AsmPromoteResponse {
    promoted_count:   number;
    promoted_targets: { id: string; host: string; name: string | null; is_verified: boolean }[];
}

export interface AsmFilterParams {
    status?:        string;
    asset_type?:    string;
    takeover_only?: boolean;
    q?:             string;
    limit?:         number;
    offset?:        number;
}

export interface TargetListParams {
    limit?:       number;
    offset?:      number;
    search?:      string;
    type?:        string;
    target_type?: string;
    is_group?:    boolean;
    parent_id?:   string;
    sort_by?:     string;
    sort_order?:  'asc' | 'desc';
}

export interface PaginatedTargetsResponse {
    items:    ApiTarget[];
    total:    number;
    limit:    number;
    offset:   number;
    has_more: boolean;
}

export interface TargetSummaryStats {
    risk_score:     number;
    finding_counts: Record<string, number>;
    scan_counts: {
        total:     number;
        completed: number;
        failed:    number;
    };
    score_history: { score: number; recorded_at: string }[];
    child_stats?: {
        total_children: number;
        at_risk:        number;
    };
}

export interface ApiTargetSummary {
    target:  ApiTarget;
    summary: TargetSummaryStats;
}

export interface CreateTargetPayload {
    host:       string;
    name?:      string | null;
    tags?:      string[];
    notes?:     string | null;
    is_group?:  boolean;
    parent_id?: string | null;
}

export interface QuickAddTargetPayload {
    host: string;
}

export interface QuickAddResponse {
    target:           ApiTarget;
    type_detected:    string;
    can_scan:         boolean;
    suggested_preset: string;
}

export interface BulkTargetPayload {
    hosts:      string[];
    parent_id?: string | null;
    tags?:      string[];
}

export interface BulkTargetResponse {
    created:    ApiTarget[];
    duplicates: string[];
    errors:     { host: string; error: string }[];
    summary: {
        total_submitted: number;
        created:         number;
        duplicates:      number;
        errors:          number;
    };
}

export interface UpdateTargetPayload {
    name?:      string | null;
    notes?:     string | null;
    tags?:      string[];
    is_active?: boolean;
    parent_id?: string | null;
    host?:      string;
}

export interface TargetScanPayload {
    preset?:  string;
    tools?:   string[];
    options?: Record<string, unknown>;
}

export interface PresetSuggestionResponse {
    status:      'ready' | 'insufficient_data' | 'unavailable';
    suggestion?: {
        preset?:           string;
        confidence?:       number;
        reason?:           string;
        recommended_tools?: string[];
    };
}

// ─────────────────────────────────────────────────────────────────────────────
// SERVICE IMPLEMENTATION
// ─────────────────────────────────────────────────────────────────────────────

class TargetsService {
    /**
     * List targets with pagination and filtering (GET /api/v2/targets)
     */
    async list(params?: TargetListParams): Promise<PaginatedTargetsResponse> {
        const queryParams: Record<string, unknown> = {};
        if (params?.limit !== undefined) queryParams.limit = params.limit;
        if (params?.offset !== undefined) queryParams.offset = params.offset;
        if (params?.search) queryParams.search = params.search;
        if (params?.type || params?.target_type) queryParams.type = params.type || params.target_type;
        if (params?.is_group !== undefined) queryParams.is_group = params.is_group;
        if (params?.parent_id) queryParams.parent_id = params.parent_id;
        if (params?.sort_by) queryParams.sort_by = params.sort_by;
        if (params?.sort_order) queryParams.sort_order = params.sort_order;

        const res = await ptkClient.get('/api/v2/targets', { params: queryParams });
        const envelope = res.data;
        const payload = envelope?.data ?? envelope;

        const items: ApiTarget[] = Array.isArray(payload)
            ? payload
            : (payload?.items ?? payload?.targets ?? []);
        const total: number = payload?.total ?? payload?.pagination?.total ?? items.length;
        const limit: number = payload?.limit ?? payload?.pagination?.limit ?? (params?.limit ?? 50);
        const offset: number = payload?.offset ?? payload?.pagination?.offset ?? (params?.offset ?? 0);
        const has_more: boolean = payload?.has_more ?? payload?.pagination?.has_more ?? (offset + items.length < total);

        return { items, total, limit, offset, has_more };
    }

    /**
     * Get single target by ID (GET /api/v2/targets/{id})
     */
    async getById(targetId: string): Promise<ApiTarget> {
        const res = await ptkClient.get(`/api/v2/targets/${targetId}`);
        return res.data?.data ?? res.data;
    }

    /**
     * Get target summary metrics and risk breakdown (GET /api/v2/targets/{id}/summary)
     */
    async getSummary(targetId: string): Promise<ApiTargetSummary> {
        const res = await ptkClient.get(`/api/v2/targets/${targetId}/summary`);
        return res.data?.data ?? res.data;
    }

    /**
     * Get target scan history (GET /api/v2/targets/{id}/scans)
     */
    async getScans(
        targetId: string,
        params?: { limit?: number; offset?: number }
    ): Promise<{ items: unknown[]; total: number; has_more?: boolean }> {
        const res = await ptkClient.get(`/api/v2/targets/${targetId}/scans`, { params });
        const payload = res.data?.data ?? res.data;
        const items = Array.isArray(payload) ? payload : (payload?.items ?? payload?.scans ?? []);
        const total = payload?.total ?? payload?.pagination?.total ?? items.length;
        return { items, total, has_more: payload?.has_more };
    }

    /**
     * Get target findings (GET /api/v2/targets/{id}/findings)
     */
    async getFindings(
        targetId: string,
        params?: { limit?: number; offset?: number; status?: string; severity?: string }
    ): Promise<{ items: Finding[]; total: number; has_more?: boolean }> {
        const res = await ptkClient.get(`/api/v2/targets/${targetId}/findings`, { params });
        const payload = res.data?.data ?? res.data;
        const items = Array.isArray(payload) ? payload : (payload?.items ?? payload?.findings ?? []);
        const total = payload?.total ?? payload?.pagination?.total ?? items.length;
        return { items, total, has_more: payload?.has_more };
    }

    /**
     * Get child targets for group (GET /api/v2/targets/{id}/children)
     */
    async getChildren(targetId: string): Promise<{ items: ApiTarget[]; total: number }> {
        const res = await ptkClient.get(`/api/v2/targets/${targetId}/children`);
        const payload = res.data?.data ?? res.data;
        const items = Array.isArray(payload) ? payload : (payload?.items ?? payload?.children ?? []);
        const total = payload?.total ?? items.length;
        return { items, total };
    }

    /**
     * Get threat graph intelligence profile (GET /api/v2/targets/{id}/intelligence)
     */
    async getIntelligence(targetId: string): Promise<AssetIntelligenceProfile> {
        const res = await ptkClient.get(`/api/v2/targets/${targetId}/intelligence`);
        return res.data?.data ?? res.data;
    }

    /**
     * Create target or group (POST /api/v2/targets)
     */
    async create(payload: CreateTargetPayload): Promise<ApiTarget> {
        const res = await ptkClient.post('/api/v2/targets', payload);
        return res.data?.data ?? res.data;
    }

    /**
     * Quick-add target from single host (POST /api/v2/targets/quick-add)
     */
    async quickAdd(payload: QuickAddTargetPayload): Promise<QuickAddResponse> {
        const res = await ptkClient.post('/api/v2/targets/quick-add', payload);
        return res.data?.data ?? res.data;
    }

    /**
     * Bulk create targets (POST /api/v2/targets/bulk)
     */
    async bulkCreate(payload: BulkTargetPayload): Promise<BulkTargetResponse> {
        const res = await ptkClient.post('/api/v2/targets/bulk', payload);
        return res.data?.data ?? res.data;
    }

    /**
     * Update target metadata (PATCH /api/v2/targets/{id})
     */
    async update(targetId: string, payload: UpdateTargetPayload): Promise<ApiTarget> {
        const res = await ptkClient.patch(`/api/v2/targets/${targetId}`, payload);
        return res.data?.data ?? res.data;
    }

    /**
     * Delete target (DELETE /api/v2/targets/{id})
     */
    async delete(targetId: string): Promise<void> {
        await ptkClient.delete(`/api/v2/targets/${targetId}`);
    }

    /**
     * Launch scan on target (POST /api/v2/targets/{id}/scan)
     */
    async scan(targetId: string, payload?: TargetScanPayload): Promise<unknown> {
        const res = await ptkClient.post(`/api/v2/targets/${targetId}/scan`, payload ?? { preset: 'quick' });
        return res.data?.data ?? res.data;
    }

    /**
     * Suggest preset for target (POST /api/v2/targets/{id}/suggest-preset)
     */
    async suggestPreset(targetId: string): Promise<PresetSuggestionResponse> {
        const res = await ptkClient.post(`/api/v2/targets/${targetId}/suggest-preset`);
        return res.data?.data ?? res.data;
    }

    /**
     * Generate Bedrock AI executive summary (POST /api/v2/targets/{id}/ai-summary)
     */
    async getAISummary(targetId: string): Promise<AssetAISummary> {
        const res = await ptkClient.post(`/api/v2/targets/${targetId}/ai-summary`);
        return res.data?.data ?? res.data;
    }

    // ─── Ownership Verification ───────────────────────────────────────────────

    /** Request a DNS or HTTP ownership challenge (POST /api/v2/targets/{id}/verification/challenge) */
    async createVerificationChallenge(
        targetId: string,
        challengeType: ChallengeType,
    ): Promise<CreateChallengeResponse> {
        const res = await ptkClient.post(
            `/api/v2/targets/${targetId}/verification/challenge`,
            { challenge_type: challengeType },
        );
        return res.data?.data ?? res.data;
    }

    /** Trigger verification of the latest pending challenge (POST /api/v2/targets/{id}/verification/verify) */
    async verifyChallenge(targetId: string): Promise<ApiTarget> {
        const res = await ptkClient.post(`/api/v2/targets/${targetId}/verification/verify`);
        return res.data?.data ?? res.data;
    }

    /** Explicitly re-verify an already-verified target against live DNS/HTTP (POST /api/v2/targets/{id}/verification/recheck) */
    async recheckVerification(targetId: string): Promise<ApiTarget> {
        const res = await ptkClient.post(`/api/v2/targets/${targetId}/verification/recheck`);
        return res.data?.data ?? res.data;
    }

    /** Get current verification status + latest challenge (GET /api/v2/targets/{id}/verification) */
    async getVerificationStatus(targetId: string): Promise<VerificationStatusResponse> {
        const res = await ptkClient.get(`/api/v2/targets/${targetId}/verification`);
        return res.data?.data ?? res.data;
    }

    /** Revoke verification and all challenges (DELETE /api/v2/targets/{id}/verification) */
    async invalidateVerification(targetId: string): Promise<void> {
        await ptkClient.delete(`/api/v2/targets/${targetId}/verification`);
    }

    // ─── Continuous Attack Surface Management (ASM) ─────────────────────────

    /** Get target ASM summary metrics (GET /api/v2/targets/{id}/asm/summary) */
    async getAsmSummary(targetId: string): Promise<AsmSummary> {
        const res = await ptkClient.get(`/api/v2/targets/${targetId}/asm/summary`);
        return res.data?.data ?? res.data;
    }

    /** List discovered attack surface assets (GET /api/v2/targets/{id}/asm) */
    async getAsmAssets(targetId: string, params?: AsmFilterParams, signal?: AbortSignal): Promise<AsmListResponse> {
        const res = await ptkClient.get(`/api/v2/targets/${targetId}/asm`, { params, signal });
        return res.data?.data ?? res.data;
    }

    /** Preload all discovered attack surface assets for a target by exhausting pagination */
    async getAllAsmAssets(targetId: string, signal?: AbortSignal): Promise<DiscoveredAsset[]> {
        const allAssets: DiscoveredAsset[] = [];
        const seenIds = new Set<string>();
        let offset = 0;
        const limit = 200; // Max allowed by backend API Query(50, ge=1, le=200)
        const MAX_PAGES = 50; // Safety cap (up to 10,000 assets)

        for (let page = 0; page < MAX_PAGES; page++) {
            if (signal?.aborted) break;
            const res = await this.getAsmAssets(targetId, { limit, offset }, signal);
            const items = res.items || [];
            for (const item of items) {
                if (!seenIds.has(item.id)) {
                    seenIds.add(item.id);
                    allAssets.push(item);
                }
            }
            if (!res.has_more || items.length === 0 || allAssets.length >= (res.total || 0)) {
                break;
            }
            offset += limit;
        }
        return allAssets;
    }

    /** Trigger on-demand ASM discovery sweep (POST /api/v2/targets/{id}/asm/discover) */
    async triggerAsmDiscovery(
        targetId: string,
        payload?: AsmDiscoverRequest,
    ): Promise<AsmDiscoverResponse> {
        const res = await ptkClient.post(`/api/v2/targets/${targetId}/asm/discover`, payload ?? {});
        return res.data?.data ?? res.data;
    }

    /** Bulk promote discovered assets into active managed targets (POST /api/v2/targets/{id}/asm/promote) */
    async promoteAsmAssets(targetId: string, assetIds: string[]): Promise<AsmPromoteResponse> {
        const res = await ptkClient.post(`/api/v2/targets/${targetId}/asm/promote`, { asset_ids: assetIds });
        return res.data?.data ?? res.data;
    }

    /** Bulk dismiss discovered assets (POST /api/v2/targets/{id}/asm/dismiss) */
    async dismissAsmAssets(targetId: string, assetIds: string[]): Promise<{ dismissed_count: number }> {
        const res = await ptkClient.post(`/api/v2/targets/${targetId}/asm/dismiss`, { asset_ids: assetIds });
        return res.data?.data ?? res.data;
    }
}

export const targetsAPI = new TargetsService();
export const targetsService = targetsAPI;
