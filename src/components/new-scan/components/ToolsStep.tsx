'use client';
// src/components/new-scan/components/ToolsStep.tsx
// Split pane: left = tool selection, right = config inspector or scan summary

import React, { useState, useMemo } from 'react';
import { Search, X, Check, Wrench, SlidersHorizontal, ArrowLeft, Trash2 } from 'lucide-react';
import { getTool, getToolDefaults, type ToolDefinition, type ToolOptionField } from '@/lib/config/tools';
import { FieldView } from '../shared';
import type { ScanMode } from './ModeSwitcher';
import { cn } from '@/lib/cn';

// ─── Category helpers ─────────────────────────────────────────────────────────

const CATEGORY_ORDER = ['Web Scanner', 'Network', 'Recon', 'Email Security', 'CMS'];

function groupByCategory(tools: ToolDefinition[]) {
  const map: Record<string, ToolDefinition[]> = {};
  for (const t of tools) {
    const cat = (t as any).category ?? 'Other';
    if (!map[cat]) map[cat] = [];
    map[cat].push(t);
  }
  const ordered: { cat: string; tools: ToolDefinition[] }[] = [];
  for (const cat of CATEGORY_ORDER) {
    if (map[cat]) ordered.push({ cat, tools: map[cat] });
  }
  for (const cat of Object.keys(map)) {
    if (!CATEGORY_ORDER.includes(cat)) ordered.push({ cat, tools: map[cat] });
  }
  return ordered;
}

// ─── Left panel: tool card ────────────────────────────────────────────────────

function ToolCard({ tool, selected, active, onCheckToggle, onFocus }: {
  tool:          ToolDefinition;
  selected:      boolean;
  active:        boolean;
  onCheckToggle: () => void;
  onFocus:       () => void;
}) {
  return (
    <div
      onClick={onFocus}
      className={cn(
        'group flex items-start gap-2.5 rounded-xl border p-3 cursor-pointer transition-all duration-150 select-none',
        active
          ? 'border-primary bg-primary/10 shadow-sm ring-1 ring-primary/30'
          : selected
            ? 'border-primary/40 bg-primary/5'
            : 'border-border bg-card hover:border-border-strong hover:bg-surface-2'
      )}
    >
      {/* Checkbox */}
      <div
        onClick={e => { e.stopPropagation(); onCheckToggle(); }}
        className={cn(
          'size-4 rounded mt-0.5 shrink-0 border flex items-center justify-center transition-colors',
          selected
            ? 'border-primary bg-primary text-text-inverse'
            : 'border-border-strong bg-surface-2 hover:border-primary/60'
        )}
      >
        {selected && <Check size={11} strokeWidth={3} className="text-white" />}
      </div>

      {/* Content */}
      <div className="min-w-0 flex-1">
        <p className={cn(
          'text-xs font-semibold truncate',
          (active || selected) ? 'text-primary' : 'text-text-primary'
        )}>
          {tool.label}
        </p>
        <p className="text-[11px] text-text-muted line-clamp-1 leading-normal mt-0.5">
          {tool.desc}
        </p>
      </div>

      {/* Options indicator */}
      {tool.fields.length > 0 && (
        <span
          title="Has configurable parameters"
          className={cn(
            'size-1.5 rounded-full shrink-0 mt-1.5',
            active ? 'bg-primary' : 'bg-text-muted/40'
          )}
        />
      )}
    </div>
  );
}

// ─── Right panel: config ──────────────────────────────────────────────────────

