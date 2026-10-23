'use client';
// src/components/targets/AddInventoryModal.tsx

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useAuth } from '@/contexts/auth-context';
import { ptkClient } from '@/lib/api/client';
import type { ApiTarget } from '@/app/dashboard/targets/shared';

import { extractApiError, getBillingRecoveryAction, type RecoveryAction } from '@/lib/utils/api-error';
import { ErrorRetryBanner } from '@/components/ui/ErrorRetryBanner';
import { useFocusTrap } from '@/hooks/use-focus-trap';
import {
  Globe,
  HardDrives as Server,
  TreeStructure as Network,
  Stack as Layers,
  Browsers as AppWindow,
  Folder as FolderKanban,
  Crosshair as Target,
  Plus,
  X,
  CaretDown as ChevronDown,
  Tag,
  FileText,
  Check,
  Shield,
  Question as HelpCircle,
  Folders as FolderGit2,
} from '@phosphor-icons/react';

type AssetType = 'domain' | 'subdomain' | 'ip' | 'cidr' | 'url';

interface AssetTypeOption {
  key: AssetType;
  label: string;
  badge: string;
  placeholder: string;
  hint: string;
  example: string;
  icon: React.ComponentType<{ size?: number; className?: string }>;
}

const ASSET_TYPES: AssetTypeOption[] = [
  {
    key: 'domain',
    label: 'Apex Domain',
    badge: 'DOMAIN',
    placeholder: 'example.com',
    hint: 'Root apex domain for perimeter reconnaissance & DNS discovery',
    example: 'acme.org',
    icon: Globe,
  },
  {
    key: 'subdomain',
    label: 'Subdomain / Host',
    badge: 'HOST',
    placeholder: 'api.example.com',
    hint: 'Dedicated service endpoint, auth portal, or API microservice',
    example: 'auth.acme.org',
    icon: Server,
  },
  {
    key: 'ip',
    label: 'IPv4 Address',
    badge: 'IP',
    placeholder: '192.168.1.100',
    hint: 'Single dedicated public/private IP address for direct port audits',
    example: '203.0.113.15',
    icon: Network,
  },
  {
    key: 'cidr',
    label: 'CIDR Subnet',
    badge: 'CIDR',
    placeholder: '10.0.0.0/24',
    hint: 'Classless network block for multi-host sweep & live asset mapping',
    example: '192.168.10.0/24',
    icon: Layers,
  },
  {
    key: 'url',
    label: 'Web Application',
    badge: 'URL',
    placeholder: 'https://example.com/api/v1',
    hint: 'Specific HTTP/HTTPS web application URL path for DAST testing',
    example: 'https://app.acme.org',
    icon: AppWindow,
  },
];

type Mode = 'asset' | 'group';

interface Props {
  groups: ApiTarget[];
  initialMode?: Mode;
  initialHost?: string;
  preselectedGroup?: ApiTarget | null;
  onClose: () => void;
  onCreated: (t: ApiTarget) => void;
}

