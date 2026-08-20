'use client';
// Path: src/components/new-scan/NewScanForm.tsx
// Orchestrator: state management, handlers, step routing, submit workflow.

import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowRight,
  Crosshair,
  Stack,
  Clock,
  Check,
  CaretRight,
  type Icon,
} from '@phosphor-icons/react';
import { ptkClient } from '@/lib/api/client';
import { targetsAPI } from '@/features/targets/services/targets.service';
import { bulkScansAPI } from '@/features/bulk-scans/services/bulk-scans.service';
import { scheduledScansAPI } from '@/features/scheduled-scans/services/scheduled-scans.service';
import type { CreateScheduledScanPayload } from '@/features/scheduled-scans/types';
import { extractError } from './shared';
import { useToast } from '@/contexts/toast-context';
import { type ScanMode } from './components/ModeSwitcher';
import { useToolsState } from './components/ToolsPanel';
import { SchedulePanel, getActiveCron } from './components/SchedulePanel';
import { ReviewPanel } from './components/ReviewPanel';
import { PresetPicker, getPreset } from './components/PresetPicker';
import { useActiveTools } from '@/features/scans/hooks/use-active-tools';
import { useQuota, useOrganizationPolicy } from '@/features/entitlements/hooks/use-organization-policy';
import { AlertTriangle } from 'lucide-react';
import TargetStep   from './components/TargetStep';
import ActionBar    from './components/ActionBar';
import LaunchReview from './components/LaunchReview';
import ToolsStep    from './components/ToolsStep';
import { cn } from '@/lib/cn';

// ─── Step definitions ─────────────────────────────────────────────────────────

function getSteps(m: ScanMode, isCustom: boolean): string[] {
  if (m === 'schedule') {
    return isCustom
      ? ['Target Scope', 'Recurrence', 'Scan Profile', 'Tool Pipeline', 'Verification']
      : ['Target Scope', 'Recurrence', 'Scan Profile', 'Verification'];
  }
  return isCustom
    ? ['Target Scope', 'Scan Profile', 'Tool Pipeline', 'Launch']
    : ['Target Scope', 'Scan Profile', 'Launch'];
}

// ─── Segmented Mode Toggle ────────────────────────────────────────────────────

const MODES: { id: ScanMode; label: string; icon: Icon }[] = [
  { id: 'single',   label: 'Single Target', icon: Crosshair },
  { id: 'bulk',     label: 'Bulk Manifest', icon: Stack },
  { id: 'schedule', label: 'Schedule',      icon: Clock },
];

function InlineModeToggle({ mode, onChange }: { mode: ScanMode; onChange: (m: ScanMode) => void }) {
  return (
    <div className="inline-flex items-center rounded-lg border border-border bg-surface-1 p-1 gap-1 shadow-2xs">
      {MODES.map(m => {
        const active = mode === m.id;
        const IconComponent = m.icon;
        return (
          <button
            key={m.id}
            type="button"
            onClick={() => onChange(m.id)}
            className={cn(
              'inline-flex h-8 items-center gap-1.5 rounded-md px-3 text-xs font-medium transition-all duration-150',
              active
                ? 'bg-card text-text-primary shadow-xs font-semibold border border-border/80'
                : 'text-text-secondary hover:text-text-primary hover:bg-surface-2'
            )}
          >
            <IconComponent
              size={14}
              weight={active ? 'bold' : 'regular'}
              className={cn('transition-colors duration-150 shrink-0', active ? 'text-primary' : 'text-text-muted')}
            />
            <span>{m.label}</span>
          </button>
        );
      })}
    </div>
  );
}

// ─── Stepper Indicator ─────────────────────────────────────────────────────────

function StepBreadcrumbs({
  steps,
  current,
  onStepClick,
}: {
  steps: string[];
  current: number;
  onStepClick: (idx: number) => void;
}) {
  return (
    <div className="flex items-center gap-1.5">
      {steps.map((label, i) => {
        const done = i < current;
        const active = i === current;
        return (
          <React.Fragment key={label}>
            <button
              type="button"
              disabled={!done}
              onClick={() => done && onStepClick(i)}
              className={cn(
                'inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs transition-all duration-150',
                active
                  ? 'bg-primary !text-white font-semibold shadow-xs'
                  : done
                    ? 'cursor-pointer text-text-secondary hover:text-text-primary'
                    : 'cursor-default text-text-muted'
              )}
            >
              <span
                className={cn(
                  'flex size-5 items-center justify-center rounded-full text-[11px] font-bold transition-colors duration-150 shrink-0',
                  active
                    ? 'bg-white !text-primary shadow-2xs font-bold'
                    : done
                      ? 'bg-primary !text-white'
                      : 'bg-surface-2 text-text-muted border border-border'
                )}
              >
                {done ? <Check size={11} weight="bold" className="!text-white" /> : i + 1}
              </span>
              <span className={cn('hidden sm:inline font-medium', active ? '!text-white font-semibold' : '')}>
                {label}
              </span>
            </button>
            {i < steps.length - 1 && (
              <CaretRight size={12} className="text-border shrink-0" />
            )}
          </React.Fragment>
        );
      })}
    </div>
  );
}

