// src/components/new-scan/components/ReviewPanel.tsx
'use client';

import React from 'react';
import { getTool } from '@/lib/config/tools';
import { GlowToggle } from '../shared';
import type { ScanMode } from './ModeSwitcher';
import { Target, Layers, Clock, Wrench, Bell, Check, ShieldAlert } from 'lucide-react';
import { cn } from '@/lib/cn';

// ─── Review row ───────────────────────────────────────────────────────────────
function ReviewRow({ icon, label, value, filled }: {
  icon: React.ReactNode;
  label: string;
  value: string;
  filled: boolean;
}) {
  return (
    <div className="flex items-center gap-3 px-5 py-3 border-b border-border">
      <div className={cn(
        'size-7 rounded-lg shrink-0 flex items-center justify-center border transition-colors',
        filled ? 'border-primary/30 bg-primary/10 text-primary' : 'border-border bg-surface-2 text-text-muted'
      )}>
        {icon}
      </div>
      <div className="min-w-0 flex-1">
        <span className="text-[10px] font-bold uppercase tracking-wider text-text-muted block">
          {label}
        </span>
        <span className={cn(
          'text-xs font-mono font-medium truncate block mt-0.5',
          filled ? 'text-text-primary' : 'text-text-muted'
        )}>
          {value}
        </span>
      </div>
      {filled && (
        <span className="size-4 rounded-full bg-primary/10 border border-primary/30 text-primary flex items-center justify-center shrink-0">
          <Check size={10} strokeWidth={3} />
        </span>
      )}
    </div>
  );
}

// ─── Notify toggle row ────────────────────────────────────────────────────────
function NotifyRow({ label, sublabel, value, onChange }: {
  label: string; sublabel: string; value: boolean; onChange: (v: boolean) => void;
}) {
  return (
    <div
      onClick={() => onChange(!value)}
      className={cn(
        'flex items-center gap-3 p-3 rounded-lg border cursor-pointer transition-colors select-none',
        value ? 'border-primary/40 bg-primary/5' : 'border-border bg-surface-1 hover:bg-surface-2'
      )}
    >
      <Bell size={14} className={cn('shrink-0', value ? 'text-primary' : 'text-text-muted')} />
      <div className="min-w-0 flex-1">
        <span className={cn('text-xs font-semibold block', value ? 'text-primary' : 'text-text-primary')}>
          {label}
        </span>
        <span className="text-[11px] text-text-muted block">
          {sublabel}
        </span>
      </div>
      <GlowToggle value={value} onChange={onChange} />
    </div>
  );
}

