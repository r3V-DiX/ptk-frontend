'use client';
// Path: src/components/new-scan/NewScanForm.tsx
//
// Orchestrator only — state, handlers, step routing, submit.
// All visual components imported from ./components/

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, Target, Layers, Clock } from 'lucide-react';
import { ptkClient } from '@/lib/api/client';
import { extractError } from './shared';
import { useToast } from '@/contexts/toast-context';
import { type ScanMode } from './components/ModeSwitcher';
import { ToolsPanel, useToolsState } from './components/ToolsPanel';
import { SchedulePanel, getActiveCron } from './components/SchedulePanel';
import { ReviewPanel } from './components/ReviewPanel';
import { PresetPicker, getPreset } from './components/PresetPicker';
import { useActiveTools } from '@/features/scans/hooks/use-active-tools';
import TargetStep   from './components/TargetStep';
import ActionBar    from './components/ActionBar';
import LaunchReview from './components/LaunchReview';
import ToolsStep    from './components/ToolsStep';

// ─── Step definitions ─────────────────────────────────────────────────────────

// Standard:  0=target, 1=preset, 2=launch
// Custom:    0=target, 1=preset, 2=tools,  3=launch
// Schedule:  0=target, 1=schedule, 2=preset, 3=launch
// Custom+Sched: 0=target, 1=schedule, 2=preset, 3=tools, 4=launch

function getSteps(m: ScanMode, isCustom: boolean): string[] {
  if (m === 'schedule') {
    return isCustom
      ? ['Target', 'Schedule', 'Preset', 'Tools', 'Launch']
      : ['Target', 'Schedule', 'Preset', 'Launch'];
  }
  return isCustom
    ? ['Target', 'Preset', 'Tools', 'Launch']
    : ['Target', 'Preset', 'Launch'];
}

// ─── Compact inline mode toggle ───────────────────────────────────────────────

const MODES: { id: ScanMode; label: string; icon: React.ReactNode }[] = [
  { id: 'single',   label: 'Single',   icon: <Target  size={13} /> },
  { id: 'bulk',     label: 'Bulk',     icon: <Layers  size={13} /> },
  { id: 'schedule', label: 'Schedule', icon: <Clock   size={13} /> },
];

function InlineModeToggle({ mode, onChange }: { mode: ScanMode; onChange: (m: ScanMode) => void }) {
  return (
    <div style={{ display: 'flex', gap: 4 }}>
      {MODES.map(m => {
        const active = mode === m.id;
        return (
          <button
            key={m.id}
            type="button"
            onClick={() => onChange(m.id)}
            className="ns-mode-btn"
            style={{
              display:         'inline-flex',
              alignItems:      'center',
              gap:             6,
              height:          34,
              padding:         '0 18px',
              borderRadius:    'var(--radius-sm)',
              border:          active ? 'none' : '1px solid var(--border-default)',
              backgroundColor: active ? 'var(--accent-primary)' : 'transparent',
              color:           active ? 'var(--text-inverse)' : 'var(--text-secondary)',
              cursor:          'pointer',
              fontFamily:      'var(--font-sans)',
              fontSize:        13,
              fontWeight:      active ? 600 : 400,
              transition:      'all .12s',
            }}
            onMouseEnter={e => { if (!active) { (e.currentTarget as HTMLElement).style.color = 'var(--text-primary)'; (e.currentTarget as HTMLElement).style.borderColor = 'var(--border-strong)'; } }}
            onMouseLeave={e => { if (!active) { (e.currentTarget as HTMLElement).style.color = 'var(--text-secondary)'; (e.currentTarget as HTMLElement).style.borderColor = 'var(--border-default)'; } }}
          >
            {m.icon}
            <span className="ns-mode-label">{m.label}</span>
          </button>
        );
      })}
    </div>
  );
}

// ─── Step dots ────────────────────────────────────────────────────────────────

function StepDots({ steps, current }: { steps: string[]; current: number }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
      {steps.map((_, i) => {
        const done   = i < current;
        const active = i === current;
        return (
          <div key={i} style={{
            width:           8,
            height:          8,
            borderRadius:    '50%',
            backgroundColor: (done || active) ? 'var(--accent-primary)' : 'transparent',
            border:          (done || active) ? 'none' : '1.5px solid var(--border-default)',
            boxShadow:       active ? '0 0 0 2px var(--accent-subtle)' : 'none',
            transition:      'all .2s',
            flexShrink:      0,
          }} />
        );
      })}
      <span className="ns-step-label" style={{
        fontFamily: 'var(--font-sans)', fontSize: 12, color: 'var(--text-muted)',
        marginLeft: 4, whiteSpace: 'nowrap',
      }}>
        Step {current + 1} of {steps.length}
      </span>
    </div>
  );
}

// ─── Context strip (shown in ActionBar area) ──────────────────────────────────

