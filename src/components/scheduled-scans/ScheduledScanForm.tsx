'use client';

import React, { useState, useCallback } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { ChevronLeft, Loader2 } from 'lucide-react';
import { scheduledScansAPI } from '@/features/scheduled-scans/services/scheduled-scans.service';
import type { CreateScheduledScanPayload, UpdateScheduledScanPayload } from '@/features/scheduled-scans/types';
import { useAuth } from '@/contexts/auth-context';
import { getTool, getToolDefaults } from '@/lib/config/tools';

import ScheduleStepRail, { type StepId } from './components/ScheduleStepRail';
import ScheduleTargetStep from './components/ScheduleTargetStep';
import ScheduleCronStep, { PRESETS } from './components/ScheduleCronStep';
import ScheduleToolsStep from './components/ScheduleToolsStep';
import ScheduleReviewStep from './components/ScheduleReviewStep';

interface Props {
  existing?: {
    id: string; label?: string | null; target?: string | null; target_group_id?: string | null; tools: string[];
    options?: Record<string, unknown> | null;
    preset_key?: string | null; cron_expression: string; timezone?: string;
    notify_on_complete: boolean; notify_on_failure: boolean;
  };
}

function extractError(e: unknown): string {
  const x = e as any;
  if (x?.response?.data?.error?.detail) {
    const d = x.response.data.error.detail;
    return Array.isArray(d) ? d.map((m: any) => m.msg ?? '').join(', ') : String(d);
  }
  if (x?.response?.data?.detail) {
    const d = x.response.data.detail;
    return Array.isArray(d) ? d.map((m: any) => m.msg ?? '').join(', ') : String(d);
  }
  return x?.message ?? (e instanceof Error ? e.message : 'Something went wrong');
}

