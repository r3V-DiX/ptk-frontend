import type { FirmwareAudit, FirmwareAsset } from '../types';

/**
 * Formats a firmware audit option label for dropdown pickers.
 * Format: [Vendor] [Model] v[Version] — [Filename] ([Date])
 * Example: "TP-Link Archer C7 v1.0.0 — archer_c7.bin (9/4/2026)"
 */
export function formatAuditOptionLabel(
  audit: FirmwareAudit,
  assets?: FirmwareAsset[] | Map<string, FirmwareAsset>
): string {
  const asset =
    audit.asset ||
    (assets instanceof Map
      ? assets.get(audit.asset_id)
      : Array.isArray(assets)
      ? assets.find((a) => a.id === audit.asset_id)
      : undefined);

  const dateStr = audit.created_at || audit.completed_at || asset?.created_at;
  let formattedDate = '';
  if (dateStr) {
    try {
      const d = new Date(dateStr);
      if (!isNaN(d.getTime())) {
        formattedDate = d.toLocaleDateString();
      }
    } catch {
      formattedDate = '';
    }
  }

  if (asset) {
    const vendor = asset.vendor?.trim() || 'Generic';
    const model = asset.device_model?.trim() || 'Embedded Device';
    const rawVersion = asset.version?.trim() || '1.0.0';
    const cleanVersion = rawVersion.replace(/^v+/i, '');
    const version = `v${cleanVersion || '1.0.0'}`;
    const filename = asset.filename?.trim() || asset.original_filename?.trim() || 'firmware.bin';
    const dateSuffix = formattedDate ? ` (${formattedDate})` : '';

    return `${vendor} ${model} ${version} — ${filename}${dateSuffix}`;
  }

  // Graceful fallback if asset record is not yet attached
  const dateSuffix = formattedDate ? ` (${formattedDate})` : '';
  return `${audit.id}${dateSuffix}`;
}
