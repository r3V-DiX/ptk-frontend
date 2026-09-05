/**
 * src/features/firmware/types/index.ts
 *
 * TypeScript domain definitions for the IoT & Firmware Security Lab.
 */

export interface FirmwareAsset {
  id: string;
  org_id: string;
  user_id: string;
  filename: string;
  original_filename: string;
  vendor?: string;
  device_model?: string;
  version?: string;
  architecture?: string;
  endianness?: string;
  file_size: number;
  sha256: string;
  md5?: string;
  magic_type?: string;
  last_audit_id?: string;
  last_risk_score?: number;
  created_at: string;
  updated_at: string;
}

export interface FirmwareAudit {
  id: string;
  asset_id: string;
  org_id: string;
  user_id: string;
  profile: string;
  status: 'pending' | 'extracting' | 'analyzing' | 'completed' | 'failed' | 'cancelled';
  progress_percentage: number;
  current_stage?: string;
  risk_score: number;
  total_findings: number;
  critical_findings: number;
  high_findings: number;
  medium_findings: number;
  low_findings: number;
  info_findings: number;
  secrets_count: number;
  shadow_hashes_count: number;
  private_keys_count: number;
  binary_mitigations_pass_rate?: number;
  total_cves: number;
  total_sbom_components: number;
  unpacked_files_count: number;
  started_at?: string;
  completed_at?: string;
  duration_seconds?: number;
  execution_logs?: Array<{ timestamp: string; stage: number; level: string; message: string }>;
  filesystem_tree?: FileTreeNode[];
  rootfs_archive_path?: string;
  workspace_retained_until?: string;
  error_message?: string;
  created_at: string;
  asset?: FirmwareAsset;
}

export interface FirmwareFinding {
  id: string;
  audit_id: string;
  asset_id: string;
  org_id: string;
  title: string;
  severity: 'critical' | 'high' | 'medium' | 'low' | 'info';
  category: string;
  cwe?: string;
  cvss?: number;
  description?: string;
  file_path?: string;
  line_number?: number;
  evidence_snippet?: string;
  remediation?: string;
  created_at: string;
}

export interface DangerousFunctionInfo {
  name: string;
  category: string;
  cwe: string;
  severity: 'critical' | 'high' | 'medium' | 'low';
  base_cvss?: number;
  safe_alternative?: string;
  description?: string;
  remediation?: string;
  count: number;
  offsets?: string[];
  detection_method?: string;
}

export interface FirmwareBinaryMitigation {
  id: string;
  audit_id: string;
  file_path: string;
  binary_name: string;
  architecture?: string;
  canary: boolean;
  nx: boolean;
  pie: string;
  relro: string;
  rpath: boolean;
  fortify: boolean;
  risk_level: 'critical' | 'high' | 'medium' | 'low';
  memory_safety_score?: number;
  unsafe_calls_count?: number;
  dangerous_functions?: DangerousFunctionInfo[];
  created_at: string;
}

export interface FirmwareSBOMPackage {
  id: string;
  audit_id: string;
  package_name: string;
  version?: string;
  package_type?: string;
  license?: string;
  purl?: string;
  cve_count: number;
  cve_list: Array<{
    cve_id: string;
    severity: string;
    cvss: number;
    description: string;
  }>;
  created_at: string;
}

export interface FirmwareEntropyPoint {
  offset: number;
  entropy: number;
  annotation: string;
}

export interface FirmwarePartition {
  name: string;
  offset: number;
  hex_offset: string;
  size?: number;
  size_human?: string;
  type?: 'filesystem' | 'kernel' | 'bootloader' | 'compressed' | 'archive' | 'device_tree' | 'header' | 'security' | 'raw' | string;
  description: string;
  entropy_class?: string;
}

export interface FirmwareEntropyData {
  audit_id: string;
  average_entropy: number;
  highest_entropy_block: number;
  data_points: FirmwareEntropyPoint[];
  detected_partitions: FirmwarePartition[];
}

export interface FirmwareStats {
  total_assets: number;
  total_audits: number;
  average_risk_score: number;
  critical_secrets_detected: number;
  vulnerable_components_detected: number;
  mitigations_pass_rate_avg: number;
}

export interface FileTreeNode {
  name: string;
  path: string;
  type: 'file' | 'directory' | 'symlink';
  category?: string;
  size?: number;
  permissions?: string;
  symlink_target?: string;
  is_suid?: boolean;
  is_sgid?: boolean;
  children?: FileTreeNode[];
}

