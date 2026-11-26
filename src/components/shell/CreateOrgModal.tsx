'use client';

import { useState, useRef, useCallback } from 'react';
import { Loader2, UploadCloud, X, Image as ImageIcon } from 'lucide-react';
import { orgService } from '@/features/orgs/services/org.service';
import { OrgAvatar } from '@/components/ui/ptk/OrgAvatar';
import { useAuth } from '@/contexts/auth-context';
import { isPublicEmailDomain } from '@/lib/auth/emailDomain';
import { extractApiError } from '@/lib/utils/api-error';
import { ErrorRetryBanner } from '@/components/ui/ErrorRetryBanner';

import { processLogoImageFile } from '@/lib/utils/image';

// ─── CreateOrgModal ──────────────────────────────────────────────────────────
// Modal that creates a V2 organization with optional branding logo upload.
// Shared by OrgSwitcher and onboarding triggers.

interface CreateOrgModalProps {
  onClose:   () => void;
  /** Receives the created org's real name/logo so the switch animation never relies on stale list data. */
  onCreated: (orgId: string, org: { name: string; logoUrl: string | null }) => void;
}

export function CreateOrgModal({ onClose, onCreated }: CreateOrgModalProps) {
  const { user, isPlatformAdmin } = useAuth();
  const [name, setName] = useState('');
  const [logoUrl, setLogoUrl] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const nameRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const isPublicEmail = isPublicEmailDomain(user?.email);

  const handleLogoFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setErr(null);
      const dataUri = await processLogoImageFile(file);
      setLogoUrl(dataUri);
    } catch (err: unknown) {
      setErr(err instanceof Error ? err.message : 'Failed to process logo image.');
    }
  };

  const removeLogo = () => {
    setLogoUrl(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const submit = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    setErr(null);
    try {
      const result = await orgService.createV2Org({
        name: name.trim(),
        description: null,
        logo_url: logoUrl,
        plan: null,
        data_residency: null,
      });
      onCreated(result.orgId, {
        name: result.org.name || name.trim(),
        logoUrl: result.org.logo_url ?? logoUrl,
      });
    } catch (ex: unknown) {
      setErr(extractApiError(ex, 'Failed to create organization'));
    } finally {
      setSaving(false);
    }
  }, [name, logoUrl, onCreated]);

  return (
    <div
      className="fixed inset-0 z-[var(--z-dialog)] bg-[var(--bg-overlay)] backdrop-blur-xs flex items-center justify-center p-4 animate-fadeUp"
      onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div className="bg-[var(--bg-card)] rounded-2xl border border-[var(--border-default)] shadow-xl p-6 w-full max-w-md space-y-5">
        <div className="flex items-start justify-between pb-3 border-b border-[var(--border-subtle)]">
          <div>
            <h2 className="text-base font-bold text-[var(--text-primary)] m-0">
              Create Organization
            </h2>
            <p className="text-xs text-[var(--text-muted)] mt-1">
              Teams in an organization share scans, targets, reports, and AI insights.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="text-[var(--text-muted)] hover:text-[var(--text-primary)] p-1 rounded-lg hover:bg-[var(--bg-hover)] transition-colors cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>

        {isPublicEmail && !isPlatformAdmin ? (
          <div className="space-y-4">
            <div className="p-4 rounded-xl bg-[var(--sev-high-bg)] border border-[var(--sev-high-border)] text-xs text-[var(--sev-high-text)] leading-relaxed">
              <p className="font-semibold text-sm mb-1 text-[var(--text-primary)]">Corporate Email Required</p>
              Creating a Business Organization requires a corporate work email (e.g., @yourcompany.com). Accounts registered with consumer email providers are restricted to Individual Personal Workspaces.
            </div>
            <div className="flex items-center justify-end pt-3 border-t border-[var(--border-subtle)]">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs font-semibold rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] hover:bg-[var(--bg-hover)] text-[var(--text-secondary)] transition-all cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        ) : (
        <form onSubmit={submit} className="space-y-4">
          {/* Logo Branding Section */}
          <div>
            <label className="block text-[11px] font-bold text-[var(--text-secondary)] mb-2 uppercase tracking-wider">
              Company Logo (Optional)
            </label>
            <div className="flex items-center gap-4 p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)]">
              <OrgAvatar name={name || 'Org'} logoUrl={logoUrl} size={50} showDot={false} />
              
              <div className="flex-1 min-w-0 space-y-1.5">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--bg-card)] border border-[var(--border-default)] hover:border-[var(--accent-primary)] text-xs font-semibold text-[var(--text-primary)] transition-all cursor-pointer shadow-2xs"
                  >
                    <UploadCloud size={13} className="text-[var(--accent-primary-text)]" />
                    {logoUrl ? 'Change Logo' : 'Upload Logo'}
                  </button>
                  {logoUrl && (
                    <button
                      type="button"
                      onClick={removeLogo}
                      className="px-2 py-1.5 rounded-lg text-xs font-medium text-[var(--sev-critical-text)] hover:bg-[var(--sev-critical-bg)] transition-colors cursor-pointer"
                    >
                      Remove
                    </button>
                  )}
                </div>
                <p className="text-[10px] text-[var(--text-muted)] leading-tight m-0">
                  Square PNG, JPG, SVG or WebP up to 2MB.
                </p>
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/svg+xml"
                onChange={handleLogoFile}
                className="hidden"
              />
            </div>
          </div>

          {/* Organization Name Field */}
          <div>
            <label className="block text-[11px] font-bold text-[var(--text-secondary)] mb-1.5 uppercase tracking-wider">
              Organization Name <span className="text-[var(--status-error)]">*</span>
            </label>
            <input
              ref={nameRef}
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="e.g., Acme Security Corp"
              maxLength={80}
              required
              autoFocus
              className="w-full px-3.5 py-2 text-xs font-medium rounded-xl border border-[var(--border-default)] focus:border-[var(--accent-primary)] bg-[var(--bg-input)] text-[var(--text-primary)] outline-none transition-all"
            />
            <p className="text-[10px] text-[var(--text-muted)] mt-1.5">
              URL slug will be auto-generated from the name.
            </p>
          </div>

          {err && <ErrorRetryBanner error={err} compact showRequestId={false} />}

          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-[var(--border-subtle)]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] hover:bg-[var(--bg-hover)] text-[var(--text-secondary)] transition-all cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || !name.trim()}
              className="inline-flex items-center gap-2 px-5 py-2 text-xs font-bold rounded-xl bg-[var(--accent-primary)] hover:opacity-90 text-[var(--text-inverse)] shadow-sm disabled:opacity-50 transition-all cursor-pointer"
            >
              {saving && <Loader2 size={13} className="animate-spin" />}
              Create Workspace
            </button>
          </div>
        </form>
        )}
      </div>
    </div>
  );
}

export default CreateOrgModal;
