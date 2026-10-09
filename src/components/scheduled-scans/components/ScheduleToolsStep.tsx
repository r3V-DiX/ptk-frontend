'use client';

import React, { useState, useMemo, useCallback } from 'react';
import { Search, X, Check, Wrench, SlidersHorizontal, RotateCcw, Shield } from 'lucide-react';
import {
  getTool,
  getToolDefaults,
  type ToolDefinition,
} from '@/lib/config/tools';
import { FieldView } from '@/components/new-scan/shared';
import { useActiveTools } from '@/features/scans/hooks/use-active-tools';
import { cn } from '@/lib/cn';

interface Props {
  selectedTools: string[];
  options: Record<string, Record<string, any>>;
  onCheck: (id: string) => void;
  onFieldChange: (toolId: string, key: string, val: any) => void;
  getNonDefaults: (id: string) => number;
}

function ToolCard({
  tool,
  selected,
  active,
  onToggle,
  onFocus,
  nonDefaults,
}: {
  tool: ToolDefinition;
  selected: boolean;
  active: boolean;
  onToggle: () => void;
  onFocus: () => void;
  nonDefaults: number;
}) {
  return (
    <div
      onClick={onFocus}
      className={cn(
        'group flex items-start gap-3 p-3.5 rounded-xl border text-left transition-all cursor-pointer relative',
        active
          ? 'border-indigo-500 bg-indigo-500/5 ring-1 ring-indigo-500/20 shadow-xs'
          : selected
          ? 'border-indigo-500/40 bg-[var(--bg-elevated)]'
          : 'border-[var(--border-default)] bg-[var(--bg-card)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-elevated)]'
      )}
    >
      {/* Checkbox */}
      <div
        onClick={(e) => {
          e.stopPropagation();
          onToggle();
        }}
        className={cn(
          'size-4 rounded mt-0.5 shrink-0 border flex items-center justify-center transition-colors cursor-pointer',
          selected
            ? 'border-indigo-500 bg-gradient-to-r from-indigo-500 to-violet-600 text-white shadow-2xs'
            : 'border-[var(--border-strong)] bg-[var(--bg-card)] hover:border-indigo-400'
        )}
      >
        {selected && <Check size={11} strokeWidth={3} className="text-white" />}
      </div>

      {/* Tool Info */}
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-1 mb-0.5">
          <span
            className={cn(
              'text-xs sm:text-sm font-bold truncate',
              active || selected ? 'text-indigo-500' : 'text-[var(--text-primary)]'
            )}
          >
            {tool.label}
          </span>
          {tool.fields.length > 0 && (
            <span
              className={cn(
                'px-1.5 py-0.2 rounded text-[10px] font-mono border',
                nonDefaults > 0
                  ? 'bg-amber-500/10 text-amber-500 border-amber-500/20'
                  : 'bg-[var(--bg-elevated)] text-[var(--text-muted)] border-[var(--border-default)]'
              )}
            >
              {nonDefaults > 0 ? `${nonDefaults} custom` : `${tool.fields.length} opts`}
            </span>
          )}
        </div>
        <p className="text-xs text-[var(--text-muted)] line-clamp-1 leading-normal m-0">
          {tool.desc}
        </p>
      </div>
    </div>
  );
}

