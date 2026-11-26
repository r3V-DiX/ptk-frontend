'use client';
// src/features/targets/components/asm/AsmAssetInbox.tsx
// Continuous Attack Surface Management (ASM) Signal-First Triage Inbox.
// Groups discovered outside-in assets by actionable security signal
// (Takeover Risk -> New This Scan -> Live & Staged -> Dormant -> Approved -> Dismissed)
// with progressive-disclosure forensic drawers, bulk promotion, and zero horizontal scroll.

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import {
    targetsAPI,
    type DiscoveredAsset,
} from '@/features/targets/services/targets.service';
import { useAsmAssets } from '@/features/targets/hooks/useAsmAssets';
import { useToast } from '@/contexts/toast-context';
import { safeText } from '@/features/targets/intelligence/safe-text';
import { timeAgo } from '@/lib/utils/time';
import {
    Inbox,
    Search,
    Check,
    Cloud,
    Globe,
    EyeOff,
    Play,
    Loader2,
    Copy,
    ExternalLink,
    ShieldCheck,
    X,
    ChevronDown,
    AlertTriangle,
    Sparkles,
    Moon,
    Activity,
    Server,
    LayoutGrid,
    Crosshair,
    Clock,
    Layers,
    Lock,
    Plug,
} from 'lucide-react';

const CARD = 'w-full rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] shadow-xs overflow-hidden';
const GROUP_INITIAL_LIMIT = 25;
const NEW_WINDOW_MS = 24 * 60 * 60 * 1000;

export type AsmFilterType =
    | 'all'
    | 'takeover'
    | 'new'
    | 'staged'
    | 'approved'
    | 'cloud'
    | 'dormant'
    | 'dismissed';

type SignalKey = 'takeover' | 'new' | 'live' | 'dormant' | 'approved' | 'dismissed';
type SortMode = 'signal' | 'recent' | 'host';
type GroupMode = 'signal' | 'flat';

interface SignalMeta {
    key: SignalKey;
    label: string;
    color: string;
    rank: number;
    evidence: string;
    danger: boolean;
}

const GROUP_ORDER: { key: SignalKey; label: string; color: string; hint: string }[] = [
    { key: 'takeover',  label: 'Takeover Risk',  color: 'var(--sev-critical)',   hint: 'Verify & remediate' },
    { key: 'new',       label: 'New This Scan',  color: 'var(--status-info)',    hint: 'Review & triage' },
    { key: 'live',      label: 'Live & Staged',  color: 'var(--accent-primary)', hint: 'Promote if in scope' },
    { key: 'dormant',   label: 'Dormant',        color: 'var(--status-neutral)', hint: 'No live resolution' },
    { key: 'approved',  label: 'Approved',       color: 'var(--status-success)', hint: 'Already managed' },
    { key: 'dismissed', label: 'Dismissed',      color: 'var(--status-neutral)', hint: 'Out of scope' },
];

function formatTechLabel(t: unknown): string {
    if (!t) return '';
    if (typeof t === 'string') return t;
    if (typeof t === 'object' && t !== null) {
        const item = t as { name?: string; version?: string };
        const name = (item.name || '').trim();
        const version = item.version ? ` ${item.version.trim()}` : '';
        return `${name}${version}`.trim();
    }
    return String(t);
}

interface ParsedPortItem {
    port: number;
    proto: string;
    secure: boolean;
}

function parsePortItem(p: unknown): ParsedPortItem | null {
    if (typeof p === 'number') {
        const secure = p === 443 || p === 8443;
        return { port: p, proto: secure ? 'https' : p === 80 || p === 8080 ? 'http' : 'tcp', secure };
    }
    if (typeof p === 'object' && p !== null) {
        const item = p as { port?: number; service?: string; protocol?: string };
        if (item.port) {
            const proto = (item.service || item.protocol || 'tcp').toLowerCase();
            const secure = item.port === 443 || item.port === 8443 || proto.includes('https') || proto.includes('tls');
            return { port: item.port, proto, secure };
        }
    }
    return null;
}

function parseDnsRecord(asset: DiscoveredAsset): { recordType: string | null; value: string } {
    const dns = (asset.dns_records || {}) as Record<string, unknown>;
    const cname = Array.isArray(dns.CNAME) ? dns.CNAME.filter(Boolean) : [];
    if (cname.length > 0) return { recordType: 'CNAME', value: cname.join(', ') };
    const aRec = Array.isArray(dns.A) ? dns.A.filter(Boolean) : [];
    if (aRec.length > 0) return { recordType: 'A', value: aRec.join(', ') };
    if (asset.ip_addresses && asset.ip_addresses.length > 0) {
        return { recordType: 'A', value: asset.ip_addresses.join(', ') };
    }
    const aaaa = Array.isArray(dns.AAAA) ? dns.AAAA.filter(Boolean) : [];
    if (aaaa.length > 0) return { recordType: 'AAAA', value: aaaa.join(', ') };
    if (asset.asset_type === 'cloud_bucket') return { recordType: null, value: 'Cloud Storage Endpoint' };
    return { recordType: null, value: 'No A/AAAA record' };
}

function TechChipGlyph({ label }: { label: string }) {
    const lower = label.toLowerCase();
    if (lower.includes('hsts') || lower.includes('tls') || lower.includes('ssl')) {
        return <Lock size={11} className="text-[var(--status-success)] shrink-0" aria-hidden="true" />;
    }
    if (
        lower.includes('aws') ||
        lower.includes('s3') ||
        lower.includes('github') ||
        lower.includes('cloudflare') ||
        lower.includes('vercel') ||
        lower.includes('azure') ||
        lower.includes('gcp')
    ) {
        return <Cloud size={11} className="text-[var(--status-warning)] shrink-0" aria-hidden="true" />;
    }
    if (
        lower.includes('nginx') ||
        lower.includes('apache') ||
        lower.includes('caddy') ||
        lower.includes('iis') ||
        lower.includes('envoy')
    ) {
        return <Server size={11} className="text-[var(--status-info)] shrink-0" aria-hidden="true" />;
    }
    if (
        lower.includes('next') ||
        lower.includes('react') ||
        lower.includes('node') ||
        lower.includes('vue') ||
        lower.includes('angular') ||
        lower.includes('django') ||
        lower.includes('flask') ||
        lower.includes('fastapi')
    ) {
        return <span className="size-1.5 rounded-full bg-[var(--accent-primary)] shrink-0" aria-hidden="true" />;
    }
    return <span className="size-1.5 rounded-full bg-[var(--text-muted)] shrink-0" aria-hidden="true" />;
}

function parseTimestampMs(iso?: string | null): number {
    if (!iso) return 0;
    const ms = new Date(iso).getTime();
    return Number.isNaN(ms) ? 0 : ms;
}