export interface FileContentResponse {
  audit_id: string;
  path: string;
  filename: string;
  size: number;
  category: string;
  is_binary: boolean;
  is_truncated: boolean;
  line_count: number;
  content?: string;
  encoding?: string;
}

export interface WorkspaceStatusResponse {
  audit_id: string;
  workspace_active: boolean;
  archive_exists: boolean;
  workspace_path?: string;
  archive_path?: string;
  retained_until?: string;
  unpacked_files_count: number;
}

export interface ExtractorCapabilitiesResponse {
  binwalk_available: boolean;
  sasquatch_available: boolean;
  unsquashfs_available: boolean;
  jefferson_available: boolean;
  ubi_reader_available: boolean;
  cramfs_available: boolean;
  sevenzip_available: boolean;
  cpio_available: boolean;
  tar_available: boolean;
  installed_extractors: string[];
  missing_extractors: string[];
}

export interface ComplianceClause {
  clause_id: string;
  title: string;
  framework_ref: string;
  status: 'PASS' | 'FAIL' | 'WARN' | string;
  description: string;
  evidence: string;
  remediation?: string | null;
  is_mandatory: boolean;
  non_compliant_items?: string[] | null;
}

export interface ComplianceFramework {
  framework_id: string;
  name: string;
  authority: string;
  scope: string;
  score: number;
  status: string;
  clauses: ComplianceClause[];
}

export interface FirmwareComplianceMatrix {
  audit_id: string;
  asset_id: string;
  asset_filename: string;
  device_vendor: string;
  device_model: string;
  device_version: string;
  audit_created_at?: string;
  overall_readiness_score: number;
  readiness_status: string;
  summary: {
    total_clauses: number;
    passed_clauses: number;
    warn_clauses: number;
    failed_clauses: number;
    frameworks_count: number;
  };
  frameworks: ComplianceFramework[];
}

export interface ComplianceOverview {
  total_audited_assets: number;
  average_compliance_score: number;
  compliant_assets_count: number;
  non_compliant_assets_count: number;
  framework_averages: Record<string, number>;
  asset_evaluations: FirmwareComplianceMatrix[];
}

export interface ChunkedUploadInitRequest {
  filename: string;
  total_size: number;
  chunk_size?: number;
  vendor?: string;
  device_model?: string;
  version?: string;
  architecture?: string;
  auto_audit?: boolean;
}

export interface ChunkedUploadInitResponse {
  upload_id: string;
  chunk_size: number;
  total_chunks: number;
  expires_at: string;
}

export interface ChunkUploadResponse {
  chunk_index: number;
  status: string;
  uploaded_chunks_count: number;
  total_chunks: number;
  progress_percent: number;
}

export interface ChunkedUploadStatusResponse {
  upload_id: string;
  status: string;
  uploaded_chunks: number[];
  missing_chunks: number[];
  total_chunks: number;
  progress_percent: number;
}

export interface AttackChainStep {
  step: number;
  phase: string;
  description: string;
  target: string;
  technique?: string;
}

export interface CompoundAttackChain {
  id: string;
  title: string;
  severity: 'critical' | 'high' | 'medium' | 'low';
  narrative: string;
  initial_access: string;
  privilege_escalation: string;
  impact: string;
  steps: AttackChainStep[];
  mitre_attack_ids: string[];
}

export interface ThreatVector {
  surface: string;
  risk_level: 'critical' | 'high' | 'medium' | 'low';
  vector: string;
  description: string;
  mitre_technique?: string;
}

export interface RemediationConfigPatch {
  file_path: string;
  description: string;
  current_content?: string;
  recommended_content?: string;
}

export interface RemediationCVEFix {
  cve_id: string;
  package_name: string;
  current_version: string;
  fixed_version: string;
  urgency: string;
  rationale: string;
}

export interface RemediationBlueprint {
  compiler_hardening_flags: string[];
  config_patches: RemediationConfigPatch[];
  prioritized_cve_fixes: RemediationCVEFix[];
  architectural_guidance: string;
}

export interface FirmwareAIInsight {
  id?: string;
  audit_id: string;
  executive_summary: string;
  overall_risk_verdict: string;
  attack_chains: CompoundAttackChain[];
  threat_vectors: ThreatVector[];
  remediation_blueprint: RemediationBlueprint;
  model_used: string;
  tokens_used: number;
  created_at?: string;
  updated_at?: string;
}

export interface FirmwareCopilotMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  related_findings?: string[];
  suggested_followups?: string[];
  model_used?: string;
}

export interface FirmwareCopilotResponse {
  answer: string;
  model_used: string;
  related_findings: string[];
  suggested_followups: string[];
}


