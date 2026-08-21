'use client';
// Path: src/components/new-scan/NewScanForm.tsx
// Orchestrator: state management, handlers, step routing, submit workflow.

import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowRight,
  Play,
  WarningCircle,
} from '@phosphor-icons/react';
import { ptkClient } from '@/lib/api/client';
import { targetsAPI } from '@/features/targets/services/targets.service';
import { bulkScansAPI } from '@/features/bulk-scans/services/bulk-scans.service';
import { scheduledScansAPI } from '@/features/scheduled-scans/services/scheduled-scans.service';
import type { CreateScheduledScanPayload } from '@/features/scheduled-scans/types';
import { extractError } from './shared';
import { useToast } from '@/contexts/toast-context';
import { useAuth } from '@/contexts/auth-context';
import { type ScanMode } from './components/ModeSwitcher';
import { useToolsState } from './components/ToolsPanel';
import { SchedulePanel, getActiveCron } from './components/SchedulePanel';
import { ReviewPanel } from './components/ReviewPanel';
import { PresetPicker, getPreset, PRIMARY_PROFILES } from './components/PresetPicker';
import { useActiveTools } from '@/features/scans/hooks/use-active-tools';
import { useQuota, useOrganizationPolicy } from '@/features/entitlements/hooks/use-organization-policy';
import TargetStep   from './components/TargetStep';
import ToolsStep    from './components/ToolsStep';
import NewScanHeader from './components/NewScanHeader';
import StepBar       from './components/StepBar';
import { cn } from '@/lib/cn';

// ─── Step definitions ─────────────────────────────────────────────────────────

function getSteps(m: ScanMode, isCustom: boolean): string[] {
  if (m === 'schedule') {
    return isCustom
      ? ['Target', 'Recurrence', 'Scan Profile', 'Tool Pipeline', 'Review & Launch']
      : ['Target', 'Recurrence', 'Scan Profile', 'Review & Launch'];
  }
  return isCustom
    ? ['Target', 'Scan Profile', 'Tool Pipeline', 'Review & Launch']
    : ['Target', 'Scan Profile', 'Review & Launch'];
}

// ─── Root Orchestrator ────────────────────────────────────────────────────────

