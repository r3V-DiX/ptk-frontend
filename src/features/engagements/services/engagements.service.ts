// src/features/engagements/services/engagements.service.ts

import { ptkClient } from "@/lib/api/client";

export interface Engagement {
  id:                    string;
  user_id:               string;
  client_id:             string | null;
  name:                  string;
  type:                  string;
  status:                "scoping" | "active" | "review" | "delivered" | "archived";
  scope_targets:         string[];
  scope_exclusions:      string[];
  rules_of_engagement:   string | null;
  start_date:            string | null;
  end_date:              string | null;
  report_title:          string | null;
  report_status:         "not_started" | "draft" | "review" | "delivered";
  executive_summary:     string | null;
  scope_description:     string | null;
  methodology_notes:     string | null;
  report_findings_config:Record<string, any> | null;
  retest_of_id:          string | null;
  created_at:            string;
  updated_at:            string | null;
}

export interface EngagementSummary {
  engagement_id:    string;
  scan_count:       number;
  total_findings:   number;
  auto_findings:    number;
  manual_findings:  number;
  open_by_severity: { critical: number; high: number; medium: number; low: number; info: number };
  report_status:    string;
}

export interface CreateEngagementDto {
  name:                  string;
  client_id?:            string;
  type?:                 string;
  start_date?:           string;
  end_date?:             string;
  scope_targets?:        string[];
  scope_exclusions?:     string[];
  rules_of_engagement?:  string;
}

export interface UpdateEngagementDto extends Partial<{
  name:                  string;
  status:                string;
  type:                  string;
  start_date:            string;
  end_date:              string;
  scope_targets:         string[];
  scope_exclusions:      string[];
  rules_of_engagement:   string;
  report_title:          string;
  executive_summary:     string;
  scope_description:     string;
  methodology_notes:     string;
  report_findings_config:Record<string, any>;
}> {}

export const EngagementsService = {
  listAll: (params?: { status?: string; client_id?: string }) =>
    ptkClient.get<Engagement[]>("/api/v1/engagements/", { params }),

  get: (id: string) =>
    ptkClient.get<Engagement>(`/api/v1/engagements/${id}/`),

  getSummary: (id: string) =>
    ptkClient.get<EngagementSummary>(`/api/v1/engagements/${id}/summary`),

  getReportData: (id: string) =>
    ptkClient.get(`/api/v1/engagements/${id}/report`),

  create: (data: CreateEngagementDto) =>
    ptkClient.post<Engagement>("/api/v1/engagements/", data),

  update: (id: string, data: UpdateEngagementDto) =>
    ptkClient.patch<Engagement>(`/api/v1/engagements/${id}/`, data),

  draftSummary: (id: string) =>
    ptkClient.post(`/api/v1/engagements/${id}/report/draft-summary`),

  saveExecSummary: (id: string, text: string) =>
    ptkClient.patch(`/api/v1/engagements/${id}/report/executive-summary`, { executive_summary: text }),

  generateReport: (
    id: string,
    format: string,
    includedAutoFindingIds?: string[],
    includedManualFindingIds?: string[],
  ) =>
    ptkClient.post(`/api/v1/engagements/${id}/report/generate`, {
      format,
      ...(includedAutoFindingIds   !== undefined && { included_finding_ids:        includedAutoFindingIds }),
      ...(includedManualFindingIds !== undefined && { included_manual_finding_ids: includedManualFindingIds }),
    }),

  delete: (id: string) =>
    ptkClient.delete(`/api/v1/engagements/${id}/`),

  downloadReport: (id: string, format: string) =>
    ptkClient.get(`/api/v1/engagements/${id}/report/download/${format}`),

  // ── Linked scans ─────────────────────────────────────────────────────────────
  listLinkedScans: (id: string, params?: { limit?: number; offset?: number }) =>
    ptkClient.get(`/api/v1/engagements/${id}/scans`, { params }),

  linkScan: (id: string, scanId: string) =>
    ptkClient.post(`/api/v1/engagements/${id}/scans`, { scan_id: scanId }),

  unlinkScan: (id: string, scanId: string) =>
    ptkClient.delete(`/api/v1/engagements/${id}/scans/${scanId}`),

  getFindingsForReport: (id: string) =>
    ptkClient.get(`/api/v1/engagements/${id}/findings-for-report`),
};

export const ManualFindingsService = {
  create: (engagementId: string, data: any) =>
    ptkClient.post(`/api/v1/engagements/${engagementId}/manual-findings/`, data),

  listAll: (engagementId: string, params?: { severity?: string; status?: string }) =>
    ptkClient.get(`/api/v1/engagements/${engagementId}/manual-findings/`, { params }),

  get:    (id: string) => ptkClient.get(`/api/v1/manual-findings/${id}/`),
  update: (id: string, data: any) => ptkClient.patch(`/api/v1/manual-findings/${id}/`, data),
  delete: (id: string) => ptkClient.delete(`/api/v1/manual-findings/${id}/`),

  // ── AI draft ───────────────────────────────────────────────────────────────
  // Calls POST /api/v1/manual-findings/ai-draft
  // Returns a full structured finding JSON from Bedrock (Claude Haiku 4.5)
  aiDraft: (engagementId: string, rawNotes: string, engagementContext?: string) =>
    ptkClient.post("/api/v1/manual-findings/ai-draft", {
      engagement_id:      engagementId,
      raw_notes:          rawNotes,
      engagement_context: engagementContext,
    }),
};