// Path: src/components/new-scan/NewScanForm.tsx
// Authoritative Pentoolkit V2 Scan Wizard Orchestrator (Matching Reference UI media_1787580881374.png)

'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowRight,
  Play,
  WarningCircle,
  Sparkle,
} from '@phosphor-icons/react';
import { ptkClient } from '@/lib/api/client';
import { targetsAPI } from '@/features/targets/services/targets.service';
import { bulkScansAPI } from '@/features/bulk-scans/services/bulk-scans.service';
import { scheduledScansAPI } from '@/features/scheduled-scans/services/scheduled-scans.service';
import { useAuth } from '@/contexts/auth-context';
import { type ScanMode } from './components/ModeSwitcher';
import { useToolsState } from './components/ToolsPanel';
import { SchedulePanel, getActiveCron } from './components/SchedulePanel';
import { ReviewPanel } from './components/ReviewPanel';
import { PresetPicker, getPreset, PRIMARY_PROFILES } from './components/PresetPicker';
import { useScanPresets } from '@/features/scans/hooks/use-scan-presets';
import { useActiveTools } from '@/features/scans/hooks/use-active-tools';
import { useQuota, useOrganizationPolicy } from '@/features/entitlements/hooks/use-organization-policy';
import TargetStep from './components/TargetStep';
import ToolsStep from './components/ToolsStep';
import NewScanHeader from './components/NewScanHeader';
import StepBar from './components/StepBar';
import { cn } from '@/lib/cn';
import { QuotaExhaustedModal } from '@/components/billing/QuotaExhaustedModal';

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

