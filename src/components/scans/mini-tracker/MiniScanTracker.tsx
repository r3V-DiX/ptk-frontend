'use client';

import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useMiniScanTracker, type MiniTrackerScan, type MiniTrackerBulk } from './use-mini-scan-tracker';
import { isAgentRunItem, isBulkItem, runningLabel, type MiniTrackerItem, type TargetRowState } from './tracker-helpers';
import { AgentRadar, AgentRunRow } from './AgentRunRow';
import { useCopilotDocking } from './use-copilot-docking';
import './mini-scan-tracker.css';

type CornerPos = 'br' | 'bl' | 'tr' | 'tl';

const STORAGE_KEY_POS = 'ptk-scan-tracker-pos';
const BP_MOBILE = 768;
const CIRCLE_RADIUS = 27;
const CIRCUMFERENCE = 169.65; // 2 * Math.PI * 27

const CORNER_NAMES: Record<CornerPos, string> = {
  br: 'Bottom Right',
  bl: 'Bottom Left',
  tr: 'Top Right',
  tl: 'Top Left',
};

// Radar Icon matching Concept A prototype
function RadarIcon({ isRunning = false }: { isRunning?: boolean }) {
  return (
    <span className="mst-radar-ic" aria-hidden="true">
      <svg viewBox="0 0 24 24">
        <circle cx="12" cy="12" r="9.2" fill="none" stroke="currentColor" strokeOpacity=".35" strokeWidth="1.4" />
        <circle cx="12" cy="12" r="5.8" fill="none" stroke="currentColor" strokeOpacity=".45" strokeWidth="1.4" />
        <g className="mst-sweep" style={!isRunning ? { animation: 'none' } : undefined}>
          <path d="M12 12 L12 2.8 A9.2 9.2 0 0 1 19.3 7.4 Z" fill="currentColor" fillOpacity=".22" />
        </g>
        <circle
          className="mst-dot"
          cx="12"
          cy="12"
          r="2.1"
          fill="currentColor"
          style={!isRunning ? { animation: 'none' } : undefined}
        />
      </svg>
    </span>
  );
}

// SVG Icons from Concept A
function SpinnerIcon() {
  return (
    <svg className="mst-spin" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 12a9 9 0 1 1-2.6-6.4" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <path d="m5 13 4 4L19 7" />
    </svg>
  );
}

function CloseIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M6 6l12 12M18 6 6 18" />
    </svg>
  );
}

function BanIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="9" />
      <path d="m7 7 10 10" />
    </svg>
  );
}

function MinimizeIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M5 12h14" />
    </svg>
  );
}

function ChevronRightIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="m9 6 6 6-6 6" />
    </svg>
  );
}

function DocumentIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M7 3h7l4 4v14H7z" />
      <path d="M14 3v4h4M9 13h6M9 17h6" />
    </svg>
  );
}

function ExternalLinkIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M14 4h6v6M20 4 10 14M19 13v6a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1h6" />
    </svg>
  );
}

function AlertIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 9v4M12 17h.01" />
      <path d="M10.3 3.9 1.9 18.3A1.8 1.8 0 0 0 3.5 21h17a1.8 1.8 0 0 0 1.6-2.7L13.7 3.9a1.8 1.8 0 0 0-3.4 0Z" />
    </svg>
  );
}

function readStoredPos(): CornerPos {
  if (typeof window === 'undefined') return 'br';
  try {
    const saved = localStorage.getItem(STORAGE_KEY_POS);
    if (saved === 'br' || saved === 'bl' || saved === 'tr' || saved === 'tl') {
      return saved as CornerPos;
    }
  } catch {
    // localStorage unavailable or restricted
  }
  return 'br';
}

function checkIsMobile(): boolean {
  if (typeof window === 'undefined') return false;
  return window.innerWidth < BP_MOBILE;
}

const TARGET_STATE_LABEL: Record<TargetRowState, string> = {
  queued: 'Queued',
  running: 'Running',
  done: 'Done',
  failed: 'Failed',
  cancelled: 'Cancelled',
};

