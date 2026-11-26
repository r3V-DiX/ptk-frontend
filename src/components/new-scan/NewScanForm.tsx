// Path: src/components/new-scan/NewScanForm.tsx
// Authoritative Pentoolkit V2 Scan Wizard Orchestrator (Matching Reference UI media_1787580881374.png)

'use client';

import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import {
  WarningCircle,
  Sparkle,
} from '@phosphor-icons/react';
import { ArrowLeft, ArrowRight, Rocket } from 'lucide-react';
import { ptkClient } from '@/lib/api/client';
import { targetsAPI } from '@/features/targets/services/targets.service';
import { bulkScansAPI } from '@/features/bulk-scans/services/bulk-scans.service';
import { scheduledScansAPI } from '@/features/scheduled-scans/services/scheduled-scans.service';
import { useAuth } from '@/contexts/auth-context';
import { type ScanMode } from './components/ModeSwitcher';
import { useToolsState } from './components/ToolsPanel';
import { SchedulePanel, getActiveCron } from './components/SchedulePanel';
import { ReviewPanel } from './components/ReviewPanel';
import {
  PresetPicker,
  CORE_PROFILES,
  SPECIALIZED_PRESETS,
} from './components/PresetPicker';
import { useScanPresets } from '@/features/scans/hooks/use-scan-presets';
import { useActiveTools } from '@/features/scans/hooks/use-active-tools';
import { useQuota, useOrganizationPolicy } from '@/features/entitlements/hooks/use-organization-policy';
import TargetStep, { classifyTarget } from './components/TargetStep';
import { extractApiError, extractApiErrorDetails } from '@/lib/utils/api-error';
import NewScanHeader from './components/NewScanHeader';
import { cn } from '@/lib/cn';
import { QuotaExhaustedModal } from '@/components/billing/QuotaExhaustedModal';
import './target-scope.css';

