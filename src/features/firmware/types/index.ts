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
  error_message?: string;
  created_at: string;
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

export interface FirmwareEntropyData {
  audit_id: string;
  average_entropy: number;
  highest_entropy_block: number;
  data_points: FirmwareEntropyPoint[];
  detected_partitions: any[];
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
  type: 'file' | 'directory';
  category?: string;
  size?: number;
  children?: FileTreeNode[];
}

export interface ComplianceClause {
  clause_id: string;
  title: string;
  framework_ref: string;
  status: 'PASS' | 'FAIL' | 'WARN';
  description: string;
  evidence: string;
  remediation?: string | null;
  is_mandatory: boolean;
}

export interface ComplianceFramework {
  framework_id: 'cra' | 'nist_8259a' | 'etsi_303645' | string;
  name: string;
  authority: string;
  scope: string;
  score: number;
  status: 'Compliant' | 'Partially Compliant' | 'Non-Compliant';
  clauses: ComplianceClause[];
}

export interface FirmwareComplianceSummary {
  total_clauses: number;
  passed_clauses: number;
  warn_clauses: number;
  failed_clauses: number;
  frameworks_count: number;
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
  readiness_status: 'Compliant' | 'Partially Compliant' | 'Non-Compliant' | 'Remediation Required';
  summary: FirmwareComplianceSummary;
  frameworks: ComplianceFramework[];
}

export interface ComplianceOverview {
  total_audited_assets: number;
  average_compliance_score: number;
  compliant_assets_count: number;
  non_compliant_assets_count: number;
  framework_averages: {
    cra: number;
    nist_8259a: number;
    etsi_303645: number;
    [key: string]: number;
  };
  asset_evaluations: FirmwareComplianceMatrix[];
}

