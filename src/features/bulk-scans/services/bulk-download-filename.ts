/**
 * Pure helpers for Bulk Scan download filenames (no app imports so they can be unit-tested).
 * Mirrors backend `generate_bulk_report_filename` in app/services/reports/filenames.py:
 *   pentoolkit-bulk-scan-{report|findings}-{org-slug|personal}-{YYYY-MM-DD}-{id8}.{ext}
 */

export type BulkExportFormat = 'pdf' | 'csv' | 'json' | 'html';

/** Extract the filename from a Content-Disposition header; '' when absent/malformed. */
export function parseContentDispositionFilename(disposition?: unknown): string {
  if (typeof disposition !== 'string' || !disposition.trim()) return '';
  const utf8 = disposition.match(/filename\*\s*=\s*(?:UTF-8|utf-8)''([^;\s]+)/i);
  if (utf8?.[1]) {
    try {
      return sanitizeDownloadName(decodeURIComponent(utf8[1]));
    } catch {
      /* fall through */
    }
  }
  const quoted = disposition.match(/filename\s*=\s*"([^"]+)"/i);
  if (quoted?.[1]) return sanitizeDownloadName(quoted[1]);
  const bare = disposition.match(/filename\s*=\s*([^;\s"]+)/i);
  if (bare?.[1]) return sanitizeDownloadName(bare[1]);
  return '';
}

/** Strip path separators / control chars so a header can never choose a directory. */
export function sanitizeDownloadName(name: string): string {
  // eslint-disable-next-line no-control-regex
  const cleaned = name.trim().replace(/[\\/\u0000-\u001f]/g, '_').replace(/^\.+/, '');
  return cleaned.slice(0, 200);
}

export function bulkId8(id: string): string {
  const clean = String(id ?? '').replace('bulk:', '').toLowerCase().replace(/[^a-z0-9]/g, '');
  return clean.slice(-8) || 'unknown';
}

function slug(value?: string | null): string {
  const s = String(value ?? '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  return s.slice(0, 60).replace(/-+$/, '');
}

function utcDate(value?: string | Date | null): string {
  const d = value ? new Date(value) : new Date();
  return (Number.isNaN(d.getTime()) ? new Date() : d).toISOString().slice(0, 10);
}

/** Client-side fallback in the canonical format (used only if the server sends no usable header). */
export function buildBulkFallbackFilename(
  id: string,
  format: BulkExportFormat,
  meta?: { orgSlug?: string | null; completedAt?: string | Date | null },
): string {
  const kind = format === 'csv' ? 'findings' : 'report';
  return `pentoolkit-bulk-scan-${kind}-${slug(meta?.orgSlug) || 'personal'}-${utcDate(meta?.completedAt)}-${bulkId8(id)}.${format}`;
}

/** Server filename when present, otherwise the canonical fallback. */
export function resolveBulkDownloadFilename(
  disposition: unknown,
  id: string,
  format: BulkExportFormat,
  meta?: { orgSlug?: string | null; completedAt?: string | Date | null },
): string {
  return parseContentDispositionFilename(disposition) || buildBulkFallbackFilename(id, format, meta);
}
