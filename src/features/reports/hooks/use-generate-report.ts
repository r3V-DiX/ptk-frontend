/**
 * src/features/reports/hooks/use-generate-report.ts
 *
 * TanStack Query mutation hook for submitting V2 asynchronous report generation requests.
 * (FE-V2-REPORTS-1)
 */

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { generateReport } from '../services/reports.service';
import type { GenerateReportData, GenerateReportOptions, ReportFormat } from '../types';
import { sessionStore } from '@/lib/store/sessionStore';

export interface GenerateReportParams {
  scanId: string;
  format?: ReportFormat;
  options?: GenerateReportOptions;
}

export function useGenerateReport(orgId?: string | null) {
  const queryClient = useQueryClient();
  const effectiveOrgId = (orgId ?? sessionStore.getActiveOrgId()) || '';

  return useMutation<GenerateReportData, Error, GenerateReportParams>({
    mutationFn: async ({ scanId, format = 'html', options }) => {
      if (!scanId) {
        throw new Error('Scan ID is required to generate report');
      }
      return generateReport(scanId, format, options);
    },
    onSuccess: (data, variables) => {
      const { scanId } = variables;
      // Invalidate authoritative report-status query for this specific org + scan
      queryClient.invalidateQueries({
        queryKey: ['report-status', effectiveOrgId, scanId],
      });
      // Invalidate Reports list and summary queries
      queryClient.invalidateQueries({
        queryKey: ['reports-list'],
      });
      queryClient.invalidateQueries({
        queryKey: ['reports-summary'],
      });
      // Invalidate relevant scan detail cache
      queryClient.invalidateQueries({
        queryKey: ['scan', scanId],
      });
      queryClient.invalidateQueries({
        queryKey: ['scans'],
      });
    },
  });
}