import { FeatureGate } from '@/features/entitlements/components/FeatureGate';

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
  const paramTools  = searchParams.get('tools')?.split(',').filter(Boolean) ?? [];

  const initPreset = existing?.preset_key
    ? (PRESETS.find(p => p.key === existing.preset_key) ? existing.preset_key : 'custom')
    : 'daily_9am';

  // If a target was passed in the URL, start on step 1 (skip target entry)
  const initStep: StepId = (!isEdit && paramTarget) ? 1 : 0;

  const [step, setStep] = useState<StepId>(initStep);
  const [visitedMax, setVisitedMax] = useState<StepId>(isEdit ? 3 : initStep);
  const [targetMode, setTargetMode] = useState<'single' | 'bulk'>(
    (existing as any)?.targets && (existing as any).targets.length > 0 ? 'bulk' : 'single'
  );
  const [label, setLabel] = useState(existing?.label ?? '');
  const [target, setTarget] = useState(existing?.target ?? paramTarget);
  const [bulkTargets, setBulkTargets] = useState(
    (existing as any)?.targets ? (existing as any).targets.join('\n') : ''
  );
  const [targetError, setTargetError] = useState<string | null>(null);
  const [selectedPreset, setPreset] = useState(initPreset);
  const [customCron, setCustomCron] = useState(initPreset === 'custom' ? (existing?.cron_expression ?? '') : '');
  const [selectedTools, setSelectedTools] = useState<string[]>(
    existing?.tools ?? (paramTools.length > 0 ? paramTools : ['nmap'])
  );
  const [options, setOptions] = useState<Record<string, any>>((existing?.options as Record<string, any>) ?? {});
  const [recipientEmails, setRecipientEmails] = useState(
    Array.isArray((existing as any)?.recipient_emails)
      ? (existing as any).recipient_emails.join(', ')
      : Array.isArray((existing?.options as any)?.recipient_emails)
      ? (existing!.options as any).recipient_emails.join(', ')
      : ''
  );
  const [notifyComplete, setNotifyComplete] = useState(existing?.notify_on_complete ?? true);
  const [notifyFail, setNotifyFail] = useState(existing?.notify_on_failure ?? true);
  const [loading, setLoading] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const parsedBulkList: string[] = React.useMemo(() => {
    if (!bulkTargets.trim()) return [];
    const raw: string[] = bulkTargets
      .split(/[\n,]+/)
      .map((s: string) => s.trim())
      .filter(Boolean);
    const cleaned: string[] = raw.map((item: string) => {
      let t = item;
      if (t.includes('://')) t = t.split('://')[1];
      return t.split('/')[0].trim();
    }).filter(Boolean);
    return Array.from(new Set(cleaned));
  }, [bulkTargets]);

  const activeCron = selectedPreset === 'custom'
    ? customCron
    : (PRESETS.find(p => p.key === selectedPreset)?.cron ?? '');

  const advance = (to: StepId) => {
    setStep(to);
    setVisitedMax(v => Math.max(v, to) as StepId);
  };

  const handleNext = () => {
    if (step === 0) {
      if (targetMode === 'single') {
        if (!target.trim()) { setTargetError('Target is required'); return; }
      } else {
        if (parsedBulkList.length === 0) {
          setTargetError('At least one valid target is required');
          return;
        }
        if (parsedBulkList.length > 500) {
          setTargetError('Maximum 500 targets allowed per schedule');
          return;
        }
      }
      advance(1);
    } else if (step === 1) {
      advance(2);
    } else if (step === 2) {
      advance(3);
    } else {
      handleSubmit();
    }
  };

  const handleBack = () => {
    if (step > 0) setStep((step - 1) as StepId);
  };

  const getNonDefaults = useCallback((id: string) => {
    const tool = getTool(id);
    const opts = options[id] ?? {};
    if (!tool) return 0;
    return tool.fields.filter(f => opts[f.key] !== undefined && opts[f.key] !== f.default).length;
  }, [options]);

  const handleCheck = useCallback((id: string) => {
    setSelectedTools(prev => {
      if (prev.includes(id)) {
        const next = prev.filter(t => t !== id);
        setOptions(o => { const c = { ...o }; delete c[id]; return c; });
        return next;
      }
      return [...prev, id];
    });
  }, []);

  const handleFieldChange = useCallback((toolId: string, key: string, val: any) => {
    setOptions(prev => ({
      ...prev,
      [toolId]: { ...(prev[toolId] ?? getToolDefaults(toolId)), [key]: val },
    }));
  }, []);

  // ── Submit ─────────────────────────────────────────────────────────────────
  const handleSubmit = async () => {
    setLoading(true);
    setSubmitError(null);
    try {
      const filtered: Record<string, any> = {};
      for (const id of selectedTools) {
        const o = options[id];
        if (o && Object.keys(o).length) filtered[id] = o;
      }
      const cronExpr = selectedPreset !== 'custom'
        ? (PRESETS.find(p => p.key === selectedPreset)?.cron ?? '0 9 * * *')
        : customCron.trim();

      const parsedRecipients = recipientEmails
        .split(/[\n,;]+/)
        .map((e: string) => e.trim().toLowerCase())
        .filter((e: string) => e.includes('@') && e.includes('.'));

      const isBulk = targetMode === 'bulk';
      const payload: CreateScheduledScanPayload = {
        label: label.trim() || null,
        target: isBulk ? null : target.trim(),
        targets: isBulk ? parsedBulkList : null,
        tools: selectedTools,
        notify_on_complete: notifyComplete,
        notify_on_failure: notifyFail,
        recipient_emails: parsedRecipients.length > 0 ? parsedRecipients : null,
        timezone: existing?.timezone || Intl.DateTimeFormat().resolvedOptions().timeZone,
        cron_expression: cronExpr,
        preset_key: selectedPreset !== 'custom' ? selectedPreset : null,
        ...(Object.keys(filtered).length ? { options: filtered } : {}),
      };

      if (isEdit) {
        await scheduledScansAPI.update(existing!.id, payload as UpdateScheduledScanPayload);
      } else {
        await scheduledScansAPI.create(payload);
      }
      router.push('/dashboard/scheduled-scans');
    } catch (e) {
      setSubmitError(extractError(e));
    } finally {
      setLoading(false);
    }
  };

  const nextDisabled =
    (step === 0 && (targetMode === 'single' ? !target.trim() : parsedBulkList.length === 0)) ||
    (step === 1 && !activeCron.trim()) ||
    (step === 2 && selectedTools.length === 0) ||
    (step === 3 && loading);

  const STEP_LABELS = ['Target', 'Schedule', 'Tools', 'Review'];

  return (
    <div style={{
      display: 'flex', flexDirection: 'column', height: '100%',
      overflow: 'hidden', backgroundColor: 'var(--bg-primary)',
    }}>
      {/* Top bar */}
      <div style={{
        height: 52, flexShrink: 0, display: 'flex', alignItems: 'center',
        padding: '0 20px', gap: 12,
        borderBottom: '1px solid var(--border-default)',
        backgroundColor: 'var(--bg-card)',
      }}>
        <Link
          href="/dashboard/scheduled-scans"
          style={{
            display: 'flex', alignItems: 'center', gap: 4, padding: '6px 10px',
            borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-default)',
            backgroundColor: 'var(--bg-elevated)', color: 'var(--text-muted)',
            textDecoration: 'none', fontFamily: 'var(--font-sans)', fontSize: 12,
            transition: 'all var(--transition-fast)',
          }}
        >
          <ChevronLeft size={13} />
          Schedules
        </Link>

        <div style={{
          width: 1, height: 20, backgroundColor: 'var(--border-default)', flexShrink: 0,
        }} />

        <span style={{
          fontFamily: 'var(--font-sans)', fontSize: 14, fontWeight: 600,
          color: 'var(--text-primary)', flex: 1,
        }}>
          {isEdit ? 'Edit Schedule' : 'New Schedule'}
        </span>

        <span style={{
          fontFamily: 'var(--font-sans)', fontSize: 12, color: 'var(--text-muted)',
        }}>
          Step {step + 1} of 4
        </span>
      </div>

      {/* Main body */}
      <div style={{ flex: 1, display: 'flex', overflow: 'hidden' }}>
        {/* Step rail */}
        <ScheduleStepRail
          step={step}
          visitedMax={visitedMax}
          onNavigate={(s) => { if (s <= visitedMax) setStep(s); }}
        />

        {/* Step content */}
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
          {step === 0 && (
            <ScheduleTargetStep
              targetMode={targetMode} setTargetMode={setTargetMode}
              label={label} setLabel={setLabel}
              target={target} setTarget={setTarget}
              bulkTargets={bulkTargets} setBulkTargets={setBulkTargets}
              error={targetError} setError={setTargetError}
            />
          )}
          {step === 1 && (
            <ScheduleCronStep
              selectedPreset={selectedPreset} setPreset={setPreset}
              customCron={customCron} setCustomCron={setCustomCron}
              activeCron={activeCron}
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
              target={target} targetMode={targetMode} targetCount={parsedBulkList.length}
              label={label} activeCron={activeCron}
              selectedTools={selectedTools}
              recipientEmails={recipientEmails} setRecipientEmails={setRecipientEmails}
              notifyComplete={notifyComplete} setNotifyComplete={setNotifyComplete}
              notifyFail={notifyFail} setNotifyFail={setNotifyFail}
              submitError={submitError} isEdit={isEdit}
            />
          )}
        </div>
      </div>

      {/* Bottom action bar */}
      <div style={{
        height: 56, flexShrink: 0, display: 'flex', alignItems: 'center',
        padding: '0 24px', gap: 12,
        borderTop: '1px solid var(--border-default)',
        backgroundColor: 'var(--bg-card)',
      }}>
        {/* Step indicator dots */}
        <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
          {([0, 1, 2, 3] as StepId[]).map(i => (
            <div key={i} style={{
              width: i === step ? 16 : 6, height: 6,
              borderRadius: 'var(--radius-pill)',
              backgroundColor: i === step
                ? 'var(--accent-primary)'
                : i < step
                  ? 'var(--accent-border)'
                  : 'var(--border-strong)',
              transition: 'all var(--transition-normal)',
            }} />
          ))}
        </div>

        <span style={{
          fontFamily: 'var(--font-sans)', fontSize: 12, color: 'var(--text-muted)',
          marginLeft: 8,
        }}>
          {STEP_LABELS[step]}
        </span>

        <div style={{ flex: 1 }} />

        {step > 0 && (
          <button
            type="button"
            onClick={handleBack}
            style={{
              display: 'flex', alignItems: 'center', gap: 4,
              padding: '8px 16px', borderRadius: 'var(--radius-sm)',
              border: '1px solid var(--border-default)',
              backgroundColor: 'transparent', color: 'var(--text-secondary)',
              cursor: 'pointer', fontFamily: 'var(--font-sans)', fontSize: 13, fontWeight: 500,
              transition: 'all var(--transition-fast)',
            }}
          >
            Back
          </button>
        )}

        <button
          type="button"
          onClick={handleNext}
          disabled={nextDisabled}
          style={{
            display: 'flex', alignItems: 'center', gap: 6,
            padding: '8px 20px', borderRadius: 'var(--radius-sm)',
            border: 'none',
            backgroundColor: nextDisabled ? 'var(--bg-elevated)' : 'var(--accent-primary)',
            color: nextDisabled ? 'var(--text-disabled)' : 'var(--text-inverse)',
            cursor: nextDisabled ? 'not-allowed' : 'pointer',
            fontFamily: 'var(--font-sans)', fontSize: 13, fontWeight: 600,
            transition: 'all var(--transition-fast)',
            opacity: nextDisabled ? 0.5 : 1,
          }}
        >
          {loading && <Loader2 size={13} style={{ animation: 'spin 1s linear infinite' }} />}
          {step === 3
            ? (loading ? (isEdit ? 'Saving...' : 'Activating...') : (isEdit ? 'Save Changes' : 'Activate Schedule'))
            : 'Continue'}
        </button>
      </div>

      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}