export default function NewScanForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { isPlatformAdmin } = useAuth();

  // Active tools
  const { tools: activeTools, loading: toolsLoading } = useActiveTools();
  const activeToolIds = new Set(activeTools.map((t) => t.id));

  // Quotas & Entitlements
  const { quota: dailyQuota } = useQuota('scans_per_day');
  const { quota: monthlyQuota } = useQuota('scans_per_month');
  const { refetch: refetchPolicy } = useOrganizationPolicy();

  const isDailyExceeded =
    !isPlatformAdmin &&
    Boolean(
      dailyQuota &&
        !dailyQuota.unlimited &&
        dailyQuota.remaining !== null &&
        dailyQuota.remaining <= 0
    );
  const isMonthlyExceeded =
    !isPlatformAdmin &&
    Boolean(
      monthlyQuota &&
        !monthlyQuota.unlimited &&
        monthlyQuota.remaining !== null &&
        monthlyQuota.remaining <= 0
    );

  const isQuotaExceeded = isDailyExceeded || isMonthlyExceeded;

  const isNearDailyQuota =
    !isPlatformAdmin &&
    Boolean(
      dailyQuota &&
        !dailyQuota.unlimited &&
        dailyQuota.remaining !== null &&
        dailyQuota.remaining > 0 &&
        dailyQuota.remaining <= 1
    );

  const [quotaModalOpen, setQuotaModalOpen] = useState(false);
  const [quotaModalType, setQuotaModalType] = useState<
    'daily_scans' | 'monthly_scans' | 'targets_limit' | 'tool_locked'
  >('daily_scans');

  // Mode
  const modeParam = searchParams.get('mode') || searchParams.get('type');
  const initMode = (
    modeParam === 'bulk' ? 'bulk' : modeParam === 'schedule' ? 'schedule' : 'single'
  ) as ScanMode;
  const [mode, setMode] = useState<ScanMode>(initMode);

  // Step state
  const [step, setStep] = useState(0);

  // Target state
  const initTarget = searchParams.get('target') ?? '';
  const initTargetId = searchParams.get('target_id') ?? '';
  const [target, setTarget] = useState(initTarget);
  const [targetId, setTargetId] = useState(initTargetId);
  const [targets, setTargets] = useState('');
  const [targetError, setTargetError] = useState<string | null>(null);

  // Preset state
  const initPreset = searchParams.get('preset') || 'quick';
  const [scanPreset, setScanPreset] = useState(initPreset);
  const scanPresetRef = useRef(initPreset);
  const isCustomPreset = scanPreset === 'custom';
  const steps = getSteps(mode, isCustomPreset);

  // Schedule state
  const [selectedSchedulePreset, setSchedulePreset] = useState('daily_9am');
  const [customCron, setCustomCron] = useState('');
  const [scheduleLabel, setScheduleLabel] = useState('');
  const [recipientEmails, setRecipientEmails] = useState('');
  const activeCron = getActiveCron(selectedSchedulePreset, customCron);

  // Notifications
  const [notifyComplete, setNotifyComplete] = useState(true);
  const [notifyFail, setNotifyFail] = useState(true);

  // Tools state
  const initTools = (searchParams.get('tools')?.split(',').filter(Boolean) ?? []).filter((id) =>
    activeToolIds.has(id)
  );
  const { state: toolsState, handlers: toolsHandlers, getFilteredOptions } = useToolsState(initTools);

  // Submit state
  const [loading, setLoading] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [saveAsTargets, setSaveAsTargets] = useState(false);
  const [targetTag, setTargetTag] = useState('');

  // Step index helpers
  const presetStepIdx = mode === 'schedule' ? 2 : 1;
  const toolsStepIdx = mode === 'schedule' ? (isCustomPreset ? 3 : -1) : isCustomPreset ? 2 : -1;
  const launchStepIdx = steps.length - 1;

  const isScheduleStep = mode === 'schedule' && step === 1;
  const isPresetStep = step === presetStepIdx;
  // Presets hook (Dynamic server-driven presets with fallback)
  const { presets, getPreset: getLivePreset } = useScanPresets();

  const isToolsStep = isCustomPreset && step === toolsStepIdx;
  const isLastStep = step === launchStepIdx;

  const handlePresetSelect = useCallback(
    (presetId: string) => {
      setScanPreset(presetId);
      scanPresetRef.current = presetId;
      if (presetId !== 'custom') {
        const preset = getLivePreset(presetId);
        if (preset) {
          toolsHandlers.onClearAll();
          preset.tools
            .filter((toolId) => activeToolIds.has(toolId))
            .forEach((toolId) => toolsHandlers.onCheck(toolId));
        }
      }
    },
    [toolsHandlers, activeToolIds, getLivePreset]
  );

  const resolvePresetTools = useCallback(
    (presetId: string): string[] => {
      const preset = getLivePreset(presetId);
      if (!preset) return [];
      return preset.tools.filter((id) => activeToolIds.has(id));
    },
    [activeToolIds, getLivePreset]
  );

  const handleModeChange = (m: ScanMode) => {
    setMode(m);
    setStep(0);
    setTargetError(null);
    setSubmitError(null);
  };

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
      const currentPreset = presetOverride ?? scanPreset;

      if (mode === 'single') {
        if (targetId && currentPreset !== 'adaptive') {
          const body: Record<string, unknown> = {
            preset: currentPreset === 'custom' ? 'custom' : currentPreset,
          };
          if (currentPreset === 'custom') body.tools = toolsState.selectedTools;
          if (filteredOptions) body.options = filteredOptions;

          const data = (await targetsAPI.scan(targetId, body)) as any;
          const sid = data?.scan_id ?? data?.id;
          router.push(sid ? `/dashboard/scans/${sid}` : '/dashboard/scans');
          return;
        }

        const body: Record<string, unknown> = {
          target: target.trim(),
          preset: currentPreset === 'custom' ? 'custom' : currentPreset,
        };
        if (currentPreset === 'custom') body.tools = toolsState.selectedTools;
        if (filteredOptions) body.options = filteredOptions;

        const endpoint = currentPreset === 'adaptive' ? '/api/v2/scans/adaptive' : '/api/v2/scans';
        const res = await ptkClient.post(endpoint, body);
        const data = res.data?.data ?? res.data;
        const sid = data?.id ?? data?.scan_id ?? res.data?.scan_id ?? res.data?.id;
        router.push(sid ? `/dashboard/scans/${sid}` : '/dashboard/scans');
        return;
      }

      if (mode === 'bulk') {
        const targetList = targets.split('\n').map((t) => t.trim()).filter(Boolean);
        const toolsToUse = isCustomPreset
          ? toolsState.selectedTools
          : resolvePresetTools(currentPreset);
        const res = await bulkScansAPI.create({
          targets: targetList,
          tools: toolsToUse,
          ...(filteredOptions ? { options: filteredOptions } : {}),
        });
        const bid = res.bulk_scan_id ?? res.id;
        router.push(bid ? `/dashboard/scans/bulk/${bid}` : '/dashboard/scans');
        return;
      }

      if (mode === 'schedule') {
        const targetList = targets.split('\n').map((t) => t.trim()).filter(Boolean);
        const isMulti = targetList.length > 1;
        const toolsToUse = isCustomPreset
          ? toolsState.selectedTools
          : resolvePresetTools(currentPreset);
        const primaryTarget = target.trim() || (targetList.length > 0 ? targetList[0] : '');
        const autoName = `${currentPreset.toUpperCase()} Scan - ${isMulti ? `${targetList.length} Targets` : primaryTarget}`;

        const parsedRecipients = recipientEmails
          .split(/[\n,;]+/)
          .map((e: string) => e.trim().toLowerCase())
          .filter((e: string) => e.includes('@') && e.includes('.'));

        const schedPayload: any = {
          label: scheduleLabel.trim() || autoName,
          target: isMulti ? targetList[0] : primaryTarget,
          targets: isMulti ? targetList : undefined,
          cron_expression: activeCron,
          preset_key: selectedSchedulePreset !== 'custom' ? selectedSchedulePreset : undefined,
          tools: toolsToUse,
          options: {
            ...(filteredOptions || {}),
            scan_preset: currentPreset,
          },
          notify_on_complete: notifyComplete,
          notify_on_failure: notifyFail,
          recipient_emails: parsedRecipients.length > 0 ? parsedRecipients : undefined,
        };
        const res = await scheduledScansAPI.create(schedPayload);
        router.push(res?.id ? `/dashboard/scheduled-scans/${res.id}` : '/dashboard/scheduled-scans');
        return;
      }
    } catch (err: any) {
      setSubmitError(err?.response?.data?.message || err?.message || 'Failed to initiate scan.');
    } finally {
      setLoading(false);
    }
  };

  const handleNext = async (explicitTarget?: string) => {
    if (step === 0) {
      if (explicitTarget) {
        setTarget(explicitTarget);
        setTargets(explicitTarget);
      }
      const currentTarget = (explicitTarget || target).trim();
      const currentTargets = (explicitTarget || targets).trim();
      const currentTargetList = currentTargets.split('\n').map((t) => t.trim()).filter(Boolean);

      if (!currentTarget && currentTargetList.length === 0) {
        setTargetError('Please provide at least one target to continue.');
        return;
      }
      setTargetError(null);
      setStep(mode === 'schedule' ? 1 : presetStepIdx);
      return;
    }

    if (isScheduleStep) {
      if (!activeCron.trim()) return;
      setStep(presetStepIdx);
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

  const nextDisabled =
    loading ||
    isQuotaExceeded ||
    (isPresetStep && toolsLoading) ||
    (step === 0 && !target.trim() && !targets.trim()) ||
    (mode === 'schedule' && step === 1 && !activeCron.trim()) ||
    (isToolsStep && toolsState.selectedTools.length === 0);

  const nextLabel = loading
    ? 'Launching...'
    : isQuotaExceeded
    ? 'Quota Reached'
    : isPresetStep && toolsLoading
    ? 'Loading tools...'
    : isLastStep
    ? mode === 'schedule'
      ? 'Deploy Schedule'
      : 'Launch Scan'
    : step === 0
    ? mode === 'schedule'
      ? 'Continue to Recurrence'
      : 'Continue to Scan Profile'
    : isPresetStep && !isCustomPreset
    ? 'Continue to Review & Launch'
    : isToolsStep
    ? 'Continue to Review & Launch'
    : 'Continue';

  const targetCount = targets.split('\n').filter((t) => t.trim()).length || (target.trim() ? 1 : 0);

  // Global Keyboard Shortcuts (Enter advances only on step > 0, Escape goes back)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const activeTag = (document.activeElement as HTMLElement)?.tagName?.toLowerCase();
      if (e.key === 'Enter') {
        if (activeTag === 'input' || activeTag === 'textarea') return;
        if (step > 0 && !nextDisabled) {
          e.preventDefault();
          handleNext();
        }
      } else if (e.key === 'Escape' && step > 0) {
        e.preventDefault();
        setStep((prev) => Math.max(0, prev - 1));
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [step, nextDisabled]);

  return (
    <div className="flex flex-col gap-4 w-full pb-4">
      {/* ── 1. Page Header (Matching Image) ── */}
      <NewScanHeader mode={mode} onModeChange={handleModeChange} />

      {/* Near Quota Warning Banner */}
      {isNearDailyQuota && !isQuotaExceeded && (
        <div className="w-full rounded-2xl border border-amber-500/30 bg-[var(--bg-card)] p-3.5 sm:p-4 shadow-xs flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="size-9 rounded-xl bg-amber-500/15 text-amber-400 flex items-center justify-center shrink-0">
              <WarningCircle size={18} weight="fill" />
            </div>
            <div>
              <h3 className="text-xs sm:text-sm font-bold text-[var(--text-primary)] m-0">Approaching Daily Scan Limit</h3>
              <p className="text-[11px] text-[var(--text-muted)] mt-0.5 m-0">1 scan remaining today. Upgrade to Pro for unlimited execution.</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              setQuotaModalType('daily_scans');
              setQuotaModalOpen(true);
            }}
            className="px-3.5 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold shadow-xs cursor-pointer"
          >
            Upgrade Plan
          </button>
        </div>
      )}

      {/* ── 2. Stepper Bar (Matching Reference Layout) ── */}
      <div className="py-1">
        <StepBar steps={steps} current={step} onStepClick={(s) => setStep(s)} />
      </div>

      {/* ── 3. Step Stage & Two-Column Grid ── */}
      <div className="w-full space-y-4">
        {step === 0 && (
          <TargetStep
            mode={mode}
            target={target}
            setTarget={setTarget}
            targets={targets}
            setTargets={setTargets}
            error={targetError}
            clearError={() => setTargetError(null)}
            onTargetSelect={(h, id) => {
              setTarget(h);
              setTargetId(id);
            }}
            onSubmit={handleNext}
          />
        )}

        {isScheduleStep && (
          <SchedulePanel
            selectedPreset={selectedSchedulePreset}
            setPreset={setSchedulePreset}
            customCron={customCron}
            setCustomCron={setCustomCron}
            scheduleLabel={scheduleLabel}
            setScheduleLabel={setScheduleLabel}
            recipientEmails={recipientEmails}
            setRecipientEmails={setRecipientEmails}
            notifyOnComplete={notifyComplete}
            setNotifyOnComplete={setNotifyComplete}
            notifyOnFailure={notifyFail}
            setNotifyOnFailure={setNotifyFail}
          />
        )}

        {isPresetStep && (
          <PresetPicker
            selectedPreset={scanPreset}
            onSelect={handlePresetSelect}
            targetCount={targetCount}
            stepLabel={mode === 'schedule' ? 'Step 3' : 'Step 2'}
            targetId={targetId || undefined}
            target={target || (targets.trim() ? `${targets.split('\n').filter(Boolean).length} targets` : undefined)}
            onEditTarget={() => setStep(0)}
            presets={presets}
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
            scheduleLabel={scheduleLabel}
            recipientEmails={recipientEmails}
            setRecipientEmails={setRecipientEmails}
            notifyComplete={notifyComplete}
            setNotifyComplete={setNotifyComplete}
            notifyFail={notifyFail}
            setNotifyFail={setNotifyFail}
            submitError={submitError}
            saveAsTargets={saveAsTargets}
            setSaveAsTargets={setSaveAsTargets}
            targetTag={targetTag}
            setTargetTag={setTargetTag}
            onEditTarget={() => setStep(0)}
            onEditProfile={() => setStep(presetStepIdx)}
            onEditSchedule={() => setStep(1)}
          />
        )}

        {/* ── 4. Floating / Sticky Action Footer ── */}
        <div className="sticky bottom-3 z-30 p-3.5 sm:p-4 border border-[var(--border-default)] bg-[var(--bg-card)]/90 backdrop-blur-md rounded-2xl flex items-center justify-between gap-4 shadow-xl">
          <Link
            href="/dashboard/scans"
            className="px-4 sm:px-5 py-2 sm:py-2.5 rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-xs font-bold text-[var(--text-primary)] transition cursor-pointer shadow-2xs"
          >
            Cancel
          </Link>

          <div className="flex items-center gap-2.5">
            {step > 0 && (
              <button
                type="button"
                onClick={() => setStep(step - 1)}
                className="inline-flex items-center gap-1.5 px-3.5 sm:px-4 py-2 sm:py-2.5 rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-xs font-bold text-[var(--text-secondary)] transition cursor-pointer"
              >
                <ArrowLeft size={14} />
                <span>Back</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => handleNext()}
              disabled={nextDisabled}
              className={cn(
                'inline-flex items-center justify-center gap-2 rounded-xl px-5 sm:px-6 py-2 sm:py-2.5 text-xs font-bold transition-all shadow-md cursor-pointer',
                nextDisabled
                  ? 'border border-[var(--border-default)] bg-[var(--bg-elevated)] text-[var(--text-muted)] cursor-not-allowed opacity-50 shadow-none'
                  : 'bg-gradient-to-r from-indigo-500 to-violet-600 hover:from-indigo-400 hover:to-violet-500 text-white shadow-indigo-500/25 active:scale-[0.98]'
              )}
            >
              {loading ? (
                <span className="size-3.5 rounded-full border-2 border-white border-t-transparent animate-spin shrink-0" />
              ) : isLastStep ? (
                <Play size={13} className="text-white shrink-0 fill-current" />
              ) : null}
              <span className="text-white font-bold">{nextLabel}</span>
              {!loading && !isLastStep && <ArrowRight size={14} className="text-white shrink-0" />}
            </button>
          </div>
        </div>
      </div>

      {/* Quota Exhausted Modal */}
      <QuotaExhaustedModal
        isOpen={quotaModalOpen}
        onClose={() => setQuotaModalOpen(false)}
        quotaType={quotaModalType}
        onSuccess={() => {
          refetchPolicy();
          setQuotaModalOpen(false);
        }}
      />
    </div>
  );
}
