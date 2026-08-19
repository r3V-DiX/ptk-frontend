'use client';
// Path: src/components/new-scan/NewScanForm.tsx
// Orchestrator: state management, handlers, step routing, submit workflow.

import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import {
  ArrowLeft,
  Crosshair,
  Stack,
  Clock,
  Check,
  CaretRight,
  Terminal,
  Copy,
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
    <div className="flex items-center gap-1 rounded-xl border border-border bg-surface-1 p-1">
      {MODES.map(m => {
        const active = mode === m.id;
        const IconComponent = m.icon;
        return (
          <button
            key={m.id}
            type="button"
            onClick={() => onChange(m.id)}
            className={cn(
              'inline-flex h-7 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition-all duration-150',
              active
                ? 'bg-card text-primary shadow-sm ring-1 ring-border'
                : 'text-text-secondary hover:bg-surface-2 hover:text-text-primary'
            )}
          >
            <IconComponent size={14} weight={active ? 'bold' : 'regular'} />
            <span className="hidden sm:inline">{m.label}</span>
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
                'inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs transition-colors',
                done ? 'cursor-pointer hover:bg-surface-2 text-text-secondary' : 'cursor-default',
                active ? 'font-bold text-primary bg-primary/10 border border-primary/25 shadow-sm' : 'text-text-muted opacity-80'
              )}
            >
              <span
                className={cn(
                  'flex size-4 items-center justify-center rounded-full text-[10px] font-bold font-mono transition-colors',
                  done ? 'bg-primary text-text-inverse' : active ? 'bg-primary text-text-inverse' : 'bg-surface-2 text-text-muted border border-border'
                )}
              >
                {done ? <Check size={10} weight="bold" /> : i + 1}
              </span>
              <span className="hidden md:inline font-medium">{label}</span>
            </button>
            {i < steps.length - 1 && (
              <CaretRight size={11} className="text-border shrink-0" />
            )}
          </React.Fragment>
        );
      })}
    </div>
  );
}

// ─── Bottom Context Strip ─────────────────────────────────────────────────────

