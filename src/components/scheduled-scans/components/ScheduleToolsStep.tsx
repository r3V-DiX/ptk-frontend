// Path: src/components/scheduled-scans/components/ScheduleToolsStep.tsx
'use client';

import React, { useState, useMemo, useCallback } from 'react';
import {
  Search,
  X,
  Check,
  SlidersHorizontal,
  RotateCcw,
  Shield,
  Layers,
  Zap,
  Server,
  Activity,
  CheckCircle2,
  Trash2,
  Clock,
  Sparkles,
} from 'lucide-react';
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

type CategoryFilter = 'All' | 'Web' | 'Recon' | 'Cloud & CMS' | 'Network' | 'Email';

function getToolCategory(t: ToolDefinition): 'Web' | 'Recon' | 'Cloud & CMS' | 'Network' | 'Email' {
  const id = t.id.toLowerCase();
  if (['nmap'].includes(id)) return 'Network';
  if (['subfinder', 'dns', 'takeover', 'virustotal', 'xon', 'gau', 'theharvester', 'whatweb'].includes(id)) {
    return 'Recon';
  }
  if (['wpscan', 's3scanner', 'trivy'].includes(id)) return 'Cloud & CMS';
  if (['dmarc', 'email_headers'].includes(id)) return 'Email';
  return 'Web';
}

const CATEGORY_FILTERS: CategoryFilter[] = ['All', 'Web', 'Recon', 'Cloud & CMS', 'Network', 'Email'];

const PIPELINE_PRESETS: {
  id: string;
  label: string;
  desc: string;
  tools: string[];
}[] = [
  {
    id: 'web',
    label: 'Web Application Audit',
    desc: 'CVE vulnerability templates, web tech profiling, TLS & headers',
    tools: ['nuclei', 'httpx', 'tlsinfo', 'headers', 'cors', 'waf'],
  },
  {
    id: 'recon',
    label: 'Perimeter Recon Suite',
    desc: 'DNS enumeration, subdomains, takeover & threat lookup',
    tools: ['subfinder', 'dns', 'takeover', 'virustotal', 'xon', 'gau'],
  },
  {
    id: 'baseline',
    label: 'Essential Baseline',
    desc: 'Port mapping, HTTP probe, DNS & SSL certificates',
    tools: ['nmap', 'httpx', 'dns', 'tlsinfo', 'headers'],
  },
];

