// Path: src/app/admin/tools/page.tsx
// Authoritative Pentoolkit V2 Platform Tools & Fleet Governance (FE-V2-PLATFORM-ADMIN-3)

'use client';

import React, { useState } from 'react';
import {
  Wrench,
  Search,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Settings,
  RefreshCw,
  Clock,
  Layers,
  Terminal,
  Shield,
  Sliders,
  Cpu,
  Globe,
  Radio,
  Zap,
} from 'lucide-react';
import {
  usePlatformTools,
  useUpdatePlatformTool,
} from '@/features/platform-admin/hooks/use-platform-admin';
import type { PlatformToolConfig } from '@/features/platform-admin/types';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import CountUp from '@/components/ui/CountUp';
import { useToast } from '@/contexts/toast-context';

export default function AdminToolsPage() {
  const { success, error: showError, info: showInfo } = useToast();
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');

  const { data: tools, isLoading, error, refetch } = usePlatformTools();
  const updateToolMutation = useUpdatePlatformTool();

  // Edit limits modal
  const [editingTool, setEditingTool] = useState<PlatformToolConfig | null>(null);
  const [maxConcurrent, setMaxConcurrent] = useState<number>(5);
  const [timeoutSeconds, setTimeoutSeconds] = useState<number>(300);

  // Status mutation confirm dialog
  const [confirmDialog, setConfirmDialog] = useState<{
    open: boolean;
    tool?: PlatformToolConfig;
    action?: 'enable' | 'disable' | 'maintenance';
  }>({ open: false });

  const handleExecuteAction = async () => {
    if (!confirmDialog.tool || !confirmDialog.action) return;
    const tool = confirmDialog.tool;
    const toolId = tool.tool_id || (tool as any).name;

    try {
      if (confirmDialog.action === 'enable') {
        await updateToolMutation.mutateAsync({
          toolId,
          payload: { is_enabled: true, is_maintenance: false, reason: 'Tool fleet online enablement' },
        });
        success(`Scanner tool "${tool.display_name || toolId}" is now ENABLED`);
      } else if (confirmDialog.action === 'disable') {
        await updateToolMutation.mutateAsync({
          toolId,
          payload: { is_enabled: false, is_maintenance: false, reason: 'Tool fleet offline deactivation' },
        });
        showInfo(`Scanner tool "${tool.display_name || toolId}" has been DISABLED`);
      } else if (confirmDialog.action === 'maintenance') {
        await updateToolMutation.mutateAsync({
          toolId,
          payload: { is_enabled: true, is_maintenance: true, reason: 'Tool scheduled maintenance window' },
        });
        showInfo(`Scanner tool "${tool.display_name || toolId}" set to MAINTENANCE`);
      }
      setConfirmDialog({ open: false });
    } catch (err: any) {
      const msg = err?.response?.data?.message || err?.message || 'Tool status update failed.';
      showError(msg);
    }
  };

  const handleSaveLimits = async () => {
    if (!editingTool) return;
    const toolId = editingTool.tool_id || (editingTool as any).name;
    try {
      await updateToolMutation.mutateAsync({
        toolId,
        payload: {
          custom_config: {
            max_concurrent: maxConcurrent,
            timeout_seconds: timeoutSeconds,
          },
          reason: 'Custom runtime execution limits updated via Platform Admin Console',
        },
      });
      success(`Updated runtime limits for ${editingTool.display_name || toolId}`);
      setEditingTool(null);
    } catch (err: any) {
      const msg = err?.response?.data?.message || err?.message || 'Failed to update limits.';
      showError(msg);
    }
  };

  const toolList = Array.isArray(tools) ? tools : [];
  const categories = Array.from(new Set(toolList.map((t) => t.category).filter(Boolean)));

  const filteredTools = toolList.filter((t) => {
    const toolId = t.tool_id || (t as any).name || '';
    const matchesSearch =
      !search ||
      toolId.toLowerCase().includes(search.toLowerCase()) ||
      (t.display_name && t.display_name.toLowerCase().includes(search.toLowerCase())) ||
      (t.category && t.category.toLowerCase().includes(search.toLowerCase()));

    const matchesCat = categoryFilter === 'all' || t.category === categoryFilter;
    return matchesSearch && matchesCat;
  });

  const totalCount = toolList.length;
  const enabledCount = toolList.filter((t) => t.is_enabled && !t.is_maintenance).length;
  const maintenanceCount = toolList.filter((t) => t.is_maintenance).length;
  const disabledCount = toolList.filter((t) => !t.is_enabled).length;

  return (
    <div className="flex flex-col gap-6 w-full pb-16">
      {/* ── 1. Scanner Fleet Header ─────────────────────────── */}
      <div className="w-full rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-6 shadow-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="size-8 rounded-xl bg-[var(--accent-subtle)] border border-[var(--accent-border)] flex items-center justify-center text-[var(--accent-primary)] shadow-2xs">
              <Wrench size={18} strokeWidth={2.2} />
            </div>
            <h1 className="text-xl sm:text-2xl font-black tracking-tight text-[var(--text-primary)] m-0">
              Platform Scanner Fleet
            </h1>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 text-[10px] font-mono font-bold uppercase tracking-wider rounded-md bg-[var(--accent-subtle)] text-[var(--accent-primary-text)] border border-[var(--accent-border)] shadow-2xs">
              Execution Realm
            </span>
            <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[var(--text-muted)]">
              <span className="size-1.5 rounded-full bg-emerald-500" />
              {totalCount} Registered Engines
            </span>
          </div>
          <p className="text-xs text-[var(--text-muted)] mt-1.5 m-0 leading-relaxed max-w-2xl">
            Global tool registry configuration, execution concurrency, timeout thresholds, maintenance mode, and fleet health.
          </p>
        </div>

        <button
          type="button"
          onClick={() => refetch()}
          className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-bold rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] transition-all text-[var(--text-primary)] shadow-2xs cursor-pointer self-start sm:self-auto"
        >
          <RefreshCw size={13} strokeWidth={2.2} className={isLoading ? 'animate-spin text-[var(--accent-primary)]' : 'text-[var(--text-muted)]'} />
          <span>Refresh Fleet</span>
        </button>
      </div>

      {/* ── 2. Summary KPI Strip (Divided 4-Cell) ────────────── */}
      <section aria-labelledby="fleet-kpi-title" className="w-full rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs overflow-hidden">
        <h2 id="fleet-kpi-title" className="sr-only">Scanner Fleet Metrics</h2>
        <div className="grid grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[var(--border-subtle)]">
          <div className="p-5 flex flex-col justify-between hover:bg-[var(--bg-elevated)]/40 transition-colors">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">Fleet Size</span>
            <div className="mt-3 font-mono text-3xl font-black text-[var(--text-primary)]">
              <CountUp target={totalCount} />
            </div>
            <span className="mt-1 text-[10px] text-[var(--text-muted)]">Registered scanner engines</span>
          </div>

          <div className="p-5 flex flex-col justify-between hover:bg-[var(--bg-elevated)]/40 transition-colors">
            <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-400">Online & Active</span>
            <div className="mt-3 font-mono text-3xl font-black text-emerald-400">
              <CountUp target={enabledCount} />
            </div>
            <span className="mt-1 text-[10px] text-[var(--text-muted)]">Ready for execution</span>
          </div>

          <div className="p-5 flex flex-col justify-between hover:bg-[var(--bg-elevated)]/40 transition-colors">
            <span className="text-[11px] font-bold uppercase tracking-wider text-amber-400">Maintenance</span>
            <div className="mt-3 font-mono text-3xl font-black text-amber-400">
              <CountUp target={maintenanceCount} />
            </div>
            <span className="mt-1 text-[10px] text-[var(--text-muted)]">Temporarily paused</span>
          </div>

          <div className="p-5 flex flex-col justify-between hover:bg-[var(--bg-elevated)]/40 transition-colors">
            <span className="text-[11px] font-bold uppercase tracking-wider text-rose-400">Disabled / Offline</span>
            <div className="mt-3 font-mono text-3xl font-black text-rose-400">
              <CountUp target={disabledCount} />
            </div>
            <span className="mt-1 text-[10px] text-[var(--text-muted)]">Decommissioned engines</span>
          </div>
        </div>
      </section>

      {/* ── 3. Filters & Category Tabs ──────────────────────── */}
      <div className="p-4 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col md:flex-row gap-3 items-center justify-between">
        <div className="relative w-full md:w-88">
          <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
          <input
            id="admin-tools-search"
            name="search"
            type="text"
            placeholder="Search scanners by name, category, or engine..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2 text-xs rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-primary)] transition-colors"
          />
        </div>

        {/* Category Filter Pills */}
        <div className="flex flex-wrap items-center gap-1.5 w-full md:w-auto">
          {['all', 'dast', 'sast', 'network', 'cloud', 'recon', 'infra'].map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`px-3 py-1.5 text-xs font-bold rounded-xl border transition-all cursor-pointer ${
                categoryFilter === cat
                  ? 'bg-[var(--accent-subtle)] text-[var(--accent-primary-text)] border-[var(--accent-border)] shadow-2xs'
                  : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:bg-[var(--bg-hover)]'
              }`}
            >
              {cat.toUpperCase()}
            </button>
          ))}
        </div>
      </div>

      {/* ── 4. Scanner Fleet Table ──────────────────────────── */}
      <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="bg-[var(--bg-elevated)]/50 border-b border-[var(--border-subtle)] text-[var(--text-muted)] uppercase text-[10px] tracking-wider font-bold">
              <tr>
                <th className="py-3.5 px-5">Scanner Engine</th>
                <th className="py-3.5 px-4">Operational Status</th>
                <th className="py-3.5 px-4">Execution Limits</th>
                <th className="py-3.5 px-5 text-right">Fleet Controls</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/50">
              {isLoading ? (
                <tr>
                  <td colSpan={5} className="py-16 text-center text-text-muted">
                    <RefreshCw size={24} className="animate-spin mx-auto mb-3 text-primary" />
                    <span className="font-medium text-xs">Loading scanner fleet configuration...</span>
                  </td>
                </tr>
              ) : error ? (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-rose-400">
                    <AlertTriangle size={24} className="mx-auto mb-2 text-rose-400" />
                    Failed to load fleet configuration: {(error as any)?.message}
                  </td>
                </tr>
              ) : filteredTools.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-16 text-center text-text-muted">
                    <Wrench size={28} className="mx-auto mb-2 text-text-muted/60" />
                    <p className="font-semibold text-xs text-text-primary">No scanner tools found</p>
                    <p className="text-[11px] text-text-muted mt-0.5">Try adjusting your search criteria.</p>
                  </td>
                </tr>
              ) : (
                filteredTools.map((tool) => {
                  const toolId = tool.tool_id || (tool as any).name;
                  const isMaintenance = tool.is_maintenance;
                  const isEnabled = tool.is_enabled && !isMaintenance;
                  const maxConc = tool.custom_config?.max_concurrent ?? 5;
                  const timeout = tool.custom_config?.timeout_seconds ?? 300;

                  return (
                    <tr key={toolId} className="hover:bg-surface-1/60 transition-colors group">
                      {/* Tool ID */}
                      <td className="py-3.5 px-5">
                        <div className="flex items-center gap-3">
                          <div className="size-8 rounded-lg bg-surface-2 border border-border/80 flex items-center justify-center text-primary shrink-0 group-hover:border-primary/50 transition">
                            <Terminal size={15} />
                          </div>
                          <div className="min-w-0">
                            <div className="font-semibold text-text-primary flex items-center gap-2">
                              <span>{tool.display_name || toolId}</span>
                            </div>
                            <div className="text-[11px] text-text-muted font-mono">{toolId}</div>
                          </div>
                        </div>
                      </td>

                      {/* Category */}
                      <td className="py-3.5 px-4">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-surface-2 text-text-secondary border border-border">
                          {tool.category || 'General'}
                        </span>
                      </td>

                      {/* Operational Status */}
                      <td className="py-3.5 px-4">
                        {isMaintenance ? (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-500/10 text-amber-400 border border-amber-500/25 uppercase tracking-wide">
                            <AlertTriangle size={12} /> Maintenance
                          </span>
                        ) : isEnabled ? (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/25 uppercase tracking-wide">
                            <span className="size-1.5 rounded-full bg-emerald-400 animate-pulse" />
                            Enabled
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-rose-500/10 text-rose-400 border border-rose-500/25 uppercase tracking-wide">
                            <span className="size-1.5 rounded-full bg-rose-400" />
                            Disabled
                          </span>
                        )}
                      </td>

                      {/* Execution Limits */}
                      <td className="py-3.5 px-4 text-text-secondary font-mono text-[11px]">
                        <span className="flex items-center gap-2">
                          <span className="inline-flex items-center gap-1 bg-surface-1 px-2 py-0.5 rounded border border-border/50">
                            <Layers size={11} className="text-text-muted" /> {maxConc} max
                          </span>
                          <span className="inline-flex items-center gap-1 bg-surface-1 px-2 py-0.5 rounded border border-border/50">
                            <Clock size={11} className="text-text-muted" /> {timeout}s
                          </span>
                        </span>
                      </td>

                      {/* Fleet Controls */}
                      <td className="py-3.5 px-5 text-right">
                        <div className="inline-flex items-center gap-2 justify-end">
                          <button
                            onClick={() => {
                              setEditingTool(tool);
                              setMaxConcurrent(tool.custom_config?.max_concurrent ?? 5);
                              setTimeoutSeconds(tool.custom_config?.timeout_seconds ?? 300);
                            }}
                            className="p-1.5 rounded-md border border-border bg-surface-1 hover:bg-surface-2 text-text-secondary transition shadow-sm"
                            title="Configure execution limits"
                          >
                            <Sliders size={14} />
                          </button>

                          {isEnabled ? (
                            <>
                              <button
                                onClick={() => setConfirmDialog({ open: true, tool, action: 'maintenance' })}
                                className="px-2.5 py-1 text-xs rounded-md bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 border border-amber-500/20 font-semibold transition shadow-sm active:scale-95"
                              >
                                Maintenance
                              </button>
                              <button
                                onClick={() => setConfirmDialog({ open: true, tool, action: 'disable' })}
                                className="px-2.5 py-1 text-xs rounded-md bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/20 font-semibold transition shadow-sm active:scale-95"
                              >
                                Disable
                              </button>
                            </>
                          ) : isMaintenance ? (
                            <>
                              <button
                                onClick={() => setConfirmDialog({ open: true, tool, action: 'enable' })}
                                className="px-2.5 py-1 text-xs rounded-md bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/20 font-semibold transition shadow-sm active:scale-95"
                              >
                                Enable
                              </button>
                              <button
                                onClick={() => setConfirmDialog({ open: true, tool, action: 'disable' })}
                                className="px-2.5 py-1 text-xs rounded-md bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/20 font-semibold transition shadow-sm active:scale-95"
                              >
                                Disable
                              </button>
                            </>
                          ) : (
                            <button
                              onClick={() => setConfirmDialog({ open: true, tool, action: 'enable' })}
                              className="px-2.5 py-1 text-xs rounded-md bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/20 font-semibold transition shadow-sm active:scale-95"
                            >
                              Enable Tool
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ── 5. Edit Tool Limits Modal ───────────────────────── */}
      {editingTool && (
        <div className="fixed inset-0 z-[1100] flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="bg-card border border-border rounded-xl max-w-md w-full p-6 space-y-5 shadow-2xl animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-border/60 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="p-1.5 rounded-lg bg-primary/10 text-primary">
                  <Sliders size={16} />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-text-primary">Configure Execution Limits</h3>
                  <p className="text-[11px] text-text-muted font-mono">{editingTool.tool_id || (editingTool as any).name}</p>
                </div>
              </div>
            </div>

            <div className="space-y-4 text-xs">
              <div>
                <label htmlFor="admin-tool-max-concurrent" className="block text-text-secondary font-semibold mb-1.5">
                  Max Concurrent Instances ({maxConcurrent})
                </label>
                <input
                  id="admin-tool-max-concurrent"
                  name="maxConcurrent"
                  type="number"
                  min={1}
                  max={50}
                  value={maxConcurrent}
                  onChange={(e) => setMaxConcurrent(parseInt(e.target.value) || 1)}
                  className="w-full px-3 py-2 bg-surface-1 border border-border/80 rounded-lg text-text-primary font-mono focus:outline-none focus:border-primary"
                />
                <p className="text-[10px] text-text-muted mt-1">Maximum parallel jobs across the entire tenant worker fleet.</p>
              </div>

              <div>
                <label htmlFor="admin-tool-timeout" className="block text-text-secondary font-semibold mb-1.5">
                  Execution Timeout (Seconds: {timeoutSeconds}s)
                </label>
                <input
                  id="admin-tool-timeout"
                  name="timeoutSeconds"
                  type="number"
                  min={10}
                  max={7200}
                  step={30}
                  value={timeoutSeconds}
                  onChange={(e) => setTimeoutSeconds(parseInt(e.target.value) || 300)}
                  className="w-full px-3 py-2 bg-surface-1 border border-border/80 rounded-lg text-text-primary font-mono focus:outline-none focus:border-primary"
                />
                <p className="text-[10px] text-text-muted mt-1">Maximum permissible execution time before scanner worker aborts.</p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-border/60">
              <button
                onClick={() => setEditingTool(null)}
                className="px-3.5 py-1.5 text-xs rounded-lg border border-border hover:bg-surface-2 text-text-secondary transition font-medium"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveLimits}
                className="px-4 py-1.5 text-xs rounded-lg bg-primary hover:bg-primary/90 text-white font-semibold transition shadow-sm active:scale-95"
              >
                Save Configuration
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── 6. Confirmation Modal ────────────────────────────── */}
      <ConfirmDialog
        open={confirmDialog.open}
        title={
          confirmDialog.action === 'enable'
            ? 'Enable Scanner Tool'
            : confirmDialog.action === 'disable'
            ? 'Disable Scanner Tool'
            : 'Set Tool to Maintenance'
        }
        message={
          confirmDialog.action === 'enable'
            ? `Re-enable scanner "${confirmDialog.tool?.display_name || confirmDialog.tool?.tool_id}"? Tenants will immediately be able to launch scans with this tool.`
            : confirmDialog.action === 'disable'
            ? `Disable scanner "${confirmDialog.tool?.display_name || confirmDialog.tool?.tool_id}"? All future scans requiring this tool will be blocked.`
            : `Set scanner "${confirmDialog.tool?.display_name || confirmDialog.tool?.tool_id}" to maintenance mode? New executions will be queued or paused.`
        }
        confirmLabel={
          confirmDialog.action === 'enable'
            ? 'Enable Tool'
            : confirmDialog.action === 'disable'
            ? 'Disable Tool'
            : 'Set Maintenance'
        }
        danger={confirmDialog.action === 'disable'}
        onConfirm={handleExecuteAction}
        onCancel={() => setConfirmDialog({ open: false })}
      />
    </div>
  );
}