function ContextStrip({ target, targets, mode, selectedTools }: {
  target:        string;
  targets:       string;
  mode:          ScanMode;
  selectedTools: string[];
}) {
  const targetVal = mode === 'bulk'
    ? `${targets.split('\n').filter(t => t.trim()).length} targets`
    : (target || '—');
  const toolsVal = selectedTools.length > 0 ? `${selectedTools.length} tools` : null;

  return (
    <div style={{
      fontFamily: 'var(--font-sans)', fontSize: 11, color: 'var(--text-muted)',
      display: 'flex', alignItems: 'center', gap: 8,
    }}>
      <span style={{ fontFamily: 'var(--font-mono)', color: target || targets.trim() ? 'var(--text-secondary)' : 'var(--text-muted)' }}>
        {targetVal}
      </span>
      <span>·</span>
      <span>{mode}</span>
      {toolsVal && (
        <>
          <span>·</span>
          <span style={{ color: 'var(--accent-primary)', fontWeight: 500 }}>{toolsVal}</span>
        </>
      )}
    </div>
  );
}

// ─── Root ─────────────────────────────────────────────────────────────────────

export default function NewScanForm() {
  const router       = useRouter();
  const searchParams = useSearchParams();
  const { warning: toastWarning } = useToast();

  // ── Active tools ───────────────────────────────────────────────────────
  const { tools: activeTools, loading: toolsLoading } = useActiveTools();
  const activeToolIds = new Set(activeTools.map(t => t.id));

  // ── Mode ───────────────────────────────────────────────────────────────
  const initMode = (
    searchParams.get('mode') === 'bulk'     ? 'bulk'     :
    searchParams.get('mode') === 'schedule' ? 'schedule' : 'single'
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
  const [scanPreset, setScanPreset] = useState('quick');
  const scanPresetRef               = useRef('quick');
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
          // Use the target-scoped endpoint — handles both single and group targets
          const body: Record<string, unknown> = {
            preset: currentPreset === 'custom' ? 'custom' : currentPreset,
          };
          if (currentPreset === 'custom') body.tools   = toolsState.selectedTools;
          if (filteredOptions)            body.options = filteredOptions;

          const res  = await ptkClient.post(`/api/v1/targets/${targetId}/scan`, body);
          const data = res.data;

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
          ? '/api/v1/scans/adaptive'
          : '/api/v1/scans';
        const res = await ptkClient.post(endpoint, body);
        const sid = res.data?.scan_id ?? res.data?.id;
        router.push(sid ? `/dashboard/scans/${sid}` : '/dashboard/scans');
        return;
      }

      if (mode === 'bulk') {
        const targetList = targets.split('\n').map(t => t.trim()).filter(Boolean);
        const toolsToUse = isCustomPreset
          ? toolsState.selectedTools
          : resolvePresetTools(currentPreset);
        const res = await ptkClient.post('/api/v1/bulk-scans', {
          targets: targetList,
          tools:   toolsToUse,
          ...(filteredOptions ? { options: filteredOptions } : {}),
        });
        const bid = res.data?.bulk_scan_id ?? res.data?.id;
        if (saveAsTargets && targetList.length > 0) {
          const tags = targetTag.trim()
            ? targetTag.split(',').map(t => t.trim()).filter(Boolean)
            : [];
          const saveResults = await Promise.allSettled(
            targetList.map(host => ptkClient.post('/api/v1/targets', { host, tags }))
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
        const payload: Record<string, unknown> = {
          target:             target.trim(),
          tools:              toolsToUse,
          notify_on_complete: notifyComplete,
          notify_on_failure:  notifyFail,
          timezone:           Intl.DateTimeFormat().resolvedOptions().timeZone,
          ...(filteredOptions ? { options: filteredOptions } : {}),
        };
        if (selectedSchedulePreset !== 'custom') payload.preset_key      = selectedSchedulePreset;
        else                                      payload.cron_expression = customCron.trim();
        await ptkClient.post('/api/v1/scheduled-scans', payload);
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
  const presetStepLabel = mode === 'schedule' ? 'Step 03' : 'Step 02';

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

  // ── Render ─────────────────────────────────────────────────────────────
  return (
    <>
      <style>{`
        @keyframes ns-spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
        * { box-sizing: border-box; }

        /* ── Header responsive ── */
        @media (max-width: 639px) {
          .ns-header       { padding: 0 12px !important; gap: 8px !important; }
          .ns-title        { display: none !important; }
          .ns-divider      { display: none !important; }
          .ns-mode-label   { display: none !important; }
          .ns-mode-btn     { padding: 0 10px !important; }
          .ns-step-label   { display: none !important; }
        }
        @media (max-width: 479px) {
          .ns-mode-btn     { height: 30px !important; padding: 0 8px !important; }
        }
      `}</style>

      {/* Full-height wizard — fills the space between TopNav and viewport bottom */}
      <div style={{
        display:         'flex',
        flexDirection:   'column',
        height:          '100%',
        overflow:        'hidden',
        backgroundColor: 'var(--bg-primary)',
        fontFamily:      'var(--font-sans)',
      }}>

        {/* ── Wizard header — 52px ── */}
        <div className="ns-header" style={{
          height:          52,
          flexShrink:      0,
          display:         'flex',
          alignItems:      'center',
          justifyContent:  'space-between',
          padding:         '0 20px',
          borderBottom:    '1px solid var(--border-default)',
          backgroundColor: 'var(--bg-card)',
          gap:             16,
        }}>
          {/* Left: back link + title + mode toggle */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 14, minWidth: 0 }}>
            <Link
              href="/dashboard/scans"
              aria-label="Back to scans"
              style={{
                display: 'inline-flex', alignItems: 'center', gap: 4,
                color: 'var(--text-muted)', textDecoration: 'none', flexShrink: 0,
              }}
              onMouseEnter={e => ((e.currentTarget as HTMLElement).style.color = 'var(--text-primary)')}
              onMouseLeave={e => ((e.currentTarget as HTMLElement).style.color = 'var(--text-muted)')}
            >
              <ArrowLeft size={13} aria-hidden="true" />
            </Link>
            <span className="ns-title" style={{ fontSize: 15, fontWeight: 600, color: 'var(--text-primary)', flexShrink: 0, fontFamily: 'var(--font-sans)' }}>
              New Scan
            </span>
            <div className="ns-divider" style={{ width: 1, height: 18, backgroundColor: 'var(--border-default)', flexShrink: 0 }} />
            <InlineModeToggle mode={mode} onChange={handleModeChange} />
          </div>

          {/* Right: step dots */}
          <StepDots steps={steps} current={step} />
        </div>

        {/* ── Content area — fills remaining height ── */}
        <div style={{ flex: 1, display: 'flex', overflow: 'hidden' }}>

          {step === 0 && (
            <TargetStep
              mode={mode}
              target={target}        setTarget={v => { setTarget(v); setTargetId(''); }}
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
            <div style={{ flex: 1, display: 'flex', overflow: 'hidden' }}>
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

        {/* ── Action bar — 56px ── */}
        <div style={{
          height:          56,
          flexShrink:      0,
          display:         'flex',
          alignItems:      'center',
          justifyContent:  'space-between',
          padding:         '0 20px',
          borderTop:       '1px solid var(--border-default)',
          backgroundColor: 'var(--bg-card)',
          gap:             16,
        }}>
          {/* Context strip */}
          <ContextStrip
            target={target}
            targets={targets}
            mode={mode}
            selectedTools={toolsState.selectedTools}
          />

          {/* Submit error (preset step launches) */}
          {submitError && isPresetStep && (
            <p style={{ fontSize: 12, color: 'var(--sev-high-text)', fontFamily: 'var(--font-sans)', margin: 0 }}>
              {submitError}
            </p>
          )}

          {/* Buttons */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
            {step > 0 && (
              <button
                type="button"
                onClick={() => setStep(step - 1)}
                style={{
                  display:         'inline-flex',
                  alignItems:      'center',
                  gap:             6,
                  padding:         '0 14px',
                  height:          36,
                  borderRadius:    'var(--radius-sm)',
                  border:          '1px solid var(--border-default)',
                  backgroundColor: 'transparent',
                  color:           'var(--text-secondary)',
                  cursor:          'pointer',
                  fontFamily:      'var(--font-sans)',
                  fontSize:        13,
                  fontWeight:      500,
                }}
                onMouseEnter={e => { const el = e.currentTarget as HTMLElement; el.style.color = 'var(--text-primary)'; el.style.borderColor = 'var(--border-strong)'; }}
                onMouseLeave={e => { const el = e.currentTarget as HTMLElement; el.style.color = 'var(--text-secondary)'; el.style.borderColor = 'var(--border-default)'; }}
              >
                <ArrowLeft size={13} />
                Back
              </button>
            )}
            <button
              type="button"
              onClick={handleNext}
              disabled={nextDisabled}
              style={{
                display:         'inline-flex',
                alignItems:      'center',
                gap:             8,
                padding:         '0 20px',
                height:          36,
                borderRadius:    'var(--radius-sm)',
                border:          '1px solid transparent',
                backgroundColor: nextDisabled ? 'var(--bg-elevated)' : 'var(--accent-primary)',
                color:           nextDisabled ? 'var(--text-muted)'  : 'var(--text-inverse)',
                cursor:          nextDisabled ? 'not-allowed'        : 'pointer',
                opacity:         nextDisabled ? 0.5                  : 1,
                fontFamily:      'var(--font-sans)',
                fontSize:        13,
                fontWeight:      600,
                transition:      'background-color .12s',
              }}
              onMouseEnter={e => { if (!nextDisabled) (e.currentTarget as HTMLElement).style.backgroundColor = 'var(--accent-primary-hover)'; }}
              onMouseLeave={e => { if (!nextDisabled) (e.currentTarget as HTMLElement).style.backgroundColor = 'var(--accent-primary)'; }}
            >
              {loading
                ? <span style={{ width: 13, height: 13, borderRadius: '50%', border: '2px solid currentColor', borderTopColor: 'transparent', animation: 'ns-spin .75s linear infinite', display: 'inline-block', flexShrink: 0 }} />
                : null
              }
              {nextLabel}
            </button>
          </div>
        </div>

      </div>
    </>
  );
}
