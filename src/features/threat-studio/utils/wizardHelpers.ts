/**
 * Pure helpers for the Threat Studio create/import wizard.
 */

import type { ImportFormat } from '../types/threatStudio';

export const MAX_IMPORT_BYTES = 10 * 1024 * 1024; // 10 MB

export function isViewerRole(orgRole: string | null | undefined): boolean {
  return String(orgRole || '').trim().toLowerCase() === 'viewer';
}

export function guessImportFormat(rawText: string): ImportFormat {
  const trimmed = rawText.trim();
  if (!trimmed) return 'openapi';
  try {
    const parsed = JSON.parse(trimmed) as Record<string, unknown>;
    if (parsed && typeof parsed === 'object') {
      if ('openapi' in parsed || 'swagger' in parsed || 'paths' in parsed) {
        return 'openapi';
      }
      if ('otmVersion' in parsed || ('components' in parsed && 'dataflows' in parsed)) {
        return 'otm';
      }
      if ('summary' in parsed && 'detail' in parsed) {
        return 'threat_dragon';
      }
    }
  } catch {
    // Non-JSON (e.g. YAML OpenAPI)
  }
  return 'openapi';
}

export function validateImportPayload(rawText: string): {
  valid: boolean;
  error?: string;
  parsed?: unknown;
} {
  const byteLength = new TextEncoder().encode(rawText).length;
  if (byteLength > MAX_IMPORT_BYTES) {
    return { valid: false, error: 'File exceeds the 10 MB size limit.' };
  }
  if (!rawText.trim()) {
    return { valid: false, error: 'Please select a file or paste JSON/OpenAPI content.' };
  }
  try {
    const parsed = JSON.parse(rawText);
    return { valid: true, parsed };
  } catch {
    return { valid: false, error: 'Invalid JSON. Please provide valid JSON content.' };
  }
}