export default function AddInventoryModal({
  groups,
  initialMode = 'asset',
  initialHost,
  preselectedGroup,
  onClose,
  onCreated,
}: Props) {
  const { isPlatformAdmin } = useAuth();
  const [mode, setMode] = useState<Mode>(initialMode);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState('');
  const [recoveryAction, setRecoveryAction] = useState<RecoveryAction | null>(null);
  const [showMore, setShowMore] = useState(false);
  const trapRef = useFocusTrap(true);

  // Group form state
  const [gHost, setGHost] = useState('');
  const [gName, setGName] = useState('');

  // Asset form state
  const isInitialIp = Boolean(initialHost && /^\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(initialHost));
  const isInitialCidr = Boolean(initialHost && initialHost.includes('/'));
  const defaultAssetType: AssetType = isInitialIp ? 'ip' : (isInitialCidr ? 'cidr' : 'domain');

  const [assetType, setAssetType] = useState<AssetType>(defaultAssetType);
  const [aHost, setAHost] = useState(initialHost || '');
  const [aGroupId, setAGroupId] = useState(preselectedGroup?.id ?? '');
  const [aLabel, setALabel] = useState('');
  const [aTags, setATags] = useState('');

  useEffect(() => {
    if (initialHost) {
      setAHost(initialHost);
      if (/^\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(initialHost)) {
        setAssetType('ip');
      } else if (initialHost.includes('/')) {
        setAssetType('cidr');
      }
    }
  }, [initialHost]);

  useEffect(() => {
    if (preselectedGroup) {
      setMode('asset');
      setAGroupId(preselectedGroup.id);
    }
  }, [preselectedGroup]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const switchMode = (m: Mode) => {
    setMode(m);
    setError('');
    setRecoveryAction(null);
  };

  const submitGroup = async () => {
    const h = gHost.trim();
    if (!h) {
      setError('Root domain is required');
      return;
    }
    setSaving(true);
    setError('');
    setRecoveryAction(null);
    try {
      const res = await ptkClient.post('/api/v2/targets', {
        host: h,
        name: gName.trim() || null,
        is_group: true,
      });
      onCreated(res.data as ApiTarget);
      onClose();
    } catch (e: unknown) {
      setError(extractApiError(e, 'Failed to create group'));
      setRecoveryAction(getBillingRecoveryAction(e));
    } finally {
      setSaving(false);
    }
  };

  const submitAsset = async () => {
    const h = aHost.trim();
    if (!h) {
      setError('Target host or IP address is required');
      return;
    }
    setSaving(true);
    setError('');
    setRecoveryAction(null);
    try {
      const res = await ptkClient.post('/api/v2/targets', {
        host: h,
        name: aLabel.trim() || null,
        tags: aTags
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean),
        is_group: false,
        parent_id: aGroupId || null,
        type: assetType,
      });
      onCreated(res.data as ApiTarget);
      onClose();
    } catch (e: unknown) {
      setError(extractApiError(e, 'Failed to add asset'));
      setRecoveryAction(getBillingRecoveryAction(e));
    } finally {
      setSaving(false);
    }
  };

  const handleSubmit = () => (mode === 'group' ? submitGroup() : submitAsset());
  const handleEnter = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') handleSubmit();
  };

  const currentType = ASSET_TYPES.find((t) => t.key === assetType)!;

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-[1000] bg-black/65 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6 animate-fadeUp"
    >
      <div
        ref={trapRef as React.Ref<HTMLDivElement>}
        role="dialog"
        aria-modal="true"
        aria-labelledby="add-inventory-title"
        className="w-full max-w-4xl h-[650px] rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] shadow-2xl overflow-hidden flex flex-col transition-all"
      >
        {/* Modal Header */}
        <div className="px-8 py-5 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)] flex items-center justify-between flex-shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-[var(--accent-subtle)] text-[var(--accent-primary)] border border-[var(--accent-border)] shadow-2xs">
              <Shield size={20} strokeWidth={2.2} />
            </div>
            <div>
              <div className="flex items-center gap-2.5">
                <h2 id="add-inventory-title" className="text-base sm:text-lg font-black text-[var(--text-primary)] m-0 leading-tight">
                  Register Attack Surface Target
                </h2>
                <span className="px-2.5 py-0.5 rounded-full bg-[var(--bg-card)] border border-[var(--border-default)] text-[10px] font-mono font-bold text-[var(--text-secondary)]">
                  SCOPE CONFIG
                </span>
              </div>
              <p className="text-xs text-[var(--text-muted)] m-0 mt-1 leading-normal">
                Add target assets to enable automated vulnerability scans, port mapping, and compliance audits.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="p-2 rounded-xl text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors cursor-pointer border border-transparent hover:border-[var(--border-default)]"
          >
            <X size={18} />
          </button>
        </div>

        {/* Scope Mode Segment Bar with Active Indicator */}
        <div className="px-8 pt-5 pb-2 bg-[var(--bg-card)] flex-shrink-0">
          <div className="relative grid grid-cols-2 gap-2 p-1.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)] shadow-2xs">
            <button
              type="button"
              onClick={() => switchMode('asset')}
              className={`relative z-10 py-2.5 px-4 rounded-lg text-xs font-bold transition-all duration-200 cursor-pointer flex items-center justify-center gap-2.5 ${
                mode === 'asset'
                  ? 'bg-[var(--accent-primary)] text-[var(--text-inverse)] shadow-md shadow-[var(--accent-primary)]/25'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-secondary)] hover:bg-[var(--bg-card)]/40'
              }`}
            >
              <Target size={15} className={mode === 'asset' ? 'text-[var(--text-inverse)]' : 'text-[var(--text-muted)]'} />
              <span>Single Target Asset</span>
              {mode === 'asset' && (
                <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
              )}
            </button>

            <button
              type="button"
              onClick={() => switchMode('group')}
              className={`relative z-10 py-2.5 px-4 rounded-lg text-xs font-bold transition-all duration-200 cursor-pointer flex items-center justify-center gap-2.5 ${
                mode === 'group'
                  ? 'bg-[var(--accent-primary)] text-[var(--text-inverse)] shadow-md shadow-[var(--accent-primary)]/25'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-secondary)] hover:bg-[var(--bg-card)]/40'
              }`}
            >
              <FolderKanban size={15} className={mode === 'group' ? 'text-[var(--text-inverse)]' : 'text-[var(--text-muted)]'} />
              <span>Project / Group Scope</span>
              {mode === 'group' && (
                <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
              )}
            </button>
          </div>
        </div>

        {/* Modal Scrollable Form Body with Smooth Transition */}
        <div className="px-8 py-5 space-y-6 overflow-y-auto flex-1 transition-all duration-200">
          {mode === 'group' && (
            <div className="space-y-5 animate-fadeIn">
              <div className="p-4 rounded-xl bg-[var(--accent-subtle)] border border-[var(--accent-border)] text-xs text-[var(--text-secondary)] leading-relaxed flex items-start gap-3">
                <div className="p-2 rounded-lg bg-[var(--bg-card)] border border-[var(--border-default)] text-[var(--accent-primary)] mt-0.5 flex-shrink-0">
                  <FolderGit2 size={18} />
                </div>
                <div>
                  <span className="font-bold text-[var(--text-primary)] block mb-1">Group &amp; Project Scope Boundary</span>
                  A target group aggregates root domains, CIDR subnets, and host components under a single organizational boundary for aggregated executive reporting and automated scans.
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                <div className="space-y-2">
                  <label htmlFor="inv-group-host" className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)] block">
                    Root Apex Domain <span className="text-[var(--sev-critical-text)]">*</span>
                  </label>
                  <input
                    id="inv-group-host"
                    autoFocus
                    type="text"
                    placeholder="e.g. acme-corp.com"
                    value={gHost}
                    onChange={(e) => setGHost(e.target.value)}
                    onKeyDown={handleEnter}
                    className="w-full h-12 px-4 py-3 rounded-xl bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-default)] focus:border-[var(--accent-primary)] text-sm sm:text-[15px] font-mono font-medium text-[var(--text-primary)] outline-none transition-all shadow-2xs placeholder:text-[var(--text-muted)] placeholder:font-mono placeholder:text-sm"
                  />
                  <p className="text-xs text-[var(--text-muted)] m-0 pl-1">
                    The primary apex identity of the organization or perimeter.
                  </p>
                </div>

                <div className="space-y-2">
                  <label htmlFor="inv-group-name" className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)] block">
                    Group Name / Project Alias <span className="font-normal lowercase opacity-70">(optional)</span>
                  </label>
                  <input
                    id="inv-group-name"
                    type="text"
                    placeholder="e.g. Acme Production Infrastructure"
                    value={gName}
                    onChange={(e) => setGName(e.target.value)}
                    onKeyDown={handleEnter}
                    className="w-full h-12 px-4 py-3 rounded-xl bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-default)] focus:border-[var(--accent-primary)] text-sm sm:text-[15px] text-[var(--text-primary)] font-medium outline-none transition-all shadow-2xs placeholder:text-[var(--text-muted)] placeholder:text-sm"
                  />
                  <p className="text-xs text-[var(--text-muted)] m-0 pl-1">
                    Human-readable label for dashboard and scan reports.
                  </p>
                </div>
              </div>
            </div>
          )}

          {mode === 'asset' && (
            <div className="space-y-6 animate-fadeIn">
              {/* Asset Type Selector Cards (3 Columns with Distinct Professional Icons) */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <label className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)] block">
                    Asset Classification &amp; Format
                  </label>
                  <span className="text-xs font-bold text-[var(--accent-primary-text)]">
                    Active: {currentType.badge}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {ASSET_TYPES.map((t) => {
                    const active = assetType === t.key;
                    const Icon = t.icon;
                    return (
                      <button
                        key={t.key}
                        type="button"
                        onClick={() => {
                          setAssetType(t.key);
                          setError('');
                        }}
                        className={`p-3 rounded-xl border text-left flex items-start gap-3 transition-all duration-150 cursor-pointer shadow-2xs ${
                          active
                            ? 'bg-[var(--accent-subtle)] border-[var(--accent-border)] ring-2 ring-[var(--accent-primary)] text-[var(--text-primary)]'
                            : 'bg-[var(--bg-elevated)] border-[var(--border-default)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-card)] text-[var(--text-secondary)]'
                        }`}
                      >
                        <div
                          className={`p-2 rounded-lg flex-shrink-0 mt-0.5 transition-colors ${
                            active
                              ? 'bg-[var(--accent-primary)] text-[var(--text-inverse)] shadow-xs'
                              : 'bg-[var(--bg-card)] border border-[var(--border-default)] text-[var(--text-muted)]'
                          }`}
                        >
                          <Icon size={16} />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-1">
                            <span className="text-xs font-bold block truncate text-[var(--text-primary)]">
                              {t.label}
                            </span>
                            <span className={`text-[9px] font-mono font-bold px-1.5 py-0.2 rounded ${
                              active
                                ? 'bg-[var(--accent-primary)] text-[var(--text-inverse)]'
                                : 'bg-[var(--bg-card)] text-[var(--text-muted)] border border-[var(--border-subtle)]'
                            }`}>
                              {t.badge}
                            </span>
                          </div>
                          <span className="text-[11px] text-[var(--text-muted)] leading-tight block mt-1.5 line-clamp-2">
                            {t.hint}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Target Host/IP Address Input + Parent Scope in Balanced Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label htmlFor="inv-asset-host" className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)] block">
                      Target Host, Endpoint, or IP <span className="text-[var(--sev-critical-text)]">*</span>
                    </label>
                  </div>
                  <div className="relative">
                    <input
                      id="inv-asset-host"
                      autoFocus={!preselectedGroup}
                      type="text"
                      placeholder={`e.g. ${currentType.placeholder}`}
                      value={aHost}
                      onChange={(e) => {
                        setAHost(e.target.value);
                        setError('');
                      }}
                      onKeyDown={handleEnter}
                      className="w-full h-12 pl-4 pr-24 py-3 rounded-xl bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-default)] focus:border-[var(--accent-primary)] text-sm sm:text-[15px] font-mono font-medium text-[var(--text-primary)] outline-none transition-all shadow-2xs placeholder:text-[var(--text-muted)] placeholder:font-mono placeholder:text-sm"
                    />
                    <span className="absolute right-2.5 top-1/2 -translate-y-1/2 px-2.5 py-1 rounded-lg bg-[var(--bg-card)] border border-[var(--border-default)] text-xs font-mono font-bold text-[var(--accent-primary-text)] shadow-2xs pointer-events-none">
                      {currentType.badge}
                    </span>
                  </div>
                  <p className="text-xs text-[var(--text-muted)] font-mono m-0 pl-1">
                    Example: <strong className="text-[var(--text-secondary)] font-semibold">{currentType.example}</strong>
                  </p>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label htmlFor="inv-asset-group" className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)] flex items-center gap-1.5">
                      <Layers size={13} className="text-[var(--accent-primary-text)]" />
                      <span>Parent Project Scope</span>
                      <span className="text-[11px] font-normal lowercase opacity-70">(optional)</span>
                    </label>
                  </div>
                  <div className="relative">
                    <div className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] pointer-events-none">
                      <FolderGit2 size={16} />
                    </div>
                    <select
                      id="inv-asset-group"
                      value={aGroupId}
                      onChange={(e) => setAGroupId(e.target.value)}
                      className="w-full h-12 pl-10 pr-10 py-3 rounded-xl bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-default)] focus:border-[var(--accent-primary)] text-xs sm:text-sm text-[var(--text-primary)] font-semibold outline-none cursor-pointer appearance-none transition-all shadow-2xs"
                    >
                      <option value="" className="bg-[var(--bg-card)] text-[var(--text-primary)] py-1">
                        — Standalone Inventory Asset (No Group) —
                      </option>
                      {groups.map((g) => (
                        <option key={g.id} value={g.id} className="bg-[var(--bg-card)] text-[var(--text-primary)] py-1 font-medium">
                          📁 {g.host} {g.name ? `(${g.name})` : ''}
                        </option>
                      ))}
                    </select>
                    <div className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] pointer-events-none">
                      <ChevronDown size={16} />
                    </div>
                  </div>
                  <p className="text-xs text-[var(--text-muted)] m-0 pl-1">
                    Assign to an existing boundary or keep standalone.
                  </p>
                </div>
              </div>

              {/* Advanced Metadata Accordion */}
              <div className="pt-1">
                <button
                  type="button"
                  onClick={() => setShowMore((v) => !v)}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--accent-primary-text)] hover:underline cursor-pointer"
                >
                  <ChevronDown
                    size={14}
                    className={`transition-transform duration-150 ${showMore ? 'rotate-180' : ''}`}
                  />
                  <span>{showMore ? 'Hide Advanced Attributes' : 'Configure Custom Labels & Security Tags'}</span>
                </button>

                {showMore && (
                  <div className="mt-3 p-5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)] space-y-4 shadow-2xs animate-fadeUp">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <label htmlFor="inv-asset-label" className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)] flex items-center gap-1">
                          <FileText size={12} />
                          <span>Display Alias / Asset Name</span>
                        </label>
                        <input
                          id="inv-asset-label"
                          type="text"
                          placeholder="e.g. Production Payment Gateway"
                          value={aLabel}
                          onChange={(e) => setALabel(e.target.value)}
                          className="w-full px-3 py-2.5 rounded-lg bg-[var(--bg-card)] border border-[var(--border-default)] focus:border-[var(--accent-primary)] text-xs text-[var(--text-primary)] outline-none transition-colors"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label htmlFor="inv-asset-tags" className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)] flex items-center gap-1">
                          <Tag size={12} />
                          <span>Security Tags (comma separated)</span>
                        </label>
                        <input
                          id="inv-asset-tags"
                          type="text"
                          placeholder="e.g. production, critical-infra, pci-dss"
                          value={aTags}
                          onChange={(e) => setATags(e.target.value)}
                          className="w-full px-3 py-2.5 rounded-lg bg-[var(--bg-card)] border border-[var(--border-default)] focus:border-[var(--accent-primary)] text-xs text-[var(--text-primary)] outline-none transition-colors"
                        />
                      </div>
                    </div>

                    {aTags.trim() && (
                      <div className="flex gap-1.5 flex-wrap pt-1">
                        {aTags
                          .split(',')
                          .map((t) => t.trim())
                          .filter(Boolean)
                          .map((tag) => (
                            <span
                              key={tag}
                              className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-[10px] font-mono font-semibold bg-[var(--accent-subtle)] text-[var(--accent-primary-text)] border border-[var(--accent-border)]"
                            >
                              <Check size={10} />
                              {tag}
                            </span>
                          ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}

          {(error || recoveryAction) && (
            <ErrorRetryBanner
              error={error || 'This action is blocked by your current plan limit.'}
              compact
              showRequestId={false}
              actions={
                !isPlatformAdmin && recoveryAction ? (
                  <Link
                    href={recoveryAction.href}
                    className="shrink-0 px-3 py-1 rounded-lg bg-[var(--accent-primary)] text-[var(--text-inverse)] text-xs font-bold no-underline hover:opacity-90 transition-all shadow-2xs"
                  >
                    {recoveryAction.label}
                  </Link>
                ) : null
              }
            />
          )}

        </div>

        {/* Modal Footer Controls */}
        <div className="px-8 py-5 border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)] flex items-center justify-between flex-shrink-0">
          <div className="hidden sm:flex items-center gap-2 text-xs text-[var(--text-muted)]">
            <HelpCircle size={14} />
            <span>Target assets are verified before scanning</span>
          </div>

          <div className="flex items-center gap-3 ml-auto">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 rounded-xl text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] bg-[var(--bg-card)] hover:bg-[var(--bg-hover)] border border-[var(--border-default)] transition-colors cursor-pointer shadow-2xs"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSubmit}
              disabled={saving || (mode === 'group' ? !gHost.trim() : !aHost.trim())}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl text-xs font-bold bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-[var(--text-inverse)] disabled:opacity-40 disabled:cursor-not-allowed transition-all cursor-pointer shadow-xs"
            >
              {saving ? (
                <>
                  <span className="w-3.5 h-3.5 rounded-full border-2 border-transparent border-t-white animate-spin" />
                  <span>Registering...</span>
                </>
              ) : (
                <>
                  <Plus size={15} strokeWidth={2.5} />
                  <span>{mode === 'group' ? 'Create Project Scope' : 'Add Target Asset'}</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