function ToolCard({
  tool,
  selected,
  active,
  onToggle,
  onFocus,
  nonDefaults,
  category,
}: {
  tool: ToolDefinition;
  selected: boolean;
  active: boolean;
  onToggle: () => void;
  onFocus: () => void;
  nonDefaults: number;
  category: string;
}) {
  return (
    <div
      onClick={onFocus}
      className={cn(
        'group flex items-start gap-3 p-3 rounded-xl border text-left transition-all duration-150 cursor-pointer relative select-none',
        active
          ? 'border-indigo-500 bg-indigo-500/10 ring-2 ring-indigo-500/30 shadow-xs'
          : selected
          ? 'border-indigo-500/40 bg-indigo-500/5 hover:border-indigo-500/60 hover:bg-indigo-500/8'
          : 'border-[var(--border-default)] bg-[var(--bg-elevated)] hover:border-indigo-500/30 hover:bg-[var(--bg-hover)]'
      )}
    >
      {/* Checkbox */}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onToggle();
        }}
        aria-label={`Toggle ${tool.label}`}
        className={cn(
          'size-4 rounded mt-0.5 shrink-0 border flex items-center justify-center transition-all cursor-pointer',
          selected
            ? 'border-indigo-500 bg-gradient-to-r from-indigo-500 to-violet-600 text-white shadow-2xs'
            : 'border-[var(--border-strong)] bg-[var(--bg-card)] hover:border-indigo-400'
        )}
      >
        {selected && <Check size={11} strokeWidth={3} className="text-white" />}
      </button>

      {/* Tool Info */}
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-1 mb-0.5">
          <span
            className={cn(
              'text-xs sm:text-[13px] font-bold truncate transition-colors',
              active || selected ? 'text-indigo-500' : 'text-[var(--text-primary)]'
            )}
          >
            {tool.label}
          </span>

          <div className="flex items-center gap-1 shrink-0">
            <span className="px-1.5 py-0.2 rounded text-[8.5px] font-mono font-medium bg-[var(--bg-card)] text-[var(--text-muted)] border border-[var(--border-subtle)]">
              {category}
            </span>
            {tool.fields.length > 0 && (
              <span
                className={cn(
                  'px-1.5 py-0.2 rounded text-[8.5px] font-mono border font-semibold',
                  nonDefaults > 0
                    ? 'bg-amber-500/15 text-amber-400 border-amber-500/25'
                    : 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20'
                )}
                title={nonDefaults > 0 ? `${nonDefaults} custom options` : `${tool.fields.length} configurable options`}
              >
                {nonDefaults > 0 ? `${nonDefaults} custom` : 'Options'}
              </span>
            )}
          </div>
        </div>
        <p className="text-[11px] text-[var(--text-muted)] line-clamp-1 leading-normal m-0">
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
  const [activeCategory, setActiveCategory] = useState<CategoryFilter>('All');
  const [activeToolId, setActiveToolId] = useState<string | null>(null);
  const { tools: allTools } = useActiveTools();

  // Category counts
  const categoryCounts = useMemo(() => {
    const counts: Record<CategoryFilter, number> = {
      All: allTools.length,
      Web: 0,
      Recon: 0,
      'Cloud & CMS': 0,
      Network: 0,
      Email: 0,
    };
    allTools.forEach((t) => {
      const cat = getToolCategory(t);
      counts[cat] = (counts[cat] || 0) + 1;
    });
    return counts;
  }, [allTools]);

  const filtered = useMemo(() => {
    let list = allTools;
    if (activeCategory !== 'All') {
      list = list.filter((t) => getToolCategory(t) === activeCategory);
    }
    const q = search.trim().toLowerCase();
    if (q) {
      list = list.filter(
        (t) =>
          t.label.toLowerCase().includes(q) ||
          t.desc.toLowerCase().includes(q) ||
          getToolCategory(t).toLowerCase().includes(q)
      );
    }
    return list;
  }, [search, activeCategory, allTools]);

  const handleToggle = useCallback(
    (id: string) => {
      onCheck(id);
      if (!selectedTools.includes(id)) {
        setActiveToolId(id);
      } else if (activeToolId === id) {
        setActiveToolId(null);
      }
    },
    [onCheck, selectedTools, activeToolId]
  );

  const handleFocus = useCallback(
    (id: string) => {
      if (!selectedTools.includes(id)) {
        onCheck(id);
      }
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

  const handleApplyPreset = (presetTools: string[]) => {
    presetTools.forEach((id) => {
      if (!selectedTools.includes(id)) {
        onCheck(id);
      }
    });
  };

  const activeTool = activeToolId
    ? allTools.find((t) => t.id === activeToolId) ?? getTool(activeToolId)
    : null;
  const activeSelected = activeToolId !== null && selectedTools.includes(activeToolId);

  // Runtime estimate based on tool weight
  const estimatedMins = useMemo(() => {
    if (selectedTools.length === 0) return 0;
    return Math.max(1, Math.round(selectedTools.length * 0.9));
  }, [selectedTools.length]);

  return (
    <div className="w-full flex flex-col lg:flex-row gap-5 items-start">
      {/* ── Left / Tool Selection Grid Panel ───────────────────────────── */}
      <div className="flex-1 w-full rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs p-5 sm:p-6 space-y-4 overflow-hidden">
        {/* Header */}
        <div className="space-y-1">
          <div className="flex items-center justify-between gap-2">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="size-2 rounded-full bg-indigo-500 shadow-sm shadow-indigo-500/50" />
                <span className="text-[11px] font-semibold text-indigo-500 uppercase tracking-wider font-mono">
                  Scanner Pipeline
                </span>
              </div>
              <h2 className="text-lg sm:text-xl font-bold tracking-tight text-[var(--text-primary)] m-0">
                Select Security Modules
              </h2>
            </div>

            <div className="flex items-center gap-2">
              <span className="px-2.5 py-1 rounded-full text-xs font-bold font-mono bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                {selectedTools.length} of {allTools.length} selected
              </span>
            </div>
          </div>
          <p className="text-xs text-[var(--text-muted)] m-0 leading-relaxed">
            Configure active and passive security testing engines for this recurring scan routine.
          </p>
        </div>

        {/* Search & Bulk Selection Toolbar */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 pt-1">
          <div className="relative flex-1">
            <Search
              size={14}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search tools by name, category, or purpose..."
              className="w-full pl-8.5 pr-7 py-1.5 text-xs rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)] text-[var(--text-primary)] placeholder-[var(--text-muted)] outline-none focus:border-indigo-500 transition-colors"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <X size={12} />
              </button>
            )}
          </div>

          <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-auto">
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

        {/* Category Filter Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 scrollbar-none">
          {CATEGORY_FILTERS.map((cat) => {
            const active = activeCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setActiveCategory(cat)}
                className={cn(
                  'px-2.5 py-1 rounded-lg text-[11px] font-semibold whitespace-nowrap transition-all duration-150 cursor-pointer border',
                  active
                    ? 'bg-indigo-500 text-white border-indigo-500 shadow-2xs font-bold'
                    : 'bg-[var(--bg-elevated)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-indigo-500/30'
                )}
              >
                <span>{cat}</span>
                <span
                  className={cn(
                    'ml-1.5 text-[9.5px] font-mono px-1 py-0.2 rounded-full',
                    active ? 'bg-white/20 text-white' : 'bg-[var(--bg-card)] text-[var(--text-muted)]'
                  )}
                >
                  {categoryCounts[cat] ?? 0}
                </span>
              </button>
            );
          })}
        </div>

        {/* 2-Column Responsive Tools Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 max-h-[500px] overflow-y-auto pr-1">
          {filtered.map((tool) => (
            <ToolCard
              key={tool.id}
              tool={tool}
              selected={selectedTools.includes(tool.id)}
              active={activeToolId === tool.id}
              onToggle={() => handleToggle(tool.id)}
              onFocus={() => handleFocus(tool.id)}
              nonDefaults={getNonDefaults(tool.id)}
              category={getToolCategory(tool)}
            />
          ))}

          {filtered.length === 0 && (
            <div className="col-span-full py-12 text-center text-xs text-[var(--text-muted)]">
              No scanners match &quot;{search}&quot; in {activeCategory}
            </div>
          )}
        </div>

        {/* Quick Presets Bar */}
        <div className="pt-3 border-t border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs text-[var(--text-muted)]">
            <Zap size={13} className="text-indigo-400" />
            <span className="text-[11px] font-medium">Quick Bundles:</span>
          </div>

          <div className="flex items-center gap-1.5 flex-wrap">
            {PIPELINE_PRESETS.map((pr) => (
              <button
                key={pr.id}
                type="button"
                onClick={() => handleApplyPreset(pr.tools)}
                title={pr.desc}
                className="px-2.5 py-1 rounded-lg border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-indigo-500/10 hover:border-indigo-500/40 text-[11px] font-medium text-[var(--text-secondary)] hover:text-indigo-400 transition-all cursor-pointer"
              >
                + {pr.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* ── Right Side Panel: Inspector & Pipeline Intelligence ─────────── */}
      <div className="w-full lg:w-92 xl:w-96 shrink-0 space-y-3.5 lg:sticky lg:top-6">
        {/* Card 1: Tool Parameters Inspector (if focused) or Active Queue Overview */}
        {activeSelected && activeTool ? (
          <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col overflow-hidden animate-fadeIn">
            <div className="p-4 border-b border-[var(--border-default)] bg-[var(--bg-elevated)]/40 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <span className="text-[10px] font-bold text-indigo-500 uppercase font-mono block">
                  Configuration
                </span>
                <div className="flex items-center gap-2">
                  <h3 className="text-xs sm:text-sm font-bold text-[var(--text-primary)] truncate m-0">
                    {activeTool.label}
                  </h3>
                  <span className="px-1.5 py-0.2 rounded text-[9px] font-mono font-medium bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                    {getToolCategory(activeTool)}
                  </span>
                </div>
              </div>

              {activeTool.fields.length > 0 && (
                <button
                  type="button"
                  onClick={handleReset}
                  className="flex items-center gap-1 px-2 py-0.5 rounded-lg border border-[var(--border-default)] bg-[var(--bg-card)] hover:bg-[var(--bg-hover)] text-[10px] font-semibold text-[var(--text-secondary)] transition-colors cursor-pointer shrink-0"
                  title="Reset to recommended defaults"
                >
                  <RotateCcw size={10} />
                  <span>Defaults</span>
                </button>
              )}
            </div>

            <div className="p-4 max-h-[380px] overflow-y-auto space-y-3">
              <p className="text-[11px] text-[var(--text-muted)] m-0 leading-relaxed">
                {activeTool.desc}
              </p>

              {activeTool.fields.length > 0 ? (
                <div className="space-y-3 pt-2 border-t border-[var(--border-subtle)]">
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
                <div className="py-6 text-center text-xs text-[var(--text-muted)] border border-dashed border-[var(--border-default)] rounded-xl bg-[var(--bg-elevated)]/30">
                  <CheckCircle2 size={16} className="text-emerald-400 mx-auto mb-1.5" />
                  <span>Operates using authoritative zero-config optimal routines.</span>
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] p-4 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="size-6 rounded-lg bg-indigo-500/10 text-indigo-400 flex items-center justify-center">
                  <SlidersHorizontal size={13} />
                </div>
                <span className="text-xs font-bold text-[var(--text-primary)]">
                  Tool Parameter Inspector
                </span>
              </div>
              <span className="text-[10px] font-mono text-[var(--text-muted)]">
                Custom Flags
              </span>
            </div>

            <p className="text-[11px] text-[var(--text-muted)] m-0 leading-relaxed">
              Click on any security tool on the left to inspect and customize its runtime flags and options.
            </p>
          </div>
        )}

        {/* Card 2: Armed Pipeline Modules Queue */}
        <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] p-4 shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="size-6 rounded-lg bg-indigo-500/10 text-indigo-400 flex items-center justify-center">
                <Layers size={13} />
              </div>
              <span className="text-xs font-bold text-[var(--text-primary)]">
                Active Modules Queue
              </span>
            </div>
            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              <span className="size-1.5 rounded-full bg-emerald-500 animate-pulse" />
              {selectedTools.length} Armed
            </span>
          </div>

          {selectedTools.length > 0 ? (
            <div className="space-y-2.5">
              <div className="flex flex-wrap gap-1.5 max-h-36 overflow-y-auto p-0.5">
                {selectedTools.map((id) => {
                  const t = allTools.find((x) => x.id === id) ?? getTool(id);
                  const isFocused = activeToolId === id;
                  return (
                    <span
                      key={id}
                      onClick={() => setActiveToolId(id)}
                      className={cn(
                        'inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-mono font-medium border cursor-pointer transition-all',
                        isFocused
                          ? 'bg-indigo-500 text-white border-indigo-500 shadow-2xs font-bold'
                          : 'bg-[var(--bg-elevated)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-indigo-400 hover:border-indigo-500/40'
                      )}
                    >
                      <span>{t?.label ?? id}</span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onCheck(id);
                          if (activeToolId === id) setActiveToolId(null);
                        }}
                        className="hover:opacity-100 opacity-60 ml-0.5 cursor-pointer"
                        title="Remove from pipeline"
                      >
                        <X size={10} />
                      </button>
                    </span>
                  );
                })}
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-[var(--border-subtle)] text-[11px]">
                <span className="text-[var(--text-muted)] font-medium">Estimated Runtime:</span>
                <span className="font-mono font-bold text-indigo-400">~{estimatedMins} min cycle</span>
              </div>
            </div>
          ) : (
            <div className="p-3.5 rounded-lg bg-[var(--bg-elevated)] text-center text-xs text-[var(--text-muted)] border border-dashed border-[var(--border-default)]">
              No modules queued. Check tools on the left to include them in the scan pipeline.
            </div>
          )}
        </div>

        {/* Card 3: Execution Architecture & Worker Fleet */}
        <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] p-4 shadow-xs space-y-2.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="size-6 rounded-lg bg-indigo-500/10 text-indigo-400 flex items-center justify-center">
                <Server size={13} />
              </div>
              <span className="text-xs font-bold text-[var(--text-primary)]">
                Pipeline Architecture
              </span>
            </div>
            <span className="text-[10px] font-semibold text-indigo-400">
              Celery Pool
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="p-2.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] space-y-0.5">
              <span className="text-[10px] font-medium text-[var(--text-muted)] block">Concurrency</span>
              <span className="text-[11px] font-bold text-[var(--text-primary)] block">Parallel workers</span>
            </div>
            <div className="p-2.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] space-y-0.5">
              <span className="text-[10px] font-medium text-[var(--text-muted)] block">Safety Profile</span>
              <span className="text-[11px] font-bold text-emerald-400 block">Production Safe</span>
            </div>
          </div>
        </div>

        {/* Card 4: Recommended Security Practice */}
        <div className="rounded-xl border border-indigo-500/15 bg-gradient-to-br from-indigo-500/5 via-[var(--bg-card)] to-transparent p-3.5 flex items-start gap-2.5 text-xs shadow-2xs">
          <Sparkles size={14} className="text-indigo-400 shrink-0 mt-0.5" />
          <div className="space-y-0.5">
            <strong className="text-[11px] font-bold text-[var(--text-primary)] block">
              Autonomous Recurring Pipeline
            </strong>
            <p className="text-[10.5px] text-[var(--text-muted)] m-0 leading-relaxed">
              Selected scanners trigger asynchronously according to your recurrence schedule. Findings are cross-correlated into CVE intelligence.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
