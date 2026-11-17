'use client';

import { useState, useCallback, useEffect, useRef } from 'react';
import {
  FloppyDisk,
  Buildings,
  ArrowCounterClockwise,
  ShieldCheck,
  Fingerprint,
  Check,
  Copy,
  UploadSimple,
  Trash,
} from '@phosphor-icons/react';
import { orgService, type Org } from '../services/org.service';
import { OrgAvatar } from '@/components/ui/ptk/OrgAvatar';
import { useToast } from '@/contexts/toast-context';
import { useOrganizationPolicy } from '@/features/entitlements/hooks/use-organization-policy';
import { processLogoImageFile } from '@/lib/utils/image';

// ─── Edit form ────────────────────────────────────────────────────────────────

function EditForm({ org, onUpdated }: { org: Org; onUpdated: (u: Org) => void }) {
  const toast = useToast();
  const { data: policy } = useOrganizationPolicy(org.id);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [name, setName] = useState(org.name);
  const [logoUrl, setLogoUrl] = useState(org.logo_url ?? '');
  const [description, setDescription] = useState(org.description ?? '');
  const [website, setWebsite] = useState(org.website ?? '');
  const [industry, setIndustry] = useState(org.industry ?? '');
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState(false);

  const dirty =
    name !== org.name ||
    logoUrl !== (org.logo_url ?? '') ||
    description !== (org.description ?? '') ||
    website !== (org.website ?? '') ||
    industry !== (org.industry ?? '');

  const discard = () => {
    setName(org.name);
    setLogoUrl(org.logo_url ?? '');
    setDescription(org.description ?? '');
    setWebsite(org.website ?? '');
    setIndustry(org.industry ?? '');
    setErr(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
    toast.info('Changes discarded');
  };

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const dataUri = await processLogoImageFile(file);
      setLogoUrl(dataUri);
      toast.success('Logo loaded (click Save to apply)');
    } catch (err: unknown) {
      toast.error('Logo Upload Failed', err instanceof Error ? err.message : 'Failed to process logo image.');
    }
  };

  const removeLogo = () => {
    setLogoUrl('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const copyWorkspaceId = () => {
    navigator.clipboard.writeText(org.id);
    setCopiedId(true);
    toast.success('Workspace ID copied to clipboard');
    setTimeout(() => setCopiedId(false), 2000);
  };

  const save = useCallback(async () => {
    if (!name.trim()) return;
    setSaving(true);
    setErr(null);
    try {
      const updated = await orgService.updateOrg(org.id, {
        name: name.trim(),
        logo_url: logoUrl.trim() || undefined,
        description,
        website,
        industry,
      });
      onUpdated(updated);
      toast.success('Organization profile & branding updated successfully');
    } catch (e: unknown) {
      const ee = e as { error?: { detail?: string }; message?: string };
      setErr(ee?.error?.detail ?? ee?.message ?? 'Failed to update organization');
    } finally {
      setSaving(false);
    }
  }, [org.id, name, logoUrl, description, website, industry, onUpdated, toast]);

  // Keyboard shortcut: Cmd+S or Ctrl+S to save
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 's') {
        e.preventDefault();
        if (dirty && !saving && name.trim()) {
          save();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [dirty, saving, name, save]);

  return (
    <div className="space-y-6">
      {err && (
        <div className="p-4 rounded-xl bg-[var(--sev-high-bg)] border border-[var(--sev-high-border)] text-xs text-[var(--sev-high-text)] flex items-center justify-between">
          <span>{err}</span>
        </div>
      )}

      {/* ── Section 1: Brand & Logo Identity ── */}
      <div className="p-6 rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs space-y-5">
        <div className="pb-3 border-b border-[var(--border-subtle)]">
          <h3 className="text-sm font-bold text-[var(--text-primary)] m-0 flex items-center gap-2">
            <Buildings size={16} className="text-[var(--accent-primary-text)]" /> Company Logo &amp; Visual Identity
          </h3>
          <p className="text-xs text-[var(--text-muted)] mt-1">
            Displayed on executive dashboards, top navigation, and generated penetration testing reports.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5 p-4 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)]">
          <OrgAvatar name={name || org.name} logoUrl={logoUrl} size={70} showDot={false} />

          <div className="space-y-2 flex-1 min-w-0">
            <div className="flex items-center flex-wrap gap-2.5">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={saving}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[var(--bg-card)] border border-[var(--border-default)] hover:border-[var(--accent-primary)] text-xs font-semibold text-[var(--text-primary)] hover:text-[var(--accent-primary)] transition-all cursor-pointer shadow-2xs"
              >
                <UploadSimple size={14} weight="bold" className="text-[var(--accent-primary-text)]" />
                {logoUrl ? 'Change Company Logo' : 'Upload Company Logo'}
              </button>
              {logoUrl && (
                <button
                  type="button"
                  onClick={removeLogo}
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold text-[var(--sev-critical-text)] hover:bg-[var(--sev-critical-bg)] transition-colors cursor-pointer"
                >
                  <Trash size={14} /> Remove Logo
                </button>
              )}
            </div>
            <p className="text-[11px] text-[var(--text-muted)] m-0 leading-relaxed">
              Recommended 256×256px square image. Supported formats: PNG, JPG, SVG, WebP (max 2MB).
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
      </div>

      {/* ── Section 2: Organization Profile Attributes ── */}
      <div className="p-6 rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs space-y-5">
        <div className="flex items-center justify-between pb-3 border-b border-[var(--border-subtle)]">
          <div>
            <h3 className="text-sm font-bold text-[var(--text-primary)] m-0 flex items-center gap-2">
              <Buildings size={16} className="text-[var(--accent-primary-text)]" /> Organization Profile Details
            </h3>
            <p className="text-xs text-[var(--text-muted)] mt-1">
              Public branding, sector classification, and scope referenced across penetration testing reports.
            </p>
          </div>
          <span className="text-[11px] text-[var(--text-muted)] font-mono">
            ID: {org.slug}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* Org Name */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[var(--text-secondary)] uppercase tracking-wider block">
              Organization Name
            </label>
            <div className="relative">
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Acme Security Corp"
                disabled={saving}
                className="w-full px-3 py-2 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-default)] focus:border-[var(--accent-primary)] text-xs text-[var(--text-primary)] font-medium outline-none transition-colors"
              />
            </div>
            <p className="text-[11px] text-[var(--text-muted)] m-0">
              Primary organization identifier shown on executive dashboards.
            </p>
          </div>

          {/* Industry Sector */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[var(--text-secondary)] uppercase tracking-wider block">
              Industry Sector
            </label>
            <input
              type="text"
              value={industry}
              onChange={(e) => setIndustry(e.target.value)}
              placeholder="Fintech, Healthcare, Defense, SaaS..."
              disabled={saving}
              className="w-full px-3 py-2 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-default)] focus:border-[var(--accent-primary)] text-xs text-[var(--text-primary)] font-medium outline-none transition-colors"
            />
            <p className="text-[11px] text-[var(--text-muted)] m-0">
              Used for compliance benchmarking and vulnerability severity baselines.
            </p>
          </div>

          {/* Website */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[var(--text-secondary)] uppercase tracking-wider block">
              Official Website
            </label>
            <div className="relative">
              <input
                type="url"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
                placeholder="https://example.com"
                disabled={saving}
                className="w-full px-3 py-2 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-default)] focus:border-[var(--accent-primary)] text-xs text-[var(--text-primary)] font-medium outline-none transition-colors"
              />
            </div>
            <p className="text-[11px] text-[var(--text-muted)] m-0">
              Referenced in client deliverables and vulnerability verification proofs.
            </p>
          </div>

          {/* Description */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[var(--text-secondary)] uppercase tracking-wider block">
              Security Scope Description
            </label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Brief summary of target security perimeter & assets"
              disabled={saving}
              className="w-full px-3 py-2 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-default)] focus:border-[var(--accent-primary)] text-xs text-[var(--text-primary)] font-medium outline-none transition-colors"
            />
            <p className="text-[11px] text-[var(--text-muted)] m-0">
              Summary of engagement boundaries and testing guidelines.
            </p>
          </div>
        </div>
      </div>

      {/* ── Section 3: Platform Identifiers & Telemetry Metadata ── */}
      <div className="p-6 rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-[var(--border-subtle)]">
          <div>
            <h3 className="text-sm font-bold text-[var(--text-primary)] m-0 flex items-center gap-2">
              <Fingerprint size={16} className="text-[var(--accent-primary-text)]" /> Platform Identifiers &amp; System Metadata
            </h3>
            <p className="text-xs text-[var(--text-muted)] mt-1">
              Authoritative server-side tenant identifiers and RBAC context.
            </p>
          </div>
          <span className="text-[11px] text-[var(--status-success)] font-semibold flex items-center gap-1 bg-[var(--status-success-bg)] px-2 py-0.5 rounded-full border border-[var(--status-success)]">
            <ShieldCheck size={12} /> Active Scope
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-1">
          <div className="p-3 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-default)]">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)] block mb-1">
              Tenant Slug
            </span>
            <div className="text-xs font-mono font-bold text-[var(--text-primary)] truncate">
              /{org.slug}
            </div>
          </div>

          <div className="p-3 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-default)]">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)] block mb-1">
              Active Tier
            </span>
            <div className="text-xs font-bold text-[var(--text-primary)]">
              {policy?.plan?.name || org.plan.toUpperCase()}
            </div>
          </div>

          <div className="p-3 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-default)]">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)] block mb-1">
              Active Members
            </span>
            <div className="text-xs font-bold text-[var(--text-primary)] font-mono">
              {org.member_count ?? 1} members
            </div>
          </div>

          <div className="p-3 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-default)] flex items-center justify-between">
            <div className="min-w-0 flex-1 pr-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)] block mb-1">
                Workspace ID
              </span>
              <div className="text-xs font-mono text-[var(--text-secondary)] truncate" title={org.id}>
                {org.id}
              </div>
            </div>
            <button
              type="button"
              onClick={copyWorkspaceId}
              title="Copy Workspace ID"
              className="p-1.5 rounded bg-[var(--bg-card)] border border-[var(--border-default)] text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer transition-colors"
            >
              {copiedId ? <Check size={13} className="text-[var(--status-success)]" /> : <Copy size={13} />}
            </button>
          </div>
        </div>
      </div>

      {/* Floating Unsaved Changes Pill */}
      {dirty && (
        <div
          className="fixed bottom-8 left-1/2 -translate-x-1/2 z-[350] bg-[var(--bg-elevated)] border border-[var(--border-strong)] rounded-full px-5 py-2.5 shadow-2xl flex items-center gap-4 animate-fadeUp backdrop-blur-md"
        >
          <span className="text-xs font-bold text-[var(--text-primary)]">
            Unsaved changes
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={discard}
              disabled={saving}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] bg-[var(--bg-card)] border border-[var(--border-default)] cursor-pointer transition-colors"
            >
              <ArrowCounterClockwise size={12} /> Discard
            </button>
            <button
              type="button"
              onClick={save}
              disabled={saving || !name.trim()}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-bold bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-[var(--text-inverse)] cursor-pointer transition-colors shadow-xs disabled:opacity-50"
            >
              {saving ? (
                <>
                  <span className="w-2.5 h-2.5 rounded-full border-2 border-transparent border-t-white animate-spin" />
                  Saving…
                </>
              ) : (
                <>
                  <FloppyDisk size={13} weight="bold" /> Save Changes <span className="opacity-70 font-mono text-[10px]">⌘S</span>
                </>
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Read-only view (for Viewers) ─────────────────────────────────────────────

function ReadView({ org }: { org: Org }) {
  return (
    <div className="space-y-6">
      <div className="p-6 rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs space-y-4">
        <div className="flex items-center gap-4 pb-3 border-b border-[var(--border-subtle)]">
          <OrgAvatar name={org.name} logoUrl={org.logo_url} size={48} showDot={false} />
          <div>
            <h3 className="text-sm font-bold text-[var(--text-primary)] m-0">
              Organization Profile
            </h3>
            <p className="text-xs text-[var(--text-muted)] mt-1">
              View-only access — administrator privileges required to edit organization attributes.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div className="p-3 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-default)]">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)] block mb-1">Name</span>
            <span className="font-semibold text-[var(--text-primary)]">{org.name}</span>
          </div>

          <div className="p-3 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-default)]">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)] block mb-1">Sector</span>
            <span className="font-semibold text-[var(--text-primary)]">{org.industry || '—'}</span>
          </div>

          <div className="p-3 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-default)]">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)] block mb-1">Website</span>
            <span className="font-semibold text-[var(--text-primary)]">{org.website || '—'}</span>
          </div>

          <div className="p-3 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-default)]">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)] block mb-1">Description</span>
            <span className="font-semibold text-[var(--text-primary)]">{org.description || '—'}</span>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Export ───────────────────────────────────────────────────────────────────

export function OrgGeneralTab({
  org,
  myRole,
  onUpdated,
}: {
  org: Org;
  myRole: string;
  onUpdated: (u: Org) => void;
}) {
  return myRole === 'owner' || myRole === 'admin' ? (
    <EditForm org={org} onUpdated={onUpdated} />
  ) : (
    <ReadView org={org} />
  );
}

export default OrgGeneralTab;