function ContextStrip({
  target,
  targets,
  mode,
  selectedTools,
  preset,
}: {
  target: string;
  targets: string;
  mode: ScanMode;
  selectedTools: string[];
  preset: string;
}) {
  const toast = useToast();
  const targetCount = targets.split('\n').filter((t) => t.trim()).length;
  const targetVal =
    mode === 'bulk'
      ? (targetCount > 0 ? `${targetCount} target${targetCount !== 1 ? 's' : ''}` : null)
      : (target.trim() || null);
  const toolsVal = selectedTools.length > 0 ? `${selectedTools.length} tools` : null;

  const cliCmd = useMemo(() => {
    if (mode === 'bulk') {
      return `ptk scan bulk --targets "targets.txt" --preset ${preset}`;
    }
    if (mode === 'schedule') {
      return `ptk schedule create --target "${target || 'example.com'}" --preset ${preset}`;
    }
    return `ptk scan create --target "${target || 'example.com'}" --preset ${preset}`;
  }, [mode, target, preset]);

  const copyCli = () => {
    navigator.clipboard.writeText(cliCmd);
    toast.success('CLI command copied to clipboard');
  };

  return (
    <div className="flex items-center gap-2 text-xs flex-wrap">
      {/* Target Pill */}
      <div className={cn(
        'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-xs font-mono',
        targetVal
          ? 'border-border bg-surface-1 text-text-primary font-semibold'
          : 'border-dashed border-border bg-surface-1/50 text-text-muted'
      )}>
        <Crosshair size={13} className={targetVal ? 'text-primary' : 'text-text-muted'} />
        <span className="truncate max-w-[200px]">{targetVal ?? 'No target specified'}</span>
      </div>

      {/* Mode Badge */}
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-border bg-surface-1 text-[11px] font-semibold text-text-secondary capitalize">
        {mode === 'schedule' ? 'Schedule' : `${mode} Scan`}
      </span>

      {/* Profile Badge */}
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-primary/20 bg-primary/10 text-[11px] font-semibold text-primary capitalize">
        {preset} Profile
      </span>

      {toolsVal && (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-border bg-surface-1 text-[11px] font-mono text-text-muted">
          {toolsVal}
        </span>
      )}

      {target.trim() && (
        <button
          type="button"
          onClick={copyCli}
          title={`Copy CLI invocation:\n${cliCmd}`}
          className="ml-1 inline-flex items-center gap-1.5 rounded-md border border-border bg-surface-1 px-2.5 py-1 font-mono text-[11px] text-text-secondary hover:border-primary hover:text-primary hover:bg-surface-2 transition-colors"
        >
          <Terminal size={12} />
          <span>Copy CLI</span>
        </button>
      )}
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
    (isPresetStep && toolsLoading) ||
    (step === 0 && (mode === 'bulk'
      ? targets.split('\n').filter(t => t.trim()).length === 0
      : !target.trim())) ||
    (mode === 'schedule' && step === 1 && !activeCron.trim()) ||
    (isToolsStep && toolsState.selectedTools.length === 0);

  const nextLabel =
    loading                                                   ? 'Launching...'     :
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
      if (e.key === 'Enter' && (e.metaKey || e.ctrlKey || (e.target as HTMLElement)?.tagName === 'INPUT')) {
        if (!nextDisabled) {
          e.preventDefault();
          handleNext();
        }
      } else if (e.key === 'Escape' && step > 0) {
        e.preventDefault();
        setStep(prev => Math.max(0, prev - 1));
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [nextDisabled, handleNext, step]);

  // ── Render ─────────────────────────────────────────────────────────────
  return (
    <div className="flex flex-col h-full overflow-hidden bg-surface-1">
      {/* ── Wizard header ── */}
      <div className="h-14 shrink-0 flex items-center justify-between px-5 md:px-7 border-b border-border bg-card gap-4">
        {/* Left: back link + title + mode toggle */}
        <div className="flex items-center gap-3 md:gap-4 min-w-0">
          <Link
            href="/dashboard/scans"
            aria-label="Back to scans"
            className="inline-flex size-8 items-center justify-center rounded-lg border border-border text-text-muted hover:text-text-primary hover:bg-surface-2 transition-colors shrink-0"
          >
            <ArrowLeft size={16} />
          </Link>
          <span className="text-sm font-bold text-text-primary tracking-tight hidden sm:inline shrink-0">
            Launch Scan
          </span>
          <div className="w-px h-5 bg-border hidden sm:block shrink-0" />
          <InlineModeToggle mode={mode} onChange={handleModeChange} />
        </div>

        {/* Right: interactive step breadcrumbs */}
        <StepBreadcrumbs steps={steps} current={step} onStepClick={setStep} />
      </div>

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

      {/* ── Wizard Action Bar ── */}
      <div className="h-14 shrink-0 flex items-center justify-between px-5 md:px-7 border-t border-border bg-card gap-4">
        {/* Left: Context strip */}
        <ContextStrip
          target={target}
          targets={targets}
          mode={mode}
          selectedTools={toolsState.selectedTools}
          preset={scanPreset}
        />

        {/* Center: Submit error if any on preset step */}
        {submitError && isPresetStep && (
          <p className="text-xs text-red-400 font-medium truncate max-w-xs">
            {submitError}
          </p>
        )}

        {/* Right: Navigation Actions */}
        <div className="flex items-center gap-2 shrink-0">
          {step > 0 && (
            <button
              type="button"
              onClick={() => setStep(step - 1)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-card px-3.5 py-1.5 text-xs font-semibold text-text-secondary hover:border-border-strong hover:bg-surface-2 hover:text-text-primary transition-colors"
            >
              <ArrowLeft size={13} />
              Back
            </button>
          )}
          <button
            type="button"
            onClick={handleNext}
            disabled={nextDisabled}
            className={cn(
              'inline-flex items-center gap-2 rounded-xl px-5 py-2 text-xs font-bold transition-all shadow-sm',
              nextDisabled
                ? 'border border-border bg-surface-2 text-text-disabled cursor-not-allowed opacity-60'
                : 'border border-transparent bg-primary text-text-inverse hover:brightness-110 active:scale-[0.98]'
            )}
          >
            {loading ? (
              <span className="size-3 rounded-full border-2 border-current border-t-transparent animate-spin" />
            ) : null}
            {nextLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

