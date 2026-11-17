'use client';

import React, { useRef } from 'react';
import { UploadCloud } from 'lucide-react';
import { OrgAvatar } from '@/components/ui/ptk/OrgAvatar';
import { processLogoImageFile } from '@/lib/utils/image';

export interface OrgLogoUploadProps {
  orgName: string;
  logoUrl: string | null;
  onLogoChange: (url: string | null) => void;
  onError: (err: string | null) => void;
  disabled?: boolean;
}

export function OrgLogoUpload({
  orgName,
  logoUrl,
  onLogoChange,
  onError,
  disabled = false,
}: OrgLogoUploadProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      onError(null);
      const dataUri = await processLogoImageFile(file);
      onLogoChange(dataUri);
    } catch (err: unknown) {
      onError(err instanceof Error ? err.message : 'Failed to process logo image.');
    }
  };

  const removeLogo = () => {
    onLogoChange(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  return (
    <div className="flex items-center gap-4 p-3 rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)]/50">
      <OrgAvatar name={orgName || 'Organization'} logoUrl={logoUrl} size={48} showDot={false} className="rounded-xl shrink-0" />
      <div className="flex flex-col gap-1.5 flex-1 min-w-0">
        <label className="text-xs font-semibold text-foreground uppercase tracking-wider">
          Organization Logo (Optional)
        </label>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={disabled}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--bg-card)] border border-[var(--border-default)] hover:border-[var(--accent-primary)] text-xs font-semibold text-[var(--text-primary)] hover:text-[var(--accent-primary)] transition-all cursor-pointer shadow-2xs"
          >
            <UploadCloud size={13} className="text-[var(--accent-primary-text)]" />
            {logoUrl ? 'Change Logo' : 'Upload Company Logo'}
          </button>
          {logoUrl && (
            <button
              type="button"
              onClick={removeLogo}
              disabled={disabled}
              className="px-2 py-1.5 rounded-lg text-xs font-medium text-[var(--sev-critical-text)] hover:bg-[var(--sev-critical-bg)] transition-colors cursor-pointer"
            >
              Remove
            </button>
          )}
        </div>
        <p className="text-[11px] text-muted-foreground m-0">
          Optional square image up to 2MB (PNG, JPG, SVG, WebP).
        </p>
      </div>
      <input
        ref={fileInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/svg+xml"
        onChange={handleLogoUpload}
        className="hidden"
      />
    </div>
  );
}

export default OrgLogoUpload;
