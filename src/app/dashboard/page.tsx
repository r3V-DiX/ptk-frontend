// Path: src/app/dashboard/page.tsx
'use client';
import React from 'react';
import { useEffect, useState, useRef, useCallback } from 'react';
import Link from 'next/link';
import { Play, Clock, FileText, Shield, AlertTriangle, Target, Activity } from 'lucide-react';
import { useAuth } from '@/contexts/auth-context';
import { getFullName } from '@/features/auth/services/auth.service';
import { dashboardService, DashboardData } from '@/features/dashboard/services/dashboard.service';
import { ptkClient } from '@/lib/api/client';
import DashboardBriefing from '@/components/dashboard/DashboardBriefing';
import StatusBadge from '@/components/ui/StatusBadge';
import ToolPill    from '@/components/ui/ToolPill';
import CountUp     from '@/components/ui/CountUp';
import { ScoreHistoryChart } from '@/features/dashboard/components/ScoreHistoryChart';
import { DashboardSkeleton, DashboardEmpty } from '@/features/dashboard/components/DashboardSkeleton';
import { staggerIn } from '@/lib/animations';

// ─── Helpers ──────────────────────────────────────────────────────────────────

function timeAgo(dateStr: string | null): string {
    if (!dateStr) return '—';
    const diff = Date.now() - new Date(dateStr).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1)  return 'just now';
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24)  return `${hrs}h ago`;
    return `${Math.floor(hrs / 24)}d ago`;
}

function scoreKPIColor(score: number): string {
    if (score > 70) return 'var(--status-success)';
    if (score >= 40) return 'var(--status-warning)';
    return 'var(--status-error)';
}

function trendSubtext(trend?: string | null): { text: string; color: string } {
    if (trend === 'improving') return { text: '↑ Improving', color: 'var(--status-success)' };
    if (trend === 'declining' || trend === 'worsening') return { text: '↓ Declining', color: 'var(--status-error)' };
    return { text: '→ Stable', color: 'var(--text-muted)' };
}

function getTimeOfDay(): string {
    const h = new Date().getHours();
    if (h < 12) return 'morning';
    if (h < 17) return 'afternoon';
    return 'evening';
}

const card = (extra?: React.CSSProperties): React.CSSProperties => ({
    backgroundColor: 'var(--bg-card)',
    border:          '1px solid var(--border-default)',
    borderRadius:    'var(--radius-lg)',
    padding:         20,
    boxShadow:       'var(--shadow-card)',
    ...extra,
});

const SEV_CONFIG = [
    { key: 'critical' as const, label: 'Critical', dot: 'var(--sev-critical-dot)', color: 'var(--sev-critical)', text: 'var(--sev-critical-text)', bg: 'var(--sev-critical-bg)', border: 'var(--sev-critical-border)' },
    { key: 'high'     as const, label: 'High',     dot: 'var(--sev-high-dot)',     color: 'var(--sev-high)',     text: 'var(--sev-high-text)',     bg: 'var(--sev-high-bg)',     border: 'var(--sev-high-border)'     },
    { key: 'medium'   as const, label: 'Medium',   dot: 'var(--sev-medium-dot)',   color: 'var(--sev-medium)',   text: 'var(--sev-medium-text)',   bg: 'var(--sev-medium-bg)',   border: 'var(--sev-medium-border)'   },
    { key: 'low'      as const, label: 'Low',      dot: 'var(--sev-low-dot)',      color: 'var(--sev-low)',      text: 'var(--sev-low-text)',      bg: 'var(--sev-low-bg)',      border: 'var(--sev-low-border)'      },
    { key: 'info'     as const, label: 'Info',     dot: 'var(--sev-info-dot)',     color: 'var(--sev-info)',     text: 'var(--sev-info-text)',     bg: 'var(--sev-info-bg)',     border: 'var(--sev-info-border)'     },
];

// ─── Types ────────────────────────────────────────────────────────────────────

interface ExtendedDashboardData extends DashboardData {
    scheduled_scans?: { total: number; active: number };
    top_targets?:     { target: string; scan_count: number; total_findings: number }[];
    last_scan_at?:    string | null;
    tool_usage?:      { tool: string; count: number; percent: number }[];
}

interface SavedTarget {
    id: string; host: string; is_group: boolean;
    open_findings_critical?: number;
    open_findings_high?:     number;
    score?: number;
}

// ─── Main page ────────────────────────────────────────────────────────────────

