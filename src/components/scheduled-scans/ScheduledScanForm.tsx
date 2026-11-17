'use client';

import React, { useState, useCallback, useMemo, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { ChevronLeft, Loader2, Clock, ArrowRight, ArrowLeft, Play, ShieldCheck, CheckCircle2 } from 'lucide-react';
import { scheduledScansAPI } from '@/features/scheduled-scans/services/scheduled-scans.service';
import type { CreateScheduledScanPayload, UpdateScheduledScanPayload } from '@/features/scheduled-scans/types';
import { targetsService, type ApiTarget } from '@/features/targets/services/targets.service';
import { useAuth } from '@/contexts/auth-context';
import { useSetBreadcrumbTrail } from '@/contexts/breadcrumb-context';
import { getTool, getToolDefaults } from '@/lib/config/tools';
import { extractApiError, getBillingRecoveryAction, type RecoveryAction } from '@/lib/utils/api-error';
import { logger } from '@/lib/utils/logger';
import { describeLocal } from './CronPreview';

import ScheduleStepRail, { type StepId } from './components/ScheduleStepRail';
import ScheduleTargetStep from './components/ScheduleTargetStep';
import ScheduleCronStep, { PRESETS } from './components/ScheduleCronStep';
import ScheduleToolsStep from './components/ScheduleToolsStep';
import ScheduleReviewStep from './components/ScheduleReviewStep';
import { FeatureGate } from '@/features/entitlements/components/FeatureGate';
import { cn } from '@/lib/cn';

interface Props {
  existing?: {
    id: string;
    label?: string | null;
    target?: string | null;
    target_group_id?: string | null;
    tools: string[];
    options?: Record<string, unknown> | null;
    preset_key?: string | null;
    cron_expression: string;
    timezone?: string;
    notify_on_complete: boolean;
    notify_on_failure: boolean;
  };
}

export default function ScheduledScanForm({ existing }: Props) {
  return (
    <FeatureGate
      feature="scheduled_scans"
      featureName="Scheduled Scan Configuration"
      description="Configure automated recurring vulnerability scanning routines on designated targets."
      requiredTier="pro"
    >
      <ScheduledScanFormContent existing={existing} />
    </FeatureGate>
  );
}

function ScheduledScanFormContent({ existing }: Props) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const isEdit = !!existing;

  // Pre-fill from URL params when launched from scan detail
  const paramTarget = searchParams.get('target') ?? '';
  const paramTools = searchParams.get('tools')?.split(',').filter(Boolean) ?? [];
  // `?group=<id>` preselects a target group (e.g. from a group's "Add Schedule" button).
  // Only a selection hint: the backend re-validates workspace ownership on submit.
  const rawParamGroup = searchParams.get('group') ?? '';
  const paramGroup = !paramTarget && /^[A-Za-z0-9_-]{1,100}$/.test(rawParamGroup) ? rawParamGroup : '';

  // Launched from a target/group page: exit back to it, not to the global Scheduled list.
  const rawFrom = searchParams.get('from') ?? paramGroup;
  const fromId = !isEdit && /^[A-Za-z0-9_-]{1,100}$/.test(rawFrom) ? rawFrom : '';
  const exitHref = fromId
    ? `/dashboard/targets/${encodeURIComponent(fromId)}?tab=scans&view=schedules`
    : '/dashboard/scheduled-scans';

  const initPreset = existing?.preset_key
    ? PRESETS.find((p) => p.key === existing.preset_key)
      ? existing.preset_key
      : 'custom'
    : 'daily_9am';

  // If a target was passed in the URL, start on step 1 (skip target entry)
  const initStep: StepId = !isEdit && (paramTarget || paramGroup) ? 1 : 0;

  const [step, setStep] = useState<StepId>(initStep);
  const [visitedMax, setVisitedMax] = useState<StepId>(isEdit ? 3 : initStep);
  const [targetMode, setTargetMode] = useState<'single' | 'bulk' | 'group'>(
    existing?.target_group_id
      ? 'group'
      : (existing as any)?.targets && (existing as any).targets.length > 0
      ? 'bulk'
      : paramGroup
      ? 'group'
      : 'single'
  );
  const [targetGroupId, setTargetGroupId] = useState<string | null>(existing?.target_group_id ?? (paramGroup || null));
  const [targetGroups, setTargetGroups] = useState<ApiTarget[]>([]);
  const [loadingGroups, setLoadingGroups] = useState(false);
  const [label, setLabel] = useState(existing?.label ?? '');
  const [target, setTarget] = useState(existing?.target ?? paramTarget);
  const [bulkTargets, setBulkTargets] = useState(
    (existing as any)?.targets ? (existing as any).targets.join('\n') : ''
  );
  const [targetError, setTargetError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    const fetchGroups = async () => {
      setLoadingGroups(true);
      try {
        const res = await targetsService.list({ is_group: true, limit: 100 });
        if (mounted) {
          setTargetGroups(res.items || []);
        }
      } catch (e) {
        logger.warn('[ScheduledScanForm] Failed to load target groups', { err: e });
      } finally {
        if (mounted) setLoadingGroups(false);
      }
    };
    fetchGroups();
    return () => {
      mounted = false;
    };
  }, []);

  const selectedGroup = useMemo(
    () => targetGroups.find((g) => g.id === targetGroupId),
    [targetGroups, targetGroupId]
  );
  const selectedGroupName = selectedGroup?.name || selectedGroup?.host || (targetGroupId ?? null);

  // Entered from a target/group page: show Targets · <name> · Schedules · New Schedule in the top bar.
  // Global and edit flows keep the default path-derived breadcrumb.
  const fromGroup = !!paramGroup;
  const contextName = fromGroup ? (selectedGroup?.name || selectedGroup?.host || 'Group') : paramTarget;
  useSetBreadcrumbTrail(
    fromId && contextName
      ? [
          { label: 'Targets', href: '/dashboard/targets' },
          { label: contextName, href: `/dashboard/targets/${encodeURIComponent(fromId)}` },
          { label: 'Schedules', href: exitHref },
          { label: 'New Schedule' },
        ]
      : null,
  );
  const [selectedPreset, setPreset] = useState(initPreset);
  const [customCron, setCustomCron] = useState(
    initPreset === 'custom' ? existing?.cron_expression ?? '' : ''
  );
  const [selectedTools, setSelectedTools] = useState<string[]>(
    existing?.tools ?? (paramTools.length > 0 ? paramTools : ['nmap'])
  );
  const [timezone, setTimezone] = useState(
    existing?.timezone || (typeof Intl !== 'undefined' ? Intl.DateTimeFormat().resolvedOptions().timeZone : 'UTC')
  );
  const [options, setOptions] = useState<Record<string, any>>(
    (existing?.options as Record<string, any>) ?? {}
  );
  const [recipientEmails, setRecipientEmails] = useState(
    Array.isArray((existing as any)?.recipient_emails)
      ? (existing as any).recipient_emails.join(', ')
      : Array.isArray((existing?.options as any)?.recipient_emails)
      ? (existing!.options as any).recipient_emails.join(', ')
      : ''
  );
  const [notifyComplete, setNotifyComplete] = useState(existing?.notify_on_complete ?? true);
  const [notifyFail, setNotifyFail] = useState(existing?.notify_on_failure ?? true);
  const [alertOnCriticalPorts, setAlertOnCriticalPorts] = useState<boolean>(
    (existing as any)?.alert_on_critical_ports ??
    (existing?.options as any)?.alert_on_critical_ports ??
    true
  );
  const [minAlertSeverity, setMinAlertSeverity] = useState<string | null>(
    (existing as any)?.min_alert_severity ??
    (existing?.options as any)?.min_alert_severity ??
    'all'
  );
  const [suppressCleanScans, setSuppressCleanScans] = useState<boolean>(
    (existing as any)?.suppress_clean_scans ??
    (existing?.options as any)?.suppress_clean_scans ??
    false
  );
  const [attachPdfReport, setAttachPdfReport] = useState<boolean>(
    (existing as any)?.attach_pdf_report ??
    (existing?.options as any)?.attach_pdf_report ??
    true
  );
  const [alertOnChangesOnly, setAlertOnChangesOnly] = useState<boolean>(
    (existing as any)?.alert_on_changes_only ??
    (existing?.options as any)?.alert_on_changes_only ??
    false
  );
  const [loading, setLoading] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitErrorAction, setSubmitErrorAction] = useState<RecoveryAction | null>(null);

  const parsedBulkList: string[] = useMemo(() => {
    if (!bulkTargets.trim()) return [];
    const raw: string[] = bulkTargets
      .split(/[\n,]+/)
      .map((s: string) => s.trim())
      .filter(Boolean);
    const cleaned: string[] = raw
      .map((item: string) => {
        let t = item;
        if (t.includes('://')) t = t.split('://')[1];
        return t.split('/')[0].trim();
      })
      .filter(Boolean);
    return Array.from(new Set(cleaned));
  }, [bulkTargets]);

  const activeCron =
    selectedPreset === 'custom'
      ? customCron
      : PRESETS.find((p) => p.key === selectedPreset)?.cron ?? '';

  const advance = (to: StepId) => {
    setStep(to);
    setVisitedMax((v) => Math.max(v, to) as StepId);
  };

  const handleNext = () => {
    if (step === 0) {
      if (targetMode === 'single') {
        if (!target.trim()) {
          setTargetError('Target domain or IP address is required');
          return;
        }
      } else if (targetMode === 'bulk') {
        if (parsedBulkList.length === 0) {
          setTargetError('At least one valid target is required');
          return;
        }
        if (parsedBulkList.length > 500) {
          setTargetError('Maximum 500 targets allowed per schedule');
          return;
        }
      } else {
        if (!targetGroupId) {
          setTargetError('Please select a target group for this schedule');
          return;
        }
      }
      advance(1);
    } else if (step === 1) {
      if (!activeCron.trim()) {
        return;
      }
      advance(2);
    } else if (step === 2) {
      if (selectedTools.length === 0) {
        return;
      }
      advance(3);
    } else {
      handleSubmit();
    }
  };

  const handleBack = () => {
    if (step > 0) setStep((step - 1) as StepId);
  };

  const getNonDefaults = useCallback(
    (id: string) => {
      const tool = getTool(id);
      const opts = options[id] ?? {};
      if (!tool) return 0;
      return tool.fields.filter((f) => opts[f.key] !== undefined && opts[f.key] !== f.default)
        .length;
    },
    [options]
  );

  const handleCheck = useCallback((id: string) => {
    setSelectedTools((prev) => {
      if (prev.includes(id)) {
        const next = prev.filter((t) => t !== id);
        setOptions((o) => {
          const c = { ...o };
          delete c[id];
          return c;
        });
        return next;
      }
      return [...prev, id];
    });
  }, []);

  const handleFieldChange = useCallback((toolId: string, key: string, val: any) => {
    setOptions((prev) => ({
      ...prev,
      [toolId]: { ...(prev[toolId] ?? getToolDefaults(toolId)), [key]: val },
    }));
  }, []);

  // ── Submit ─────────────────────────────────────────────────────────────────
  const handleSubmit = async () => {
    setLoading(true);
    setSubmitError(null);
    setSubmitErrorAction(null);
    try {
      const filtered: Record<string, any> = {};
      for (const id of selectedTools) {
        const o = options[id];
        if (o && Object.keys(o).length) filtered[id] = o;
      }
      const cronExpr =
        selectedPreset !== 'custom'
          ? PRESETS.find((p) => p.key === selectedPreset)?.cron ?? '0 9 * * *'
          : customCron.trim();

      const parsedRecipients = recipientEmails
        .split(/[\n,;]+/)
        .map((e: string) => e.trim().toLowerCase())
        .filter((e: string) => e.includes('@') && e.includes('.'));

      const isBulk = targetMode === 'bulk';
      const isGroup = targetMode === 'group';
      const payload: CreateScheduledScanPayload = {
        label: label.trim() || null,
        target: (isBulk || isGroup) ? null : target.trim(),
        targets: isBulk ? parsedBulkList : null,
        target_group_id: isGroup ? targetGroupId : null,
        tools: selectedTools,
        notify_on_complete: notifyComplete,
        notify_on_failure: notifyFail,
        recipient_emails: parsedRecipients.length > 0 ? parsedRecipients : null,
        alert_on_critical_ports: alertOnCriticalPorts,
        min_alert_severity: minAlertSeverity && minAlertSeverity !== 'all' ? (minAlertSeverity as any) : null,
        suppress_clean_scans: suppressCleanScans,
        attach_pdf_report: attachPdfReport,
        alert_on_changes_only: alertOnChangesOnly,
        timezone: timezone || existing?.timezone || (typeof Intl !== 'undefined' ? Intl.DateTimeFormat().resolvedOptions().timeZone : 'UTC'),
        cron_expression: cronExpr,
        preset_key: selectedPreset !== 'custom' ? selectedPreset : null,
        ...(Object.keys(filtered).length ? { options: filtered } : {}),
      };

      if (isEdit) {
        await scheduledScansAPI.update(existing!.id, payload as UpdateScheduledScanPayload);
      } else {
        await scheduledScansAPI.create(payload);
      }
      router.push(exitHref);
    } catch (e: unknown) {
      setSubmitError(extractApiError(e, 'Something went wrong while saving this schedule.'));
      setSubmitErrorAction(getBillingRecoveryAction(e));
    } finally {
      setLoading(false);
    }
  };

  const nextDisabled =
    (step === 0 && (
      targetMode === 'single'
        ? !target.trim()
        : targetMode === 'bulk'
        ? parsedBulkList.length === 0
        : !targetGroupId
    )) ||
    (step === 1 && !activeCron.trim()) ||
    (step === 2 && selectedTools.length === 0) ||
    (step === 3 && loading);

  return (
    <div className="w-full flex flex-col gap-6 pb-24">
      {/* ── 1. Page Header ─────────────────────────────────────────────── */}
      <div className="w-full rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-5 sm:p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs text-[var(--text-muted)] font-medium mb-1">
            <Link
              href={exitHref}
              className="hover:text-[var(--text-primary)] transition-colors no-underline text-[var(--text-muted)] flex items-center gap-1"
            >
              <ChevronLeft size={13} />
              <span>{fromId ? 'Schedules' : 'Scheduled Scans'}</span>
            </Link>
            <span>/</span>
            <span className="text-[var(--text-primary)] font-semibold">
              {isEdit ? 'Edit Schedule' : 'New Schedule'}
            </span>
          </div>

          <div className="flex items-center gap-3">
            <div className="size-10 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-md shadow-indigo-500/25 flex items-center justify-center shrink-0">
              <Clock size={20} strokeWidth={2.4} />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[var(--text-primary)] m-0">
                {isEdit ? 'Edit Scheduled Scan' : 'New Scheduled Scan'}
              </h1>
              <p className="text-xs text-[var(--text-muted)] mt-0.5 m-0">
                Configure automated recurring vulnerability scanning routines, recurrence rules, and notification triggers.
              </p>
            </div>
          </div>
        </div>

        {/* Right Header Status / Navigation */}
        <div className="flex items-center gap-3 shrink-0 self-start sm:self-auto">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 shadow-2xs">
            <span className="size-2 rounded-full bg-emerald-500 shadow-sm shadow-emerald-500/50 animate-pulse" />
            Automated Engine Active
          </span>

          <Link
            href={exitHref}
            className="px-3.5 py-1.5 rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition cursor-pointer shadow-2xs no-underline"
          >
            Cancel
          </Link>
        </div>
      </div>

      {/* ── 2. Stepper Progress Navigation ─────────────────────────────── */}
      <div className="w-full rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-4 sm:p-5 shadow-xs">
        <ScheduleStepRail
          step={step}
          visitedMax={visitedMax}
          onNavigate={(s) => {
            if (s <= visitedMax) setStep(s);
          }}
        />
      </div>

      {/* ── 3. Step Content Panes ──────────────────────────────────────── */}
      <div className="w-full">
        {step === 0 && (
          <ScheduleTargetStep
            targetMode={targetMode}
            setTargetMode={setTargetMode}
            label={label}
            setLabel={setLabel}
            target={target}
            setTarget={setTarget}
            bulkTargets={bulkTargets}
            setBulkTargets={setBulkTargets}
            targetGroupId={targetGroupId}
            setTargetGroupId={setTargetGroupId}
            targetGroups={targetGroups}
            loadingGroups={loadingGroups}
            error={targetError}
            setError={setTargetError}
          />
        )}
        {step === 1 && (
          <ScheduleCronStep
            selectedPreset={selectedPreset}
            setPreset={setPreset}
            customCron={customCron}
            setCustomCron={setCustomCron}
            activeCron={activeCron}
            timezone={timezone}
            setTimezone={setTimezone}
          />
        )}
        {step === 2 && (
          <ScheduleToolsStep
            selectedTools={selectedTools}
            options={options}
            onCheck={handleCheck}
            onFieldChange={handleFieldChange}
            getNonDefaults={getNonDefaults}
          />
        )}
        {step === 3 && (
          <ScheduleReviewStep
            target={target}
            targetMode={targetMode}
            targetCount={parsedBulkList.length}
            targetGroupName={selectedGroupName}
            label={label}
            activeCron={activeCron}
            selectedTools={selectedTools}
            recipientEmails={recipientEmails}
            setRecipientEmails={setRecipientEmails}
            notifyComplete={notifyComplete}
            setNotifyComplete={setNotifyComplete}
            notifyFail={notifyFail}
            setNotifyFail={setNotifyFail}
            alertOnCriticalPorts={alertOnCriticalPorts}
            setAlertOnCriticalPorts={setAlertOnCriticalPorts}
            minAlertSeverity={minAlertSeverity}
            setMinAlertSeverity={setMinAlertSeverity}
            suppressCleanScans={suppressCleanScans}
            setSuppressCleanScans={setSuppressCleanScans}
            attachPdfReport={attachPdfReport}
            setAttachPdfReport={setAttachPdfReport}
            alertOnChangesOnly={alertOnChangesOnly}
            setAlertOnChangesOnly={setAlertOnChangesOnly}
            submitError={submitError}
            submitErrorAction={submitErrorAction}
            isEdit={isEdit}
            timezone={timezone}
          />
        )}
      </div>

      {/* ── 4. Sticky Floating Action Footer ───────────────────────────── */}
      <div className="sticky bottom-4 z-30 p-3 sm:p-4 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)]/95 backdrop-blur-md shadow-xl flex items-center justify-between gap-4">
        <Link
          href={exitHref}
          className="px-4 py-2 rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition cursor-pointer shadow-2xs no-underline"
        >
          Cancel
        </Link>

        {/* Central Contextual Status Badge */}
        <div className="hidden md:flex items-center gap-2 text-xs">
          {step === 0 ? (
            target || parsedBulkList.length > 0 || targetGroupId ? (
              <span className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--text-secondary)]">
                <span className="size-1.5 rounded-full bg-emerald-500 animate-pulse" />
                <span>
                  Target defined:{' '}
                  <strong className="font-mono text-[var(--text-primary)]">
                    {targetMode === 'bulk'
                      ? `${parsedBulkList.length} targets`
                      : targetMode === 'group'
                      ? (selectedGroupName || 'Target Group')
                      : target}
                  </strong>
                </span>
              </span>
            ) : (
              <span className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--text-muted)]">
                <span className="size-1.5 rounded-full bg-[var(--text-muted)]" />
                <span>Step 1 of 4: Enter a target scope to continue</span>
              </span>
            )
          ) : step === 1 ? (
            <span className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--text-secondary)]">
              <span className="size-1.5 rounded-full bg-indigo-500" />
              <span>
                Cadence:{' '}
                <strong className="text-[var(--text-primary)] font-semibold">
                  {describeLocal(activeCron)}
                </strong>{' '}
                · Step 2 of 4
              </span>
            </span>
          ) : step === 2 ? (
            <span className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--text-secondary)]">
              <span className="size-1.5 rounded-full bg-indigo-500" />
              <span>
                Pipeline:{' '}
                <strong className="text-[var(--text-primary)] font-semibold">
                  {selectedTools.length} security {selectedTools.length === 1 ? 'module' : 'modules'}
                </strong>{' '}
                · Step 3 of 4
              </span>
            </span>
          ) : (
            <span className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-500">
              <span className="size-1.5 rounded-full bg-emerald-500 animate-pulse" />
              <span>Ready for activation · Step 4 of 4</span>
            </span>
          )}
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2.5">
          {step > 0 && (
            <button
              type="button"
              onClick={handleBack}
              disabled={loading}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition cursor-pointer shadow-2xs disabled:opacity-50"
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
              'inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold transition-all shadow-md cursor-pointer disabled:cursor-not-allowed',
              nextDisabled
                ? 'bg-[var(--bg-elevated)] text-[var(--text-muted)] border border-[var(--border-default)] shadow-none opacity-50'
                : 'bg-gradient-to-r from-indigo-500 to-violet-600 hover:from-indigo-600 hover:to-violet-700 text-white shadow-indigo-500/25'
            )}
          >
            {loading ? (
              <>
                <Loader2 size={14} className="animate-spin" />
                <span>{isEdit ? 'Saving Schedule...' : 'Activating Schedule...'}</span>
              </>
            ) : step === 3 ? (
              <>
                <CheckCircle2 size={14} />
                <span>{isEdit ? 'Save Changes' : 'Activate Schedule'}</span>
              </>
            ) : (
              <>
                <span>Continue</span>
                <ArrowRight size={14} />
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