// ─── ReviewPanel ──────────────────────────────────────────────────────────────
export function ReviewPanel({
  mode, target, targets, activeCron, selectedTools,
  notifyComplete, setNotifyComplete, notifyFail, setNotifyFail,
  submitError,
  saveAsTargets, setSaveAsTargets,
  targetTag, setTargetTag,
}: {
  mode: ScanMode;
  target: string;
  targets: string;
  activeCron: string;
  selectedTools: string[];
  notifyComplete: boolean;
  setNotifyComplete: (v: boolean) => void;
  notifyFail: boolean;
  setNotifyFail: (v: boolean) => void;
  submitError: string | null;
  saveAsTargets?: boolean;
  setSaveAsTargets?: (v: boolean) => void;
  targetTag?: string;
  setTargetTag?: (v: string) => void;
  estimate?: {
    estimated_minutes: number;
    estimated_hours: number;
    tool_category: string;
    chunk_size: number;
    warning?: string;
  } | null;
}) {
  const targetCount = targets.split('\n').filter(t => t.trim()).length;

  const targetVal = mode === 'bulk'
    ? (targetCount > 0 ? `${targetCount} target${targetCount !== 1 ? 's' : ''}` : '—')
    : (target || '—');
  const targetFilled = mode === 'bulk' ? targetCount > 0 : !!target;

  // ── Client-side estimate ──────────────────────────────────────────────
  const slowTools   = ['nmap', 'nuclei', 'nikto', 'wpscan'];
  const mediumTools = ['subfinder', 'tlsinfo'];

  const toolCategory = selectedTools.some(t => slowTools.includes(t))
    ? 'slow'
    : selectedTools.some(t => mediumTools.includes(t))
      ? 'medium'
      : 'fast';

  const avgSecondsPerTarget = selectedTools.reduce((sum, t) => {
    const speeds: Record<string, number> = {
      httpx: 3, headers: 2, cors: 3, dns: 5, waf: 4, dmarc: 5, takeover: 8,
      subfinder: 30, tlsinfo: 15,
      nmap: 120, nuclei: 180, nikto: 300, wpscan: 240,
    };
    return sum + (speeds[t] ?? 120);
  }, 0);

  const estimatedMinutes = Math.max(
    1,
    Math.round((targetCount * avgSecondsPerTarget) / (10 * 60))
  );

  const showEstimate = mode === 'bulk' && targetCount > 0 && selectedTools.length > 0;

  const rows = [
    targetFilled,
    selectedTools.length > 0,
    ...(mode === 'schedule' ? [!!activeCron] : []),
  ];
  const confirmedCount = rows.filter(Boolean).length;
  const totalCount     = rows.length;
  const allConfirmed   = confirmedCount === totalCount;

  return (
    <div className="w-80 shrink-0 flex flex-col border-l border-border bg-card overflow-hidden">
      {/* ── Header ── */}
      <div className="p-4 border-b border-border shrink-0 bg-surface-1">
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-bold text-text-primary">
            Configuration Status
          </span>
          <span className={cn('text-xs font-mono font-bold', allConfirmed ? 'text-primary' : 'text-text-muted')}>
            {confirmedCount}/{totalCount} Completed
          </span>
        </div>
        <div className="h-1.5 w-full bg-surface-2 rounded-full overflow-hidden">
          <div
            style={{ width: `${totalCount > 0 ? (confirmedCount / totalCount) * 100 : 0}%` }}
            className={cn('h-full transition-all duration-300 rounded-full', allConfirmed ? 'bg-primary' : 'bg-primary/50')}
          />
        </div>
      </div>

      {/* ── Review rows ── */}
      <div className="shrink-0 divide-y divide-border">
        <ReviewRow
          icon={mode === 'bulk' ? <Layers size={14} /> : <Target size={14} />}
          label={mode === 'bulk' ? 'Targets Manifest' : 'Target Host'}
          value={targetVal}
          filled={targetFilled}
        />
        {mode === 'schedule' && (
          <ReviewRow
            icon={<Clock size={14} />}
            label="Schedule Cron"
            value={activeCron || '—'}
            filled={!!activeCron}
          />
        )}
        <ReviewRow
          icon={<Wrench size={14} />}
          label="Execution Pipeline"
          value={selectedTools.length > 0 ? `${selectedTools.length} modules selected` : '—'}
          filled={selectedTools.length > 0}
        />
      </div>

      {/* ── Notifications — schedule mode only ── */}
      {mode === 'schedule' && (
        <div className="p-4 border-t border-border shrink-0 space-y-2">
          <span className="text-[11px] font-bold text-text-muted uppercase tracking-wider block">
            Scan Event Notifications
          </span>
          <div className="space-y-2">
            <NotifyRow
              label="On completion"
              sublabel="Send alert when scan completes"
              value={notifyComplete}
              onChange={setNotifyComplete}
            />
            <NotifyRow
              label="On failure"
              sublabel="Send alert if scan throws errors"
              value={notifyFail}
              onChange={setNotifyFail}
            />
          </div>
        </div>
      )}

      {/* ── Tool roster ── */}
      {selectedTools.length > 0 && (
        <div className="p-4 border-t border-border flex-1 overflow-y-auto space-y-2">
          <span className="text-[11px] font-bold text-text-muted uppercase tracking-wider block">
            Module Roster
          </span>
          <div className="flex flex-wrap gap-1.5">
            {selectedTools.map(id => {
              const t = getTool(id);
              return t ? (
                <span
                  key={id}
                  className="rounded-md border border-border bg-surface-2 px-2 py-0.5 text-[11px] font-mono text-text-secondary"
                >
                  {t.label}
                </span>
              ) : null;
            })}
          </div>
        </div>
      )}

      {/* ── Save as targets — bulk mode only ── */}
      {mode === 'bulk' && targetCount > 0 && setSaveAsTargets && (
        <div className="p-4 border-t border-border shrink-0 space-y-2">
          <span className="text-[11px] font-bold text-text-muted uppercase tracking-wider block">
            Workspace Target Registry
          </span>

          <div
            onClick={() => setSaveAsTargets?.(!saveAsTargets)}
            className={cn(
              'flex items-center gap-2.5 p-3 rounded-lg border cursor-pointer transition-colors select-none',
              saveAsTargets ? 'border-primary/40 bg-primary/5' : 'border-border bg-surface-1 hover:bg-surface-2'
            )}
          >
            <div className={cn(
              'size-4 rounded shrink-0 border flex items-center justify-center transition-colors',
              saveAsTargets ? 'border-primary bg-primary text-text-inverse' : 'border-border-strong'
            )}>
              {saveAsTargets && <Check size={11} strokeWidth={3} className="text-white" />}
            </div>
            <div className="min-w-0 flex-1">
              <span className={cn('text-xs font-semibold block', saveAsTargets ? 'text-primary' : 'text-text-primary')}>
                Save {targetCount} host{targetCount !== 1 ? 's' : ''}
              </span>
              <span className="text-[11px] text-text-muted block">
                Track findings over time
              </span>
            </div>
          </div>

          {saveAsTargets && setTargetTag && (
            <input
              type="text"
              value={targetTag ?? ''}
              onChange={e => setTargetTag(e.target.value)}
              placeholder="Tag (e.g. web, prod)"
              className="w-full rounded-lg border border-border bg-surface-1 px-3 py-1.5 text-xs text-text-primary outline-none focus:border-primary"
            />
          )}
        </div>
      )}

      {/* ── Estimate — bulk mode only ── */}
      {showEstimate && (
        <div className="m-4 p-3.5 rounded-xl border border-border bg-surface-1 shrink-0 space-y-1">
          <span className="text-[10px] font-bold text-text-muted uppercase tracking-wider block">
            Estimated Duration
          </span>
          <span className="text-2xl font-bold font-mono text-primary block">
            ~{estimatedMinutes < 60 ? `${estimatedMinutes}m` : `${(estimatedMinutes / 60).toFixed(1)}h`}
          </span>
          <span className="text-[11px] text-text-muted block">
            {targetCount} targets across {selectedTools.length} security tools
          </span>
        </div>
      )}

      {/* ── Submit Error ── */}
      {submitError && (
        <div className="m-4 p-3 rounded-xl border border-red-500/30 bg-red-500/10 text-xs text-red-400 flex items-start gap-2 shrink-0">
          <ShieldAlert size={16} className="shrink-0 mt-0.5" />
          <span className="leading-relaxed">{submitError}</span>
        </div>
      )}
    </div>
  );
}