export default function DashboardPage() {
    const { user } = useAuth();
    const [data,        setData]        = useState<ExtendedDashboardData | null>(null);
    const [targets,     setTargets]     = useState<SavedTarget[]>([]);
    const [isLoading,   setIsLoading]   = useState(true);
    const [error,       setError]       = useState('');
    const [targetIdMap, setTargetIdMap] = useState<Record<string, string>>({});
    const [scoreHistory,setScoreHistory]= useState<{ score: number; recorded_at: string }[]>([]);
    const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

    const fetchDashboard = useCallback(async (silent = false) => {
        if (!silent) setIsLoading(true);
        try {
            const [dash, targetsRes, scoreRes] = await Promise.all([
                dashboardService.getDashboard(),
                ptkClient.get('/api/v1/targets', { params: { limit: 200, is_group: false } }),
                ptkClient.get('/api/v1/dashboard/score-history').catch(() => ({ data: [] })),
            ]);
            setData(dash as ExtendedDashboardData);
            setScoreHistory(Array.isArray(scoreRes.data) ? scoreRes.data : (scoreRes.data?.data ?? []));
            const items: SavedTarget[] = Array.isArray(targetsRes.data) ? targetsRes.data : (targetsRes.data?.items ?? []);
            setTargets(items);
            const map: Record<string, string> = {};
            items.forEach(t => { map[t.host.toLowerCase().trim()] = t.id; });
            setTargetIdMap(map);
        } catch {
            if (!silent) setError('Failed to load dashboard data');
        } finally {
            if (!silent) setIsLoading(false);
        }
    }, []);

    useEffect(() => { fetchDashboard(); }, [fetchDashboard]);

    const activeScans = data?.scan_stats?.active_scans ?? 0;
    useEffect(() => {
        if (pollRef.current) clearInterval(pollRef.current);
        pollRef.current = setInterval(() => fetchDashboard(true), activeScans > 0 ? 10_000 : 30_000);
        return () => { if (pollRef.current) clearInterval(pollRef.current); };
    }, [activeScans, fetchDashboard]);

    const targetLink = (hostname: string): string => {
        const id = targetIdMap[hostname.toLowerCase().trim()];
        return id ? `/dashboard/targets/${id}` : `/dashboard/scans?target=${encodeURIComponent(hostname)}`;
    };

    if (isLoading) return <DashboardSkeleton />;

    const fullName   = getFullName(user);
    const firstName  = fullName ? fullName.split(' ')[0] : 'operator';
    const vuln       = data?.vulnerability_stats;
    const scans      = data?.scan_stats;
    const insights   = data?.quick_insights;
    const totalV     = vuln?.total_vulnerabilities ?? 0;
    const score      = Math.round(insights?.security_score ?? 0);
    const scheduled  = data?.scheduled_scans;
    const topTargets = data?.top_targets ?? [];
    const recentScans = data?.recent_scans ?? [];

    const hasAnyData = (scans?.total_scans ?? 0) > 0;
    if (!hasAnyData) return <DashboardEmpty fullName={fullName} />;

    const criticalCount = vuln?.by_severity?.critical ?? 0;
    const highCount     = vuln?.by_severity?.high     ?? 0;
    const mediumCount   = vuln?.by_severity?.medium   ?? 0;

    // Running scans from recent_scans list
    const runningScans = recentScans.filter(s => s.status === 'running');

    // Unique targets scanned in last 7 days
    const sevenDaysAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
    const targetsScannedThisWeek = new Set(
        recentScans
            .filter(s => new Date(s.started_at).getTime() > sevenDaysAgo)
            .map(s => s.target)
    ).size;

    // Targets needing attention (critical or high findings)
    const needsAttention: { target: string; id?: string; critical: number; high: number; total: number }[] = [];
    for (const t of targets) {
        const crit = t.open_findings_critical ?? 0;
        const high = t.open_findings_high     ?? 0;
        if (crit > 0 || high > 0) needsAttention.push({ target: t.host, id: t.id, critical: crit, high, total: crit + high });
    }
    const attentionList = needsAttention.length > 0
        ? needsAttention.slice(0, 5)
        : topTargets.filter(t => t.total_findings > 0).slice(0, 5)
            .map(t => ({ target: t.target, id: targetIdMap[t.target.toLowerCase().trim()], critical: 0, high: 0, total: t.total_findings }));

    // "What changed this week" stats — derived from already-fetched data
    const newThisWeek   = vuln?.new_this_week         ?? 0;
    const fixedTotal    = vuln?.fixed_vulnerabilities ?? 0;
    const scansThisWeek = scans?.this_week            ?? 0;
    const successRate   = scans && scans.total_scans > 0
        ? Math.round((scans.completed_scans / scans.total_scans) * 100) : 0;
    const avgPerTarget  = targets.length > 0
        ? Math.round(totalV / targets.length * 10) / 10 : 0;

    const scoreColor = scoreKPIColor(score);
    const { text: trendText, color: trendClr } = trendSubtext(insights?.trend);
    const todayStr = new Date().toLocaleDateString('en-US', {
        weekday: 'long', month: 'long', day: 'numeric',
    });

    return (
        <div className="dash-root" style={{
            backgroundColor: 'var(--bg-primary)',
            display:         'flex',
            flexDirection:   'column',
            gap:             'var(--space-lg)',
            maxWidth:        'var(--content-max-width)',
            margin:          '0 auto',
            width:           '100%',
            minWidth:        0,
            boxSizing:       'border-box',
        }}>
            <style>{`
                @keyframes dash-scan-progress {
                    0%   { transform: translateX(-100%); width: 45%; }
                    100% { transform: translateX(260%);  width: 45%; }
                }
                .dash-kpi-card {
                    transition: border-color 0.15s, box-shadow 0.15s;
                }
                .dash-kpi-card:hover {
                    border-color: var(--border-strong) !important;
                    box-shadow: var(--shadow-lg) !important;
                }
                @media (max-width: 900px) {
                    .dash-two-col      { grid-template-columns: 1fr !important; }
                    .dash-kpi-strip    { grid-template-columns: repeat(2, 1fr) !important; }
                    .dash-quick-act    { grid-template-columns: repeat(2, 1fr) !important; }
                    .dash-root         { gap: 16px !important; }
                }
                @media (max-width: 599px) {
                    .dash-quick-act    { grid-template-columns: 1fr !important; }
                    .dash-root         { gap: 12px !important; }
                    .dash-week-divider { display: none !important; }
                    .dash-week-bar     { display: grid !important; grid-template-columns: 1fr 1fr !important; gap: 0 !important; padding: 12px 0 !important; }
                    .dash-week-item    { padding: 8px 16px !important; border-bottom: 1px solid var(--border-subtle) !important; }
                    .dash-week-label   { display: none !important; }
                    .dash-vuln-grid    { grid-template-columns: repeat(2, 1fr) !important; gap: 8px !important; }
                    .dash-vuln-num     { font-size: 18px !important; }
                }
                @media (max-width: 480px) {
                    .dash-kpi-strip      { grid-template-columns: repeat(2, 1fr) !important; }
                    .dash-page-header h1 { font-size: 18px !important; }
                    .dash-scan-time      { display: none !important; }
                }
            `}</style>

            {/* ── SECTION 1: Page Header ────────────────────────────── */}
            <div className="dash-page-header" style={{
                backgroundColor: 'var(--bg-primary)',
                borderBottom:    '1px solid var(--border-default)',
                paddingBottom:   16,
            }}>
                <div style={{
                    display:        'flex',
                    alignItems:     'center',
                    justifyContent: 'space-between',
                    gap:            16,
                    flexWrap:       'wrap',
                }}>
                    <div>
                        <h1 style={{
                            fontSize:      22,
                            fontWeight:    600,
                            color:         'var(--text-primary)',
                            margin:        0,
                            letterSpacing: '-0.02em',
                            lineHeight:    1.2,
                        }}>
                            Good {getTimeOfDay()}, {firstName}
                        </h1>
                        <p style={{
                            fontSize:  13,
                            color:     'var(--text-muted)',
                            margin:    '4px 0 0',
                            lineHeight: 1.4,
                        }}>
                            {todayStr} · Here&apos;s your security overview
                        </p>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                        {error && (
                            <div style={{
                                fontSize:        12,
                                padding:         '6px 12px',
                                borderRadius:    6,
                                border:          '1px solid var(--danger-border)',
                                backgroundColor: 'var(--danger-dim)',
                                color:           'var(--danger-text)',
                            }}>
                                {error}
                            </div>
                        )}
                        <Link href="/dashboard/scans/new" style={{
                            display:         'inline-flex',
                            alignItems:      'center',
                            gap:             6,
                            padding:         '9px 18px',
                            fontSize:        13,
                            fontWeight:      600,
                            color:           'var(--text-inverse)',
                            backgroundColor: 'var(--accent-primary)',
                            border:          '1px solid var(--accent-primary)',
                            borderRadius:    'var(--radius-md)',
                            textDecoration:  'none',
                            flexShrink:      0,
                            transition:      'opacity 0.15s',
                        }}
                            onMouseEnter={e => ((e.currentTarget as HTMLElement).style.opacity = '0.88')}
                            onMouseLeave={e => ((e.currentTarget as HTMLElement).style.opacity = '1')}
                        >
                            <Play size={14} />
                            New Scan
                        </Link>
                    </div>
                </div>
            </div>

            {/* ── SECTION 2: KPI Strip ─────────────────────────────── */}
            <div className="dash-kpi-strip" style={{
                display:             'grid',
                gridTemplateColumns: 'repeat(4, 1fr)',
                gap:                 12,
            }}>
                {/* Card 1: Security Score */}
                <div className="dash-kpi-card" style={card({ borderLeft: `3px solid ${scoreColor}`, paddingLeft: 17 })}>
                    <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 8 }}>
                        <div style={{
                            fontSize:      11,
                            fontWeight:    500,
                            color:         'var(--text-muted)',
                            textTransform: 'uppercase',
                            letterSpacing: '0.05em',
                        }}>
                            Security Score
                        </div>
                        <Shield size={16} color="var(--text-muted)" style={{ flexShrink: 0, marginTop: 1 }} />
                    </div>
                    <div style={{ fontSize: 48, fontWeight: 700, color: scoreColor, lineHeight: 1 }}>
                        <CountUp target={score} color={scoreColor} />
                    </div>
                    <div style={{ fontSize: 12, color: trendClr, marginTop: 6 }}>
                        {trendText}
                    </div>
                </div>

                {/* Card 2: Open Findings */}
                <div className="dash-kpi-card" style={card({ borderLeft: `3px solid ${criticalCount > 0 ? 'var(--sev-critical)' : highCount > 0 ? 'var(--sev-high)' : 'var(--border-default)'}`, paddingLeft: 17 })}>
                    <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 8 }}>
                        <div style={{
                            fontSize:      11,
                            fontWeight:    500,
                            color:         'var(--text-muted)',
                            textTransform: 'uppercase',
                            letterSpacing: '0.05em',
                        }}>
                            Open Findings
                        </div>
                        <AlertTriangle size={16} color="var(--text-muted)" style={{ flexShrink: 0, marginTop: 1 }} />
                    </div>
                    <div style={{ fontSize: 48, fontWeight: 700, color: 'var(--text-primary)', lineHeight: 1 }}>
                        <CountUp target={totalV} />
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 6, flexWrap: 'wrap' }}>
                        {criticalCount > 0 && (
                            <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                                <span style={{ width: 6, height: 6, borderRadius: '50%', backgroundColor: 'var(--sev-critical-dot)', flexShrink: 0, display: 'block' }} />
                                <span style={{ fontSize: 11, color: 'var(--sev-critical-text)' }}>{criticalCount}</span>
                            </div>
                        )}
                        {highCount > 0 && (
                            <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                                <span style={{ width: 6, height: 6, borderRadius: '50%', backgroundColor: 'var(--sev-high-dot)', flexShrink: 0, display: 'block' }} />
                                <span style={{ fontSize: 11, color: 'var(--sev-high-text)' }}>{highCount}</span>
                            </div>
                        )}
                        {mediumCount > 0 && (
                            <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                                <span style={{ width: 6, height: 6, borderRadius: '50%', backgroundColor: 'var(--sev-medium-dot)', flexShrink: 0, display: 'block' }} />
                                <span style={{ fontSize: 11, color: 'var(--sev-medium-text)' }}>{mediumCount}</span>
                            </div>
                        )}
                    </div>
                </div>

                {/* Card 3: Targets */}
                <div className="dash-kpi-card" style={card({ borderLeft: '3px solid var(--border-default)', paddingLeft: 17 })}>
                    <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 8 }}>
                        <div style={{
                            fontSize:      11,
                            fontWeight:    500,
                            color:         'var(--text-muted)',
                            textTransform: 'uppercase',
                            letterSpacing: '0.05em',
                        }}>
                            Targets
                        </div>
                        <Target size={16} color="var(--text-muted)" style={{ flexShrink: 0, marginTop: 1 }} />
                    </div>
                    <div style={{ fontSize: 48, fontWeight: 700, color: 'var(--text-primary)', lineHeight: 1 }}>
                        <CountUp target={targets.length} />
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 6 }}>
                        {targetsScannedThisWeek} scanned in last 7 days
                    </div>
                </div>

                {/* Card 4: Scans This Week */}
                <div className="dash-kpi-card" style={card({ borderLeft: '3px solid var(--border-default)', paddingLeft: 17 })}>
                    <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 8 }}>
                        <div style={{
                            fontSize:      11,
                            fontWeight:    500,
                            color:         'var(--text-muted)',
                            textTransform: 'uppercase',
                            letterSpacing: '0.05em',
                        }}>
                            Scans This Week
                        </div>
                        <Activity size={16} color="var(--text-muted)" style={{ flexShrink: 0, marginTop: 1 }} />
                    </div>
                    <div style={{ fontSize: 48, fontWeight: 700, color: 'var(--text-primary)', lineHeight: 1 }}>
                        <CountUp target={scans?.this_week ?? 0} />
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 6 }}>
                        {scheduled?.active ?? 0} scheduled
                    </div>
                </div>
            </div>

            {/* ── "What Changed This Week" bar ─────────────────────── */}
            <div className="dash-week-bar" style={{
                backgroundColor: 'var(--bg-card)',
                border:          '1px solid var(--border-default)',
                borderRadius:    'var(--radius-lg)',
                padding:         '14px 20px',
                boxShadow:       'var(--shadow-card)',
                display:         'flex',
                alignItems:      'center',
                flexWrap:        'wrap',
                gap:             0,
            }}>
                <span className="dash-week-label" style={{
                    fontSize:      11,
                    fontWeight:    500,
                    color:         'var(--text-muted)',
                    textTransform: 'uppercase',
                    letterSpacing: '0.05em',
                    flexShrink:    0,
                    paddingRight:  16,
                    marginRight:   4,
                }}>
                    This week
                </span>

                {/* New Findings */}
                <div className="dash-week-item" style={{ display: 'flex', alignItems: 'baseline', gap: 6, padding: '2px 16px' }}>
                    <span style={{
                        fontSize:   22,
                        fontWeight: 700,
                        lineHeight: 1,
                        color:      newThisWeek > 0 ? 'var(--sev-critical)' : 'var(--text-primary)',
                        fontFamily: 'var(--font-mono)',
                    }}>
                        {newThisWeek}
                    </span>
                    <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>new findings</span>
                </div>

                <div className="dash-week-divider" style={{ width: 1, height: 32, backgroundColor: 'var(--border-default)', flexShrink: 0 }} />

                {/* Resolved */}
                <div className="dash-week-item" style={{ display: 'flex', alignItems: 'baseline', gap: 6, padding: '2px 16px' }}>
                    <span style={{
                        fontSize:   22,
                        fontWeight: 700,
                        lineHeight: 1,
                        color:      'var(--status-success)',
                        fontFamily: 'var(--font-mono)',
                    }}>
                        {fixedTotal}
                    </span>
                    <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>resolved</span>
                </div>

                <div className="dash-week-divider" style={{ width: 1, height: 32, backgroundColor: 'var(--border-default)', flexShrink: 0 }} />

                {/* Scans Run */}
                <div className="dash-week-item" style={{ display: 'flex', alignItems: 'baseline', gap: 6, padding: '2px 16px' }}>
                    <span style={{
                        fontSize:   22,
                        fontWeight: 700,
                        lineHeight: 1,
                        color:      'var(--accent-primary)',
                        fontFamily: 'var(--font-mono)',
                    }}>
                        {scansThisWeek}
                    </span>
                    <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>scans run</span>
                </div>

                <div className="dash-week-divider" style={{ width: 1, height: 32, backgroundColor: 'var(--border-default)', flexShrink: 0 }} />

                {/* Success Rate */}
                <div className="dash-week-item" style={{ display: 'flex', alignItems: 'baseline', gap: 6, padding: '2px 16px' }}>
                    <span style={{
                        fontSize:   22,
                        fontWeight: 700,
                        lineHeight: 1,
                        color:      'var(--text-primary)',
                        fontFamily: 'var(--font-mono)',
                    }}>
                        {successRate}%
                    </span>
                    <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>success rate</span>
                </div>
            </div>

            {/* ── AI Security Briefing (full width) ─────────────────── */}
            <DashboardBriefing />

            {/* ── SECTION 3: Two-column layout ─────────────────────── */}
            <div className="dash-two-col" style={{
                display:             'grid',
                gridTemplateColumns: 'minmax(0, 1.38fr) minmax(0, 1fr)',
                gap:                 16,
                alignItems:          'start',
            }}>

                {/* ─── LEFT COLUMN ─────────────────────────────────── */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>

                    {/* Block A: Active Scans — only if scans are running */}
                    {runningScans.length > 0 && (
                        <div style={card({ padding: 0, overflow: 'hidden' })}>
                            <div style={{
                                display:      'flex',
                                alignItems:   'center',
                                gap:          10,
                                padding:      '12px 20px',
                                borderBottom: '1px solid var(--border-default)',
                            }}>
                                <span style={{
                                    width:           8,
                                    height:          8,
                                    borderRadius:    '50%',
                                    backgroundColor: 'var(--status-success)',
                                    display:         'block',
                                    flexShrink:      0,
                                    animation:       'ptk-ping 1.2s ease-out infinite',
                                }} />
                                <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)' }}>
                                    Active Scans
                                </span>
                                <span style={{
                                    fontSize:        11,
                                    fontWeight:      500,
                                    padding:         '1px 7px',
                                    borderRadius:    4,
                                    color:           'var(--status-success)',
                                    backgroundColor: 'var(--status-success-bg)',
                                    border:          '1px solid rgba(34, 197, 94, 0.25)',
                                }}>
                                    {runningScans.length}
                                </span>
                            </div>
                            {runningScans.map((scan, i) => (
                                <Link key={scan.id} href={`/dashboard/scans/${scan.id}`} style={{
                                    display:      'block',
                                    padding:      '12px 20px',
                                    textDecoration: 'none',
                                    borderBottom: i < runningScans.length - 1 ? '1px solid var(--border-subtle)' : 'none',
                                    transition:   'background 0.1s',
                                }}
                                    onMouseEnter={e => ((e.currentTarget as HTMLElement).style.backgroundColor = 'var(--bg-elevated)')}
                                    onMouseLeave={e => ((e.currentTarget as HTMLElement).style.backgroundColor = 'transparent')}
                                >
                                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
                                        <span style={{
                                            fontSize:    13,
                                            fontWeight:  500,
                                            color:       'var(--text-primary)',
                                            fontFamily: 'var(--font-mono)',
                                            overflow:    'hidden',
                                            textOverflow:'ellipsis',
                                            whiteSpace:  'nowrap',
                                            maxWidth:    '65%',
                                        }}>
                                            {scan.target}
                                        </span>
                                        <span style={{ fontSize: 11, color: 'var(--text-muted)', flexShrink: 0 }}>
                                            started {timeAgo(scan.started_at)}
                                        </span>
                                    </div>
                                    {scan.tools_used?.length > 0 && (
                                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 8, flexWrap: 'wrap' }}>
                                            {scan.tools_used.slice(0, 5).map(t => <ToolPill key={t} name={t} />)}
                                            {scan.tools_used.length > 5 && (
                                                <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>+{scan.tools_used.length - 5}</span>
                                            )}
                                        </div>
                                    )}
                                    {/* Indeterminate progress bar */}
                                    <div style={{ height: 3, borderRadius: 2, overflow: 'hidden', backgroundColor: 'var(--bg-elevated)', position: 'relative' }}>
                                        <div style={{
                                            position:        'absolute',
                                            height:          '100%',
                                            borderRadius:    2,
                                            width:           '45%',
                                            backgroundColor: 'var(--accent-primary)',
                                            animation:       'dash-scan-progress 2s ease-in-out infinite',
                                        }} />
                                    </div>
                                </Link>
                            ))}
                        </div>
                    )}

                    {/* Block B: Recent Scans */}
                    <div style={card({ padding: 0, overflow: 'hidden' })}>
                        <div style={{
                            display:        'flex',
                            alignItems:     'center',
                            justifyContent: 'space-between',
                            padding:        '12px 20px',
                            borderBottom:   '1px solid var(--border-default)',
                        }}>
                            <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)' }}>
                                Recent Scans
                            </span>
                            <Link href="/dashboard/scans" style={{ fontSize: 12, color: 'var(--accent-primary)', textDecoration: 'none' }}>
                                View all →
                            </Link>
                        </div>

                        {recentScans.length > 0 ? (
                            <div>
                                {recentScans.slice(0, 8).map((scan, i) => (
                                    <Link key={scan.id} href={`/dashboard/scans/${scan.id}`} style={{
                                        display:        'flex',
                                        alignItems:     'center',
                                        gap:            12,
                                        padding:        '10px 20px 10px 16px',
                                        textDecoration: 'none',
                                        borderBottom:   i < Math.min(recentScans.length, 8) - 1 ? '1px solid var(--border-subtle)' : 'none',
                                        borderLeft:     `4px solid ${
                                            scan.status === 'completed' ? 'var(--status-success)' :
                                            scan.status === 'failed'    ? 'var(--status-error)'   :
                                            scan.status === 'running'   ? 'var(--accent-primary)'  :
                                            'var(--text-muted)'
                                        }`,
                                        transition:     'background 0.1s',
                                        ...staggerIn(i, 'slide-up', 25),
                                    }}
                                        onMouseEnter={e => ((e.currentTarget as HTMLElement).style.backgroundColor = 'var(--bg-elevated)')}
                                        onMouseLeave={e => ((e.currentTarget as HTMLElement).style.backgroundColor = 'transparent')}
                                    >
                                        <StatusBadge status={scan.status} />
                                        <div style={{ flex: 1, minWidth: 0 }}>
                                            <p style={{
                                                fontSize:     13,
                                                fontWeight:   500,
                                                color:        'var(--text-primary)',
                                                margin:       0,
                                                overflow:     'hidden',
                                                textOverflow: 'ellipsis',
                                                whiteSpace:   'nowrap',
                                                fontFamily: 'var(--font-mono)',
                                            }}>
                                                {scan.target}
                                            </p>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: 4, marginTop: 3, flexWrap: 'wrap' }}>
                                                {scan.tools_used?.slice(0, 3).map(t => <ToolPill key={t} name={t} />)}
                                                {(scan.tools_used?.length ?? 0) > 3 && (
                                                    <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>
                                                        +{scan.tools_used.length - 3}
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                        <div className="dash-scan-meta" style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
                                            {scan.vulnerabilities_found > 0 && (
                                                <span style={{
                                                    fontSize:        11,
                                                    fontWeight:      600,
                                                    color:           'var(--sev-critical)',
                                                    backgroundColor: 'var(--sev-critical-bg)',
                                                    border:          '1px solid var(--sev-critical-border)',
                                                    borderRadius:    4,
                                                    padding:         '1px 7px',
                                                    fontFamily: 'var(--font-mono)',
                                                    whiteSpace:      'nowrap',
                                                }}>
                                                    {scan.vulnerabilities_found}
                                                </span>
                                            )}
                                            <span className="dash-scan-time" style={{ fontSize: 11, color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                                                {timeAgo(scan.started_at)}
                                            </span>
                                        </div>
                                    </Link>
                                ))}
                            </div>
                        ) : (
                            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '40px 20px', gap: 10, textAlign: 'center' }}>
                                <div style={{ width: 44, height: 44, borderRadius: 'var(--radius-md)', border: '1px solid var(--border-default)', backgroundColor: 'var(--bg-elevated)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                    <Shield size={20} color="var(--text-muted)" strokeWidth={1.5} />
                                </div>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                                    <p style={{ margin: 0, fontSize: 13, fontWeight: 600, color: 'var(--text-primary)', fontFamily: 'var(--font-sans)' }}>No scans yet</p>
                                    <p style={{ margin: 0, fontSize: 12, color: 'var(--text-muted)', fontFamily: 'var(--font-sans)' }}>Run your first scan to see results here</p>
                                </div>
                                <Link href="/dashboard/scans/new" style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '6px 14px', fontSize: 12, fontWeight: 600, color: 'var(--text-inverse)', backgroundColor: 'var(--accent-primary)', borderRadius: 'var(--radius-sm)', textDecoration: 'none', fontFamily: 'var(--font-sans)', marginTop: 2 }}>
                                    <Play size={11} fill="currentColor" />
                                    New Scan
                                </Link>
                            </div>
                        )}
                    </div>

                    {/* Vulnerability Summary strip */}
                    <div style={{
                        backgroundColor: 'var(--bg-card)',
                        border:          '1px solid var(--border-default)',
                        borderRadius:    'var(--radius-lg)',
                        padding:         '14px 20px',
                        boxShadow:       'var(--shadow-card)',
                    }}>
                        <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)', marginBottom: 14 }}>
                            Vulnerability Summary
                        </div>
                        <div className="dash-vuln-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8 }}>
                            {[
                                { label: 'Total Found',    value: totalV,                               color: 'var(--text-primary)' },
                                { label: 'Resolved',       value: fixedTotal,                           color: 'var(--status-success)' },
                                { label: 'Open Critical',  value: criticalCount,                        color: criticalCount > 0 ? 'var(--sev-critical)' : 'var(--text-primary)' },
                                { label: 'Avg / Target',   value: Number.isInteger(avgPerTarget) ? avgPerTarget : avgPerTarget.toFixed(1), color: 'var(--text-primary)' },
                            ].map(({ label, value, color }) => (
                                <div key={label} className="dash-vuln-cell" style={{ textAlign: 'center', padding: '8px 4px', borderRadius: 'var(--radius-sm)', background: 'var(--bg-elevated)', border: '1px solid var(--border-subtle)' }}>
                                    <div className="dash-vuln-num" style={{
                                        fontSize:   22,
                                        fontWeight: 700,
                                        color,
                                        lineHeight: 1,
                                        fontFamily: 'var(--font-mono)',
                                    }}>
                                        {value}
                                    </div>
                                    <div style={{ fontSize: 10, color: 'var(--text-muted)', marginTop: 5, lineHeight: 1.3 }}>
                                        {label}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Block C: Security Score Trend
                    {scoreHistory.length > 1 && (
                        <div style={card({ padding: 20 })}>
                            <p style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)', margin: '0 0 16px' }}>
                                Security Score Trend
                            </p>
                            <ScoreHistoryChart data={scoreHistory} />
                        </div>
                    )} */}
                </div>

                {/* ─── RIGHT COLUMN ─────────────────────────────────── */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>

                    {/* Block E: Findings by Severity */}
                    <div style={card({ padding: 20 })}>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
                            <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)' }}>Open Findings</span>
                            <Link href="/dashboard/findings" style={{ fontSize: 12, color: 'var(--accent-primary)', textDecoration: 'none' }}>
                                View all →
                            </Link>
                        </div>

                        {totalV === 0 ? (
                            <div style={{ padding: '16px 0', textAlign: 'center' }}>
                                <div style={{
                                    width:           32,
                                    height:          32,
                                    borderRadius:    '50%',
                                    backgroundColor: 'var(--status-success-bg)',
                                    display:         'flex',
                                    alignItems:      'center',
                                    justifyContent:  'center',
                                    margin:          '0 auto 8px',
                                    color:           'var(--status-success)',
                                    fontSize:        16,
                                }}>
                                    ✓
                                </div>
                                <p style={{ fontSize: 13, color: 'var(--status-success)', margin: 0, fontWeight: 500 }}>
                                    No open findings
                                </p>
                            </div>
                        ) : (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                                {SEV_CONFIG.map(({ key, label, dot, color, text, bg, border }) => {
                                    const count = vuln?.by_severity?.[key] ?? 0;
                                    const pct   = totalV > 0 ? Math.min(100, Math.round((count / totalV) * 100)) : 0;
                                    return (
                                        <Link key={key} href={`/dashboard/findings?severity=${key}`} style={{
                                            display:        'flex',
                                            alignItems:     'center',
                                            gap:            10,
                                            textDecoration: 'none',
                                            transition:     'opacity 0.1s',
                                        }}
                                            onMouseEnter={e => ((e.currentTarget as HTMLElement).style.opacity = '0.72')}
                                            onMouseLeave={e => ((e.currentTarget as HTMLElement).style.opacity = '1')}
                                        >
                                            <span style={{
                                                width:           8,
                                                height:          8,
                                                borderRadius:    '50%',
                                                backgroundColor: dot,
                                                flexShrink:      0,
                                                display:         'block',
                                            }} />
                                            <span style={{ fontSize: 12, color: 'var(--text-secondary)', width: 56, flexShrink: 0 }}>
                                                {label}
                                            </span>
                                            <div style={{ flex: 1, height: 8, borderRadius: 3, overflow: 'hidden', backgroundColor: 'var(--bg-elevated)' }}>
                                                <div style={{
                                                    height:          '100%',
                                                    borderRadius:    3,
                                                    width:           `${pct}%`,
                                                    backgroundColor: color,
                                                    transition:      'width 0.7s ease',
                                                }} />
                                            </div>
                                            <span style={{
                                                fontSize:        11,
                                                fontWeight:      600,
                                                color:           count > 0 ? text : 'var(--text-muted)',
                                                backgroundColor: count > 0 ? bg   : 'transparent',
                                                border:          count > 0 ? `1px solid ${border}` : '1px solid transparent',
                                                borderRadius:    4,
                                                padding:         '1px 6px',
                                                flexShrink:      0,
                                                fontFamily: 'var(--font-mono)',
                                                minWidth:        30,
                                                textAlign:       'right',
                                            }}>
                                                {count}
                                            </span>
                                        </Link>
                                    );
                                })}
                            </div>
                        )}
                    </div>

                    {/* Block F: Targets at Risk */}
                    {attentionList.length > 0 && (
                        <div style={card({ padding: 0, overflow: 'hidden' })}>
                            <div style={{
                                display:        'flex',
                                alignItems:     'center',
                                justifyContent: 'space-between',
                                padding:        '12px 20px',
                                borderBottom:   '1px solid var(--border-default)',
                            }}>
                                <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)' }}>
                                    Needs Attention
                                </span>
                                <Link href="/dashboard/targets" style={{ fontSize: 12, color: 'var(--accent-primary)', textDecoration: 'none' }}>
                                    View targets →
                                </Link>
                            </div>
                            {attentionList.map((t, i) => {
                                const href = t.id ? `/dashboard/targets/${t.id}` : targetLink(t.target);
                                return (
                                    <Link key={t.target} href={href} style={{
                                        display:        'flex',
                                        alignItems:     'center',
                                        gap:            12,
                                        padding:        '10px 20px',
                                        textDecoration: 'none',
                                        borderBottom:   i < attentionList.length - 1 ? '1px solid var(--border-subtle)' : 'none',
                                        transition:     'background 0.1s',
                                        ...staggerIn(i, 'fade-in', 30),
                                    }}
                                        onMouseEnter={e => ((e.currentTarget as HTMLElement).style.backgroundColor = 'var(--bg-elevated)')}
                                        onMouseLeave={e => ((e.currentTarget as HTMLElement).style.backgroundColor = 'transparent')}
                                    >
                                        <span style={{
                                            width:           6,
                                            height:          6,
                                            borderRadius:    '50%',
                                            backgroundColor: t.critical > 0 ? 'var(--sev-critical-dot)' : 'var(--sev-high-dot)',
                                            flexShrink:      0,
                                            display:         'block',
                                        }} />
                                        <span style={{
                                            flex:         1,
                                            fontSize:     12,
                                            fontWeight:   500,
                                            color:        'var(--text-primary)',
                                            overflow:     'hidden',
                                            textOverflow: 'ellipsis',
                                            whiteSpace:   'nowrap',
                                            fontFamily: 'var(--font-mono)',
                                        }}>
                                            {t.target}
                                        </span>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexShrink: 0 }}>
                                            {(t.critical > 0 || t.high > 0) ? (
                                                <>
                                                    {t.critical > 0 && (
                                                        <span style={{ fontSize: 11, color: 'var(--sev-critical-text)', fontWeight: 500 }}>
                                                            {t.critical} crit
                                                        </span>
                                                    )}
                                                    {t.critical > 0 && t.high > 0 && (
                                                        <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>·</span>
                                                    )}
                                                    {t.high > 0 && (
                                                        <span style={{ fontSize: 11, color: 'var(--sev-high-text)', fontWeight: 500 }}>
                                                            {t.high} high
                                                        </span>
                                                    )}
                                                </>
                                            ) : t.total > 0 ? (
                                                <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                                                    {t.total} findings
                                                </span>
                                            ) : null}
                                        </div>
                                        <svg width="10" height="10" viewBox="0 0 12 12" fill="none">
                                            <path d="M2 6h8M6 2l4 4-4 4" stroke="var(--text-muted)" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
                                        </svg>
                                    </Link>
                                );
                            })}

                            
                        </div>
                    )}
                    {/* Block C: Security Score Trend */}
                    {scoreHistory.length > 1 && (
                        <div style={card({ padding: 20 })}>
                            <p style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)', margin: '0 0 16px' }}>
                                Security Score Trend
                            </p>
                            <ScoreHistoryChart data={scoreHistory} />
                        </div>
                    )}
                </div>
            </div>

            {/* ── SECTION 4: Quick Actions ──────────────────────────── */}
            <div className="dash-quick-act" style={{
                display:             'grid',
                gridTemplateColumns: 'repeat(3, 1fr)',
                gap:                 12,
            }}>
                {([
                    {
                        icon:   <Play size={16} color="var(--accent-primary)" />,
                        title:  'Scan a new target',
                        desc:   'Run a security scan on a domain or IP',
                        href:   '/dashboard/scans/new',
                        accent: true,
                    },
                    {
                        icon:   <Clock size={16} color="var(--text-secondary)" />,
                        title:  'Schedule recurring scan',
                        desc:   'Automate regular security checks',
                        href:   '/dashboard/scheduled-scans/new',
                        accent: false,
                    },
                    {
                        icon:   <FileText size={16} color="var(--text-secondary)" />,
                        title:  'View all reports',
                        desc:   'Download and share scan reports',
                        href:   '/dashboard/reports',
                        accent: false,
                    },
                ] as const).map(({ icon, title, desc, href, accent }) => (
                    <Link key={title} href={href} style={{
                        display:         'flex',
                        alignItems:      'flex-start',
                        gap:             12,
                        padding:         20,
                        backgroundColor: accent ? 'var(--accent-subtle)' : 'var(--bg-card)',
                        border:          `1px solid ${accent ? 'var(--accent-border)' : 'var(--border-default)'}`,
                        borderRadius:    'var(--radius-lg)',
                        textDecoration:  'none',
                        boxShadow:       'var(--shadow-card)',
                        transition:      'box-shadow 0.15s, transform 0.15s',
                    }}
                        onMouseEnter={e => {
                            const el = e.currentTarget as HTMLElement;
                            el.style.boxShadow = 'var(--shadow-lg)';
                            el.style.transform = 'translateY(-2px)';
                        }}
                        onMouseLeave={e => {
                            const el = e.currentTarget as HTMLElement;
                            el.style.boxShadow = 'var(--shadow-card)';
                            el.style.transform = 'translateY(0)';
                        }}
                    >
                        <div style={{
                            width:           32,
                            height:          32,
                            borderRadius:    8,
                            backgroundColor: accent ? 'var(--accent-subtle)' : 'var(--bg-elevated)',
                            display:         'flex',
                            alignItems:      'center',
                            justifyContent:  'center',
                            flexShrink:      0,
                        }}>
                            {icon}
                        </div>
                        <div>
                            <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)', marginBottom: 3 }}>
                                {title}
                            </div>
                            <div style={{ fontSize: 12, color: 'var(--text-muted)', lineHeight: 1.4 }}>
                                {desc}
                            </div>
                        </div>
                    </Link>
                ))}
            </div>
        </div>
    );
}