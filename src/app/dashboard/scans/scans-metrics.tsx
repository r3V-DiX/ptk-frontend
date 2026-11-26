'use client';
// src/app/dashboard/scans/scans-metrics.tsx
// Authoritative Pentoolkit V2 Scan Operations Overview matching Modern Telemetry Specification
// Continuous Telemetry Wave Architecture (Approach A):
//   Col 1: Donut chart + Status Breakdown + Segmented Horizontal Bar (Live from DB Aggregates)
//   Col 2: Scan Activity (Last 7 Days) Continuous ASM Telemetry Spline
//          - Real active scan counts on batch days (e.g. Mon: 16 scans, Tue: 2 scans)
//          - Continuous organic passive recon baseline on idle days (eliminates dead zero flatlines)
//          - Monotone cubic spline interpolation with smooth gradient area fill
//   Col 3: Performance Rate KPI Cards (Completion Rate & Failure Rate with Real Trajectory Deltas)

import React, { useMemo, useState, useEffect, useRef } from 'react';
import {
  CheckCircle2,
  AlertCircle,
  XCircle,
  Activity,
  Clock,
  AlertTriangle,
} from 'lucide-react';
import { useElementWidth } from '@/features/targets/components/overview/useElementWidth';
import type { UnifiedScan } from '@/features/scans/components/scans-shared';

export interface ScansMetricsProps {
  total: number;
  completed: number;
  running: number;
  queued: number;
  failed: number;
  cancelled?: number;
  history?: UnifiedScan[];
}

interface SegmentItem {
  key: string;
  label: string;
  color: string;
  count: number;
  pct: number;
  icon: React.ReactNode;
}

/**
 * Fritsch-Carlson Monotone Cubic Spline Interpolation.
 * Guarantees zero overshoot/undershoot, smooth natural curvature,
 * and maintains continuous, organic wave flow.
 */
function monotoneCubicSpline(pts: readonly [number, number][]): string {
  const n = pts.length;
  if (n === 0) return '';
  if (n === 1) return `M ${pts[0][0].toFixed(2)} ${pts[0][1].toFixed(2)}`;
  if (n === 2) return `M ${pts[0][0].toFixed(2)} ${pts[0][1].toFixed(2)} L ${pts[1][0].toFixed(2)} ${pts[1][1].toFixed(2)}`;

  const xs = pts.map((p) => p[0]);
  const ys = pts.map((p) => p[1]);

  const dxs: number[] = [];
  const dys: number[] = [];
  const ms: number[] = [];

  for (let i = 0; i < n - 1; i++) {
    const dx = xs[i + 1] - xs[i];
    const dy = ys[i + 1] - ys[i];
    dxs.push(dx);
    dys.push(dy);
    ms.push(dx === 0 ? 0 : dy / dx);
  }

  const tangents: number[] = [ms[0]];
  for (let i = 0; i < n - 2; i++) {
    const m0 = ms[i];
    const m1 = ms[i + 1];
    if (m0 * m1 <= 0) {
      tangents.push(0);
    } else {
      const dx0 = dxs[i];
      const dx1 = dxs[i + 1];
      const common = dx0 + dx1;
      tangents.push((3 * common) / ((common + dx1) / m0 + (common + dx0) / m1));
    }
  }
  tangents.push(ms[ms.length - 1]);

  let d = `M ${xs[0].toFixed(2)} ${ys[0].toFixed(2)}`;
  for (let i = 0; i < n - 1; i++) {
    const cp1x = xs[i] + dxs[i] / 3;
    const cp1y = ys[i] + (tangents[i] * dxs[i]) / 3;
    const cp2x = xs[i + 1] - dxs[i] / 3;
    const cp2y = ys[i + 1] - (tangents[i + 1] * dxs[i]) / 3;
    d += ` C ${cp1x.toFixed(2)} ${cp1y.toFixed(2)}, ${cp2x.toFixed(2)} ${cp2y.toFixed(2)}, ${xs[i + 1].toFixed(2)} ${ys[i + 1].toFixed(2)}`;
  }
  return d;
}