export default function ScheduleToolsStep({
  selectedTools,
  options,
  onCheck,
  onFieldChange,
  getNonDefaults,
}: Props) {
  const [search, setSearch] = useState('');
  const [activeToolId, setActiveToolId] = useState<string | null>(null);
  const { tools: allTools } = useActiveTools();

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return allTools;
    return allTools.filter(
      (t) =>
        t.label.toLowerCase().includes(q) ||
        t.desc.toLowerCase().includes(q) ||
        (t as any).category?.toLowerCase().includes(q)
    );
  }, [search, allTools]);

  const handleToggle = useCallback(
    (id: string) => {
      onCheck(id);
      if (!selectedTools.includes(id)) setActiveToolId(id);
      else if (activeToolId === id) setActiveToolId(null);
    },
    [onCheck, selectedTools, activeToolId]
  );

  const handleFocus = useCallback(
    (id: string) => {
      if (!selectedTools.includes(id)) onCheck(id);
      setActiveToolId(id);
    },
    [onCheck, selectedTools]
  );

  const handleReset = () => {
    if (!activeToolId) return;
    const tool = getTool(activeToolId);
    if (!tool) return;
    const defaults = getToolDefaults(activeToolId);
    tool.fields.forEach((f) =>
      onFieldChange(activeToolId, f.key, defaults[f.key] ?? f.default)
    );
  };

  const activeTool = activeToolId
    ? allTools.find((t) => t.id === activeToolId) ?? getTool(activeToolId)
    : null;
  const activeSelected = activeToolId !== null && selectedTools.includes(activeToolId);

  return (
    <div className="w-full flex flex-col lg:flex-row gap-6 items-start">
      {/* ── Left / Tool Selection Card ────────────────────────────────── */}
      <div className="flex-1 w-full rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col overflow-hidden">
        {/* Header */}
        <div className="p-5 sm:p-6 border-b border-[var(--border-default)] space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="size-2 rounded-full bg-indigo-500 shadow-sm shadow-indigo-500/50" />
                <span className="text-xs font-semibold text-indigo-500 uppercase tracking-wider font-mono">
                  Scanner Pipeline
                </span>
              </div>
              <h2 className="text-xl font-bold tracking-tight text-[var(--text-primary)] m-0">
                Select Security Modules
              </h2>
            </div>

            <div className="flex items-center gap-2">
              <span className="px-2.5 py-1 rounded-full text-xs font-bold font-mono bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                {selectedTools.length} of {allTools.length} selected
              </span>
            </div>
          </div>

          {/* Search & Bulk Selection Toolbar */}
          <div className="flex items-center gap-3">
            <div className="relative flex-1">
              <Search
                size={14}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)]"
              />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search tools by name, category, or purpose..."
                className="w-full pl-9 pr-8 py-2 text-xs rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)] text-[var(--text-primary)] placeholder-[var(--text-muted)] outline-none focus:border-indigo-500 transition-colors"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                >
                  <X size={13} />
                </button>
              )}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() =>
                  allTools.forEach((t) => {
                    if (!selectedTools.includes(t.id)) onCheck(t.id);
                  })
                }
                className="px-2.5 py-1.5 rounded-lg border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-xs font-semibold text-indigo-500 transition-colors cursor-pointer"
              >
                Select All
              </button>
              <button
                type="button"
                onClick={() =>
                  allTools.forEach((t) => {
                    if (selectedTools.includes(t.id)) onCheck(t.id);
                  })
                }
                className="px-2.5 py-1.5 rounded-lg border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-xs font-semibold text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
              >
                Clear
              </button>
            </div>
          </div>
        </div>

        {/* Tools Grid */}
        <div className="p-4 sm:p-5 max-h-[460px] overflow-y-auto space-y-2">
          {filtered.map((tool) => (
            <ToolCard
              key={tool.id}
              tool={tool}
              selected={selectedTools.includes(tool.id)}
              active={activeToolId === tool.id}
              onToggle={() => handleToggle(tool.id)}
              onFocus={() => handleFocus(tool.id)}
              nonDefaults={getNonDefaults(tool.id)}
            />
          ))}

          {filtered.length === 0 && (
            <div className="py-12 text-center text-xs text-[var(--text-muted)]">
              No scanners match &quot;{search}&quot;
            </div>
          )}
        </div>
      </div>

      {/* ── Right / Tool Parameters Inspector ─────────────────────────── */}
      <div className="w-full lg:w-96 shrink-0 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col overflow-hidden">
        {activeSelected && activeTool ? (
          <div className="flex flex-col h-full">
            <div className="p-4 sm:p-5 border-b border-[var(--border-default)] bg-[var(--bg-elevated)]/40 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <span className="text-xs font-bold text-indigo-500 uppercase font-mono block">
                  Configuration
                </span>
                <h3 className="text-sm font-bold text-[var(--text-primary)] truncate m-0">
                  {activeTool.label}
                </h3>
              </div>

              {activeTool.fields.length > 0 && (
                <button
                  type="button"
                  onClick={handleReset}
                  className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-[var(--border-default)] bg-[var(--bg-card)] hover:bg-[var(--bg-hover)] text-[11px] font-semibold text-[var(--text-secondary)] transition-colors cursor-pointer shrink-0"
                  title="Reset to recommended defaults"
                >
                  <RotateCcw size={11} />
                  <span>Defaults</span>
                </button>
              )}
            </div>

            <div className="p-5 max-h-[420px] overflow-y-auto space-y-4">
              <p className="text-xs text-[var(--text-muted)] m-0 leading-relaxed">
                {activeTool.desc}
              </p>

              {activeTool.fields.length > 0 ? (
                <div className="space-y-4 pt-2 border-t border-[var(--border-subtle)]">
                  {activeTool.fields.map((field) => (
                    <FieldView
                      key={field.key}
                      field={field}
                      value={options[activeTool.id]?.[field.key] ?? field.default}
                      onChange={(val) => onFieldChange(activeTool.id, field.key, val)}
                    />
                  ))}
                </div>
              ) : (
                <div className="py-8 text-center text-xs text-[var(--text-muted)] border border-dashed border-[var(--border-default)] rounded-xl">
                  This tool operates using authoritative zero-config optimal routines.
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="p-8 text-center space-y-3">
            <div className="size-10 rounded-xl bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 flex items-center justify-center mx-auto">
              <SlidersHorizontal size={20} />
            </div>
            <h4 className="text-sm font-bold text-[var(--text-primary)] m-0">
              Tool Parameter Inspector
            </h4>
            <p className="text-xs text-[var(--text-muted)] m-0 leading-relaxed">
              Click on any security tool to inspect and customize its runtime flags and options.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