export default function NewScanForm() {
  const router       = useRouter();
  const searchParams = useSearchParams();
  const { isPlatformAdmin } = useAuth();
  const { warning: toastWarning } = useToast();

  // ── Active tools ───────────────────────────────────────────────────────
  const { tools: activeTools, loading: toolsLoading } = useActiveTools();
  const activeToolIds = new Set(activeTools.map(t => t.id));

  // ── Quotas & Entitlements ──────────────────────────────────────────────
  const { quota: dailyQuota } = useQuota('scans_per_day');
  const { quota: monthlyQuota } = useQuota('scans_per_month');
  const { data: policy } = useOrganizationPolicy();

  const isDailyExceeded = !isPlatformAdmin && Boolean(
    dailyQuota &&
    !dailyQuota.unlimited &&
    dailyQuota.remaining !== null &&
    dailyQuota.remaining <= 0
  );
  const isMonthlyExceeded = !isPlatformAdmin && Boolean(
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
  const initPreset = searchParams.get('preset') || 'vuln';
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
        setStep(toolsStepIdx);
      } else {
        setStep(launchStepIdx);
      }
      return;
    }

    if (isToolsStep) {
      if (toolsState.selectedTools.length === 0) return;
      setStep(launchStepIdx);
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
    isLastStep                                                ? (mode === 'schedule' ? 'Deploy Schedule' : 'Launch Scan') :
    (isPresetStep && !isCustomPreset)                         ? 'Review scan'      :
    (isToolsStep)                                             ? 'Review scan'      :
    'Continue';

  const selectedPresetName =
    PRIMARY_PROFILES.find(p => p.id === scanPreset)?.name ??
    getPreset(scanPreset)?.label ??
    scanPreset;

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
    <div className="flex flex-col w-full">
      {/* ── Page Header (Chunk 1) ── */}
      <NewScanHeader mode={mode} onModeChange={handleModeChange} />

      {/* Quota Exceeded Alert Banner */}
      {isQuotaExceeded && (
        <div className="mt-5 p-4 rounded-xl border border-red-500/30 bg-red-500/10 flex items-center justify-between gap-4 shrink-0 shadow-xs">
          <div className="flex items-center gap-3">
            <div className="size-9 rounded-xl bg-red-500/20 text-red-400 flex items-center justify-center shrink-0 border border-red-500/30">
              <WarningCircle size={18} weight="bold" />
            </div>
            <div>
              <p className="text-xs font-bold text-red-400 m-0">
                {isDailyExceeded
                  ? `Daily Scan Limit Reached (${dailyQuota?.used} / ${dailyQuota?.limit} scans used today)`
                  : `Monthly Scan Limit Reached (${monthlyQuota?.used} / ${monthlyQuota?.limit} scans used this month)`}
              </p>
              <p className="text-xs text-text-muted m-0 mt-0.5">
                {isDailyExceeded
                  ? `You have reached your daily scan limit. Please come back tomorrow (quotas reset daily at 00:00 UTC) or upgrade to Pro for higher limits.`
                  : `Your workspace has exhausted its monthly allowance of ${monthlyQuota?.limit} scans. Upgrade your plan to increase scan capacity.`}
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

      {/* ── Stepper Navigation (Chunk 2) ── */}
      <div className="pt-5 pb-5 sm:pt-5.5 sm:pb-5.5 flex items-center justify-center w-full">
        <div className="w-full max-w-[1050px]">
          <StepBar steps={steps} current={step} onStepClick={setStep} />
        </div>
      </div>

      {/* ── Wizard Main Stage & Action Footer ── */}
      <div className="w-full rounded-xl border border-border bg-surface-1 shadow-card overflow-hidden flex flex-col min-h-[460px]">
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

          {isLastStep && (
            <ReviewPanel
              mode={mode}
              target={target}
              targetId={targetId || undefined}
              targets={targets}
              scanPreset={scanPreset}
              activeCron={activeCron}
              selectedTools={toolsState.selectedTools}
              notifyComplete={notifyComplete}  setNotifyComplete={setNotifyComplete}
              notifyFail={notifyFail}          setNotifyFail={setNotifyFail}
              submitError={submitError}
              saveAsTargets={saveAsTargets}    setSaveAsTargets={setSaveAsTargets}
              targetTag={targetTag}            setTargetTag={setTargetTag}
              onEditTarget={() => setStep(0)}
              onEditProfile={() => setStep(presetStepIdx)}
            />
          )}
        </div>

        {/* ── Sticky Action Footer ── */}
        <div className="h-14 shrink-0 border-t border-border bg-card px-6 md:px-8 flex items-center justify-between gap-4">
          {/* Left: Clean Target & Profile Context */}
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
              step === 0 ? (
                <span className="inline-flex items-center gap-1.5 text-text-secondary font-medium">
                  <span className="size-1.5 rounded-full bg-emerald-500" />
                  <span>Target ready</span>
                </span>
              ) : (
                <div className="flex items-center gap-1.5 truncate">
                  <span className="font-mono text-text-primary font-semibold truncate max-w-xs">{target}</span>
                  <span className="text-text-muted">·</span>
                  <span className="font-medium text-text-secondary">{selectedPresetName}</span>
                </div>
              )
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
                className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-3.5 py-2 text-xs font-medium text-text-secondary hover:border-border-strong hover:bg-surface-2 hover:text-text-primary transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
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
                'inline-flex items-center justify-center gap-2 rounded-lg px-6 py-2.5 min-w-[120px] text-xs font-semibold transition-all duration-150 shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2',
                nextDisabled
                  ? 'border border-border bg-surface-2 text-text-disabled cursor-not-allowed opacity-60'
                  : 'border border-transparent bg-primary !text-white hover:bg-primary/90 active:scale-[0.98] cursor-pointer shadow-sm'
              )}
            >
              {loading ? (
                <span className="size-3.5 rounded-full border-2 border-white border-t-transparent animate-spin shrink-0" />
              ) : isLastStep ? (
                <Play size={12} fill="currentColor" className="!text-white shrink-0" />
              ) : null}
              <span className="!text-white font-semibold">{nextLabel}</span>
              {!loading && !isLastStep && <ArrowRight size={13} className="!text-white shrink-0" />}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

