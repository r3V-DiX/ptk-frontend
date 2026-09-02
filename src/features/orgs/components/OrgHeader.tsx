'use client';

import { useState } from 'react';
import { Copy, Check, Code, Keyboard, X, Shield, ChevronDown } from 'lucide-react';
import { OrgAvatar } from '@/components/ui/ptk/OrgAvatar';
import { RoleBadge, PlanBadge } from '@/components/ui/ptk/badges/OrgBadges';
import { useToast } from '@/contexts/toast-context';
import type { Org } from '../services/org.service';
import type { EffectiveOrganizationPolicy } from '@/types/entitlements.types';

interface OrgHeaderProps {
  org: Org;
  policy: EffectiveOrganizationPolicy | undefined;
  myRole: string;
  orgs: Org[];
  onSwitchOrg: (orgId: string) => void;
  onOpenPolicy: () => void;
  canManageMembers: boolean;
  isOwner: boolean;
}

export function OrgHeader({
  org,
  policy,
  myRole,
  orgs,
  onSwitchOrg,
  onOpenPolicy,
  canManageMembers,
  isOwner,
}: OrgHeaderProps) {
  const toast = useToast();
  const [copiedSlug, setCopiedSlug] = useState(false);
  const [showShortcuts, setShowShortcuts] = useState(false);

  const planName = policy?.plan?.name || (policy?.plan?.tier ? `${policy.plan.tier} Tier` : (org.plan ?? 'Free'));

  const copySlug = () => {
    navigator.clipboard.writeText(org.slug);
    setCopiedSlug(true);
    toast.success(`Copied slug identifier "/${org.slug}"`);
    setTimeout(() => setCopiedSlug(false), 2000);
  };

  return (
    <header className="mb-6 w-full">
      {/* ── Enterprise Header Surface ── */}
      <div className="p-5 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-5">
        {/* Left Side: Org Brand & Identity Details */}
        <div className="flex items-center gap-4 min-w-0">
          <div className="relative flex-shrink-0">
            <OrgAvatar name={org.name} logoUrl={org.logo_url} size={52} />
            <span
              className="absolute -bottom-1 -right-1 w-3.5 h-3.5 rounded-full bg-[var(--status-success)] border-2 border-[var(--bg-card)] shadow-xs"
              title="Active Organization Workspace"
            />
          </div>

          <div className="min-w-0">
            <div className="flex items-center flex-wrap gap-2.5 mb-1">
              <h1 className="text-xl sm:text-2xl font-black text-[var(--text-primary)] tracking-tight m-0 truncate">
                {org.name}
              </h1>
              <RoleBadge role={myRole} />
              <PlanBadge plan={org.plan} planName={planName} />
            </div>

            <div className="flex items-center flex-wrap gap-2 text-xs text-[var(--text-muted)]">
              {/* Copyable Slug Pill */}
              <button
                type="button"
                aria-label={`Copy organization slug: /${org.slug}`}
                onClick={copySlug}
                title="Click to copy slug"
                className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-[var(--bg-elevated)] border border-[var(--border-default)] hover:border-[var(--accent-primary)] font-mono text-[11px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-all cursor-pointer"
              >
                {copiedSlug ? (
                  <Check size={11} className="text-[var(--status-success)]" />
                ) : (
                  <Copy size={11} />
                )}
                <span>/{org.slug}</span>
              </button>

              <span className="text-[var(--border-strong)]">•</span>

              <span className="flex items-center gap-1 text-[var(--text-secondary)]">
                <Shield size={12} className="text-[var(--accent-primary-text)]" />
                Security &amp; Operations Workspace
              </span>
            </div>
          </div>
        </div>

        {/* Right Side: Quick Organization Utilities */}
        <div className="flex items-center gap-2.5 flex-wrap self-start md:self-auto flex-shrink-0">
          {/* Org Context Switcher (if user is in multiple orgs) */}
          {orgs.length > 1 && (
            <div className="relative">
              <select
                aria-label="Switch active organization context"
                value={org.id}
                onChange={(e) => onSwitchOrg(e.target.value)}
                className="appearance-none pl-3 pr-8 py-2 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-default)] hover:border-[var(--border-strong)] text-xs text-[var(--text-primary)] font-semibold outline-none cursor-pointer transition-colors shadow-xs"
              >
                {orgs.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.name} ({o.my_role ?? 'member'})
                  </option>
                ))}
              </select>
              <ChevronDown
                size={13}
                className="absolute right-2.5 top-3 text-[var(--text-muted)] pointer-events-none"
              />
            </div>
          )}

          {/* Policy JSON Inspector */}
          <button
            type="button"
            onClick={onOpenPolicy}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-[var(--bg-elevated)] border border-[var(--border-default)] hover:border-[var(--border-strong)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-all cursor-pointer shadow-xs"
            title="Inspect authoritative server entitlements & policy"
          >
            <Code size={13} className="text-[var(--accent-primary-text)]" />
            <span>Policy Inspector</span>
          </button>

          {/* Keyboard Shortcuts Trigger */}
          <button
            type="button"
            aria-label="View keyboard shortcuts"
            onClick={() => setShowShortcuts((prev) => !prev)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium bg-[var(--bg-elevated)] border border-[var(--border-default)] hover:border-[var(--border-strong)] text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-all cursor-pointer shadow-xs"
            title="Keyboard shortcuts (?)"
          >
            <Keyboard size={13} />
            <span className="font-mono text-[10px] text-[var(--accent-primary-text)] font-bold">[1-5]</span>
          </button>
        </div>
      </div>

      {/* Keyboard shortcuts dropdown helper */}
      {showShortcuts && (
        <div className="mt-3 p-3 rounded-xl bg-[var(--bg-card)] border border-[var(--border-default)] flex items-center justify-between text-xs text-[var(--text-secondary)] animate-fadeUp shadow-sm">
          <div className="flex flex-wrap gap-4 items-center">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
              Quick Shortcuts:
            </span>
            <span>
              <kbd className="px-1.5 py-0.5 rounded bg-[var(--bg-elevated)] border border-[var(--border-default)] font-mono text-[10px] font-bold">1</kbd> Overview
            </span>
            <span>
              <kbd className="px-1.5 py-0.5 rounded bg-[var(--bg-elevated)] border border-[var(--border-default)] font-mono text-[10px] font-bold">2</kbd> General
            </span>
            {canManageMembers && (
              <span>
                <kbd className="px-1.5 py-0.5 rounded bg-[var(--bg-elevated)] border border-[var(--border-default)] font-mono text-[10px] font-bold">3</kbd> Members
              </span>
            )}
            <span>
              <kbd className="px-1.5 py-0.5 rounded bg-[var(--bg-elevated)] border border-[var(--border-default)] font-mono text-[10px] font-bold">4</kbd> Billing
            </span>
            {isOwner && (
              <span>
                <kbd className="px-1.5 py-0.5 rounded bg-[var(--bg-elevated)] border border-[var(--border-default)] font-mono text-[10px] font-bold text-[var(--sev-critical-text)]">5</kbd> Danger Zone
              </span>
            )}
          </div>
          <button
            type="button"
            aria-label="Close shortcuts"
            onClick={() => setShowShortcuts(false)}
            className="text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer p-1"
          >
            <X size={14} />
          </button>
        </div>
      )}
    </header>
  );
}
