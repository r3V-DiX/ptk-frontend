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
import TargetStep, { classifyTarget } from './components/TargetStep';
import { extractApiError, extractApiErrorDetails } from '@/lib/utils/api-error';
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
  const rawInitPreset = searchParams.get('preset') || 'quick';
  const initPreset = !isPlatformAdmin && rawInitPreset === 'custom' ? 'quick' : rawInitPreset;
  const [scanPreset, setScanPreset] = useState(initPreset);
  const scanPresetRef = useRef(initPreset);
  const isCustomPreset = Boolean(isPlatformAdmin && scanPreset === 'custom');
  const steps = getSteps(mode, isCustomPreset);

  useEffect(() => {
    if (!isPlatformAdmin && scanPreset === 'custom') {
      setScanPreset('quick');
      scanPresetRef.current = 'quick';
    }
  }, [isPlatformAdmin, scanPreset]);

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
  const [submitErrorRaw, setSubmitErrorRaw] = useState<unknown>(null);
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
      const effPreset = !isPlatformAdmin && presetId === 'custom' ? 'quick' : presetId;
      setScanPreset(effPreset);
      scanPresetRef.current = effPreset;
      if (effPreset !== 'custom') {
        const preset = getLivePreset(effPreset);
        if (preset) {
          toolsHandlers.onClearAll();
          preset.tools
            .filter((toolId) => activeToolIds.has(toolId))
            .forEach((toolId) => toolsHandlers.onCheck(toolId));
        }
      }
    },
    [toolsHandlers, activeToolIds, getLivePreset, isPlatformAdmin]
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
    setSubmitErrorRaw(null);
  };

  const handleSubmit = async (presetOverride?: string) => {
    setLoading(true);
    setSubmitError(null);
    setSubmitErrorRaw(null);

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

      const targetList = targets.split('\n').map((t) => t.trim()).filter(Boolean);
      const isBulk = mode === 'bulk' || (mode !== 'schedule' && targetList.length > 1);

      if (mode === 'single' && !isBulk) {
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

      if (isBulk) {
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
    } catch (err: unknown) {
      const details = extractApiErrorDetails(err);
      let errorMsg = extractApiError(err, 'Failed to initiate scan.');

      // Prefer specific backend detail over generic CODE_MESSAGES fallback
      if (details.detail && !details.detail.includes('targets are invalid')) {
        errorMsg = details.detail;
      }

      if (details.detail && details.detail.includes('targets are invalid')) {
        const targetReasonRegex = /['"]target['"]:\s*['"]([^'"]+)['"],\s*['"]reason['"]:\s*['"]([^'"]+)['"]/g;
        const matches = Array.from(details.detail.matchAll(targetReasonRegex));
        if (matches.length > 0) {
          const count = matches.length;
          const preview = matches.slice(0, 3).map((m) => `"${m[1]}" (${m[2]})`).join(', ');
          const more = count > 3 ? ` and ${count - 3} more` : '';
          errorMsg = `One or more targets are invalid (${count}): ${preview}${more}. Please return to the Target step to fix or remove invalid entries before launching.`;
        } else {
          errorMsg = `${details.detail}. Please return to the Target step to fix invalid entries before launching.`;
        }
      } else if (details.errors && details.errors.length > 0) {
        const firstErr = details.errors[0];
        const fieldPrefix = firstErr.field ? `${firstErr.field}: ` : '';
        errorMsg = `${fieldPrefix}${firstErr.message || 'Validation failed.'}. Please review your inputs before launching.`;
      }

      setSubmitError(errorMsg);
      setSubmitErrorRaw(err);
      if (details.status_code === 403 || errorMsg.toLowerCase().includes('target') || errorMsg.toLowerCase().includes('verified')) {
        setTargetError(errorMsg);
      }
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

      const isBulk = mode !== 'schedule' && (mode === 'bulk' || currentTargetList.length > 1);

      if (isBulk) {
        if (currentTargetList.length < 2) {
          setTargetError(
            'Multiple (Bulk) scan mode requires at least 2 targets. Please enter 2 or more targets (one per line) or switch to Single target mode.'
          );
          return;
        }

        if (currentTargetList.length > 500) {
          setTargetError(
            `Maximum 500 targets allowed per bulk scan (${currentTargetList.length} provided). Please reduce the target count before continuing.`
          );
          return;
        }

        const invalidTargets = currentTargetList.filter((t) => !classifyTarget(t)?.isValid);
        if (invalidTargets.length > 0) {
          const count = invalidTargets.length;
          if (count === 1) {
            setTargetError(
              `Invalid target format: "${invalidTargets[0]}". Each target must be a valid domain, IP address, CIDR range, or URL. Please fix or remove this entry before continuing.`
            );
          } else {
            const preview = invalidTargets.slice(0, 3).map((t) => `"${t}"`).join(', ');
            const more = count > 3 ? ` and ${count - 3} more` : '';
            setTargetError(
              `${count} invalid targets detected: ${preview}${more}. Each target must be a valid domain, IP address, CIDR range, or URL. Please fix or remove invalid entries before continuing.`
            );
          }
          return;
        }

        setMode('bulk');
      } else if (mode !== 'schedule') {
        setMode('single');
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

      {/* Quota Exceeded Alert Banner */}
      {isQuotaExceeded && (
        <div className="w-full rounded-2xl border border-[var(--danger-border)] bg-[var(--bg-card)] p-4 sm:p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4 relative overflow-hidden">
          <div className="flex items-start sm:items-center gap-3.5">
            <div className="size-10 rounded-xl bg-[var(--danger-dim)] text-[var(--danger-text)] flex items-center justify-center shrink-0 mt-0.5 sm:mt-0">
              <WarningCircle size={22} weight="fill" />
            </div>
            <div className="space-y-1">
              <div className="flex items-center gap-2.5 flex-wrap">
                <h3 className="text-sm sm:text-base font-bold text-[var(--text-primary)] m-0">
                  {isDailyExceeded ? 'Daily Scan Limit Reached' : 'Monthly Scan Limit Reached'}
                </h3>
                <span className="px-2.5 py-0.5 rounded-full bg-[var(--danger-dim)] text-[var(--danger-text)] border border-[var(--danger-border)] font-mono text-xs font-bold">
                  {isDailyExceeded
                    ? `${dailyQuota?.used ?? 0} / ${dailyQuota?.limit ?? 0} scans`
                    : `${monthlyQuota?.used ?? 0} / ${monthlyQuota?.limit ?? 0} scans`}
                </span>
              </div>
              <p className="text-xs text-[var(--text-muted)] m-0 leading-relaxed">
                {isDailyExceeded
                  ? `You have reached your limit of ${dailyQuota?.used ?? 0} / ${dailyQuota?.limit ?? 0} scans for today. Daily quota resets at 00:00 UTC. Upgrade your plan for higher or unlimited scan capacity.`
                  : `You have reached your limit of ${monthlyQuota?.used ?? 0} / ${monthlyQuota?.limit ?? 0} scans for this billing cycle. Monthly quota resets on the 1st of next month. Upgrade your plan for higher scan limits.`}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2.5 self-end sm:self-center shrink-0">
            <button
              type="button"
              onClick={() => {
                setQuotaModalType(isDailyExceeded ? 'daily_scans' : 'monthly_scans');
                setQuotaModalOpen(true);
              }}
              className="px-4 py-2 rounded-xl bg-[var(--danger)] hover:opacity-90 text-white text-xs font-bold shadow-xs cursor-pointer transition-all flex items-center gap-1.5"
            >
              <Sparkle size={14} weight="fill" />
              <span>Upgrade Plan</span>
            </button>
          </div>
        </div>
      )}

      {/* Near Quota Warning Banner */}
      {isNearDailyQuota && !isQuotaExceeded && (
        <div className="w-full rounded-2xl border border-[var(--sev-medium-border)] bg-[var(--bg-card)] p-3.5 sm:p-4 shadow-xs flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="size-9 rounded-xl bg-[var(--sev-medium-bg)] text-[var(--sev-medium-text)] flex items-center justify-center shrink-0">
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
            className="px-3.5 py-1.5 rounded-xl bg-[var(--sev-medium)] hover:opacity-90 text-white text-xs font-bold shadow-xs cursor-pointer"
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
            onScopeModeChange={(newScope) => {
              if (mode !== 'schedule') {
                setMode(newScope === 'multiple' ? 'bulk' : 'single');
              }
            }}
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
            isPlatformAdmin={isPlatformAdmin}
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
            submitErrorRaw={submitErrorRaw}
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
        <div className="sticky bottom-3 z-30 p-3 sm:p-3.5 border border-[var(--border-default)] bg-[var(--bg-card)]/95 backdrop-blur-md rounded-2xl flex items-center justify-between gap-4 shadow-xl">
          <Link
            href="/dashboard/scans"
            className="px-4 py-2 rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition cursor-pointer shadow-2xs no-underline"
          >
            Cancel
          </Link>

          {/* Central Contextual Status Badge */}
          <div className="hidden md:flex items-center gap-2 text-xs">
            {step === 0 ? (
              target || targets.trim() ? (
                <span className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--text-secondary)]">
                  <span className="size-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  <span>Target defined: <strong className="font-mono text-[var(--text-primary)]">{target || `${targets.split('\n').filter(Boolean).length} targets`}</strong></span>
                </span>
              ) : (
                <span className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--text-muted)]">
                  <span className="size-1.5 rounded-full bg-[var(--text-muted)]" />
                  <span>Step 1 of {steps.length}: Enter a target scope to continue</span>
                </span>
              )
            ) : isPresetStep ? (
              <span className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--text-secondary)]">
                <span>Profile: <strong className="text-[var(--accent-primary-text)] font-semibold">{scanPreset.toUpperCase()}</strong> · Step {step + 1} of {steps.length}</span>
              </span>
            ) : (
              <span className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--text-secondary)]">
                <span>Step {step + 1} of {steps.length}: {steps[step]}</span>
              </span>
            )}
          </div>

          <div className="flex items-center gap-2.5">
            {step > 0 && (
              <button
                type="button"
                onClick={() => setStep(step - 1)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition cursor-pointer"
              >
                <ArrowLeft size={13} />
                <span>Back</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => handleNext()}
              disabled={nextDisabled}
              className={cn(
                'inline-flex items-center justify-center gap-2 rounded-xl px-5 py-2 text-xs font-semibold transition-all shadow-2xs cursor-pointer',
                nextDisabled
                  ? 'border border-[var(--border-default)] bg-[var(--bg-elevated)] text-[var(--text-muted)] cursor-not-allowed shadow-none'
                  : 'bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] active:bg-[var(--accent-secondary)] text-white shadow-md active:scale-[0.98]'
              )}
            >
              {loading ? (
                <span className="size-3.5 rounded-full border-2 border-white border-t-transparent animate-spin shrink-0" />
              ) : isLastStep ? (
                <Play size={13} className="text-white shrink-0 fill-current" />
              ) : null}
              <span className="text-white font-semibold">{nextLabel}</span>
              {!loading && !isLastStep && <ArrowRight size={13} className="text-white shrink-0" />}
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