function buildLiveEvidence(asset: DiscoveredAsset, isNew: boolean): string {
    if (asset.http_title) return asset.http_title;
    if (asset.http_status) {
        const techs = (asset.technologies || [])
            .slice(0, 2)
            .map(formatTechLabel)
            .filter(Boolean)
            .join(', ');
        return `HTTP ${asset.http_status}${techs ? ` · ${techs}` : ''}`;
    }
    if (asset.ip_addresses && asset.ip_addresses.length > 0) {
        const portsN = asset.open_ports?.length || 0;
        return portsN > 0
            ? `Resolves to ${asset.ip_addresses[0]} · ${portsN} port${portsN > 1 ? 's' : ''} open`
            : `Resolves to ${asset.ip_addresses[0]} · no HTTP title`;
    }
    return isNew ? 'Newly discovered asset' : 'Staged for review';
}

function classifyAsset(asset: DiscoveredAsset, nowMs: number): SignalMeta {
    if (asset.takeover_risk) {
        return {
            key: 'takeover',
            label: 'Takeover Risk',
            color: 'var(--sev-critical)',
            rank: 0,
            evidence: `Dangling ${safeText(asset.takeover_service, 40) || 'CNAME'} — subdomain takeover possible`,
            danger: true,
        };
    }
    if (asset.status === 'APPROVED') {
        return {
            key: 'approved',
            label: 'Approved',
            color: 'var(--status-success)',
            rank: 4,
            evidence: asset.http_title || 'Promoted to managed targets',
            danger: false,
        };
    }
    if (asset.status === 'DISMISSED') {
        return {
            key: 'dismissed',
            label: 'Dismissed',
            color: 'var(--status-neutral)',
            rank: 5,
            evidence: asset.http_title || 'Marked out of scope',
            danger: false,
        };
    }

    const hasResolution = Boolean(asset.ip_addresses && asset.ip_addresses.length > 0);
    const hasHttp = Boolean(asset.http_status);
    const hasTech = Boolean(asset.technologies && asset.technologies.length > 0);

    if (asset.status === 'DORMANT' || (!hasResolution && !hasHttp && !hasTech && asset.asset_type !== 'cloud_bucket')) {
        return {
            key: 'dormant',
            label: 'Dormant',
            color: 'var(--status-neutral)',
            rank: 3,
            evidence: asset.status === 'DORMANT'
                ? 'Host no longer resolves via DNS'
                : 'No DNS resolution, no live service',
            danger: false,
        };
    }

    const firstSeenMs = parseTimestampMs(asset.first_seen_at);
    const isNew = firstSeenMs > 0 && (nowMs - firstSeenMs) <= NEW_WINDOW_MS;

    if (isNew) {
        return {
            key: 'new',
            label: 'New This Scan',
            color: 'var(--status-info)',
            rank: 1,
            evidence: buildLiveEvidence(asset, true),
            danger: false,
        };
    }

    return {
        key: 'live',
        label: 'Live & Staged',
        color: 'var(--accent-primary)',
        rank: 2,
        evidence: buildLiveEvidence(asset, false),
        danger: false,
    };
}

function SignalIcon({ signalKey, assetType }: { signalKey: SignalKey; assetType: DiscoveredAsset['asset_type'] }) {
    if (signalKey === 'takeover') return <AlertTriangle size={15} />;
    if (signalKey === 'new') return <Sparkles size={15} />;
    if (signalKey === 'dormant' || signalKey === 'dismissed') return <Moon size={15} />;
    if (signalKey === 'approved') return <Check size={15} />;
    if (assetType === 'cloud_bucket') return <Cloud size={15} />;
    return <Globe size={15} />;
}

export interface AsmAssetInboxProps {
    targetId: string;
    onPromoteSuccess?: () => void;
    onDismissSuccess?: () => void;
    onRunDiscovery?: () => void;
    filterOverride?: AsmFilterType;
    onFilterChange?: (filter: AsmFilterType) => void;
}