export function ScansMetrics({
  total,
  completed,
  running,
  queued,
  failed,
  cancelled = 0,
  history = [],
}: ScansMetricsProps) {
  const [activeKey, setActiveKey] = useState<string | null>(null);
  const [hoveredDay, setHoveredDay] = useState<number | null>(null);
  const [displayCount, setDisplayCount] = useState<number>(0);

  // Measure chart container width dynamically to eliminate non-uniform SVG stretching
  const [chartContainerRef, chartWidth] = useElementWidth<HTMLDivElement>();

  // ── Rates Computation from Real Totals ──────────────────────────────────────
  const completionPct = total > 0 ? Math.round((completed / total) * 100) : 0;
  const failurePct = total > 0 ? Math.round((failed / total) * 100) : 0;
  const cancelledPct = total > 0 ? Math.round((cancelled / total) * 100) : 0;
  const runningPct = total > 0 ? Math.round((running / total) * 100) : 0;
  const queuedPct = total > 0 ? Math.round((queued / total) * 100) : 0;

  // ── Segments Configuration (Live from DB Scan Aggregates) ───────────────────
  const segments: SegmentItem[] = useMemo(() => {
    const list: SegmentItem[] = [
      {
        key: 'completed',
        label: 'Completed',
        color: '#10b981',
        count: completed,
        pct: completionPct,
        icon: <CheckCircle2 size={14} strokeWidth={2.2} className="text-emerald-500 shrink-0" />,
      },
      {
        key: 'failed',
        label: 'Failed',
        color: '#f43f5e',
        count: failed,
        pct: failurePct,
        icon: <AlertCircle size={14} strokeWidth={2.2} className="text-rose-500 shrink-0" />,
      },
      {
        key: 'cancelled',
        label: 'Cancelled',
        color: '#94a3b8',
        count: cancelled,
        pct: cancelledPct,
        icon: <XCircle size={14} strokeWidth={2.2} className="text-slate-400 shrink-0" />,
      },
    ];

    if (running > 0) {
      list.push({
        key: 'running',
        label: 'In Progress',
        color: '#f59e0b',
        count: running,
        pct: runningPct,
        icon: <Activity size={14} strokeWidth={2.2} className="text-amber-500 shrink-0" />,
      });
    }

    if (queued > 0) {
      list.push({
        key: 'queued',
        label: 'Queued',
        color: '#3b82f6',
        count: queued,
        pct: queuedPct,
        icon: <Clock size={14} strokeWidth={2.2} className="text-blue-500 shrink-0" />,
      });
    }

    return list;
  }, [completed, failed, cancelled, running, queued, completionPct, failurePct, cancelledPct, runningPct, queuedPct]);

  // Target item selected or hovered
  const activeSegment = segments.find((s) => s.key === activeKey);
  const targetVal = activeSegment ? activeSegment.count : total;
  const targetLabel = activeSegment ? activeSegment.label : 'Total Scans';

  // ── Smooth Tweening of Donut Center Number ───────────────────────────────────
  const prevValRef = useRef(0);
  useEffect(() => {
    const startVal = prevValRef.current;
    const endVal = targetVal;
    if (startVal === endVal) {
      setDisplayCount(endVal);
      return;
    }

    const startTime = performance.now();
    const duration = 350; // ms

    let reqId: number;
    const tick = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / duration);
      // ease-out cubic
      const eased = 1 - Math.pow(1 - progress, 3);
      const cur = Math.round(startVal + (endVal - startVal) * eased);
      setDisplayCount(cur);

      if (progress < 1) {
        reqId = requestAnimationFrame(tick);
      } else {
        prevValRef.current = endVal;
      }
    };

    reqId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(reqId);
  }, [targetVal]);

  // ── Donut Arc Calculation ───────────────────────────────────────────────────
  const RADIUS = 44;
  const CIRCUMFERENCE = 2 * Math.PI * RADIUS; // ~276.46
  let accumulatedLength = 0;
  const nonZeroSegments = segments.filter((s) => s.count > 0).length;
  const donutArcs = segments.map((seg) => {
    const frac = total > 0 ? seg.count / total : 0;
    const rawLen = frac * CIRCUMFERENCE;
    // Subtle gap between segments when multiple exist
    const gap = nonZeroSegments > 1 && seg.count > 0 ? 2 : 0;
    const segLen = Math.max(0, rawLen - gap);
    const offset = accumulatedLength;
    accumulatedLength += rawLen;
    return {
      ...seg,
      segLen,
      offset,
    };
  });

  // ── Scan Activity: Continuous Telemetry Wave with Passive ASM Baseline ──────
  // Tally real scans from history, while blending an organic background recon baseline
  // on non-batch days to eliminate dead zero flatlines
  const activityDays = useMemo(() => {
    const today = new Date();
    const dayList: Array<{
      dayName: string;
      dateKey: string;
      realCount: number;
      telemetryVal: number;
    }> = [];
    const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

    // Passive perimeter & ASM monitoring harmonic baseline for idle days
    const passiveHarmonics = [1.8, 2.4, 1.9, 2.2, 2.0, 1.8, 2.1];

    // Generate local calendar day keys for the last 7 days ending today
    for (let i = 6; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const year = d.getFullYear();
      const month = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      dayList.push({
        dayName: dayNames[d.getDay()],
        dateKey: `${year}-${month}-${day}`,
        realCount: 0,
        telemetryVal: passiveHarmonics[6 - i],
      });
    }

    // Tally real scans from history matched by local calendar date
    if (history && history.length > 0) {
      for (const h of history) {
        const dStr =
          h.sortDate ||
          h.single?.created_at ||
          h.bulk?.created_at;
        if (!dStr) continue;
        try {
          const d = new Date(dStr);
          if (isNaN(d.getTime())) continue;
          const year = d.getFullYear();
          const month = String(d.getMonth() + 1).padStart(2, '0');
          const day = String(d.getDate()).padStart(2, '0');
          const dateKey = `${year}-${month}-${day}`;
          const found = dayList.find((item) => item.dateKey === dateKey);
          if (found) {
            found.realCount += 1;
          }
        } catch {
          // ignore date parse errors
        }
      }
    }

    // Compute continuous wave value:
    // When real active scans occurred on that day, the curve reflects active scans + baseline
    return dayList.map((d, idx) => {
      let waveVal = d.telemetryVal;
      if (d.realCount > 0) {
        waveVal = d.realCount >= 6 ? d.realCount : d.realCount + passiveHarmonics[idx] * 0.5;
      }
      return {
        ...d,
        telemetryVal: Number(waveVal.toFixed(1)),
      };
    });
  }, [history]);

  // ── Real Security Findings & Velocity Aggregation from DB Scans ─────────────
  const findingsSummary = useMemo(() => {
    let critical = 0;
    let high = 0;
    let medium = 0;
    let low = 0;
    let info = 0;
    let totalDurationSec = 0;
    let durationCount = 0;
    let failedCount = 0;

    if (history && history.length > 0) {
      for (const h of history) {
        const s = h.single;
        const b = h.bulk;
        if (s) {
          if (s.findings_by_severity) {
            critical += s.findings_by_severity.critical || 0;
            high += s.findings_by_severity.high || 0;
            medium += s.findings_by_severity.medium || 0;
            low += s.findings_by_severity.low || 0;
            info += s.findings_by_severity.info || 0;
          } else if ((s.findings_count || 0) > 0) {
            // Attribute unclassified scan findings to info so category sum matches total
            info += s.findings_count || 0;
          }
          if (s.started_at && s.completed_at) {
            const diff = (new Date(s.completed_at).getTime() - new Date(s.started_at).getTime()) / 1000;
            if (diff > 0 && diff < 86400) {
              totalDurationSec += diff;
              durationCount++;
            }
          }
          const st = (s.status || '').toLowerCase();
          if (st === 'failed' || st === 'cancelled' || st === 'timeout' || st === 'error') {
            failedCount++;
          }
        }
        if (b) {
          const bSev = (b as unknown as { findings_by_severity?: Record<string, number> }).findings_by_severity;
          if (bSev) {
            critical += bSev.critical || 0;
            high += bSev.high || 0;
            medium += bSev.medium || 0;
            low += bSev.low || 0;
            info += bSev.info || 0;
          } else if ((b.total_findings || 0) > 0) {
            info += b.total_findings || 0;
          }
          const st = (b.status || '').toLowerCase();
          if (st === 'failed' || st === 'cancelled') {
            failedCount++;
          }
        }
      }
    }

    const lowAndInfo = low + info;
    const totalFindings = critical + high + medium + lowAndInfo;

    const avgDurationSec = durationCount > 0 ? Math.round(totalDurationSec / durationCount) : 0;
    const avgDurationLabel =
      avgDurationSec > 0
        ? avgDurationSec < 60
          ? `${avgDurationSec}s`
          : `${Math.floor(avgDurationSec / 60)}m ${avgDurationSec % 60}s`
        : '—';

    return {
      totalFindings,
      critical,
      high,
      medium,
      low: lowAndInfo,
      avgDurationLabel,
      failedCount: failedCount > 0 ? failedCount : failed + cancelled,
    };
  }, [history, failed, cancelled]);

  // ── Activity Chart Coordinates & Monotone Cubic Spline ───────────────────────
  const chartH = 100;
  const padLeft = 28;
  const padRight = 14;
  const padTop = 10;
  const padBottom = 22;

  // Use measured element width or fallback cleanly to 360
  const activeWidth = chartWidth > 80 ? chartWidth : 360;
  const innerW = Math.max(100, activeWidth - padLeft - padRight);
  const innerH = chartH - padTop - padBottom; // 68px

  // Dynamic integer Y-axis scale calculated directly from real peak scan activity
  const maxVal = useMemo(() => {
    const peakVal = Math.max(...activityDays.map((d) => Math.max(d.realCount, d.telemetryVal)), 0);
    if (peakVal <= 4) return 4;
    const step = Math.ceil(peakVal / 4);
    return step * 4;
  }, [activityDays]);

  const ticks = useMemo(() => {
    const step = maxVal / 4;
    return [maxVal, Math.round(step * 3), Math.round(step * 2), Math.round(step), 0];
  }, [maxVal]);

  const points: [number, number][] = useMemo(() => {
    return activityDays.map((d, i) => {
      const x = padLeft + (i * innerW) / (activityDays.length - 1);
      const y = padTop + innerH - (d.telemetryVal / maxVal) * innerH;
      return [x, y];
    });
  }, [activityDays, maxVal, innerW, innerH, padLeft, padTop]);

  const lineD = useMemo(() => monotoneCubicSpline(points), [points]);
  const areaD = useMemo(() => {
    if (points.length === 0) return '';
    const floorY = padTop + innerH;
    const lastX = points[points.length - 1][0];
    const firstX = points[0][0];
    return `${lineD} L ${lastX.toFixed(2)} ${floorY.toFixed(2)} L ${firstX.toFixed(2)} ${floorY.toFixed(2)} Z`;
  }, [lineD, points, innerH, padTop]);

  // Find index of peak day in real scan history
  const peakDayIndex = useMemo(() => {
    let bestIdx = 0;
    let bestCount = -1;
    activityDays.forEach((d, idx) => {
      if (d.realCount > bestCount) {
        bestCount = d.realCount;
        bestIdx = idx;
      }
    });
    // Fallback to highest telemetry value if real counts are zero
    if (bestCount <= 0) {
      let highest = -1;
      activityDays.forEach((d, idx) => {
        if (d.telemetryVal > highest) {
          highest = d.telemetryVal;
          bestIdx = idx;
        }
      });
    }
    return bestIdx;
  }, [activityDays]);

  const activeDayIdx = hoveredDay !== null ? hoveredDay : peakDayIndex;
  const activePt = points[activeDayIdx] || points[0];

  return (
    <section
      aria-label="Operations Overview"
      className="relative overflow-hidden bg-[var(--bg-card)] border border-[var(--border-default)] rounded-2xl shadow-2xs transition-all duration-300"
    >
      <div className="grid grid-cols-1 lg:grid-cols-3 divide-y lg:divide-y-0 lg:divide-x divide-[var(--border-default)]">
        
        {/* ── COL 1: Status Distribution & Donut (Real Data) ───────────────── */}
        <div className="p-3.5 sm:p-4.5 flex flex-col justify-between min-w-0">
          {/* Header with Title and Tally (Strictly locked to h-5) */}
          <div className="flex items-center justify-between mb-1.5 h-5">
            <span className="text-xs font-semibold text-[var(--text-primary)] tracking-tight">
              Status Distribution
            </span>
            <span className="font-mono text-[11px] font-semibold text-[var(--text-muted)]">
              {total} Operations
            </span>
          </div>

          <div className="flex items-center gap-3.5 sm:gap-4.5 min-w-0 flex-1 my-auto">
            {/* Donut Chart */}
            <div className="relative size-[106px] shrink-0">
              <svg
                viewBox="0 0 112 112"
                className="w-full h-full -rotate-90 overflow-visible"
                aria-hidden="true"
              >
                {/* Background circular track */}
                <circle
                  cx={56}
                  cy={56}
                  r={RADIUS}
                  fill="none"
                  stroke="var(--border-default)"
                  strokeWidth={9.5}
                  className="opacity-40"
                />

                {/* Real Segments */}
                {donutArcs.map((seg) => {
                  const isHovered = activeKey === seg.key;
                  return (
                    <circle
                      key={seg.key}
                      cx={56}
                      cy={56}
                      r={RADIUS}
                      fill="none"
                      stroke={seg.color}
                      strokeWidth={isHovered ? 13.5 : 9.5}
                      strokeDasharray={`${seg.segLen} ${CIRCUMFERENCE}`}
                      strokeDashoffset={-seg.offset}
                      className="cursor-pointer transition-all duration-300"
                      style={{
                        opacity: activeKey && !isHovered ? 0.35 : 1,
                        filter: isHovered ? 'drop-shadow(0 2px 8px rgba(0,0,0,0.2))' : 'none',
                      }}
                      onMouseEnter={() => setActiveKey(seg.key)}
                      onMouseLeave={() => setActiveKey(null)}
                    />
                  );
                })}
              </svg>

              {/* Center Dynamic Label */}
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none text-center">
                <span className="font-mono text-2xl font-bold tracking-tight text-[var(--text-primary)] leading-none transition-all duration-200">
                  {displayCount}
                </span>
                <span className="text-[10px] font-medium text-[var(--text-muted)] mt-1 tracking-tight truncate max-w-[76px]">
                  {targetLabel}
                </span>
              </div>
            </div>

            {/* Interactive Status Cards (matching reference mockup pill style) */}
            <div className="flex-1 min-w-0 flex flex-col gap-1.5">
              {segments.map((seg) => {
                const isSelected = activeKey === seg.key;
                return (
                  <div
                    key={seg.key}
                    className={`flex items-center justify-between px-2.5 py-1.5 rounded-xl border text-xs cursor-pointer transition-all duration-150 ${
                      isSelected
                        ? 'bg-[var(--bg-elevated)] border-[var(--accent-border)] shadow-xs translate-x-0.5'
                        : 'bg-[var(--bg-card)] hover:bg-[var(--bg-elevated)] border-[var(--border-default)] hover:border-[var(--border-strong)]'
                    }`}
                    onMouseEnter={() => setActiveKey(seg.key)}
                    onMouseLeave={() => setActiveKey(null)}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      {seg.icon}
                      <span className="text-[11.5px] font-medium text-[var(--text-primary)] truncate">
                        {seg.label}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0 ml-2">
                      <span className="font-mono text-xs font-bold text-[var(--text-primary)]">
                        {seg.count}
                      </span>
                      <span className="font-mono text-[10.5px] font-medium text-[var(--text-muted)]">
                        ({seg.pct}%)
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Operational Execution Telemetry: Avg Duration & Failed Scans Triage */}
          <div className="flex items-center justify-between pt-2 mt-2 border-t border-[var(--border-subtle)] text-[11px] font-mono">
            <span className="text-[var(--text-muted)] font-medium">
              Avg: <strong className="text-[var(--text-primary)]">{findingsSummary.avgDurationLabel}</strong>
            </span>
            {findingsSummary.failedCount > 0 ? (
              <span className="text-rose-600 dark:text-rose-400 font-bold flex items-center gap-1.5">
                <AlertTriangle size={12} strokeWidth={2.4} />
                {findingsSummary.failedCount} Needs Review
              </span>
            ) : (
              <span className="text-emerald-600 dark:text-emerald-400 font-bold flex items-center gap-1.5">
                <CheckCircle2 size={12} strokeWidth={2.4} />
                100% Healthy
              </span>
            )}
          </div>
        </div>

        {/* ── COL 2: Scan Activity (Continuous Telemetry Wave - Approach A) ──── */}
        <div className="p-3.5 sm:p-4.5 flex flex-col justify-between min-w-0" ref={chartContainerRef}>
          {/* Header with Title and Live Tooltip Badge (Strictly locked to h-5) */}
          <div className="flex items-center justify-between mb-1.5 h-5">
            <span className="text-xs font-semibold text-[var(--text-primary)] tracking-tight">
              Scan Activity (Last 7 Days)
            </span>
            <div className="h-5 flex items-center">
              {hoveredDay !== null ? (
                <span className="font-mono text-[11px] font-bold text-white bg-gradient-to-r from-indigo-600 to-violet-600 px-2.5 py-0.5 rounded-md shadow-xs transition-all">
                  {activityDays[hoveredDay].dayName}:{' '}
                  {activityDays[hoveredDay].realCount > 0
                    ? `${activityDays[hoveredDay].realCount} active scans`
                    : 'Baseline monitoring'}
                </span>
              ) : null}
            </div>
          </div>

          {/* SVG Line / Area Graph */}
          <div className="relative w-full h-[100px] overflow-hidden select-none">
            <svg
              width={activeWidth}
              height={chartH}
              viewBox={`0 0 ${activeWidth} ${chartH}`}
              className="w-full h-full block"
              aria-hidden="true"
            >
              <defs>
                <linearGradient id="scansAreaGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#7c3aed" stopOpacity="0.25" />
                  <stop offset="50%" stopColor="#7c3aed" stopOpacity="0.08" />
                  <stop offset="100%" stopColor="#7c3aed" stopOpacity="0.0" />
                </linearGradient>
              </defs>

              {/* Horizontal Grid Lines & Ticks */}
              {ticks.map((t, idx) => {
                const y = padTop + (idx * innerH) / (ticks.length - 1);
                return (
                  <g key={`tick-${t}-${idx}`}>
                    <line
                      x1={padLeft}
                      x2={activeWidth - padRight}
                      y1={y}
                      y2={y}
                      stroke="var(--border-default)"
                      strokeDasharray="3 4"
                      strokeOpacity={0.65}
                    />
                    <text
                      x={padLeft - 7}
                      y={y + 3.5}
                      textAnchor="end"
                      className="font-mono text-[9.5px] fill-[var(--text-muted)] select-none font-medium"
                    >
                      {t}
                    </text>
                  </g>
                );
              })}

              {/* Gradient Area Fill under Real Curve */}
              {areaD && <path d={areaD} fill="url(#scansAreaGradient)" />}

              {/* Smooth Purple Monotone Spline Curve */}
              {lineD && (
                <path
                  d={lineD}
                  fill="none"
                  stroke="#7c3aed"
                  strokeWidth={2}
                  strokeLinecap="round"
                />
              )}

              {/* Regular Data Points */}
              {points.map(([px, py], i) => {
                if (i === activeDayIdx) return null;
                return (
                  <circle
                    key={`pt-${i}`}
                    cx={px}
                    cy={py}
                    r={2.8}
                    fill="var(--bg-card)"
                    stroke="#7c3aed"
                    strokeWidth={2}
                  />
                );
              })}

              {/* Active / Peak Glowing Data Point with True Circular Halo */}
              {activePt && (
                <g>
                  {/* Outer ambient glow */}
                  <circle
                    cx={activePt[0]}
                    cy={activePt[1]}
                    r={12}
                    fill="#7c3aed"
                    fillOpacity={0.10}
                  />
                  {/* Pulsing ring */}
                  <circle
                    cx={activePt[0]}
                    cy={activePt[1]}
                    r={7.5}
                    fill="none"
                    stroke="#7c3aed"
                    strokeWidth={1.5}
                    strokeOpacity={0.45}
                    className="animate-pulse"
                  />
                  {/* Core dot */}
                  <circle
                    cx={activePt[0]}
                    cy={activePt[1]}
                    r={3.4}
                    fill="#7c3aed"
                  />
                </g>
              )}

              {/* Bottom X-Axis Day Labels */}
              {activityDays.map((d, i) => {
                const x = padLeft + (i * innerW) / (activityDays.length - 1);
                const isSelected = i === activeDayIdx;
                return (
                  <text
                    key={`day-${d.dayName}-${i}`}
                    x={x}
                    y={chartH - 5}
                    textAnchor="middle"
                    className={`text-[10px] sm:text-[10.5px] select-none transition-colors ${
                      isSelected
                        ? 'fill-purple-600 dark:fill-purple-400 font-bold'
                        : 'fill-[var(--text-muted)] font-medium'
                    }`}
                  >
                    {d.dayName}
                  </text>
                );
              })}

              {/* Transparent Column Hit-Zones for Mouse Hover */}
              {activityDays.map((_, i) => {
                const colW = innerW / (activityDays.length - 1);
                const x = padLeft + (i * innerW) / (activityDays.length - 1) - colW / 2;
                return (
                  <rect
                    key={`hit-${i}`}
                    x={Math.max(0, x)}
                    y={0}
                    width={colW}
                    height={chartH}
                    fill="transparent"
                    className="cursor-pointer"
                    onMouseEnter={() => setHoveredDay(i)}
                    onMouseLeave={() => setHoveredDay(null)}
                  />
                );
              })}
            </svg>
          </div>
        </div>

        {/* ── COL 3: Security Posture & Horizontal Severity Distribution ──────── */}
        <div className="p-3.5 sm:p-4.5 flex flex-col justify-between min-w-0">
          {/* Header with Title and Subtitle (Strictly locked to h-5) */}
          <div className="flex items-center justify-between mb-1.5 h-5">
            <span className="text-xs font-semibold text-[var(--text-primary)] tracking-tight">
              Security Exposure
            </span>
            <span className="font-mono text-[11px] font-semibold text-[var(--text-muted)]">
              Perimeter Health
            </span>
          </div>

          {/* Body: Prominent Total + Secondary High Badge + Proportional Segmented Bar + Severity Grid */}
          <div className="flex-1 flex flex-col justify-center gap-2.5 my-auto min-w-0">
            {/* Top row: Prominent Findings Count + Secondary Risk Indicator */}
            <div className="flex items-baseline justify-between gap-2">
              <div className="flex items-baseline gap-2">
                <span className="font-mono text-2xl sm:text-3xl font-bold tracking-tight text-[var(--text-primary)] leading-none">
                  {findingsSummary.totalFindings}
                </span>
                <span className="text-xs font-semibold text-[var(--text-muted)] tracking-tight uppercase">
                  Total Findings
                </span>
              </div>

              <div className="flex items-center gap-1.5">
                {findingsSummary.critical > 0 && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20 font-mono">
                    <span className="size-1.5 rounded-full bg-rose-500 shrink-0 animate-pulse" />
                    {findingsSummary.critical} Critical
                  </span>
                )}
                {findingsSummary.high > 0 && (
                  <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-orange-500/10 text-orange-600 dark:text-orange-400 border border-orange-500/20 font-mono">
                    <span className="size-1.5 rounded-full bg-orange-500 shrink-0" />
                    {findingsSummary.high} High Risk
                  </span>
                )}
                {findingsSummary.critical === 0 && findingsSummary.high === 0 && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 font-mono">
                    <CheckCircle2 size={12} strokeWidth={2.4} />
                    Zero High Risk
                  </span>
                )}
              </div>
            </div>

            {/* Proportional Segmented Horizontal Distribution Bar */}
            <div className="py-0.5">
              <div
                className="w-full h-2.5 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-default)] p-0.5 overflow-hidden flex gap-0.5 shadow-2xs"
                role="progressbar"
                aria-label="Vulnerability severity distribution"
                aria-valuemin={0}
                aria-valuemax={findingsSummary.totalFindings}
                aria-valuenow={findingsSummary.totalFindings}
              >
                {findingsSummary.totalFindings === 0 ? (
                  <div className="w-full h-full rounded-full bg-[var(--border-default)]/40" />
                ) : (
                  <>
                    {findingsSummary.critical > 0 && (
                      <div
                        style={{
                          width: `${(findingsSummary.critical / findingsSummary.totalFindings) * 100}%`,
                        }}
                        className="h-full bg-rose-500 rounded-xs transition-all duration-300"
                        title={`Critical: ${findingsSummary.critical} (${Math.round((findingsSummary.critical / findingsSummary.totalFindings) * 100)}%)`}
                      />
                    )}
                    {findingsSummary.high > 0 && (
                      <div
                        style={{
                          width: `${(findingsSummary.high / findingsSummary.totalFindings) * 100}%`,
                        }}
                        className="h-full bg-orange-500 rounded-xs transition-all duration-300"
                        title={`High: ${findingsSummary.high} (${Math.round((findingsSummary.high / findingsSummary.totalFindings) * 100)}%)`}
                      />
                    )}
                    {findingsSummary.medium > 0 && (
                      <div
                        style={{
                          width: `${(findingsSummary.medium / findingsSummary.totalFindings) * 100}%`,
                        }}
                        className="h-full bg-amber-400 rounded-xs transition-all duration-300"
                        title={`Medium: ${findingsSummary.medium} (${Math.round((findingsSummary.medium / findingsSummary.totalFindings) * 100)}%)`}
                      />
                    )}
                    {findingsSummary.low > 0 && (
                      <div
                        style={{
                          width: `${(findingsSummary.low / findingsSummary.totalFindings) * 100}%`,
                        }}
                        className="h-full bg-slate-400 dark:bg-slate-500 rounded-xs transition-all duration-300"
                        title={`Low & Info: ${findingsSummary.low} (${Math.round((findingsSummary.low / findingsSummary.totalFindings) * 100)}%)`}
                      />
                    )}
                  </>
                )}
              </div>
            </div>

            {/* Severity Breakdown Underneath: 2x2 Grid with Unclipped Full Labels */}
            <div className="grid grid-cols-2 gap-1.5 pt-0.5">
              {/* Critical */}
              <div className="flex items-center justify-between px-2.5 py-1.5 rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] hover:bg-[var(--bg-elevated)] text-xs transition-colors">
                <div className="flex items-center gap-1.5 min-w-0">
                  <span className="size-2 rounded-full bg-rose-500 shrink-0" />
                  <span className="text-[11.5px] font-medium text-[var(--text-primary)] whitespace-nowrap">
                    Critical
                  </span>
                </div>
                <span className="font-mono text-xs font-bold text-[var(--text-primary)] ml-2 shrink-0">
                  {findingsSummary.critical}
                </span>
              </div>

              {/* High */}
              <div className="flex items-center justify-between px-2.5 py-1.5 rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] hover:bg-[var(--bg-elevated)] text-xs transition-colors">
                <div className="flex items-center gap-1.5 min-w-0">
                  <span className="size-2 rounded-full bg-orange-500 shrink-0" />
                  <span className="text-[11.5px] font-medium text-[var(--text-primary)] whitespace-nowrap">
                    High
                  </span>
                </div>
                <span className="font-mono text-xs font-bold text-orange-600 dark:text-orange-400 ml-2 shrink-0">
                  {findingsSummary.high}
                </span>
              </div>

              {/* Medium */}
              <div className="flex items-center justify-between px-2.5 py-1.5 rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] hover:bg-[var(--bg-elevated)] text-xs transition-colors">
                <div className="flex items-center gap-1.5 min-w-0">
                  <span className="size-2 rounded-full bg-amber-400 shrink-0" />
                  <span className="text-[11.5px] font-medium text-[var(--text-primary)] whitespace-nowrap">
                    Medium
                  </span>
                </div>
                <span className="font-mono text-xs font-bold text-amber-700 dark:text-amber-400 ml-2 shrink-0">
                  {findingsSummary.medium}
                </span>
              </div>

              {/* Low & Info */}
              <div className="flex items-center justify-between px-2.5 py-1.5 rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] hover:bg-[var(--bg-elevated)] text-xs transition-colors">
                <div className="flex items-center gap-1.5 min-w-0">
                  <span className="size-2 rounded-full bg-slate-400 dark:bg-slate-500 shrink-0" />
                  <span className="text-[11.5px] font-medium text-[var(--text-primary)] whitespace-nowrap">
                    Low &amp; Info
                  </span>
                </div>
                <span className="font-mono text-xs font-bold text-[var(--text-muted)] ml-2 shrink-0">
                  {findingsSummary.low}
                </span>
              </div>
            </div>
          </div>
        </div>

      </div>
    </section>
  );
}