// ─── Root Orchestrator ────────────────────────────────────────────────────────

export default function NewScanForm() {
  const router       = useRouter();
  const searchParams = useSearchParams();
  const { warning: toastWarning } = useToast();

  // ── Active tools ───────────────────────────────────────────────────────
  const { tools: activeTools, loading: toolsLoading } = useActiveTools();
  const activeToolIds = new Set(activeTools.map(t => t.id));

  // ── Quotas & Entitlements ──────────────────────────────────────────────
  const { quota: dailyQuota } = useQuota('scans_per_day');
  const { quota: monthlyQuota } = useQuota('scans_per_month');
  const { data: policy } = useOrganizationPolicy();

  const isDailyExceeded = Boolean(
    dailyQuota &&
    !dailyQuota.unlimited &&
    dailyQuota.remaining !== null &&
    dailyQuota.remaining <= 0
  );
  const isMonthlyExceeded = Boolean(
    monthlyQuota &&
    !monthlyQuota.unlimited &&
    monthlyQuota.remaining !== null &&
    monthlyQuota.remaining <= 0
  );
  const isQuotaExceeded = isDailyExceeded || isMonthlyExceeded;

  // ── Mode ───────────────────────────────────────────────────────────────
  const modeParam = searchParams.get('mode') || searchParams.get('type');
  const initMode = (
    modeParam === 'bulk'     ? 'bulk'     :
    modeParam === 'schedule' ? 'schedule' : 'single'
  ) as ScanMode;
  const [mode, setMode] = useState<ScanMode>(initMode);

  // ── Step state ─────────────────────────────────────────────────────────
  const [step, setStep] = useState(0);

  // ── Target state ───────────────────────────────────────────────────────
  const initTarget   = searchParams.get('target')    ?? '';
  const initTargetId = searchParams.get('target_id') ?? '';
  const [target,      setTarget]      = useState(initTarget);
  const [targetId,    setTargetId]    = useState(initTargetId);
  const [targets,     setTargets]     = useState('');
  const [targetError, setTargetError] = useState<string | null>(null);

  // ── Preset state ───────────────────────────────────────────────────────
  const initPreset = searchParams.get('preset') || 'quick';
  const [scanPreset, setScanPreset] = useState(initPreset);
  const scanPresetRef               = useRef(initPreset);
  const isCustomPreset              = scanPreset === 'custom';
  const steps                       = getSteps(mode, isCustomPreset);

  // ── Schedule state ─────────────────────────────────────────────────────
  const [selectedSchedulePreset, setSchedulePreset] = useState('daily_9am');
  const [customCron, setCustomCron]                  = useState('');
  const activeCron                                   = getActiveCron(selectedSchedulePreset, customCron);

  // ── Notify state ───────────────────────────────────────────────────────
  const [notifyComplete, setNotifyComplete] = useState(true);
  const [notifyFail,     setNotifyFail]     = useState(true);

  // ── Tools state ────────────────────────────────────────────────────────
  const initTools = (searchParams.get('tools')?.split(',').filter(Boolean) ?? [])
    .filter(id => activeToolIds.has(id));
  const { state: toolsState, handlers: toolsHandlers, getFilteredOptions } = useToolsState(initTools);

  // ── Submit state ───────────────────────────────────────────────────────
  const [loading,       setLoading]       = useState(false);
  const [submitError,   setSubmitError]   = useState<string | null>(null);
  const [saveAsTargets, setSaveAsTargets] = useState(false);
  const [targetTag,     setTargetTag]     = useState('');

  // ── Auto-detect common tag from bulk targets ───────────────────────────
  useEffect(() => {
    if (!targets.trim()) return;
    const hosts = targets.split('\n').map(t => t.trim()).filter(Boolean);
    if (hosts.length < 2) return;
    const parts  = hosts.map(h => h.split('.').slice(-2).join('.'));
    const common = parts[0];
    if (parts.every(p => p === common)) setTargetTag(common);
  }, [targets]);

  // ── Step index helpers ─────────────────────────────────────────────────
  const presetStepIdx = mode === 'schedule' ? 2 : 1;
  const toolsStepIdx  = mode === 'schedule'
    ? (isCustomPreset ? 3 : -1)
    : (isCustomPreset ? 2 : -1);
  const launchStepIdx = steps.length - 1;

  const isPresetStep = step === presetStepIdx;
  const isToolsStep  = isCustomPreset && step === toolsStepIdx;
  const isLastStep   = step === launchStepIdx;

  // ── handlePresetSelect ─────────────────────────────────────────────────
  const handlePresetSelect = useCallback((presetId: string) => {
    setScanPreset(presetId);
    scanPresetRef.current = presetId;
    if (presetId !== 'custom') {
      const preset = getPreset(presetId);
      if (preset) {
        toolsHandlers.onClearAll();
        preset.tools
          .filter(toolId => activeToolIds.has(toolId))
          .forEach(toolId => toolsHandlers.onCheck(toolId));
      }
    }
  }, [toolsHandlers, activeTools]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── resolvePresetTools ─────────────────────────────────────────────────
  const resolvePresetTools = useCallback((presetId: string): string[] => {
    const preset = getPreset(presetId);
    if (!preset) return [];
    return preset.tools.filter(id => activeToolIds.has(id));
  }, [activeTools]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── handleModeChange ───────────────────────────────────────────────────
  const handleModeChange = (m: ScanMode) => {
    setMode(m);
    setStep(0);
    setTargetError(null);
    setSubmitError(null);
  };

  // ── handleSubmit ───────────────────────────────────────────────────────
  const handleSubmit = async (presetOverride?: string) => {
    setLoading(true);
    setSubmitError(null);

    if (isQuotaExceeded) {
      setSubmitError(
        isDailyExceeded
          ? `Personal daily scan quota exceeded (${dailyQuota?.used}/${dailyQuota?.limit}). Resets daily at 00:00 UTC.`
          : `Monthly scan quota exceeded (${monthlyQuota?.used}/${monthlyQuota?.limit}). Please upgrade your plan.`
      );
      setLoading(false);
      return;
    }

    try {
      const filteredOptions = getFilteredOptions();
      const currentPreset   = presetOverride ?? scanPreset;

      if (mode === 'single') {
        if (targetId && currentPreset !== 'adaptive') {
          const body: Record<string, unknown> = {
            preset: currentPreset === 'custom' ? 'custom' : currentPreset,
          };
          if (currentPreset === 'custom') body.tools   = toolsState.selectedTools;
          if (filteredOptions)            body.options = filteredOptions;

          const data = (await targetsAPI.scan(targetId, body)) as any;

          if (data?.mode === 'group') {
            router.push(`/dashboard/scans/bulk/${data.bulk_scan_id}`);
          } else {
            const sid = data?.scan_id ?? data?.id;
            router.push(sid ? `/dashboard/scans/${sid}` : '/dashboard/scans');
          }
          return;
        }

        const body: Record<string, unknown> = {
          target: target.trim(),
          preset: currentPreset === 'custom' ? 'custom' : currentPreset,
        };
        if (currentPreset === 'custom') body.tools   = toolsState.selectedTools;
        if (filteredOptions)            body.options = filteredOptions;

        const endpoint = currentPreset === 'adaptive'
          ? '/api/v2/scans/adaptive'
          : '/api/v2/scans';
        const res = await ptkClient.post(endpoint, body);
        const data = res.data?.data ?? res.data;
        const sid = data?.id ?? data?.scan_id ?? res.data?.scan_id ?? res.data?.id;
        router.push(sid ? `/dashboard/scans/${sid}` : '/dashboard/scans');
        return;
      }

      if (mode === 'bulk') {
        const targetList = targets.split('\n').map(t => t.trim()).filter(Boolean);
        const toolsToUse = isCustomPreset
          ? toolsState.selectedTools
          : resolvePresetTools(currentPreset);
        const res = await bulkScansAPI.create({
          targets: targetList,
          tools:   toolsToUse,
          ...(filteredOptions ? { options: filteredOptions } : {}),
        });
        const bid = res.bulk_scan_id ?? res.id;
        if (saveAsTargets && targetList.length > 0) {
          const tags = targetTag.trim()
            ? targetTag.split(',').map(t => t.trim()).filter(Boolean)
            : [];
          const saveResults = await Promise.allSettled(
            targetList.map(host => targetsAPI.create({ host, tags }))
          );
          const failedCount = saveResults.filter(r => r.status === 'rejected').length;
          if (failedCount > 0) {
            toastWarning('Targets partially saved', `${failedCount} of ${targetList.length} targets could not be saved.`);
          }
        }
        router.push(bid ? `/dashboard/scans/bulk/${bid}` : '/dashboard/scans');
        return;
      }

      if (mode === 'schedule') {
        const toolsToUse = isCustomPreset
          ? toolsState.selectedTools
          : resolvePresetTools(currentPreset);
        const cronExpr = selectedSchedulePreset !== 'custom'
          ? (getActiveCron(selectedSchedulePreset, customCron) || '0 9 * * *')
          : customCron.trim();
        const payload: CreateScheduledScanPayload = {
          target:             target.trim(),
          tools:              toolsToUse,
          notify_on_complete: notifyComplete,
          notify_on_failure:  notifyFail,
          timezone:           Intl.DateTimeFormat().resolvedOptions().timeZone,
          cron_expression:    cronExpr,
          preset_key:         selectedSchedulePreset !== 'custom' ? selectedSchedulePreset : null,
          ...(filteredOptions ? { options: filteredOptions } : {}),
        };
        await scheduledScansAPI.create(payload);
        router.push('/dashboard/scheduled-scans');
      }
    } catch (e) {
      setSubmitError(extractError(e));
    } finally {
      setLoading(false);
    }
  };

  // ── handleNext ─────────────────────────────────────────────────────────
  const handleNext = async () => {
    setSubmitError(null);

    if (step === 0) {
      if (mode === 'bulk') {
        const list = targets.split('\n').filter(t => t.trim());
        if (list.length === 0) { setTargetError('Enter at least one target'); return; }
      } else {
        if (!target.trim()) { setTargetError('Target is required'); return; }
      }
      setStep(1);
      return;
    }

    if (mode === 'schedule' && step === 1) {
      if (!activeCron.trim()) return;
      setStep(2);
      return;
    }

    if (isPresetStep) {
      if (isCustomPreset) {
        setStep(step + 1);
      } else {
        if (mode === 'schedule') {
          setStep(launchStepIdx);
        } else {
          await handleSubmit(scanPresetRef.current);
        }
      }
      return;
    }

    if (isToolsStep) {
      if (toolsState.selectedTools.length === 0) return;
      if (mode === 'schedule') {
        setStep(launchStepIdx);
      } else {
        await handleSubmit(scanPresetRef.current);
      }
      return;
    }

    if (isLastStep) {
      await handleSubmit(scanPresetRef.current);
    }
  };

  // ── Disabled + label ───────────────────────────────────────────────────
  const nextDisabled =
    loading ||
    isQuotaExceeded ||
    (isPresetStep && toolsLoading) ||
    (step === 0 && (mode === 'bulk'
      ? targets.split('\n').filter(t => t.trim()).length === 0
      : !target.trim())) ||
    (mode === 'schedule' && step === 1 && !activeCron.trim()) ||
    (isToolsStep && toolsState.selectedTools.length === 0);

  const nextLabel =
    loading                                                   ? 'Launching...'     :
    isQuotaExceeded                                           ? 'Quota Reached'    :
    (isPresetStep && toolsLoading)                            ? 'Loading tools...' :
    isLastStep                                                ? 'Deploy Schedule'  :
    (isPresetStep && !isCustomPreset && mode !== 'schedule')  ? 'Launch Scan'      :
    (isToolsStep  && mode !== 'schedule')                     ? 'Launch Scan'      :
    'Continue';

  const targetCount = mode === 'bulk'
    ? targets.split('\n').filter(t => t.trim()).length
    : 1;
  const presetStepLabel = mode === 'schedule' ? 'Step 3' : 'Step 2';

  // ── Target hint — tool-aware placeholder + guidance ───────────────────
  const isTrivyOnly = (
    scanPreset === 'container' ||
    (isCustomPreset && toolsState.selectedTools.length === 1 && toolsState.selectedTools[0] === 'trivy')
  );
  const trivyScanMode = toolsState.options?.trivy?.scan_mode ?? 'image';
  const targetPlaceholder = isTrivyOnly
    ? trivyScanMode === 'repo' ? 'https://github.com/org/repo'
    : trivyScanMode === 'fs'   ? '/path/to/app  (or leave blank for current dir)'
    :                            'nginx:latest · myregistry.io/myapp:1.0'
    : undefined;
  const targetHint = isTrivyOnly
    ? trivyScanMode === 'repo' ? '↳ Trivy repo scan — enter a git repository URL'
    : trivyScanMode === 'fs'   ? '↳ Trivy filesystem scan — enter a local path or leave blank'
    :                            '↳ Trivy image scan — enter a Docker image name, not a domain'
    : undefined;

  // ── Global Keyboard Shortcuts ──────────────────────────────────────────
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && step > 0) {
        e.preventDefault();
        setStep(prev => Math.max(0, prev - 1));
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [step]);

  // ── Render ─────────────────────────────────────────────────────────────
  return (
    <div className="flex flex-col h-full overflow-hidden bg-surface-1">
      {/* ── Page Header ── */}
      <div className="shrink-0 border-b border-border bg-card px-6 md:px-8 py-5 flex flex-col md:flex-row md:items-end md:justify-between gap-4">
        {/* Left: Stacked Back Link + Page Title + Subtitle */}
        <div className="space-y-3">
          <Link
            href="/dashboard/scans"
            aria-label="Back to scans"
            className="group inline-flex items-center gap-1.5 text-xs sm:text-[13px] font-medium text-text-muted hover:text-text-primary transition-colors duration-150 w-fit"
          >
            <ArrowLeft
              size={13}
              className="text-text-muted group-hover:text-text-primary group-hover:-translate-x-0.5 transition-all duration-150"
            />
            <span>Scans</span>
          </Link>
          <div>
            <h1 className="text-[22px] sm:text-2xl font-semibold text-text-primary tracking-tight leading-tight">
              Launch Scan
            </h1>
            <p className="text-[13px] text-text-secondary mt-1 leading-normal">
              Configure your security assessment.
            </p>
          </div>
        </div>

        {/* Right: Mode Switcher & Stepper */}
        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <InlineModeToggle mode={mode} onChange={handleModeChange} />
          <div className="w-px h-5 bg-border hidden lg:block" />
          <StepBreadcrumbs steps={steps} current={step} onStepClick={setStep} />
        </div>
      </div>

      {/* Quota Exceeded Alert Banner */}
      {isQuotaExceeded && (
        <div className="mx-6 md:mx-8 mt-4 p-4 rounded-xl border border-red-500/30 bg-red-500/10 flex items-center justify-between gap-4 shrink-0 shadow-xs">
          <div className="flex items-center gap-3">
            <div className="size-9 rounded-xl bg-red-500/20 text-red-400 flex items-center justify-center shrink-0 border border-red-500/30">
              <AlertTriangle size={18} strokeWidth={2.2} />
            </div>
            <div>
              <p className="text-xs font-bold text-red-400 m-0">
                {isDailyExceeded
                  ? `Daily Scan Limit Reached (${dailyQuota?.used} / ${dailyQuota?.limit} scans used today)`
                  : `Monthly Scan Limit Reached (${monthlyQuota?.used} / ${monthlyQuota?.limit} scans used this month)`}
              </p>
              <p className="text-xs text-text-muted m-0 mt-0.5">
                {isDailyExceeded
                  ? `Your personal account has reached the daily limit of ${dailyQuota?.limit} scans. Quotas reset daily at 00:00 UTC, or you can upgrade to Pro for higher limits.`
                  : `Your workspace has exhausted its monthly allowance of ${monthlyQuota?.limit} scans. Upgrade to increase scan capacity.`}
              </p>
            </div>
          </div>
          <Link
            href="/dashboard/settings?tab=plan"
            className="shrink-0 px-3.5 py-1.5 rounded-lg bg-red-500/20 hover:bg-red-500/30 text-red-300 text-xs font-bold transition-all no-underline border border-red-500/30 shadow-2xs"
          >
            Upgrade Plan
          </Link>
        </div>
      )}

      {/* ── Wizard Main Stage ── */}
      <div className="flex-1 flex overflow-hidden">
        {step === 0 && (
          <TargetStep
            mode={mode}
            target={target}        setTarget={setTarget}
            targets={targets}      setTargets={setTargets}
            error={targetError}    clearError={() => setTargetError(null)}
            onTargetSelect={(host, id) => { setTarget(host); setTargetId(id); }}
            targetPlaceholder={targetPlaceholder}
            targetHint={targetHint}
            onSubmit={handleNext}
          />
        )}

        {mode === 'schedule' && step === 1 && (
          <SchedulePanel
            selectedPreset={selectedSchedulePreset}
            setPreset={setSchedulePreset}
            customCron={customCron}
            setCustomCron={setCustomCron}
          />
        )}

        {isPresetStep && (
          <PresetPicker
            selectedPreset={scanPreset}
            onSelect={handlePresetSelect}
            targetCount={targetCount}
            stepLabel={presetStepLabel}
            targetId={targetId || undefined}
          />
        )}

        {isToolsStep && (
          <ToolsStep
            selectedTools={toolsState.selectedTools}
            onCheck={toolsHandlers.onCheck}
            onSelectAll={toolsHandlers.onSelectAll}
            onClearAll={toolsHandlers.onClearAll}
            activeTools={activeTools}
            options={toolsState.options}
            onFieldChange={toolsHandlers.onFieldChange}
            getNonDefaults={toolsHandlers.getNonDefaults}
            mode={mode}
            target={target}
            targets={targets}
            saveAsTargets={saveAsTargets}
            setSaveAsTargets={setSaveAsTargets}
            targetTag={targetTag}
            setTargetTag={setTargetTag}
            submitError={submitError}
          />
        )}

        {isLastStep && mode === 'schedule' && (
          <div className="flex-1 flex overflow-hidden">
            <LaunchReview
              target={target}
              activeCron={activeCron}
              toolCount={toolsState.selectedTools.length}
            />
            <ReviewPanel
              mode={mode}
              target={target}
              targets={targets}
              activeCron={activeCron}
              selectedTools={toolsState.selectedTools}
              notifyComplete={notifyComplete}  setNotifyComplete={setNotifyComplete}
              notifyFail={notifyFail}          setNotifyFail={setNotifyFail}
              submitError={submitError}
              saveAsTargets={saveAsTargets}    setSaveAsTargets={setSaveAsTargets}
              targetTag={targetTag}            setTargetTag={setTargetTag}
            />
          </div>
        )}
      </div>

      {/* ── Sticky Action Footer ── */}
      <div className="h-14 shrink-0 border-t border-border bg-card px-6 md:px-8 flex items-center justify-between gap-4">
        {/* Left: Clean Target Context */}
        <div className="flex items-center gap-2 text-xs text-text-secondary min-w-0">
          {mode === 'bulk' ? (
            targetCount > 0 ? (
              <span>
                <strong className="font-semibold text-text-primary">{targetCount}</strong> target{targetCount !== 1 ? 's' : ''} specified
              </span>
            ) : (
              <span className="text-text-muted">No targets specified</span>
            )
          ) : target.trim() ? (
            <div className="flex items-center gap-1.5 truncate">
              <span className="text-text-muted">Target:</span>
              <span className="font-mono text-text-primary font-semibold truncate max-w-xs">{target}</span>
            </div>
          ) : (
            <span className="text-text-muted">No target specified</span>
          )}
        </div>

        {/* Center: Submit error if any on preset step */}
        {submitError && isPresetStep && (
          <p className="text-xs text-red-500 font-medium truncate max-w-xs">
            {submitError}
          </p>
        )}

        {/* Right: Navigation Actions */}
        <div className="flex items-center gap-2 shrink-0">
          {step > 0 && (
            <button
              type="button"
              onClick={() => setStep(step - 1)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-3.5 py-2 text-xs font-medium text-text-secondary hover:border-border-strong hover:bg-surface-2 hover:text-text-primary transition-colors"
            >
              <ArrowLeft size={13} />
              <span>Back</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleNext}
            disabled={nextDisabled}
            className={cn(
              'inline-flex items-center justify-center gap-2 rounded-lg px-6 py-2.5 min-w-[120px] text-xs font-semibold transition-all duration-150 shadow-xs',
              nextDisabled
                ? 'border border-border bg-surface-2 text-text-disabled cursor-not-allowed opacity-60'
                : 'border border-transparent bg-primary !text-white hover:bg-primary/90 active:scale-[0.98] cursor-pointer shadow-sm'
            )}
          >
            {loading ? (
              <span className="size-3.5 rounded-full border-2 border-white border-t-transparent animate-spin shrink-0" />
            ) : null}
            <span className="!text-white font-semibold">{nextLabel}</span>
            {!loading && <ArrowRight size={13} className="!text-white shrink-0" />}
          </button>
        </div>
      </div>
    </div>
  );
}

