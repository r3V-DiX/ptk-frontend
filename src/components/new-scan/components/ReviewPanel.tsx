// src/components/new-scan/components/ReviewPanel.tsx
'use client';

import React from 'react';
import type { ScanMode } from './ModeSwitcher';
import {
  Globe,
  ShieldWarning,
  Clock,
  Stack,
  Check,
  PencilSimple,
  WarningCircle,
} from '@phosphor-icons/react';
import { cn } from '@/lib/cn';
import { PRIMARY_PROFILES, getPreset, toolLabel, getPresetStyle } from './PresetPicker';
import { GlowToggle } from '../shared';

interface ReviewPanelProps {
  mode:              ScanMode;
  target:            string;
  targetId?:         string;
  targets:           string;
  scanPreset:        string;
  activeCron:        string;
  selectedTools:     string[];
  notifyComplete:    boolean;
  setNotifyComplete: (v: boolean) => void;
  notifyFail:        boolean;
  setNotifyFail:     (v: boolean) => void;
  submitError:       string | null;
  saveAsTargets?:    boolean;
  setSaveAsTargets?: (v: boolean) => void;
  targetTag?:        string;
  setTargetTag?:     (v: string) => void;
  onEditTarget:      () => void;
  onEditProfile:     () => void;
}

export function ReviewPanel({
  mode,
  target,
  targetId,
  targets,
  scanPreset,
  activeCron,
  selectedTools,
  notifyComplete,
  setNotifyComplete,
  notifyFail,
  setNotifyFail,
  submitError,
  saveAsTargets,
  setSaveAsTargets,
  targetTag,
  setTargetTag,
  onEditTarget,
  onEditProfile,
}: ReviewPanelProps) {
  const targetCount = mode === 'bulk'
    ? targets.split('\n').filter(t => t.trim()).length
    : 1;

  // ── Profile Resolution ──────────────────────────────────────────────────
  const primaryProfile = PRIMARY_PROFILES.find(p => p.id === scanPreset);
  const presetObj      = getPreset(scanPreset);

  const profileTitle   = primaryProfile?.name ?? presetObj?.label ?? scanPreset;
  const profileTagline = primaryProfile?.tagline ?? presetObj?.description ?? '';
  const timeEstimate   = primaryProfile?.timeEstimate ?? (presetObj?.estimated_minutes ? `~${presetObj.estimated_minutes} min` : null);
  const ProfileIcon    = primaryProfile?.icon ?? presetObj?.icon ?? ShieldWarning;
  const profileStyle   = getPresetStyle(scanPreset);

  const isCustom   = scanPreset === 'custom';
  const isAdaptive = scanPreset === 'adaptive';

  // Resolved modules
  const rawTools = isCustom ? selectedTools : (presetObj?.tools ?? []);
  const moduleCount = isCustom ? selectedTools.length : (primaryProfile?.moduleCount ?? rawTools.length);

  // Target label
  const isIp = /^(\d{1,3}\.){3}\d{1,3}(\/\d{1,2})?$/.test(target.trim());
  const targetTypeLabel = mode === 'bulk'
    ? `${targetCount} target${targetCount !== 1 ? 's' : ''}`
    : isIp
      ? (target.includes('/') ? 'CIDR Range' : 'IP Address')
      : 'Domain';

  const targetOrigin = targetId ? 'Workspace asset' : 'Manual target';

  return (
    <div className="flex-1 flex flex-col items-center pt-5 pb-6 px-4 md:pt-6 md:pb-8 md:px-6 overflow-y-auto bg-surface-1">
      <div className="w-full max-w-[1050px] space-y-6">
        {/* Step Heading */}
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-text-primary tracking-tight">
            Review & Launch
          </h2>
          <p className="text-xs sm:text-sm text-text-secondary mt-1">
            Confirm your scan configuration before starting the assessment.
          </p>
        </div>

        {/* 2-Column Review Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.6fr)_minmax(280px,0.85fr)] gap-5 sm:gap-6 items-start">
          {/* ── Left Column: Configuration Review Card ── */}
          <div className="rounded-xl border border-border bg-card p-5 sm:p-6 shadow-xs space-y-6">
            {/* Section 1: Target */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-mono uppercase tracking-wider text-text-muted font-semibold">
                  Target Scope
                </span>
                <button
                  type="button"
                  onClick={onEditTarget}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:text-primary/80 transition-colors cursor-pointer"
                >
                  <PencilSimple size={13} />
                  <span>Edit</span>
                </button>
              </div>

              <div className="flex items-start gap-3 p-3.5 rounded-lg border border-border/80 bg-surface-1">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-surface-2 text-text-secondary border border-border mt-0.5">
                  {mode === 'bulk' ? <Stack size={18} /> : <Globe size={18} />}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-mono font-semibold text-text-primary text-sm truncate">
                      {mode === 'bulk' ? `${targetCount} target${targetCount !== 1 ? 's' : ''}` : target || '—'}
                    </span>
                    <span className="text-[11px] font-mono px-2 py-0.5 rounded border border-border bg-surface-2 text-text-secondary">
                      {targetTypeLabel}
                    </span>
                  </div>
                  <p className="text-xs text-text-muted mt-1">
                    {mode === 'bulk' ? 'Bulk scan manifest' : targetOrigin}
                  </p>
                </div>
              </div>
            </div>

            {/* Section 2: Scan Profile */}
            <div className="space-y-3 pt-5 border-t border-border/70">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-mono uppercase tracking-wider text-text-muted font-semibold">
                  Scan Profile
                </span>
                <button
                  type="button"
                  onClick={onEditProfile}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:text-primary/80 transition-colors cursor-pointer"
                >
                  <PencilSimple size={13} />
                  <span>Edit</span>
                </button>
              </div>

              <div className="flex items-start justify-between gap-3 p-3.5 rounded-lg border border-border/80 bg-surface-1">
                <div className="flex items-start gap-3 min-w-0">
                  <span className={cn('flex size-9 shrink-0 items-center justify-center rounded-lg border mt-0.5', profileStyle.iconBg, profileStyle.iconColor, profileStyle.iconBorder)}>
                    <ProfileIcon size={18} weight={profileStyle.weight} />
                  </span>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-text-primary">
                        {profileTitle}
                      </span>
                      {primaryProfile?.badge && (
                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20">
                          {primaryProfile.badge}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-text-muted mt-1 leading-normal">
                      {profileTagline}
                    </p>
                  </div>
                </div>

                {timeEstimate && (
                  <span className="shrink-0 font-mono text-[11px] px-2 py-0.5 rounded bg-surface-2 border border-border text-text-secondary">
                    {timeEstimate}
                  </span>
                )}
              </div>
            </div>

            {/* Section 3: Included Modules */}
            <div className="space-y-3 pt-5 border-t border-border/70">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-mono uppercase tracking-wider text-text-muted font-semibold">
                  Included Modules ({moduleCount})
                </span>
                {isCustom && (
                  <button
                    type="button"
                    onClick={onEditProfile}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:text-primary/80 transition-colors cursor-pointer"
                  >
                    <PencilSimple size={13} />
                    <span>Customize</span>
                  </button>
                )}
              </div>

              {!isAdaptive && rawTools.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {rawTools.slice(0, 6).map((toolId) => (
                    <span
                      key={toolId}
                      className="rounded-md border border-border bg-surface-2 px-2.5 py-1 text-xs font-mono text-text-secondary"
                    >
                      {toolLabel(toolId)}
                    </span>
                  ))}
                  {rawTools.length > 6 && (
                    <span className="rounded-md border border-border bg-surface-1 px-2 py-1 text-xs font-mono text-text-muted">
                      +{rawTools.length - 6} more
                    </span>
                  )}
                </div>
              )}

              {isAdaptive && (
                <div className="rounded-lg border border-border bg-surface-1 p-3 text-xs text-text-secondary space-y-1">
                  <div className="font-semibold text-text-primary">Adaptive 3-Phase Execution</div>
                  <p className="text-[11px] text-text-muted leading-relaxed">
                    Runs reconnaissance first (Web Prober, Headers, DNS), AI evaluates technologies, then executes targeted vulnerability checks.
                  </p>
                </div>
              )}

              {isCustom && rawTools.length === 0 && (
                <p className="text-xs text-amber-400">
                  No individual tools configured yet. Click customize to select modules.
                </p>
              )}
            </div>

            {/* Section 4: Scan Options */}
            <div className="space-y-3 pt-5 border-t border-border/70">
              <span className="text-[11px] font-mono uppercase tracking-wider text-text-muted font-semibold block">
                Scan Options
              </span>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="p-3 rounded-lg border border-border/80 bg-surface-1 flex items-center justify-between">
                  <span className="text-text-muted">Execution Mode:</span>
                  <span className="font-semibold text-text-primary capitalize">
                    {mode === 'schedule' ? 'Scheduled trigger' : mode === 'bulk' ? 'Bulk manifest' : 'Single target'}
                  </span>
                </div>
                <div className="p-3 rounded-lg border border-border/80 bg-surface-1 flex items-center justify-between">
                  <span className="text-text-muted">Timing:</span>
                  <span className="font-semibold text-text-primary">
                    {mode === 'schedule' ? activeCron : 'Immediate on launch'}
                  </span>
                </div>
              </div>

              {/* Schedule Mode Notifications */}
              {mode === 'schedule' && (
                <div className="pt-2 space-y-2">
                  <span className="text-xs font-semibold text-text-secondary">
                    Event Notifications
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <div
                      onClick={() => setNotifyComplete(!notifyComplete)}
                      className={cn(
                        'flex items-center justify-between p-3 rounded-lg border cursor-pointer transition-colors select-none',
                        notifyComplete ? 'border-primary/40 bg-primary/5' : 'border-border bg-surface-1 hover:bg-surface-2'
                      )}
                    >
                      <div>
                        <span className="text-xs font-semibold text-text-primary block">On complete</span>
                        <span className="text-[10px] text-text-muted">Alert on completion</span>
                      </div>
                      <GlowToggle value={notifyComplete} onChange={setNotifyComplete} />
                    </div>

                    <div
                      onClick={() => setNotifyFail(!notifyFail)}
                      className={cn(
                        'flex items-center justify-between p-3 rounded-lg border cursor-pointer transition-colors select-none',
                        notifyFail ? 'border-primary/40 bg-primary/5' : 'border-border bg-surface-1 hover:bg-surface-2'
                      )}
                    >
                      <div>
                        <span className="text-xs font-semibold text-text-primary block">On error</span>
                        <span className="text-[10px] text-text-muted">Alert on scan failure</span>
                      </div>
                      <GlowToggle value={notifyFail} onChange={setNotifyFail} />
                    </div>
                  </div>
                </div>
              )}

              {/* Bulk Mode: Save as Workspace Targets */}
              {mode === 'bulk' && targetCount > 0 && setSaveAsTargets && (
                <div className="pt-2 space-y-2">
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
                      <span className="text-xs font-semibold text-text-primary block">
                        Save {targetCount} host{targetCount !== 1 ? 's' : ''} to workspace registry
                      </span>
                      <span className="text-[11px] text-text-muted block">
                        Track vulnerabilities and findings across scans
                      </span>
                    </div>
                  </div>

                  {saveAsTargets && setTargetTag && (
                    <input
                      type="text"
                      value={targetTag ?? ''}
                      onChange={e => setTargetTag(e.target.value)}
                      placeholder="Target tag (e.g. production, web, internal)"
                      className="w-full rounded-lg border border-border bg-surface-1 px-3 py-2 text-xs text-text-primary outline-none focus:border-primary"
                    />
                  )}
                </div>
              )}
            </div>
          </div>

          {/* ── Right Column: Launch Summary Panel ── */}
          <div className="rounded-xl border border-border bg-card p-5 shadow-xs space-y-4 lg:sticky lg:top-6">
            <h3 className="text-sm font-bold text-text-primary tracking-tight">
              Launch Summary
            </h3>

            <div className="space-y-3 text-xs divide-y divide-border/60">
              <div className="flex items-center justify-between pb-2">
                <span className="text-text-muted">Target</span>
                <span className="font-mono font-semibold text-text-primary truncate max-w-[140px]">
                  {mode === 'bulk' ? `${targetCount} targets` : target || '—'}
                </span>
              </div>

              <div className="flex items-center justify-between py-2">
                <span className="text-text-muted">Profile</span>
                <span className="font-semibold text-text-primary truncate max-w-[140px]">
                  {profileTitle}
                </span>
              </div>

              <div className="flex items-center justify-between py-2">
                <span className="text-text-muted">Duration</span>
                <span className="font-mono text-text-secondary">
                  {timeEstimate || 'Variable'}
                </span>
              </div>

              <div className="flex items-center justify-between py-2">
                <span className="text-text-muted">Modules</span>
                <span className="font-mono text-text-secondary">
                  {moduleCount} enabled
                </span>
              </div>

              <div className="flex items-center justify-between pt-2">
                <span className="text-text-muted">Execution</span>
                <span className="font-semibold text-emerald-500">
                  {mode === 'schedule' ? 'Scheduled trigger' : 'Starts immediately'}
                </span>
              </div>
            </div>

            {/* Reassurance Note */}
            <p className="text-[11px] text-text-muted leading-normal pt-2 border-t border-border/70">
              {mode === 'schedule'
                ? 'The scan will run automatically according to the configured schedule.'
                : 'The scan will start immediately after launch.'}
            </p>

            {/* Submit Error */}
            {submitError && (
              <div className="p-3 rounded-lg border border-red-500/30 bg-red-500/10 text-xs text-red-400 flex items-start gap-2">
                <WarningCircle size={16} className="shrink-0 mt-0.5" />
                <span className="leading-relaxed">{submitError}</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
