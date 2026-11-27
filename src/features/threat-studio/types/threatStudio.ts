/**
 * TypeScript types for Threat Studio V2 create, import, template, and link-target flows.
 */

export type ArchetypeId =
  | 'three_tier_web'
  | 'cloud_native_microservices'
  | 'iot_embedded_device'
  | 'enterprise_corporate_ad';

export type ImportFormat = 'openapi' | 'otm' | 'threat_dragon';

export interface ParsedApiError {
  code: string;
  message: string;
  location?: string | null;
  retryAfter?: number;
}

export interface GeneratePreviewRequest {
  name: string;
  target_id?: string;
  workspace_id?: string;
  archetype?: ArchetypeId;
}

export interface GeneratePreviewResponse {
  counts: {
    endpoints: number;
    routes: number;
    ports: number;
    technologies: number;
  };
  detected_waf: string | null;
  technologies: string[];
  truncated: boolean;
  scan_age_days: number | null;
  stale: boolean;
  suggested_archetype: ArchetypeId | string;
  dropped_by_host_filter: number;
}

export interface GenerateResponse {
  id: string;
  version_id: string;
  archetype: string;
  scan_time?: string | null;
  counts: {
    endpoints: number;
    routes?: number;
    ports?: number;
    technologies?: number;
  };
  open_assumptions_count?: number;
}

export interface ImportPreviewRequest {
  name: string;
  workspace_id?: string;
  target_id?: string;
  format?: ImportFormat;
  payload: unknown;
}

export interface ImportWarning {
  source_id: string;
  reason: string;
}

export interface ImportPreviewResponse {
  detected_format: ImportFormat | string;
  counts: {
    components: number;
    flows: number;
    boundaries: number;
    endpoints: number;
  };
  suggested_archetype: ArchetypeId | string;
  warnings: ImportWarning[];
}

export interface ImportResponse {
  id: string;
  version_id: string;
  format: ImportFormat | string;
  counts: {
    components: number;
    flows: number;
    boundaries: number;
    endpoints: number;
  };
  warnings: ImportWarning[];
  open_assumptions_count?: number;
}

export interface TemplateRequest {
  name: string;
  workspace_id?: string;
  target_id?: string;
  archetype: ArchetypeId;
  seed_starter_topology?: boolean;
}

export interface TemplateResponse {
  id: string;
  version_id: string;
  archetype: ArchetypeId | string;
  open_assumptions_count?: number;
}

export interface LinkTargetRequest {
  target_id: string | null;
}

export interface LinkTargetResponse {
  id: string;
  target_id: string;
}

export interface EvidenceRecordItem {
  id: string;
  target_id?: string | null;
  source_tool: string;
  evidence_type: string;
  source_execution_id?: string | null;
  confidence: number;
  observed_at?: string | null;
  expires_at?: string | null;
  raw_evidence?: Record<string, unknown>;
}

export interface FreshnessSummary {
  fresh_count: number;
  stale_count: number;
  expired_count: number;
  has_stale_or_expired: boolean;
}

export interface RevalidateResponse {
  status: string;
  version_id: string;
  scan_id?: string | null;
  scan_age_days?: number | null;
  revalidated_count: number;
  dormant_count: number;
  timestamp: string;
}

export const ARCHETYPE_OPTIONS: {
  id: ArchetypeId;
  label: string;
  description: string;
}[] = [
  {
    id: 'three_tier_web',
    label: 'Three-Tier Web',
    description: 'Classic web frontend, application API tier, and relational/cache data stores.',
  },
  {
    id: 'cloud_native_microservices',
    label: 'Cloud-Native Microservices',
    description: 'API gateway, containerized services, message brokers, and managed cloud stores.',
  },
  {
    id: 'iot_embedded_device',
    label: 'IoT & Embedded Device',
    description: 'Edge hardware, local radio/bus interfaces, firmware, and cloud telemetry.',
  },
  {
    id: 'enterprise_corporate_ad',
    label: 'Enterprise Corporate AD',
    description: 'Identity directory, internal workstations, domain controllers, and SaaS bridges.',
  },
];