function ConfigPanel({ toolId, options, nonDefaults, onFieldChange, onResetDefaults, activeTools }: {
  toolId:          string;
  options:         Record<string, any>;
  nonDefaults:     number;
  onFieldChange:   (key: string, val: any) => void;
  onResetDefaults: () => void;
  activeTools:     ToolDefinition[];
}) {
  const tool = getTool(toolId, activeTools);
  if (!tool) return null;

  return (
    <div className="flex flex-1 flex-col overflow-hidden bg-card">
      {/* Tool header */}
      <div className="flex items-start justify-between gap-3 border-b border-border p-4 shrink-0 bg-surface-1">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-bold text-text-primary">{tool.label}</h3>
            {nonDefaults > 0 && (
              <span className="rounded-full border border-primary/30 bg-primary/10 px-2 py-0.5 text-[10px] font-semibold text-primary">
                {nonDefaults} customized
              </span>
            )}
          </div>
          <p className="text-xs text-text-muted mt-0.5 leading-relaxed">{tool.desc}</p>
        </div>

        {nonDefaults > 0 && (
          <button
            type="button"
            onClick={onResetDefaults}
            className="text-xs text-text-muted hover:text-text-primary transition-colors shrink-0 underline"
          >
            Reset Defaults
          </button>
        )}
      </div>

      {/* Parameter Fields */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {tool.fields.length > 0 ? (
          tool.fields.map((field: ToolOptionField) => (
            <FieldView
              key={field.key}
              field={field}
              value={options[field.key] !== undefined ? options[field.key] : field.default}
              onChange={onFieldChange}
            />
          ))
        ) : (
          <div className="flex items-start gap-3 rounded-xl border border-primary/20 bg-primary/5 p-4 text-xs">
            <div className="flex size-7 items-center justify-center rounded-lg bg-primary/10 text-primary shrink-0">
              <Check size={14} strokeWidth={2.5} />
            </div>
            <div>
              <p className="font-semibold text-text-primary mb-0.5">Optimal Built-in Defaults</p>
              <p className="text-text-muted leading-relaxed">
                {tool.label} requires no manual parameters and will run with pre-tuned production flags.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Right panel: scan summary ────────────────────────────────────────────────

function ScanSummary({ mode, target, targets, selectedTools, activeTools, saveAsTargets, setSaveAsTargets, targetTag, setTargetTag, submitError }: {
  mode:              ScanMode;
  target:            string;
  targets:           string;
  selectedTools:     string[];
  activeTools:       ToolDefinition[];
  saveAsTargets?:    boolean;
  setSaveAsTargets?: (v: boolean) => void;
  targetTag?:        string;
  setTargetTag?:     (v: string) => void;
  submitError?:      string | null;
}) {
  const targetCount = targets.split('\n').filter(t => t.trim()).length;
  const isBulk      = mode === 'bulk' || (mode !== 'schedule' && targetCount > 1);
  const targetVal   = isBulk
    ? (targetCount > 0 ? `${targetCount} target${targetCount !== 1 ? 's' : ''}` : '—')
    : (target || '—');
  const targetFilled = isBulk ? targetCount > 0 : !!target;

  return (
    <div className="flex-1 overflow-y-auto p-5 space-y-4 bg-card">
      {/* Target Preview */}
      <div className="space-y-1">
        <span className="text-[11px] font-bold text-text-muted uppercase tracking-wider">
          {isBulk ? 'Targets Manifest' : 'Target Host'}
        </span>
        <p className={cn(
          'text-sm font-mono font-semibold',
          targetFilled ? 'text-text-primary' : 'text-text-muted'
        )}>
          {targetVal}
        </p>
      </div>

      {/* Tools Count */}
      <div className="space-y-1">
        <span className="text-[11px] font-bold text-text-muted uppercase tracking-wider">
          Active Modules Selected
        </span>
        <p className="text-sm font-semibold text-primary">
          {selectedTools.length > 0 ? `${selectedTools.length} tool${selectedTools.length !== 1 ? 's' : ''} queued` : 'No tools selected'}
        </p>
      </div>

      {/* Selected tool chips */}
      {selectedTools.length > 0 && (
        <div className="flex flex-wrap gap-1.5 pt-1">
          {selectedTools.map(id => {
            const t = getTool(id, activeTools);
            return t ? (
              <span
                key={id}
                className="rounded-md border border-border bg-surface-2 px-2.5 py-1 text-xs font-mono text-text-secondary"
              >
                {t.label}
              </span>
            ) : null;
          })}
        </div>
      )}

      {/* Save as targets — bulk mode only */}
      {isBulk && targetCount > 0 && setSaveAsTargets && (
        <div className="pt-3 border-t border-border space-y-2">
          <div
            onClick={() => setSaveAsTargets(!saveAsTargets)}
            className={cn(
              'flex items-center gap-2.5 rounded-lg border p-3 cursor-pointer transition-colors select-none',
              saveAsTargets ? 'border-primary/40 bg-primary/5' : 'border-border bg-surface-1 hover:bg-surface-2'
            )}
          >
            <div
              className={cn(
                'size-4 rounded shrink-0 border flex items-center justify-center transition-colors',
                saveAsTargets ? 'border-primary bg-primary text-text-inverse' : 'border-border-strong'
              )}
            >
              {saveAsTargets && <Check size={11} strokeWidth={3} className="text-white" />}
            </div>
            <div>
              <p className={cn('text-xs font-semibold', saveAsTargets ? 'text-primary' : 'text-text-primary')}>
                Save {targetCount} host{targetCount !== 1 ? 's' : ''} as workspace targets
              </p>
              <p className="text-[11px] text-text-muted">Automatically track findings and asset exposures over time</p>
            </div>
          </div>

          {saveAsTargets && setTargetTag && (
            <input
              type="text"
              value={targetTag ?? ''}
              onChange={e => setTargetTag(e.target.value)}
              placeholder="Tag for new targets (optional, e.g. web, staging)"
              className="w-full rounded-lg border border-border bg-surface-1 px-3 py-1.5 text-xs text-text-primary outline-none focus:border-primary"
            />
          )}
        </div>
      )}

      {submitError && (
        <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-400">
          {submitError}
        </div>
      )}
    </div>
  );
}

// ─── Main ToolsStep ───────────────────────────────────────────────────────────

export interface ToolsStepProps {
  selectedTools:     string[];
  onCheck:           (id: string) => void;
  onSelectAll:       (tools: ToolDefinition[]) => void;
  onClearAll:        () => void;
  activeTools:       ToolDefinition[];
  options:           Record<string, Record<string, any>>;
  onFieldChange:     (toolId: string, key: string, val: any) => void;
  getNonDefaults:    (id: string) => number;
  mode:              ScanMode;
  target:            string;
  targets:           string;
  saveAsTargets?:    boolean;
  setSaveAsTargets?: (v: boolean) => void;
  targetTag?:        string;
  setTargetTag?:     (v: string) => void;
  submitError?:      string | null;
}

export default function ToolsStep(props: ToolsStepProps) {
  const {
    selectedTools, onCheck, onSelectAll, onClearAll, activeTools,
    options, onFieldChange, getNonDefaults,
    mode, target, targets,
    saveAsTargets, setSaveAsTargets, targetTag, setTargetTag, submitError,
  } = props;

  const [search,        setSearch]       = useState('');
  const [activeToolId,  setActiveToolId] = useState<string | null>(null);

  const searchTrimmed = search.trim().toLowerCase();

  const filtered = useMemo(() => {
    if (!searchTrimmed) return null;
    return activeTools.filter(t =>
      t.label.toLowerCase().includes(searchTrimmed) ||
      t.desc.toLowerCase().includes(searchTrimmed)
    );
  }, [activeTools, searchTrimmed]);

  const grouped = useMemo(() => groupByCategory(activeTools), [activeTools]);

  const handleCheckToggle = (id: string) => {
    const wasSelected = selectedTools.includes(id);
    onCheck(id);
    if (!wasSelected) {
      setActiveToolId(id);
    } else if (activeToolId === id) {
      setActiveToolId(null);
    }
  };

  const handleFocus = (id: string) => {
    if (!selectedTools.includes(id)) {
      onCheck(id);
    }
    setActiveToolId(id);
  };

  const activeToolSelected = activeToolId !== null && selectedTools.includes(activeToolId);

  const handleReset = () => {
    if (!activeToolId) return;
    const tool = getTool(activeToolId, activeTools);
    if (!tool) return;
    const defaults = getToolDefaults(activeToolId, activeTools);
    tool.fields.forEach(f => onFieldChange(activeToolId!, f.key, defaults[f.key] ?? f.default));
  };

  const renderGrid = (tools: ToolDefinition[]) => (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
      {tools.map(tool => (
        <ToolCard
          key={tool.id}
          tool={tool}
          selected={selectedTools.includes(tool.id)}
          active={activeToolId === tool.id}
          onCheckToggle={() => handleCheckToggle(tool.id)}
          onFocus={() => handleFocus(tool.id)}
        />
      ))}
    </div>
  );

  return (
    <div className="flex flex-1 overflow-hidden">
      {/* ── Left: tool selection ── */}
      <div className="w-1/2 flex flex-col border-r border-border overflow-hidden bg-surface-1">
        {/* Search */}
        <div className="flex items-center gap-2 border-b border-border bg-card px-3 py-2 shrink-0">
          <Search size={14} className="text-text-muted shrink-0" />
          <input
            type="text"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Filter security tools..."
            className="flex-1 bg-transparent text-xs text-text-primary outline-none placeholder:text-text-muted"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              className="text-text-muted hover:text-text-primary text-xs"
            >
              <X size={13} />
            </button>
          )}
        </div>

        {/* Tool list */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {filtered !== null ? (
            filtered.length === 0 ? (
              <div className="py-8 text-center text-xs text-text-muted">
                No tools match &ldquo;{search}&rdquo;
              </div>
            ) : renderGrid(filtered)
          ) : (
            grouped.map(({ cat, tools }) => (
              <div key={cat} className="space-y-2">
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-text-muted">
                    {cat}
                  </span>
                  <div className="flex-1 h-px bg-border" />
                </div>
                {renderGrid(tools)}
              </div>
            ))
          )}
        </div>

        {/* Footer controls */}
        <div className="flex items-center justify-between border-t border-border bg-card px-4 py-2 shrink-0">
          <div className="flex items-center gap-3 text-xs">
            <button
              type="button"
              onClick={() => onSelectAll(activeTools)}
              className="font-semibold text-primary hover:underline"
            >
              Select All
            </button>
            <span className="text-border">|</span>
            <button
              type="button"
              onClick={onClearAll}
              className="text-text-muted hover:text-text-primary"
            >
              Clear
            </button>
          </div>

          <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-bold text-primary border border-primary/20">
            {selectedTools.length} / {activeTools.length} selected
          </span>
        </div>
      </div>

      {/* ── Right: config or summary ── */}
      <div className="w-1/2 flex flex-col overflow-hidden bg-card">
        {/* Right header */}
        <div className="flex items-center justify-between border-b border-border bg-surface-1 px-4 py-2.5 shrink-0">
          <span className="text-xs font-bold text-text-primary">
            {activeToolSelected && getTool(activeToolId!, activeTools)
              ? `Tool Configuration: ${getTool(activeToolId!, activeTools)!.label}`
              : 'Scan Configuration Summary'}
          </span>
          {activeToolSelected && (
            <button
              type="button"
              onClick={() => setActiveToolId(null)}
              className="text-xs text-text-muted hover:text-text-primary transition-colors flex items-center gap-1"
            >
              <ArrowLeft size={12} />
              Summary
            </button>
          )}
        </div>

        {activeToolSelected ? (
          <ConfigPanel
            toolId={activeToolId!}
            options={options[activeToolId!] ?? {}}
            nonDefaults={getNonDefaults(activeToolId!)}
            onFieldChange={(k, v) => onFieldChange(activeToolId!, k, v)}
            onResetDefaults={handleReset}
            activeTools={activeTools}
          />
        ) : (
          <ScanSummary
            mode={mode}
            target={target}
            targets={targets}
            selectedTools={selectedTools}
            activeTools={activeTools}
            saveAsTargets={saveAsTargets}
            setSaveAsTargets={setSaveAsTargets}
            targetTag={targetTag}
            setTargetTag={setTargetTag}
            submitError={submitError}
          />
        )}
      </div>
    </div>
  );
}

