// Path: src/features/pqc/types.ts
// TypeScript models for Post-Quantum Cryptography (PQC) Readiness module.

export type DataSensitivity = 'confidential' | 'restricted' | 'internal';
export type ExposureLevel = 'internet_facing' | 'device' | 'internal';
export type PolicyPackId = 'nist_ir_8547' | 'cnsa_2_0' | 'india_dst_2026';
export type PqcTargetType = 'repository' | 'zip' | 'endpoint' | 'keystore' | 'certificate';
export type PqcScanStatus = 'queued' | 'running' | 'completed' | 'failed';
export type PqcFindingStatus = 'open' | 'in_review' | 'accepted_risk' | 'false_positive' | 'fixed';
export type PqcExportFormat = 'cbom' | 'sarif' | 'docx' | 'pdf' | 'csv' | 'xlsx';

export interface PqcProject {
  id: string;
  name: string;
  created_at: string;
  data_sensitivity: DataSensitivity | string;
  secrecy_lifetime_years: number;
  exposure_level: ExposureLevel | string;
  migration_time_years: number;
  policy_pack_id: PolicyPackId | string;
}

export interface PqcProjectCreate {
  name: string;
  data_sensitivity?: DataSensitivity;
  secrecy_lifetime_years?: number;
  exposure_level?: ExposureLevel;
  migration_time_years?: number;
  policy_pack_id?: PolicyPackId;
}

export interface PqcProjectUpdate {
  name?: string;
  data_sensitivity?: DataSensitivity;
  secrecy_lifetime_years?: number;
  exposure_level?: ExposureLevel;
  migration_time_years?: number;
  policy_pack_id?: PolicyPackId;
}

export interface PqcProjectPage {
  items: PqcProject[];
  total: number;
  limit: number;
  offset: number;
}

export interface PqcTarget {
  id: string;
  project_id: string;
  type: PqcTargetType | string;
  label: string;
  location: string;
  status: string;
  created_at: string;
}

export interface PqcTargetPage {
  items: PqcTarget[];
  total: number;
}

export interface GitValidationRequest {
  provider: 'github' | 'gitlab';
  repo_url: string;
  token?: string;
}

export interface GitValidationResponse {
  valid: boolean;
  branches: string[];
  default_branch: string;
}

export interface PqcScan {
  id: string;
  project_id: string;
  target_id: string;
  source: string;
  input_sha256: string;
  status: PqcScanStatus;
  stage: string;
  created_at: string;
  finished_at: string | null;
  attempt_count: number;
  error_code: string | null;
  engine_version: string;
  cleanup_status: 'pending' | 'completed' | 'failed';
  inputs_snapshot?: Record<string, unknown> | null;
  coverage_matrix?: Record<string, unknown> | null;
}

export interface PqcScanPage {
  items: PqcScan[];
  total: number;
  limit: number;
  offset: number;
}

export interface PqcOccurrence {
  id: string;
  project_id: string;
  scan_id: string;
  target_id: string;
  asset_id: string;
  location_type: string;
  location: Record<string, unknown>;
  provenance: Record<string, unknown>;
  evidence: Record<string, unknown>;
  created_at: string;
}

export interface PqcOccurrencePage {
  items: PqcOccurrence[];
  total: number;
  limit: number;
  offset: number;
}

export interface PqcCryptoAsset {
  id: string;
  project_id: string;
  asset_type: string;
  stable_key: string | null;
  fingerprint_sha256: string | null;
  facts: Record<string, unknown>;
}

export interface PqcCryptoAssetPage {
  items: PqcCryptoAsset[];
  total: number;
  limit: number;
  offset: number;
}

export interface PqcAssessmentSummary {
  id: string;
  policy_pack_id: string;
  policy_version: string;
  classification: string;
  quantum_risk_score: number;
  migration_deadline_year: number | null;
  details: Record<string, unknown>;
}

export interface PqcFindingTriageEvent {
  id: string;
  finding_id: string;
  from_status: string;
  to_status: string;
  reason: string;
  actor: string;
  expires_at: string | null;
  created_at: string;
}

export interface PqcFindingTriageRequest {
  status: PqcFindingStatus;
  reason: string;
  actor?: string;
  expires_at?: string | null;
}

export interface PqcFinding {
  id: string;
  organization_id: string;
  project_id: string;
  scan_id: string;
  asset_id: string;
  occurrence_id: string | null;
  rule_id: string;
  severity: string;
  status: string;
  details: Record<string, unknown>;
  triage_reason: string | null;
  triage_actor: string | null;
  triage_expires_at: string | null;
  triaged_at: string | null;
  assessment: PqcAssessmentSummary | null;
  created_at: string;
}

export interface PqcFindingDetail extends PqcFinding {
  occurrence: {
    id: string;
    location_type: string;
    location: Record<string, unknown>;
    provenance: Record<string, unknown>;
    evidence: Record<string, unknown>;
  } | null;
  triage_history: PqcFindingTriageEvent[];
}

export interface PqcFindingListResponse {
  items: PqcFinding[];
  total: number;
  limit: number;
  offset: number;
}

export interface PqcCodeFixRequest {
  target_pqc?: string | null;
  model_id?: string | null;
}

export interface PqcCodeFixResponse {
  finding_id: string;
  language: string;
  rule_id: string;
  algorithm: string;
  target_pqc: string;
  replacement_code: string;
  diff: string;
  explanation: string;
  required_libraries: string[];
  libraries: string[];
  model_id: string;
  is_fallback: boolean;
}

export interface PqcDiffSummary {
  new_count: number;
  fixed_count: number;
  unchanged_count: number;
  baseline_risk_score: number;
  current_risk_score: number;
  risk_delta: number;
}

export interface PqcDiffItem {
  change_type: string;
  finding_id: string | null;
  rule_id: string;
  severity: string;
  classification: string;
  quantum_risk_score: number;
  asset_stable_key: string | null;
  asset_type: string;
  location_type: string | null;
  location: Record<string, unknown>;
  evidence: Record<string, unknown>;
}

export interface PqcScanDiff {
  baseline_scan_id: string | null;
  current_scan_id: string;
  summary: PqcDiffSummary;
  new_findings: PqcDiffItem[];
  fixed_findings: PqcDiffItem[];
  unchanged_findings: PqcDiffItem[];
}

export interface PqcReadinessResponse {
  score?: number;
  readiness_score?: number;
  grade?: string;
  total_assets?: number;
  quantum_vulnerable_count?: number;
  quantum_safe_count?: number;
  policy_pack_id?: string;
  [key: string]: unknown;
}