export function MiniScanTracker() {
  const router = useRouter();
  const [expanded, setExpanded] = useState(false);
  const [expandedBulkIds, setExpandedBulkIds] = useState<string[]>([]);
  const { items, bulkTargets, runningCount, isScansPage } = useMiniScanTracker({
    panelOpen: expanded,
    expandedBulkIds,
  });
  const { copilotOpen, bounds: copilotBounds } = useCopilotDocking();

  const [pos, setPos] = useState<CornerPos>(readStoredPos);
  const [isMobile, setIsMobile] = useState(checkIsMobile);
  const [snapToast, setSnapToast] = useState<string | null>(null);
  const [justCompleted, setJustCompleted] = useState(false);
  const [isClosing, setIsClosing] = useState(false);

  // Position coords during dragging
  const [dragCoord, setDragCoord] = useState<{ left: number; top: number } | null>(null);

  const trackerRef = useRef<HTMLDivElement | null>(null);
  const pillRef = useRef<HTMLButtonElement | null>(null);
  const snapTimerRef = useRef<NodeJS.Timeout | null>(null);
  const prevRunningRef = useRef(runningCount);
  const autoCloseTimerRef = useRef<NodeJS.Timeout | null>(null);
  const justCompletedTimerRef = useRef<NodeJS.Timeout | null>(null);
  const closingTimerRef = useRef<NodeJS.Timeout | null>(null);
  const expandedRef = useRef(expanded);

  useEffect(() => {
    expandedRef.current = expanded;
  }, [expanded]);

  const activeScans = items.filter((s) => s.state === 'running');
  const hasRunning = activeScans.length > 0;
  const agentRunning = activeScans.filter(isAgentRunItem).length;
  // Only assessments are running: the pill takes the AI Pentest look. With any scan running it stays the scan pill.
  const agentOnly = hasRunning && agentRunning === activeScans.length;
  const runningText = runningLabel(runningCount - agentRunning, agentRunning);

  // Calculate overall percentage of running scans
  const activePct = useMemo(() => {
    if (hasRunning) {
      const totalPct = activeScans.reduce((sum, s) => sum + s.pct, 0);
      return Math.min(99, Math.max(1, Math.round(totalPct / activeScans.length)));
    }
    return 0;
  }, [hasRunning, activeScans]);

  const displayPct = justCompleted ? 100 : activePct;
  const strokeDashoffset = +(CIRCUMFERENCE * (1 - displayPct / 100)).toFixed(2);
  const showOuterRing = hasRunning || justCompleted;

  // Auto-close when scans complete & trigger completion outer circle animation
  useEffect(() => {
    let startTimer: NodeJS.Timeout | null = null;
    let resetTimer: NodeJS.Timeout | null = null;

    if (prevRunningRef.current > 0 && runningCount === 0) {
      // Scan(s) have just completed!
      startTimer = setTimeout(() => {
        setJustCompleted(true);
      }, 0);

      // Automatically collapse the radar panel after completion
      if (expandedRef.current) {
        if (autoCloseTimerRef.current) clearTimeout(autoCloseTimerRef.current);
        autoCloseTimerRef.current = setTimeout(() => {
          setExpanded(false);
        }, 800);
      }

      // Display the outer completion circle animation for 2.2s, then fade out and totally close
      if (justCompletedTimerRef.current) clearTimeout(justCompletedTimerRef.current);
      justCompletedTimerRef.current = setTimeout(() => {
        setIsClosing(true);
        if (closingTimerRef.current) clearTimeout(closingTimerRef.current);
        closingTimerRef.current = setTimeout(() => {
          setJustCompleted(false);
          setIsClosing(false);
          setExpanded(false);
        }, 300);
      }, 2200);
    } else if (runningCount > 0) {
      // Scans are running: clear any completion/dismissal timers
      if (autoCloseTimerRef.current) clearTimeout(autoCloseTimerRef.current);
      if (justCompletedTimerRef.current) clearTimeout(justCompletedTimerRef.current);
      if (closingTimerRef.current) clearTimeout(closingTimerRef.current);
      resetTimer = setTimeout(() => {
        setJustCompleted(false);
        setIsClosing(false);
      }, 0);
    }

    prevRunningRef.current = runningCount;

    return () => {
      if (startTimer) clearTimeout(startTimer);
      if (resetTimer) clearTimeout(resetTimer);
    };
  }, [runningCount]);

  // Clean up timers on unmount
  useEffect(() => {
    return () => {
      if (autoCloseTimerRef.current) clearTimeout(autoCloseTimerRef.current);
      if (justCompletedTimerRef.current) clearTimeout(justCompletedTimerRef.current);
      if (closingTimerRef.current) clearTimeout(closingTimerRef.current);
      if (snapTimerRef.current) clearTimeout(snapTimerRef.current);
    };
  }, []);

  // Track viewport width for responsive mobile bottom sheet
  useEffect(() => {
    const handleResize = () => {
      setIsMobile(checkIsMobile());
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Collapse on Escape key when expanded
  useEffect(() => {
    if (!expanded) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setExpanded(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [expanded]);

  // Click outside to collapse expanded panel
  useEffect(() => {
    if (!expanded) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (trackerRef.current && !trackerRef.current.contains(e.target as Node)) {
        setExpanded(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [expanded]);

  // Dragging & corner snapping logic
  const handlePointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    // Only drag on primary pointer and while collapsed
    if (e.button !== 0 || expanded) return;
    const pill = pillRef.current;
    if (!pill) return;

    try {
      pill.setPointerCapture(e.pointerId);
    } catch {
      // ignore pointer capture errors
    }

    const startX = e.clientX;
    const startY = e.clientY;
    const rect = pill.getBoundingClientRect();
    const origLeft = rect.left;
    const origTop = rect.top;

    let hasMoved = false;

    const onPointerMove = (moveEvt: PointerEvent) => {
      const dx = moveEvt.clientX - startX;
      const dy = moveEvt.clientY - startY;

      if (!hasMoved && Math.abs(dx) + Math.abs(dy) > 5) {
        hasMoved = true;
      }

      if (hasMoved) {
        const w = pill.offsetWidth;
        const h = pill.offsetHeight;
        const maxL = window.innerWidth - w - 8;
        const maxT = window.innerHeight - h - 8;

        const nl = Math.max(8, Math.min(origLeft + dx, maxL));
        const nt = Math.max(8, Math.min(origTop + dy, maxT));

        setDragCoord({ left: nl, top: nt });
      }
    };

    const onPointerUp = () => {
      pill.removeEventListener('pointermove', onPointerMove);
      pill.removeEventListener('pointerup', onPointerUp);
      pill.removeEventListener('pointercancel', onPointerUp);

      if (hasMoved) {
        const w = pill.offsetWidth;
        const h = pill.offsetHeight;
        const rectAfter = pill.getBoundingClientRect();
        const cx = rectAfter.left + w / 2;
        const cy = rectAfter.top + h / 2;

        const halfX = cx < window.innerWidth / 2 ? 'l' : 'r';
        const halfY = cy < window.innerHeight / 2 ? 't' : 'b';
        const map: Record<string, CornerPos> = {
          rb: 'br',
          lb: 'bl',
          rt: 'tr',
          lt: 'tl',
        };

        const targetCorner = map[halfX + halfY] || 'br';
        setPos(targetCorner);
        setDragCoord(null);

        try {
          localStorage.setItem(STORAGE_KEY_POS, targetCorner);
        } catch {
          // ignore localStorage issues
        }

        // Show snap feedback toast
        setSnapToast(`Position saved: ${CORNER_NAMES[targetCorner]}`);
        if (snapTimerRef.current) clearTimeout(snapTimerRef.current);
        snapTimerRef.current = setTimeout(() => {
          setSnapToast(null);
        }, 1700);
      } else {
        // Toggle expanded on click (when movement was under threshold)
        setDragCoord(null);
        setExpanded(true);
      }
    };

    pill.addEventListener('pointermove', onPointerMove);
    pill.addEventListener('pointerup', onPointerUp);
    pill.addEventListener('pointercancel', onPointerUp);
  };

  // Row navigation handlers
  const handleRunningRowClick = useCallback(
    (scanId: string) => {
      router.push(`/dashboard/scans/${encodeURIComponent(scanId)}`);
    },
    [router]
  );

  const handleViewReport = useCallback(
    (e: React.MouseEvent, scanId: string) => {
      e.stopPropagation();
      router.push(`/dashboard/reports/${encodeURIComponent(scanId)}`);
    },
    [router]
  );

  const handleViewDetails = useCallback(
    (e: React.MouseEvent, scanId: string) => {
      e.stopPropagation();
      router.push(`/dashboard/scans/${encodeURIComponent(scanId)}`);
    },
    [router]
  );

  const handleAgentRunOpen = useCallback(
    (runId: string) => {
      setExpanded(false);
      router.push(`/dashboard/ai-pentest/${encodeURIComponent(runId)}`);
    },
    [router]
  );

  const handleBulkRowClick = useCallback(
    (bulkId: string) => {
      router.push(`/dashboard/scans/bulk/${encodeURIComponent(bulkId)}`);
    },
    [router]
  );

  const handleBulkResults = useCallback(
    (e: React.MouseEvent, bulkId: string) => {
      e.stopPropagation();
      router.push(`/dashboard/scans/bulk/${encodeURIComponent(bulkId)}/report`);
    },
    [router]
  );

  // Bring a freshly expanded targets list into view inside the scrollable panel
  const prevExpandedBulkIdsRef = useRef<string[]>([]);
  useEffect(() => {
    const added = expandedBulkIds.find((id) => !prevExpandedBulkIdsRef.current.includes(id));
    prevExpandedBulkIdsRef.current = expandedBulkIds;
    if (added) document.getElementById(`mst-targets-${added}`)?.scrollIntoView({ block: 'nearest' });
  }, [expandedBulkIds]);

  const toggleBulkTargets = useCallback((bulkId: string) => {
    setExpandedBulkIds((prev) =>
      prev.includes(bulkId) ? prev.filter((id) => id !== bulkId) : [...prev, bulkId]
    );
  }, []);

  const handleClosePanel = useCallback(() => {
    setExpanded(false);
    if (!hasRunning) {
      setJustCompleted(false);
      setIsClosing(false);
    }
  }, [hasRunning]);

  // Only visible when there are active running scans, or during the completion animation
  const isVisible = !isScansPage && (hasRunning || justCompleted);

  // Totally close when on /dashboard/scans, or when no scans are running and completion animation is done
  if (!isVisible) {
    return null;
  }

  // Bulk scan row: one item per bulk scan, with its targets listed on demand
  const renderBulkRow = (bulk: MiniTrackerBulk) => {
    const isRunning = bulk.state === 'running';
    const view = bulkTargets[bulk.id];
    const isOpen = expandedBulkIds.includes(bulk.id);
    const targetsId = `mst-targets-${bulk.id}`;
    const targetLabel = `${bulk.targetCount} target${bulk.targetCount === 1 ? '' : 's'}`;

    let icon = <CheckIcon />;
    if (isRunning) icon = <SpinnerIcon />;
    else if (bulk.state === 'partial') icon = <AlertIcon />;
    else if (bulk.state === 'failed') icon = <CloseIcon />;
    else if (bulk.state === 'cancelled') icon = <BanIcon />;

    const currentHost = view?.current[0];
    const currentExtra = view ? view.currentTotal - 1 : 0;

    return (
      <div key={bulk.id} className={`mst-srow mst-bulk mst-state-${bulk.state}`}>
        <div
          className={`mst-bulk-main ${isRunning ? 'is-clickable' : ''}`}
          onClick={isRunning ? () => handleBulkRowClick(bulk.id) : undefined}
          role={isRunning ? 'button' : undefined}
          tabIndex={isRunning ? 0 : undefined}
          onKeyDown={
            isRunning
              ? (e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleBulkRowClick(bulk.id);
                  }
                }
              : undefined
          }
          aria-label={isRunning ? `View bulk scan details, ${targetLabel}, ${bulk.pct}% complete` : undefined}
        >
          <div className="mst-srow-top">
            <span className="mst-srow-ic" aria-hidden="true">
              {icon}
            </span>
            <span className="mst-srow-name mst-bulk-name">Bulk scan</span>
            <span className="mst-srow-type mst-bulk-type">
              {targetLabel} · {bulk.tools}
            </span>
            {isRunning && <span className="mst-srow-pct">{bulk.pct}%</span>}
          </div>

          <div className="mst-pbar" aria-hidden="true">
            <i style={{ width: `${bulk.pct}%` }} />
          </div>

          {isRunning && (
            <>
              <div className="mst-srow-foot">
                <span className="mst-activity">{bulk.activity}</span>
                <span className="mst-time">{bulk.elapsed}</span>
                <span className="mst-chev" aria-hidden="true">
                  <ChevronRightIcon />
                </span>
              </div>
              {currentHost && (
                <div className="mst-srow-foot mst-bulk-now">
                  <span className="mst-activity">
                    Scanning {currentHost}
                    {currentExtra > 0 ? ` +${currentExtra} more` : ''}
                  </span>
                </div>
              )}
            </>
          )}
        </div>

        {!isRunning && (
          <div className={bulk.state === 'done' ? 'mst-srow-foot' : 'mst-srow-msg'}>
            {bulk.state === 'partial' && <AlertIcon />}
            {bulk.state === 'failed' && <AlertIcon />}
            {bulk.state === 'cancelled' && <BanIcon />}
            <span className={bulk.state === 'done' ? 'mst-activity' : undefined}>{bulk.activity}</span>
          </div>
        )}

        <div className="mst-bulk-actions">
          {(bulk.state === 'done' || bulk.state === 'partial') && (
            <button
              type="button"
              className={`mst-srow-cta ${bulk.state === 'done' ? 'mst-ok' : 'mst-warn'}`}
              onClick={(e) => handleBulkResults(e, bulk.id)}
              aria-label={`View results for bulk scan of ${targetLabel}`}
            >
              <DocumentIcon />
              <span>View results</span>
            </button>
          )}
          {(bulk.state === 'failed' || bulk.state === 'cancelled') && (
            <button
              type="button"
              className="mst-srow-cta"
              onClick={() => handleBulkRowClick(bulk.id)}
              aria-label={`View details for ${bulk.state} bulk scan of ${targetLabel}`}
            >
              <ExternalLinkIcon />
              <span>View details</span>
            </button>
          )}
          <button
            type="button"
            className={`mst-srow-cta mst-bulk-toggle ${isOpen ? 'is-open' : ''}`}
            onClick={() => toggleBulkTargets(bulk.id)}
            aria-expanded={isOpen}
            aria-controls={targetsId}
            aria-label={`${isOpen ? 'Hide' : 'Show'} targets of bulk scan`}
          >
            <span>Targets</span>
            <span className="mst-bulk-caret" aria-hidden="true">
              <ChevronRightIcon />
            </span>
          </button>
        </div>

        {isOpen && (
          <div id={targetsId} className="mst-tgts-wrap">
            {!view ? (
              <div className="mst-tgts-note" role="status">Loading targets…</div>
            ) : view.rows.length === 0 ? (
              <div className="mst-tgts-note">No targets yet</div>
            ) : (
              <ul className="mst-tgts" aria-label="Bulk scan targets">
                {view.rows.map((t) => (
                  <li key={t.id} className={`mst-tgt mst-tgt-${t.state}`}>
                    <span className="mst-tgt-dot" aria-hidden="true" />
                    <span className="mst-tgt-host" title={t.host}>{t.host}</span>
                    <span className="mst-tgt-state">{TARGET_STATE_LABEL[t.state]}</span>
                    <span className="mst-tgt-bar" aria-hidden="true">
                      <i />
                    </span>
                  </li>
                ))}
              </ul>
            )}
            {view && bulk.targetCount > view.rows.length && (
              <Link
                href={`/dashboard/scans/bulk/${encodeURIComponent(bulk.id)}`}
                className="mst-tgts-more"
                onClick={() => setExpanded(false)}
              >
                +{bulk.targetCount - view.rows.length} more targets · View all
              </Link>
            )}
          </div>
        )}
      </div>
    );
  };

  // Row Renderer per Concept A
  const renderRow = (item: MiniTrackerItem) => {
    if (isBulkItem(item)) return renderBulkRow(item);
    if (isAgentRunItem(item)) return <AgentRunRow key={item.id} run={item} onOpen={handleAgentRunOpen} />;
    const scan: MiniTrackerScan = item;
    let icon = <CheckIcon />;
    if (scan.state === 'running') icon = <SpinnerIcon />;
    else if (scan.state === 'failed') icon = <CloseIcon />;
    else if (scan.state === 'cancelled') icon = <BanIcon />;

    const isRunning = scan.state === 'running';

    return (
      <div
        key={scan.id}
        className={`mst-srow mst-state-${scan.state} ${isRunning ? 'is-clickable' : ''}`}
        onClick={isRunning ? () => handleRunningRowClick(scan.id) : undefined}
        role={isRunning ? 'button' : undefined}
        tabIndex={isRunning ? 0 : undefined}
        onKeyDown={
          isRunning
            ? (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  handleRunningRowClick(scan.id);
                }
              }
            : undefined
        }
        aria-label={isRunning ? `View scan details for ${scan.host}` : undefined}
      >
        <div className="mst-srow-top">
          <span className="mst-srow-ic" aria-hidden="true">
            {icon}
          </span>
          <span className="mst-srow-name">{scan.host}</span>
          <span className="mst-srow-type">{scan.type}</span>
          {isRunning && <span className="mst-srow-pct">{scan.pct}%</span>}
        </div>

        <div className="mst-pbar" aria-hidden="true">
          <i style={{ width: `${scan.pct}%` }} />
        </div>

        {scan.state === 'running' && (
          <div className="mst-srow-foot">
            <span className="mst-activity">{scan.activity}</span>
            <span className="mst-time">{scan.elapsed}</span>
            <span className="mst-chev" aria-hidden="true">
              <ChevronRightIcon />
            </span>
          </div>
        )}

        {scan.state === 'done' && (
          <>
            <div className="mst-srow-foot">
              <span className="mst-activity">{scan.activity}</span>
            </div>
            <button
              type="button"
              className="mst-srow-cta mst-ok"
              onClick={(e) => handleViewReport(e, scan.id)}
              aria-label={`View report for ${scan.host}`}
            >
              <DocumentIcon />
              <span>View report</span>
            </button>
          </>
        )}

        {scan.state === 'failed' && (
          <>
            <div className="mst-srow-msg">
              <AlertIcon />
              <span>{scan.activity}</span>
            </div>
            <button
              type="button"
              className="mst-srow-cta"
              onClick={(e) => handleViewDetails(e, scan.id)}
              aria-label={`View details for failed scan ${scan.host}`}
            >
              <ExternalLinkIcon />
              <span>View details</span>
            </button>
          </>
        )}

        {scan.state === 'cancelled' && (
          <>
            <div className="mst-srow-msg">
              <BanIcon />
              <span>{scan.activity}</span>
            </div>
            <button
              type="button"
              className="mst-srow-cta"
              onClick={(e) => handleViewDetails(e, scan.id)}
              aria-label={`View details for cancelled scan ${scan.host}`}
            >
              <ExternalLinkIcon />
              <span>View details</span>
            </button>
          </>
        )}
      </div>
    );
  };

  // Expanded panel content (shared between desktop card and mobile sheet)
  const panelContent = (
    <div className="mst-panel">
      {/* Header */}
      <div className="mst-panel-h">
        <span className="mst-ic" aria-hidden="true">
          <RadarIcon isRunning={runningCount > 0} />
        </span>
        <div className="mst-tt">
          <b>Mini Scanning Engine</b>
          <small>
            <span className={`mst-livedot ${runningCount === 0 ? 'mst-livedot-idle' : ''}`} aria-hidden="true" />
            <span>{runningText}</span>
          </small>
        </div>
        <div className="mst-acts">
          <button
            type="button"
            onClick={handleClosePanel}
            title="Minimize"
            aria-label="Minimize scan tracker"
          >
            <MinimizeIcon />
          </button>
          <button
            type="button"
            onClick={handleClosePanel}
            title="Close"
            aria-label="Close scan tracker"
          >
            <CloseIcon />
          </button>
        </div>
      </div>

      {/* Scan List */}
      <div className="mst-scanlist" role="region" aria-label="Active and recent scans">
        {items.length === 0 ? (
          <div className="mst-empty">No recent scans</div>
        ) : (
          items.map(renderRow)
        )}
      </div>

      {/* Footer */}
      <div className="mst-panel-f">
        <span>{items.length} total</span>
        <Link
          href="/dashboard/scans"
          onClick={() => {
            setExpanded(false);
            if (!hasRunning) {
              setJustCompleted(false);
              setIsClosing(false);
            }
          }}
          aria-label="View all scans"
        >
          <span>View all scans</span>
          <ChevronRightIcon />
        </Link>
      </div>
    </div>
  );

  // Position styles:
  // 1. While actively dragging: follow pointer coords
  // 2. While Ask Copilot is open (on desktop/tablet): position immediately to its left with consistent 12–16px gap
  // 3. Otherwise: snap to saved corner position (or safe area on mobile)
  const COPILOT_GAP = 14; // consistent 12–16px gap (14px)
  const isDockedWithCopilot =
    !isMobile &&
    copilotOpen &&
    Boolean(copilotBounds?.isOpen) &&
    !dragCoord;

  let trkStyle: React.CSSProperties = {};
  if (dragCoord) {
    trkStyle = {
      left: dragCoord.left,
      top: dragCoord.top,
      right: 'auto',
      bottom: 'auto',
    };
  } else if (isDockedWithCopilot && copilotBounds) {
    const targetRight = Math.max(22, (window.innerWidth - copilotBounds.left) + COPILOT_GAP);
    const targetBottom = Math.max(22, copilotBounds.bottom);

    // Keep tracker fully visible within viewport on narrow screens (prevent overlapping left edge)
    const availableLeft = copilotBounds.left - COPILOT_GAP;
    const maxTrackerWidth = Math.min(346, Math.max(280, availableLeft - 16));

    trkStyle = {
      right: targetRight,
      bottom: targetBottom,
      left: 'auto',
      top: 'auto',
      maxWidth: expanded ? maxTrackerWidth : undefined,
    };
  } else if (isMobile && !expanded) {
    // Clear mobile safe bottom navigation
    if (pos === 'br' || pos === 'bl') {
      trkStyle = { bottom: 'calc(76px + env(safe-area-inset-bottom, 0px))' };
    }
  }

  return (
    <div className="mst-root">
      {/* Mobile Bottom Sheet Mode */}
      {isMobile && expanded ? (
        <>
          <div className="mst-sheet-backdrop" onClick={() => setExpanded(false)} aria-hidden="true" />
          <div className={`mst-sheet ${isClosing ? 'is-closing' : ''}`} role="dialog" aria-modal="true" aria-label="Mini Scan Tracker">
            <div className="mst-grab" aria-hidden="true" />
            {panelContent}
          </div>
        </>
      ) : (
        /* Desktop/Tablet Floating Card or Collapsed Pill */
        <div
          ref={trackerRef}
          className={`mst-trk ${isClosing ? 'is-closing' : ''} ${dragCoord ? 'is-dragging' : ''} ${isDockedWithCopilot ? 'is-docked-copilot' : ''}`}
          data-pos={isDockedWithCopilot ? undefined : pos}
          style={trkStyle}
        >
          {expanded ? (
            panelContent
          ) : (
            <button
              ref={pillRef}
              type="button"
              className={`mst-pill ${hasRunning ? 'running' : ''} ${agentOnly ? 'mst-pill-agent' : ''} ${justCompleted ? 'just-completed' : ''}`}
              onPointerDown={handlePointerDown}
              aria-label={
                hasRunning
                  ? `${agentOnly ? 'Assessment' : 'Scan'} in progress: ${displayPct}% (${runningText})`
                  : justCompleted
                  ? 'Scan completed: 100%'
                  : 'Open scan tracker'
              }
              title={
                hasRunning
                  ? `Scan in progress: ${displayPct}% (${runningText}) — Click to view`
                  : justCompleted
                  ? 'Scan completed: 100%'
                  : 'Mini Scanning Engine'
              }
              aria-expanded={false}
            >
              {/* Outer Circular Completion / Progress Ring */}
              {showOuterRing && (
                <svg className="mst-progress-ring" viewBox="0 0 58 58" aria-hidden="true">
                  <circle
                    className="mst-ring-track"
                    cx="29"
                    cy="29"
                    r={CIRCLE_RADIUS}
                  />
                  <circle
                    className="mst-ring-fill"
                    cx="29"
                    cy="29"
                    r={CIRCLE_RADIUS}
                    strokeDasharray={CIRCUMFERENCE}
                    strokeDashoffset={strokeDashoffset}
                  />
                </svg>
              )}

              <span className="mst-ring" aria-hidden="true" />
              {agentOnly ? <AgentRadar /> : <RadarIcon isRunning={hasRunning} />}

              {hasRunning && (
                <span className="mst-cbadge" aria-hidden="true">
                  {displayPct}%
                </span>
              )}
              {justCompleted && !hasRunning && (
                <span className="mst-cbadge mst-cbadge-done" aria-hidden="true">
                  100%
                </span>
              )}
            </button>
          )}
        </div>
      )}

      {/* Snap toast notification */}
      {snapToast && (
        <div className="mst-snaptoast show" role="status" aria-live="polite">
          <CheckIcon />
          <span>{snapToast}</span>
        </div>
      )}
    </div>
  );
}

export default MiniScanTracker;