function getSteps(m: ScanMode): string[] {
  if (m === 'schedule') {
    return ['Target', 'Recurrence', 'Scan Profile', 'Review & Launch'];
  }
  return ['Target', 'Scan Profile', 'Review & Launch'];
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
  const initPreset = rawInitPreset;
  const [scanPreset, setScanPreset] = useState(initPreset);
  const scanPresetRef = useRef(initPreset);
  const steps = getSteps(mode);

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
  const launchStepIdx = steps.length - 1;

  const isScheduleStep = mode === 'schedule' && step === 1;
  const isPresetStep = step === presetStepIdx;
  const isToolsStep = false;
  const isLastStep = step === launchStepIdx;

  // Presets hook (Dynamic server-driven presets with fallback)
  const { presets, getPreset: getLivePreset } = useScanPresets();

  // Populate initial tools on load if starting on a preset
  useEffect(() => {
    if (toolsState.selectedTools.length === 0 && scanPreset !== 'custom') {
      const def = CORE_PROFILES.find((p) => p.id === scanPreset) || SPECIALIZED_PRESETS.find((p) => p.id === scanPreset);
      const livePreset = getLivePreset(scanPreset);
      const toolsToSet = livePreset?.tools || def?.moduleIds || [];
      toolsToSet.forEach((toolId) => toolsHandlers.onCheck(toolId));
    }
  }, [scanPreset, toolsState.selectedTools.length, getLivePreset, toolsHandlers]);

  const handlePresetSelect = useCallback(
    (presetId: string) => {
      setScanPreset(presetId);
      scanPresetRef.current = presetId;

      if (presetId !== 'custom') {
        const livePreset = getLivePreset(presetId);
        const def = CORE_PROFILES.find((p) => p.id === presetId) || SPECIALIZED_PRESETS.find((p) => p.id === presetId);
        const toolsToSet = livePreset?.tools || def?.moduleIds || [];
        toolsHandlers.onClearAll();
        toolsToSet
          .filter((toolId) => activeToolIds.size === 0 || activeToolIds.has(toolId))
          .forEach((toolId) => toolsHandlers.onCheck(toolId));
      }
    },
    [toolsHandlers, activeToolIds, getLivePreset]
  );

  const resolvePresetTools = useCallback(
    (presetId: string): string[] => {
      if (presetId === 'custom') return toolsState.selectedTools;
      const preset = getLivePreset(presetId);
      if (!preset) return [];
      return preset.tools.filter((id) => activeToolIds.has(id));
    },
    [activeToolIds, getLivePreset, toolsState.selectedTools]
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
            preset: currentPreset,
          };
          if (currentPreset === 'custom') {
            body.tools = toolsState.selectedTools;
          }
          if (filteredOptions) body.options = filteredOptions;

          const data = (await targetsAPI.scan(targetId, body)) as any;
          const sid = data?.scan_id ?? data?.id;
          router.push(sid ? `/dashboard/scans/${sid}` : '/dashboard/scans');
          return;
        }

        const body: Record<string, unknown> = {
          target: target.trim(),
          preset: currentPreset,
        };
        if (currentPreset === 'custom') {
          body.tools = toolsState.selectedTools;
        }
        if (filteredOptions) body.options = filteredOptions;

        const endpoint = currentPreset === 'adaptive' ? '/api/v2/scans/adaptive' : '/api/v2/scans';
        const res = await ptkClient.post(endpoint, body);
        const data = res.data?.data ?? res.data;
        const sid = data?.id ?? data?.scan_id ?? res.data?.scan_id ?? res.data?.id;
        router.push(sid ? `/dashboard/scans/${sid}` : '/dashboard/scans');
        return;
      }

      if (isBulk) {
        const toolsToUse = currentPreset === 'custom'
          ? toolsState.selectedTools
          : resolvePresetTools(currentPreset);
        // `profile` only labels the bulk scan; `options.preset` would change how the backend runs each child.
        const bulkOptions = { ...filteredOptions, ...(currentPreset ? { profile: currentPreset } : {}) };
        const res = await bulkScansAPI.create({
          targets: targetList,
          tools: toolsToUse,
          ...(Object.keys(bulkOptions).length ? { options: bulkOptions } : {}),
        });
        const bid = res.bulk_scan_id ?? res.id;
        router.push(bid ? `/dashboard/scans/bulk/${bid}` : '/dashboard/scans');
        return;
      }

      if (mode === 'schedule') {
        const targetList = targets.split('\n').map((t) => t.trim()).filter(Boolean);
        const isMulti = targetList.length > 1;
        const toolsToUse = currentPreset === 'custom'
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
      setStep(launchStepIdx);
      return;
    }

    if (isLastStep) {
      await handleSubmit(scanPresetRef.current);
    }
  };

  const selectedToolsCount = toolsState.selectedTools.length;

  const nextDisabled =
    loading ||
    isQuotaExceeded ||
    (isPresetStep && toolsLoading) ||
    (isPresetStep && selectedToolsCount === 0) ||
    (step === 0 && !target.trim() && !targets.trim()) ||
    (mode === 'schedule' && step === 1 && !activeCron.trim());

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
            : isPresetStep
              ? 'Continue to Review & Launch'
              : 'Continue';

  const targetCount = targets.split('\n').filter((t) => t.trim()).length || (target.trim() ? 1 : 0);

  // Step 2 Readiness calculations for footer indicator
  const step2Status = useMemo(() => {
    if (selectedToolsCount === 0) return 'error';
    return 'ready';
  }, [selectedToolsCount]);

  const step2ReadinessLabel = useMemo(() => {
    if (selectedToolsCount === 0) return 'Select at least 1 tool';
    if (scanPreset === 'custom') {
      return `Profile: CUSTOM (${selectedToolsCount} tools) · Step ${step + 1} of ${steps.length}`;
    }
    const profileDef =
      CORE_PROFILES.find((p) => p.id === scanPreset) ||
      SPECIALIZED_PRESETS.find((p) => p.id === scanPreset);
    const pName = profileDef?.name.toUpperCase() || scanPreset.toUpperCase();
    return `Profile: ${pName} · Step ${step + 1} of ${steps.length}`;
  }, [selectedToolsCount, scanPreset, step, steps.length]);

  const prevStep2ReadyRef = useRef(step2Status === 'ready');
  useEffect(() => {
    if (!prevStep2ReadyRef.current && step2Status === 'ready' && isPresetStep) {
      setShouldFlashReady(true);
      const timer = setTimeout(() => setShouldFlashReady(false), 900);
      return () => clearTimeout(timer);
    }
    prevStep2ReadyRef.current = step2Status === 'ready';
  }, [step2Status, isPresetStep]);

  // Step 0 Readiness calculations for footer indicator
  const step0TargetsList = useMemo(() => {
    return (targets || target)
      .split(/[\r\n,;]+/)
      .map((l) => l.trim())
      .filter(Boolean);
  }, [targets, target]);

  const step0BadCount = useMemo(() => {
    return step0TargetsList.filter((t: string) => !classifyTarget(t)?.isValid).length;
  }, [step0TargetsList]);

  const step0Status = useMemo(() => {
    if (step0TargetsList.length === 0) return 'empty';
    if (step0BadCount > 0 || step0TargetsList.length > 500) return 'error';
    if (mode === 'bulk' && step0TargetsList.length < 2) return 'need2';
    return 'ready';
  }, [step0TargetsList.length, step0BadCount, mode]);

  const step0ReadinessLabel = useMemo(() => {
    switch (step0Status) {
      case 'empty':
        return 'Add a target to continue';
      case 'ready':
        return `${step0TargetsList.length} target${step0TargetsList.length > 1 ? 's' : ''} ready`;
      case 'need2':
        return 'Add at least 2 targets';
      case 'error':
        return step0TargetsList.length > 500
          ? 'Too many targets'
          : `${step0BadCount} invalid target${step0BadCount > 1 ? 's' : ''}`;
      default:
        return 'Define target scope to continue';
    }
  }, [step0Status, step0TargetsList.length, step0BadCount]);

  const prevStep0ReadyRef = useRef(step0Status === 'ready');
  const [shouldFlashReady, setShouldFlashReady] = useState(false);

  useEffect(() => {
    if (!prevStep0ReadyRef.current && step0Status === 'ready' && step === 0) {
      setShouldFlashReady(true);
      const timer = setTimeout(() => setShouldFlashReady(false), 900);
      return () => clearTimeout(timer);
    }
    prevStep0ReadyRef.current = step0Status === 'ready';
  }, [step0Status, step]);

  // Unified Footer Status & Readiness Label across all steps
  const footerStatus = useMemo(() => {
    if (isLastStep) {
      if (loading) return 'launching';
      if (isQuotaExceeded) return 'quota';
      if (submitError) return 'error';
      return 'ready';
    }
    if (isPresetStep) {
      return step2Status;
    }
    if (isScheduleStep) {
      return activeCron ? 'ready' : 'error';
    }
    return step0Status;
  }, [isLastStep, loading, isQuotaExceeded, submitError, isPresetStep, step2Status, isScheduleStep, activeCron, step0Status]);

  const footerReadinessLabel = useMemo(() => {
    if (isLastStep) {
      if (loading) return 'Launching…';
      if (isQuotaExceeded) return 'Quota exhausted';
      if (submitError) return 'Launch failed. Retry below';
      return 'Ready to launch';
    }
    if (isPresetStep) {
      return step2ReadinessLabel;
    }
    if (isScheduleStep) {
      return activeCron ? 'Schedule configured' : 'Select schedule frequency';
    }
    return step0ReadinessLabel;
  }, [isLastStep, loading, isQuotaExceeded, submitError, isPresetStep, step2ReadinessLabel, isScheduleStep, activeCron, step0ReadinessLabel]);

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
    <div className="ptk-new-scan-shell w-full">
      {/* ── 1. Page Header (Matching Reference Design) ── */}
      <div className="ptk-new-scan-header-slot">
        <NewScanHeader
          mode={mode}
          onModeChange={handleModeChange}
          step={step}
          steps={steps}
          onStepClick={(s) => setStep(s)}
        />
      </div>

      {/* Quota Exceeded Alert Banner */}
      {isQuotaExceeded && (
        <div className="w-full rounded-2xl border border-[var(--danger-border)] bg-[var(--bg-card)] p-3.5 sm:p-4 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3 relative overflow-hidden shrink-0">
          <div className="flex items-start sm:items-center gap-3">
            <div className="size-9 rounded-xl bg-[var(--danger-dim)] text-[var(--danger-text)] flex items-center justify-center shrink-0 mt-0.5 sm:mt-0">
              <WarningCircle size={20} weight="fill" />
            </div>
            <div className="space-y-0.5">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-xs sm:text-sm font-bold text-[var(--text-primary)] m-0">
                  {isDailyExceeded ? 'Daily Scan Limit Reached' : 'Monthly Scan Limit Reached'}
                </h3>
                <span className="px-2 py-0.5 rounded-full bg-[var(--danger-dim)] text-[var(--danger-text)] border border-[var(--danger-border)] font-mono text-[11px] font-bold">
                  {isDailyExceeded
                    ? `${dailyQuota?.used ?? 0} / ${dailyQuota?.limit ?? 0} scans`
                    : `${monthlyQuota?.used ?? 0} / ${monthlyQuota?.limit ?? 0} scans`}
                </span>
              </div>
              <p className="text-[11px] text-[var(--text-muted)] m-0 leading-relaxed">
                {isDailyExceeded
                  ? `You have reached your limit of ${dailyQuota?.used ?? 0} / ${dailyQuota?.limit ?? 0} scans for today. Daily quota resets at 00:00 UTC. Upgrade your plan for higher or unlimited scan capacity.`
                  : `You have reached your limit of ${monthlyQuota?.used ?? 0} / ${monthlyQuota?.limit ?? 0} scans for this billing cycle. Monthly quota resets on the 1st of next month. Upgrade your plan for higher scan limits.`}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
            <button
              type="button"
              onClick={() => {
                setQuotaModalType(isDailyExceeded ? 'daily_scans' : 'monthly_scans');
                setQuotaModalOpen(true);
              }}
              className="px-3.5 py-1.5 rounded-xl bg-[var(--danger)] hover:opacity-90 text-white text-xs font-bold shadow-xs cursor-pointer transition-all flex items-center gap-1.5"
            >
              <Sparkle size={13} weight="fill" />
              <span>Upgrade Plan</span>
            </button>
          </div>
        </div>
      )}

      {/* Near Quota Warning Banner */}
      {isNearDailyQuota && !isQuotaExceeded && (
        <div className="w-full rounded-2xl border border-[var(--sev-medium-border)] bg-[var(--bg-card)] p-3 sm:p-3.5 shadow-xs flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="size-8 rounded-xl bg-[var(--sev-medium-bg)] text-[var(--sev-medium-text)] flex items-center justify-center shrink-0">
              <WarningCircle size={16} weight="fill" />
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
            className="px-3 py-1.5 rounded-xl bg-[var(--sev-medium)] hover:opacity-90 text-white text-xs font-bold shadow-xs cursor-pointer"
          >
            Upgrade Plan
          </button>
        </div>
      )}

      {/* ── 2. Step Stage (Fills 100% of remaining vertical height) ── */}
      <div className="ptk-new-scan-stage">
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
            target={target}
            targets={targets}
            onEditTarget={() => setStep(0)}
            presets={presets}
            isPlatformAdmin={isPlatformAdmin}
            toolsState={toolsState}
            toolsHandlers={toolsHandlers}
            activeTools={activeTools}
            isScheduled={mode === 'schedule'}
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
            loading={loading}
            isQuotaExceeded={isQuotaExceeded}
            isDailyExceeded={isDailyExceeded}
            isMonthlyExceeded={isMonthlyExceeded}
            dailyQuota={dailyQuota}
            monthlyQuota={monthlyQuota}
            onLaunch={() => handleSubmit(scanPresetRef.current)}
            onUpgradePlan={() => {
              setQuotaModalType(isDailyExceeded ? 'daily_scans' : 'monthly_scans');
              setQuotaModalOpen(true);
            }}
          />
        )}
      </div>

      {/* ── 3. Unified Action Footer across All Steps (Pinned at bottom of shell) ── */}
      {/* isPresetStep ? ( <div className="ptk-target-scope ptk-target-scope-bar"> */}
      <div className="ptk-target-scope ptk-target-scope-bar">
        <Link href="/dashboard/scans" className="btn no-underline" id="cancel">
          Cancel
        </Link>

        <div className="rd">
          <span className="rp" id="rd" data-s={footerStatus}>
            <i />
            <span>{footerReadinessLabel}</span>
          </span>
        </div>

        <div className="fr">
          {step > 0 && (
            <button
              type="button"
              className="btn"
              id="back"
              onClick={() => setStep(step - 1)}
              disabled={loading}
            >
              <ArrowLeft className="ico back" />
              <span>Back</span>
            </button>
          )}

          <button
            type="button"
            id="go"
            className={cn('go', shouldFlashReady && 'flash')}
            disabled={nextDisabled}
            onClick={() => handleNext()}
          >
            {loading ? (
              <>
                <span className="spin" />
                <span>Launching…</span>
              </>
            ) : isLastStep ? (
              <>
                <Rocket className="ico" />
                <span>{nextLabel}</span>
              </>
            ) : (
              <>
                <span>{nextLabel}</span>
                <ArrowRight className="ico" />
              </>
            )}
          </button>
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