export function AsmAssetInbox({
    targetId,
    onPromoteSuccess,
    onDismissSuccess,
    onRunDiscovery,
    filterOverride,
    onFilterChange,
}: AsmAssetInboxProps) {
    const { success, error: toastError } = useToast();

    // Preloaded asset cache using React Query v5
    const {
        assets: allAssets,
        isLoading,
        updatePromotedAssets,
        updateDismissedAssets,
    } = useAsmAssets(targetId);

    // Toolbar & layout states
    const [filter, setFilter] = useState<AsmFilterType>(filterOverride || 'all');
    const [searchInput, setSearchInput] = useState('');
    const [debouncedSearch, setDebouncedSearch] = useState('');
    const [sortMode, setSortMode] = useState<SortMode>('signal');
    const [groupMode, setGroupMode] = useState<GroupMode>('signal');

    // Selection, drawers, & group collapse states
    const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
    const [openRowId, setOpenRowId] = useState<string | null>(null);
    const [collapsedGroups, setCollapsedGroups] = useState<Set<SignalKey>>(() => new Set(['dismissed']));
    const [expandedGroupLimits, setExpandedGroupLimits] = useState<Set<SignalKey>>(new Set());

    // Mutation & feedback states
    const [isPromoting, setIsPromoting] = useState(false);
    const [isDismissing, setIsDismissing] = useState(false);
    const [copiedId, setCopiedId] = useState<string | null>(null);
    const [prevFilterOverride, setPrevFilterOverride] = useState(filterOverride);

    // Sync external filterOverride (e.g. clicking "View Takeovers" in AsmTakeoverAlert)
    if (filterOverride !== prevFilterOverride) {
        setPrevFilterOverride(filterOverride);
        if (filterOverride) {
            setFilter(filterOverride);
            setSelectedIds(new Set());
        }
    }

    // Debounce search input
    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedSearch(searchInput.trim());
            setSelectedIds(new Set());
        }, 200);
        return () => clearTimeout(timer);
    }, [searchInput]);

    // Derive reference sweep timestamp purely from the latest observed asset timestamp
    const latestSweepMs = useMemo(() => {
        let maxMs = 0;
        for (const a of allAssets || []) {
            const ms = Math.max(parseTimestampMs(a.last_seen_at), parseTimestampMs(a.first_seen_at));
            if (ms > maxMs) maxMs = ms;
        }
        return maxMs;
    }, [allAssets]);

    // Pre-classify assets once per data update
    const classifiedAssets = useMemo(() => {
        if (!allAssets) return [];
        return allAssets.map(asset => ({
            asset,
            signal: classifyAsset(asset, latestSweepMs),
        }));
    }, [allAssets, latestSweepMs]);

    // Live counts for header & filter pills
    const counts = useMemo(() => {
        let takeover = 0;
        let newly = 0;
        let staged = 0;
        let approved = 0;
        let cloud = 0;
        let dormant = 0;
        let dismissed = 0;

        for (const { asset, signal } of classifiedAssets) {
            if (signal.key === 'takeover') takeover++;
            if (signal.key === 'new') newly++;
            if (signal.key === 'dormant') dormant++;
            if (asset.status === 'DISCOVERED') staged++;
            else if (asset.status === 'APPROVED') approved++;
            else if (asset.status === 'DISMISSED') dismissed++;
            if (asset.asset_type === 'cloud_bucket') cloud++;
        }

        return {
            all: classifiedAssets.length,
            takeover,
            new: newly,
            staged,
            approved,
            cloud,
            dormant,
            dismissed,
        };
    }, [classifiedAssets]);

    // Filter + sort items
    const filteredAndSorted = useMemo(() => {
        const term = debouncedSearch.toLowerCase();

        const filtered = classifiedAssets.filter(({ asset, signal }) => {
            if (filter === 'takeover' && signal.key !== 'takeover') return false;
            if (filter === 'new' && signal.key !== 'new') return false;
            if (filter === 'staged' && asset.status !== 'DISCOVERED') return false;
            if (filter === 'approved' && asset.status !== 'APPROVED') return false;
            if (filter === 'cloud' && asset.asset_type !== 'cloud_bucket') return false;
            if (filter === 'dormant' && signal.key !== 'dormant') return false;
            if (filter === 'dismissed' && asset.status !== 'DISMISSED') return false;

            if (term) {
                const matchIdent = asset.identifier?.toLowerCase().includes(term);
                const matchTitle = asset.http_title?.toLowerCase().includes(term);
                const matchIp = asset.ip_addresses?.some(ip => ip.toLowerCase().includes(term));
                const matchTech = asset.technologies?.some(t => formatTechLabel(t).toLowerCase().includes(term));
                const matchEvidence = signal.evidence.toLowerCase().includes(term);
                if (!matchIdent && !matchTitle && !matchIp && !matchTech && !matchEvidence) return false;
            }
            return true;
        });

        const sorted = [...filtered];
        if (sortMode === 'host') {
            sorted.sort((a, b) => a.asset.identifier.localeCompare(b.asset.identifier));
        } else if (sortMode === 'recent') {
            sorted.sort((a, b) => parseTimestampMs(b.asset.first_seen_at) - parseTimestampMs(a.asset.first_seen_at));
        } else {
            sorted.sort((a, b) => {
                if (a.signal.rank !== b.signal.rank) return a.signal.rank - b.signal.rank;
                return parseTimestampMs(b.asset.first_seen_at) - parseTimestampMs(a.asset.first_seen_at);
            });
        }
        return sorted;
    }, [classifiedAssets, filter, debouncedSearch, sortMode]);

    // Latest sweep timestamp across all assets
    const latestSweepAt = useMemo(() => {
        let maxMs = 0;
        let maxIso: string | null = null;
        for (const { asset } of classifiedAssets) {
            const ms = parseTimestampMs(asset.last_seen_at);
            if (ms > maxMs) {
                maxMs = ms;
                maxIso = asset.last_seen_at;
            }
        }
        return maxIso;
    }, [classifiedAssets]);

    const handleFilterSelect = (nextFilter: AsmFilterType) => {
        setFilter(nextFilter);
        setSelectedIds(new Set());
        if (nextFilter === 'dismissed') {
            setCollapsedGroups(prev => {
                const next = new Set(prev);
                next.delete('dismissed');
                return next;
            });
        }
        if (onFilterChange) onFilterChange(nextFilter);
    };

    const toggleRowOpen = (id: string) => {
        setOpenRowId(prev => (prev === id ? null : id));
    };

    const toggleGroup = (key: SignalKey) => {
        setCollapsedGroups(prev => {
            const next = new Set(prev);
            if (next.has(key)) next.delete(key);
            else next.add(key);
            return next;
        });
    };

    const toggleSelectId = (id: string) => {
        setSelectedIds(prev => {
            const next = new Set(prev);
            if (next.has(id)) next.delete(id);
            else next.add(id);
            return next;
        });
    };

    const toggleSelectAllVisible = () => {
        const visibleIds = filteredAndSorted.map(x => x.asset.id);
        if (visibleIds.length > 0 && visibleIds.every(id => selectedIds.has(id))) {
            setSelectedIds(new Set());
        } else {
            setSelectedIds(new Set(visibleIds));
        }
    };

    const handleCopy = (text: string, id: string, e: React.MouseEvent) => {
        e.stopPropagation();
        if (navigator.clipboard) {
            navigator.clipboard.writeText(text).catch(() => {});
        }
        setCopiedId(id);
        setTimeout(() => setCopiedId(prev => (prev === id ? null : prev)), 1800);
    };

    const handlePromote = async (assetIdsToPromote?: string[]) => {
        const ids = assetIdsToPromote || Array.from(selectedIds);
        if (ids.length === 0) return;

        setIsPromoting(true);
        try {
            const res = await targetsAPI.promoteAsmAssets(targetId, ids);
            success(
                'Assets Promoted',
                `Successfully promoted ${res.promoted_count} asset(s) to managed targets with inherited verification.`,
            );
            setSelectedIds(new Set());
            updatePromotedAssets(ids, res.promoted_targets || []);
            if (onPromoteSuccess) onPromoteSuccess();
        } catch (err: unknown) {
            const msg = err instanceof Error ? err.message : 'Promotion failed';
            if (msg.toLowerCase().includes('quota') || msg.toLowerCase().includes('limit')) {
                toastError(
                    'Quota Limit Reached',
                    'Your organization target quota has been reached. Please upgrade your plan in Settings > Billing.',
                );
            } else {
                toastError('Promotion Error', msg);
            }
        } finally {
            setIsPromoting(false);
        }
    };

    const handleDismiss = async (assetIdsToDismiss?: string[]) => {
        const ids = assetIdsToDismiss || Array.from(selectedIds);
        if (ids.length === 0) return;

        setIsDismissing(true);
        try {
            const res = await targetsAPI.dismissAsmAssets(targetId, ids);
            success('Assets Dismissed', `Dismissed ${res.dismissed_count} asset(s).`);
            setSelectedIds(new Set());
            updateDismissedAssets(ids);
            if (onDismissSuccess) onDismissSuccess();
        } catch (err: unknown) {
            const msg = err instanceof Error ? err.message : 'Dismissal failed';
            toastError('Dismiss Error', msg);
        } finally {
            setIsDismissing(false);
        }
    };

    const FILTER_TABS: { key: AsmFilterType; label: string; count: number; alert?: boolean }[] = [
        { key: 'all',       label: 'All',       count: counts.all },
        { key: 'takeover',  label: 'Takeovers', count: counts.takeover, alert: counts.takeover > 0 },
        { key: 'new',       label: 'New',       count: counts.new },
        { key: 'staged',    label: 'Staged',    count: counts.staged },
        { key: 'approved',  label: 'Approved',  count: counts.approved },
        { key: 'cloud',     label: 'Cloud',     count: counts.cloud },
        { key: 'dormant',   label: 'Dormant',   count: counts.dormant },
        { key: 'dismissed', label: 'Dismissed', count: counts.dismissed },
    ];

    const allVisibleSelected =
        filteredAndSorted.length > 0 && filteredAndSorted.every(({ asset }) => selectedIds.has(asset.id));

    const renderRow = (asset: DiscoveredAsset, signal: SignalMeta) => {
        const isBucket = asset.asset_type === 'cloud_bucket';
        const isApproved = asset.status === 'APPROVED';
        const isDismissed = asset.status === 'DISMISSED';
        const isSelected = selectedIds.has(asset.id);
        const isOpen = openRowId === asset.id;
        const typeTag = isBucket ? 'Bucket' : asset.asset_type === 'ip' ? 'IP' : 'Sub';
        const shortType = isBucket ? 'Bucket' : asset.asset_type === 'ip' ? 'IP' : 'Sub';

        const formattedTechs = (asset.technologies || []).map(formatTechLabel).filter(Boolean);
        const parsedPorts = (asset.open_ports || []).map(parsePortItem).filter((p): p is ParsedPortItem => p !== null);
        const dnsRecord = parseDnsRecord(asset);

        return (
            <div
                key={asset.id}
                className={`border-b border-[var(--border-subtle)] last:border-b-0 ${isOpen ? 'bg-[var(--bg-elevated)]' : ''}`}
            >
                {/* Main Signal Row */}
                <div
                    role="button"
                    tabIndex={0}
                    aria-expanded={isOpen}
                    onClick={() => toggleRowOpen(asset.id)}
                    onKeyDown={e => {
                        if (e.target !== e.currentTarget) return;
                        if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            toggleRowOpen(asset.id);
                        }
                    }}
                    style={{ '--item-c': signal.color } as React.CSSProperties}
                    className={`asm-sig-row group relative grid items-center gap-x-3.5 py-3.5 pr-5 pl-0 cursor-pointer transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--accent-primary)] ${
                        isSelected
                            ? 'bg-[var(--accent-subtle)]'
                            : isOpen
                            ? 'bg-[var(--bg-elevated)]'
                            : 'hover:bg-[var(--bg-elevated)]'
                    }`}
                >
                    {/* Checkbox */}
                    <div
                        className="flex items-center justify-center pl-4"
                        onClick={e => e.stopPropagation()}
                    >
                        <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => toggleSelectId(asset.id)}
                            aria-label={`Select ${asset.identifier}`}
                            className="size-4 rounded border-[var(--border-default)] cursor-pointer accent-[var(--accent-primary)]"
                        />
                    </div>

                    {/* Identity + Evidence Line */}
                    <div className="min-w-0 flex flex-col gap-1">
                        <div className="flex items-center gap-2 min-w-0">
                            <span
                                className="grid place-items-center shrink-0"
                                style={{ color: signal.color }}
                                aria-hidden="true"
                            >
                                <SignalIcon signalKey={signal.key} assetType={asset.asset_type} />
                            </span>
                            <span
                                className="font-mono text-[14px] font-semibold text-[var(--text-primary)] group-hover:text-[var(--accent-primary-text)] transition-colors truncate min-w-0"
                                title={asset.identifier}
                            >
                                {safeText(asset.identifier, 500)}
                            </span>
                            <span className="font-mono text-[10.5px] font-semibold tracking-[0.05em] uppercase text-[var(--text-muted)] px-2 py-0.5 rounded-md bg-[var(--bg-elevated)] border border-[var(--border-subtle)] shrink-0">
                                {typeTag}
                            </span>
                            <button
                                type="button"
                                onClick={e => handleCopy(asset.identifier, asset.id, e)}
                                title="Copy identifier"
                                aria-label={`Copy ${asset.identifier}`}
                                className="opacity-0 group-hover:opacity-100 focus-visible:opacity-100 p-1 rounded-md hover:bg-[var(--bg-card)] text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-opacity shrink-0 cursor-pointer"
                            >
                                {copiedId === asset.id
                                    ? <Check size={12} className="text-[var(--status-success-text)]" />
                                    : <Copy size={12} />}
                            </button>
                        </div>

                        <div className="flex items-center gap-2.5 min-w-0">
                            <span
                                className={`text-[13px] truncate min-w-0 ${
                                    signal.danger
                                        ? 'text-[var(--sev-critical-text)] font-semibold'
                                        : 'text-[var(--text-secondary)]'
                                }`}
                                title={signal.evidence}
                            >
                                {safeText(signal.evidence, 160)}
                            </span>
                            <span className="text-[var(--border-strong)] shrink-0" aria-hidden="true">•</span>
                            <span className="font-mono text-[12.5px] text-[var(--text-muted)] shrink-0 whitespace-nowrap tabular-nums">
                                seen {timeAgo(asset.first_seen_at)}
                            </span>
                        </div>
                    </div>

                    {/* Status Chip */}
                    <div className="asm-sig-status flex justify-start">
                        {signal.key === 'takeover' ? (
                            <span className="inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-bold tracking-[0.04em] whitespace-nowrap bg-[var(--sev-critical-bg)] text-[var(--sev-critical-text)] border border-[var(--sev-critical-border)]">
                                <AlertTriangle size={11} />
                                <span>RISK</span>
                            </span>
                        ) : isApproved ? (
                            <span className="inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-bold tracking-[0.04em] whitespace-nowrap bg-[var(--status-success-bg)] text-[var(--success-text)] border border-[var(--success-border)]">
                                <span>MANAGED</span>
                            </span>
                        ) : signal.key === 'dormant' || isDismissed ? (
                            <span className="inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-bold tracking-[0.04em] whitespace-nowrap bg-[var(--status-neutral-bg)] text-[var(--status-neutral)] border border-[var(--border-default)]">
                                <span>{isDismissed ? 'DISMISSED' : 'DORMANT'}</span>
                            </span>
                        ) : (
                            <span className="inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-bold tracking-[0.04em] whitespace-nowrap bg-[var(--accent-subtle)] text-[var(--accent-primary-text)] border border-[var(--accent-border)]">
                                <span>STAGED</span>
                            </span>
                        )}
                    </div>

                    {/* Actions */}
                    <div
                        className="asm-sig-actions flex items-center justify-end gap-2"
                        onClick={e => e.stopPropagation()}
                    >
                        {isApproved ? (
                            <Link
                                href={`/dashboard/targets/${asset.promoted_target_id || targetId}`}
                                className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-[var(--success-text)] hover:underline whitespace-nowrap"
                            >
                                <Check size={13} />
                                <span>Managed</span>
                                <ExternalLink size={11} className="opacity-75" />
                            </Link>
                        ) : (
                            <>
                                <button
                                    type="button"
                                    onClick={() => handlePromote([asset.id])}
                                    disabled={isPromoting}
                                    title="Promote to active managed target with inherited verification"
                                    className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent-subtle)] px-3 py-1.5 text-[12px] font-semibold text-[var(--accent-primary-text)] border border-[var(--accent-border)] hover:bg-[var(--accent-primary)] hover:border-[var(--accent-primary)] hover:text-[var(--text-inverse)] transition-colors cursor-pointer disabled:opacity-50"
                                >
                                    <ShieldCheck size={13} />
                                    <span>Promote</span>
                                </button>
                                {!isDismissed && (
                                    <button
                                        type="button"
                                        onClick={() => handleDismiss([asset.id])}
                                        disabled={isDismissing}
                                        title="Dismiss asset as out of scope"
                                        aria-label={`Dismiss ${asset.identifier}`}
                                        className="grid size-8 place-items-center rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:border-[var(--border-default)] transition-colors cursor-pointer disabled:opacity-50"
                                    >
                                        <EyeOff size={13} />
                                    </button>
                                )}
                            </>
                        )}
                    </div>
                </div>

                {/* Progressive-Disclosure Compact Single-Strip Forensic Drawer */}
                {isOpen && (
                    <div
                        className="asm-drawer px-5 pt-3.5 pb-4 pl-[54px] bg-[var(--bg-subtle)] border-t border-[var(--border-subtle)]"
                        style={{ boxShadow: 'inset 0 1px 0 var(--border-subtle)' }}
                    >
                        {asset.takeover_risk && (
                            <div
                                role="alert"
                                className="flex items-start gap-3 p-3 mb-3.5 rounded-[10px] bg-[var(--sev-critical-bg)] border border-[var(--sev-critical-border)]"
                            >
                                <AlertTriangle size={15} className="text-[var(--sev-critical-text)] shrink-0 mt-0.5" />
                                <div>
                                    <div className="text-[13px] font-bold text-[var(--sev-critical-text)]">
                                        Subdomain takeover possible — {safeText(asset.takeover_service, 60) || 'Dangling DNS'}
                                    </div>
                                    <div className="text-[12.5px] text-[var(--text-secondary)] mt-0.5 leading-relaxed">
                                        {dnsRecord.recordType ? `${dnsRecord.recordType} → ` : ''}{safeText(dnsRecord.value, 140)} points to an unclaimed endpoint. Verify ownership before promoting or remediate the dangling record.
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* 6-Field Single-Strip Metadata Grid with Hairline Dividers */}
                        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-y-3 gap-x-4 lg:gap-x-0">
                            <div className="flex flex-col gap-1 min-w-0 lg:pr-3.5">
                                <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.08em] text-[var(--text-muted)]">
                                    <Activity size={12} className="shrink-0" aria-hidden="true" />
                                    <span>HTTP</span>
                                </span>
                                <div className="min-h-[22px] flex items-center">
                                    {asset.http_status ? (
                                        <span className={`font-mono text-[12px] font-bold px-2 py-0.5 rounded-[6px] tabular-nums ${
                                            asset.http_status >= 200 && asset.http_status < 300
                                                ? 'bg-[var(--status-success-bg)] text-[var(--success-text)] border border-[var(--success-border)]'
                                                : asset.http_status >= 300 && asset.http_status < 400
                                                ? 'bg-[var(--status-info-bg)] text-[var(--color-info-text)] border border-[var(--border-default)]'
                                                : 'bg-[var(--status-warning-bg)] text-[var(--warning-text)] border border-[var(--warning-border)]'
                                        }`}>
                                            {asset.http_status}
                                        </span>
                                    ) : (
                                        <span className="font-mono text-[12px] px-2 py-0.5 rounded-[6px] bg-[var(--status-neutral-bg)] text-[var(--text-muted)] border border-[var(--border-subtle)]">
                                            no response
                                        </span>
                                    )}
                                </div>
                            </div>

                            <div className="flex flex-col gap-1 min-w-0 lg:px-4 lg:border-l lg:border-[var(--border-subtle)]">
                                <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.08em] text-[var(--text-muted)]">
                                    <Server size={12} className="shrink-0" aria-hidden="true" />
                                    <span>IP</span>
                                </span>
                                <span className="font-mono text-[13px] text-[var(--text-primary)] tabular-nums break-all min-h-[22px] flex items-center">
                                    {asset.ip_addresses?.length
                                        ? asset.ip_addresses.map(ip => safeText(ip, 45)).join(', ')
                                        : <span className="text-[var(--text-muted)]">—</span>}
                                </span>
                            </div>

                            <div className="flex flex-col gap-1 min-w-0 lg:px-4 lg:border-l lg:border-[var(--border-subtle)]">
                                <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.08em] text-[var(--text-muted)]">
                                    <LayoutGrid size={12} className="shrink-0" aria-hidden="true" />
                                    <span>Ports</span>
                                </span>
                                <div className="flex flex-wrap items-center gap-1.5 min-h-[22px]">
                                    {parsedPorts.length > 0 ? (
                                        parsedPorts.map((p, idx) => (
                                            <span
                                                key={`${asset.id}-port-${p.port}-${idx}`}
                                                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[6px] bg-[var(--bg-card)] border border-[var(--border-subtle)] font-mono text-[11.5px] font-semibold text-[var(--text-secondary)] whitespace-nowrap tabular-nums"
                                            >
                                                {p.secure ? (
                                                    <Lock size={11} className="text-[var(--status-success)] shrink-0" aria-hidden="true" />
                                                ) : (
                                                    <Plug size={11} className="text-[var(--text-muted)] shrink-0" aria-hidden="true" />
                                                )}
                                                <span>{p.port} · {p.proto}</span>
                                            </span>
                                        ))
                                    ) : (
                                        <span className="font-mono text-[12px] text-[var(--text-muted)]">— none open</span>
                                    )}
                                </div>
                            </div>

                            <div className="flex flex-col gap-1 min-w-0 lg:px-4 lg:border-l lg:border-[var(--border-subtle)]">
                                <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.08em] text-[var(--text-muted)]">
                                    <Crosshair size={12} className="shrink-0" aria-hidden="true" />
                                    <span>DNS</span>
                                </span>
                                <div className="flex items-center gap-1.5 flex-wrap font-mono text-[12.5px] text-[var(--text-primary)] min-h-[22px] break-all">
                                    {dnsRecord.recordType && (
                                        <span className="font-mono text-[10px] font-bold tracking-[0.05em] px-1.5 py-0.5 rounded bg-[var(--status-info-bg)] text-[var(--color-info-text)] border border-[var(--border-default)] shrink-0">
                                            {dnsRecord.recordType}
                                        </span>
                                    )}
                                    <span>{safeText(dnsRecord.value, 140)}</span>
                                </div>
                            </div>

                            <div className="flex flex-col gap-1 min-w-0 lg:px-4 lg:border-l lg:border-[var(--border-subtle)]">
                                <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.08em] text-[var(--text-muted)]">
                                    {isBucket
                                        ? <Cloud size={12} className="shrink-0" aria-hidden="true" />
                                        : <Globe size={12} className="shrink-0" aria-hidden="true" />}
                                    <span>Origin</span>
                                </span>
                                <span className="text-[13px] text-[var(--text-primary)] min-h-[22px] flex items-center">
                                    {shortType} · {safeText(asset.discovery_source, 40) || 'asm'}
                                </span>
                            </div>

                            <div className="flex flex-col gap-1 min-w-0 lg:pl-4 lg:border-l lg:border-[var(--border-subtle)]">
                                <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.08em] text-[var(--text-muted)]">
                                    <Clock size={12} className="shrink-0" aria-hidden="true" />
                                    <span>Seen</span>
                                </span>
                                <div className="inline-flex items-center gap-1.5 font-mono text-[12px] text-[var(--text-primary)] tabular-nums min-h-[22px]">
                                    <span className="whitespace-nowrap">{timeAgo(asset.first_seen_at)}</span>
                                    <span className="asm-seen-track shrink-0" aria-hidden="true" />
                                    <span className="whitespace-nowrap">{timeAgo(asset.last_seen_at)}</span>
                                </div>
                            </div>
                        </div>

                        {/* Category-Colored Tech Stack Row */}
                        <div className="flex flex-col gap-1.5 mt-3 min-w-0">
                            <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.08em] text-[var(--text-muted)]">
                                <Layers size={12} className="shrink-0" aria-hidden="true" />
                                <span>Tech Stack</span>
                            </span>
                            {formattedTechs.length > 0 ? (
                                <div className="flex flex-wrap gap-2">
                                    {formattedTechs.map((label, idx) => (
                                        <span
                                            key={`${asset.id}-drawer-tech-${idx}`}
                                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[var(--bg-card)] border border-[var(--border-subtle)] text-[11.5px] font-medium text-[var(--text-secondary)] whitespace-nowrap"
                                        >
                                            <TechChipGlyph label={label} />
                                            <span>{safeText(label, 60)}</span>
                                        </span>
                                    ))}
                                </div>
                            ) : (
                                <span className="text-[12.5px] text-[var(--text-muted)]">— none detected</span>
                            )}
                        </div>

                        {asset.http_title && (
                            <div className="flex flex-col gap-0.5 mt-2.5 min-w-0">
                                <span className="text-[10px] font-bold uppercase tracking-[0.08em] text-[var(--text-muted)]">
                                    HTTP Title
                                </span>
                                <span className="text-[13px] text-[var(--text-secondary)] break-words">
                                    {safeText(asset.http_title, 300)}
                                </span>
                            </div>
                        )}

                        {/* Drawer Actions Bar & Asset Metadata */}
                        <div className="flex flex-wrap items-center gap-2 mt-3.5 pt-3 border-t border-[var(--border-subtle)]">
                            {isApproved ? (
                                <Link
                                    href={`/dashboard/targets/${asset.promoted_target_id || targetId}`}
                                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-[var(--text-inverse)] text-[12.5px] font-semibold transition-colors"
                                >
                                    <Check size={13} />
                                    <span>View in Targets</span>
                                </Link>
                            ) : (
                                <>
                                    <button
                                        type="button"
                                        onClick={() => handlePromote([asset.id])}
                                        disabled={isPromoting}
                                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-[var(--text-inverse)] text-[12.5px] font-semibold transition-colors cursor-pointer disabled:opacity-50"
                                    >
                                        <ShieldCheck size={13} />
                                        <span>Promote</span>
                                    </button>
                                    {!isDismissed && (
                                        <button
                                            type="button"
                                            onClick={() => handleDismiss([asset.id])}
                                            disabled={isDismissing}
                                            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg border border-[var(--border-default)] bg-transparent hover:bg-[var(--bg-hover)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] text-[12.5px] font-semibold transition-colors cursor-pointer disabled:opacity-50"
                                        >
                                            <EyeOff size={13} />
                                            <span>Dismiss</span>
                                        </button>
                                    )}
                                </>
                            )}
                            <button
                                type="button"
                                onClick={e => handleCopy(asset.identifier, asset.id, e)}
                                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg border border-[var(--border-default)] bg-transparent hover:bg-[var(--bg-hover)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] text-[12.5px] font-semibold transition-colors cursor-pointer"
                            >
                                <Copy size={13} />
                                <span>{copiedId === asset.id ? 'Copied!' : 'Copy host'}</span>
                            </button>
                            <span className="ml-auto font-mono text-[11px] text-[var(--text-muted)] whitespace-nowrap tabular-nums">
                                {asset.id} · scanned {timeAgo(asset.last_seen_at)}
                            </span>
                        </div>
                    </div>
                )}
            </div>
        );
    };

    return (
        <section className={CARD} aria-label="Attack Surface Inbox">
            <style>{`
                .asm-sig-row {
                    grid-template-columns: 40px minmax(0, 1fr) 118px 156px;
                }
                .asm-sig-row::before {
                    content: "";
                    position: absolute;
                    left: 0;
                    top: 6px;
                    bottom: 6px;
                    width: 3px;
                    border-radius: 0 3px 3px 0;
                    background: var(--item-c, var(--accent-primary));
                    opacity: 0.55;
                    transition: opacity 0.15s ease;
                }
                .asm-sig-row:hover::before,
                .asm-sig-row:focus-visible::before {
                    opacity: 1;
                }
                .asm-seen-track {
                    width: 34px;
                    height: 2px;
                    border-radius: 2px;
                    background: linear-gradient(90deg, var(--status-info), var(--accent-primary));
                    position: relative;
                }
                .asm-seen-track::before,
                .asm-seen-track::after {
                    content: "";
                    position: absolute;
                    top: 50%;
                    width: 5px;
                    height: 5px;
                    border-radius: 50%;
                    transform: translateY(-50%);
                }
                .asm-seen-track::before { left: 0; background: var(--status-info); }
                .asm-seen-track::after { right: 0; background: var(--accent-primary); }
                @media (max-width: 720px) {
                    .asm-sig-row {
                        grid-template-columns: 30px minmax(0, 1fr) auto;
                        row-gap: 4px;
                    }
                    .asm-sig-status {
                        grid-column: 2;
                    }
                    .asm-sig-actions {
                        grid-column: 3;
                        grid-row: 1;
                        align-self: start;
                    }
                    .asm-drawer {
                        padding-left: 16px !important;
                    }
                }
                @media (prefers-reduced-motion: reduce) {
                    .asm-sig-row,
                    .asm-sig-row::before {
                        transition-duration: 0.01ms !important;
                    }
                }
            `}</style>

            {/* ── 1. Header Bar (Aligned with AsmPortsSection) ───────────────── */}
            <div className="px-6 py-4 min-h-[56px] border-b border-[var(--border-default)] bg-[var(--bg-elevated)] flex items-center justify-between gap-3 flex-wrap max-sm:px-4">
                <div className="flex items-center gap-2.5 flex-wrap">
                    <span className="grid size-[30px] place-items-center rounded-[9px] bg-[var(--accent-subtle)] text-[var(--accent-primary)] shrink-0">
                        <Inbox size={16} />
                    </span>
                    <h3 className="m-0 text-[12.5px] font-bold uppercase tracking-[0.09em] text-[var(--accent-primary)] font-sans">
                        Attack Surface Inbox
                    </h3>
                    <span className="px-2 py-px rounded-full bg-[var(--accent-subtle)] font-mono text-[11.5px] font-semibold tabular-nums text-[var(--accent-primary)]">
                        {filteredAndSorted.length}
                    </span>
                    {counts.takeover > 0 && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-[var(--sev-critical-bg)] border border-[var(--sev-critical-border)] font-mono text-[11px] font-semibold text-[var(--sev-critical-text)] tabular-nums">
                            <AlertTriangle size={12} />
                            <span>{counts.takeover} needs attention</span>
                        </span>
                    )}
                </div>

                <div className="flex items-center gap-2">
                    {/* Group / Flat Mode Switch */}
                    <div
                        role="group"
                        aria-label="View grouping"
                        className="inline-flex p-0.5 rounded-lg bg-[var(--bg-card)] border border-[var(--border-default)] gap-0.5"
                    >
                        <button
                            type="button"
                            onClick={() => setGroupMode('signal')}
                            className={`px-2.5 py-1 rounded-md text-xs font-semibold cursor-pointer transition-colors ${
                                groupMode === 'signal'
                                    ? 'bg-[var(--accent-subtle)] text-[var(--accent-primary-text)]'
                                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                            }`}
                        >
                            Signal Groups
                        </button>
                        <button
                            type="button"
                            onClick={() => setGroupMode('flat')}
                            className={`px-2.5 py-1 rounded-md text-xs font-semibold cursor-pointer transition-colors ${
                                groupMode === 'flat'
                                    ? 'bg-[var(--accent-subtle)] text-[var(--accent-primary-text)]'
                                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                            }`}
                        >
                            Flat List
                        </button>
                    </div>

                    {onRunDiscovery && (
                        <button
                            type="button"
                            onClick={onRunDiscovery}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--border-default)] bg-[var(--bg-card)] text-xs font-semibold text-[var(--accent-primary)] hover:bg-[var(--bg-hover)] transition-colors cursor-pointer"
                        >
                            <Play size={12} />
                            <span>Run Discovery</span>
                        </button>
                    )}
                </div>
            </div>

            {/* ── 2. Filter Toolbar, Search & Sort ───────────────────────────── */}
            <div className="px-5 py-3.5 bg-[var(--bg-card)] border-b border-[var(--border-subtle)] flex flex-wrap items-center gap-2.5 max-sm:px-4">
                {/* Select All Visible Checkbox */}
                {filteredAndSorted.length > 0 && (
                    <label
                        title="Select all visible assets"
                        className="inline-flex items-center justify-center size-9 rounded-lg border border-[var(--border-default)] bg-[var(--bg-elevated)] cursor-pointer hover:bg-[var(--bg-hover)] transition-colors shrink-0"
                    >
                        <input
                            type="checkbox"
                            checked={allVisibleSelected}
                            onChange={toggleSelectAllVisible}
                            aria-label="Select all visible assets"
                            className="size-4 rounded border-[var(--border-default)] cursor-pointer accent-[var(--accent-primary)]"
                        />
                    </label>
                )}

                {/* Segmented Status Tabs */}
                <div
                    role="tablist"
                    aria-label="Filter assets"
                    className="flex flex-wrap items-center gap-1 p-[3px] bg-[var(--bg-elevated)] border border-[var(--border-default)] rounded-xl"
                >
                    {FILTER_TABS.map(tab => {
                        const isActive = filter === tab.key;
                        return (
                            <button
                                key={tab.key}
                                type="button"
                                role="tab"
                                aria-selected={isActive}
                                onClick={() => handleFilterSelect(tab.key)}
                                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[8px] text-[12px] whitespace-nowrap transition-all cursor-pointer ${
                                    isActive
                                        ? 'bg-[var(--bg-card)] text-[var(--text-primary)] font-semibold shadow-2xs'
                                        : 'text-[var(--text-muted)] font-medium hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)]'
                                }`}
                            >
                                <span>{tab.label}</span>
                                <span className={`font-mono text-[11px] font-bold tabular-nums ${
                                    tab.alert
                                        ? 'px-1.5 py-px rounded-full bg-[var(--sev-critical-bg)] text-[var(--sev-critical-text)] border border-[var(--sev-critical-border)]'
                                        : isActive
                                        ? 'text-[var(--accent-primary)]'
                                        : 'text-[var(--text-muted)]'
                                }`}>
                                    {tab.count}
                                </span>
                            </button>
                        );
                    })}
                </div>

                {/* Search + Sort */}
                <div className="flex flex-1 flex-wrap sm:flex-nowrap items-center justify-end gap-2 min-w-[200px]">
                    <div className="relative flex-1 min-w-[160px] max-w-xs">
                        <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)] pointer-events-none" />
                        <input
                            type="search"
                            value={searchInput}
                            onChange={e => setSearchInput(e.target.value)}
                            placeholder="Search assets…"
                            aria-label="Search discovered assets"
                            className="w-full h-9 rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] py-1 pl-8 pr-8 text-[12.5px] text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:border-[var(--accent-primary)] focus:bg-[var(--bg-card)] focus:outline-none transition-colors font-sans"
                        />
                        {searchInput && (
                            <button
                                type="button"
                                onClick={() => setSearchInput('')}
                                aria-label="Clear search"
                                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                            >
                                <X size={14} />
                            </button>
                        )}
                    </div>

                    <select
                        value={sortMode}
                        onChange={e => setSortMode(e.target.value as SortMode)}
                        aria-label="Sort assets"
                        className="h-9 rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] px-3 text-[12px] font-medium text-[var(--text-primary)] cursor-pointer focus:border-[var(--accent-primary)] focus:outline-none shrink-0"
                    >
                        <option value="signal">Sort: Priority</option>
                        <option value="recent">Sort: Newest first</option>
                        <option value="host">Sort: Host A–Z</option>
                    </select>
                </div>

                {/* Bulk Selection Action Bar */}
                {selectedIds.size > 0 && (
                    <div className="w-full flex items-center justify-between flex-wrap gap-2 px-3.5 py-2.5 rounded-xl bg-[var(--accent-subtle)] border border-[var(--accent-border)]">
                        <span className="text-[12.5px] font-semibold text-[var(--accent-primary-text)] font-mono tabular-nums">
                            {selectedIds.size} selected
                        </span>
                        <div className="flex items-center gap-2">
                            <button
                                type="button"
                                onClick={() => handlePromote()}
                                disabled={isPromoting}
                                className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-3.5 py-1.5 text-[12.5px] font-semibold text-[var(--text-inverse)] hover:bg-[var(--accent-primary-hover)] transition-colors cursor-pointer disabled:opacity-50"
                            >
                                {isPromoting ? <Loader2 size={13} className="animate-spin" /> : <ShieldCheck size={14} />}
                                <span>Promote to Targets</span>
                            </button>
                            <button
                                type="button"
                                onClick={() => handleDismiss()}
                                disabled={isDismissing}
                                className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-default)] bg-[var(--bg-card)] px-3 py-1.5 text-[12.5px] font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer disabled:opacity-50"
                            >
                                <EyeOff size={13} />
                                <span>Dismiss</span>
                            </button>
                            <button
                                type="button"
                                onClick={() => setSelectedIds(new Set())}
                                className="px-2.5 py-1 text-xs font-semibold text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                            >
                                Cancel
                            </button>
                        </div>
                    </div>
                )}
            </div>

            {/* ── 3. Signal Groups / Asset Rows ──────────────────────────────── */}
            {isLoading ? (
                <div className="p-5 flex flex-col gap-2.5">
                    {Array.from({ length: 4 }).map((_, i) => (
                        <div key={i} className="ptk-skeleton h-14 rounded-xl" style={{ opacity: 1 - i * 0.2 }} />
                    ))}
                </div>
            ) : filteredAndSorted.length === 0 ? (
                <div className="px-6 py-12 text-center">
                    <div className="inline-grid size-12 place-items-center rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-default)] text-[var(--text-muted)] mb-3">
                        <Inbox size={22} />
                    </div>
                    <h4 className="text-[15px] font-bold text-[var(--text-primary)] m-0 mb-1">
                        No discovered assets in &ldquo;{filter}&rdquo;
                    </h4>
                    <p className="text-[13px] text-[var(--text-muted)] max-w-md mx-auto m-0 mb-4">
                        {debouncedSearch
                            ? `No records matched "${debouncedSearch}". Try clearing your search term.`
                            : filter === 'staged'
                            ? 'All discovered assets have been triaged! Trigger a new ASM sweep to check for drift.'
                            : 'Outside-in continuous discovery maps subdomains, exposed storage buckets, and dangling DNS records.'}
                    </p>
                    <div className="flex items-center justify-center gap-2">
                        {debouncedSearch && (
                            <button
                                type="button"
                                onClick={() => setSearchInput('')}
                                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg border border-[var(--border-default)] bg-[var(--bg-card)] text-[12.5px] font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                            >
                                Clear Search
                            </button>
                        )}
                        {onRunDiscovery && (
                            <button
                                type="button"
                                onClick={onRunDiscovery}
                                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-[12.5px] font-semibold text-[var(--text-inverse)] cursor-pointer"
                            >
                                <Play size={13} />
                                <span>Run ASM Sweep</span>
                            </button>
                        )}
                    </div>
                </div>
            ) : groupMode === 'flat' ? (
                <div>
                    {filteredAndSorted.map(({ asset, signal }) => renderRow(asset, signal))}
                </div>
            ) : (
                <div>
                    {GROUP_ORDER.map(group => {
                        const items = filteredAndSorted.filter(x => x.signal.key === group.key);
                        if (items.length === 0) return null;

                        const isCollapsed = collapsedGroups.has(group.key);
                        const isExpanded = expandedGroupLimits.has(group.key);
                        const visibleItems = isExpanded ? items : items.slice(0, GROUP_INITIAL_LIMIT);
                        const hiddenCount = items.length - visibleItems.length;

                        return (
                            <div
                                key={group.key}
                                className="border-b border-[var(--border-subtle)] last:border-b-0"
                            >
                                {/* Group Header */}
                                <button
                                    type="button"
                                    onClick={() => toggleGroup(group.key)}
                                    aria-expanded={!isCollapsed}
                                    style={{ borderLeft: `3px solid ${group.color}` }}
                                    className="w-full flex items-center gap-2.5 px-4 py-2.5 bg-[var(--bg-subtle)] hover:bg-[var(--bg-hover)] border-b border-[var(--border-subtle)] text-left cursor-pointer transition-colors"
                                >
                                    <ChevronDown
                                        size={15}
                                        className={`text-[var(--text-muted)] shrink-0 transition-transform duration-200 ${
                                            isCollapsed ? '-rotate-90' : ''
                                        }`}
                                    />
                                    <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.06em] text-[var(--text-primary)]">
                                        <span
                                            className="size-2 rounded-full shrink-0"
                                            style={{ backgroundColor: group.color }}
                                            aria-hidden="true"
                                        />
                                        <span>{group.label}</span>
                                    </span>
                                    <span className="font-mono text-[11.5px] font-bold text-[var(--text-muted)] tabular-nums">
                                        {items.length}
                                    </span>
                                    <span className="ml-auto text-xs font-medium text-[var(--text-muted)]">
                                        {group.hint}
                                    </span>
                                </button>

                                {/* Group Body */}
                                {!isCollapsed && (
                                    <div>
                                        {visibleItems.map(({ asset, signal }) => renderRow(asset, signal))}
                                        {hiddenCount > 0 && (
                                            <div className="px-4 py-2.5 text-center bg-[var(--bg-card)] border-t border-[var(--border-subtle)]">
                                                <button
                                                    type="button"
                                                    onClick={() => setExpandedGroupLimits(prev => new Set(prev).add(group.key))}
                                                    className="text-xs font-semibold text-[var(--accent-primary-text)] hover:underline cursor-pointer"
                                                >
                                                    Show {hiddenCount} more in {group.label}
                                                </button>
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>
            )}

            {/* ── 4. Footer ──────────────────────────────────────────────────── */}
            <div className="px-5 py-3 border-t border-[var(--border-default)] bg-[var(--bg-elevated)] flex items-center justify-between gap-3 flex-wrap text-[12.5px] text-[var(--text-muted)]">
                <div className="flex items-center gap-2 font-mono tabular-nums">
                    <span>
                        Showing <b className="text-[var(--text-primary)]">{filteredAndSorted.length}</b> of{' '}
                        <b className="text-[var(--text-primary)]">{counts.all}</b> assets
                    </span>
                    <span className="text-[var(--border-strong)]">•</span>
                    <span className="font-sans">Click any row to inspect DNS, HTTP &amp; tech stack</span>
                </div>
                {latestSweepAt && (
                    <span className="font-mono text-[var(--text-secondary)] tabular-nums">
                        Last seen {timeAgo(latestSweepAt)}
                    </span>
                )}
            </div>
        </section>
    );
}
