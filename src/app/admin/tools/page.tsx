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
    <div className="space-y-6 p-6 max-w-7xl mx-auto pb-16">
      {/* ── 1. Header ────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-border/80 pb-5">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-bold tracking-tight text-text-primary">
              Scanner Fleet Governance
            </h1>
            <span className="px-2.5 py-0.5 text-xs font-bold rounded-full bg-surface-2 text-text-secondary border border-border shadow-sm">
              {totalCount} Registered Scanners
            </span>
            <span className="px-2.5 py-0.5 text-xs font-bold rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              Fleet Operational
            </span>
          </div>
          <p className="text-sm text-text-muted mt-1.5">
            Global tool registry configuration, execution concurrency, timeout thresholds, maintenance mode, and fleet health.
          </p>
        </div>

        <button
          onClick={() => refetch()}
          className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-lg border border-border bg-card hover:bg-surface-2 hover:border-border-strong transition-all text-text-primary shadow-sm active:scale-95 self-start sm:self-auto"
        >
          <RefreshCw size={13} className={isLoading ? 'animate-spin text-primary' : 'text-text-muted'} />
          <span>Refresh Fleet</span>
        </button>
      </div>

      {/* ── 2. Summary KPI Counters ─────────────────────────── */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="p-3.5 rounded-xl border border-border bg-card shadow-sm flex items-center justify-between">
          <div>
            <div className="text-[11px] font-semibold text-text-muted uppercase tracking-wider">Fleet Size</div>
            <div className="text-xl font-bold font-mono text-text-primary mt-0.5">{totalCount}</div>
          </div>
          <div className="size-8 rounded-lg bg-blue-500/10 text-blue-400 flex items-center justify-center">
            <Wrench size={16} />
          </div>
        </div>

        <div className="p-3.5 rounded-xl border border-border bg-card shadow-sm flex items-center justify-between">
          <div>
            <div className="text-[11px] font-semibold text-emerald-400 uppercase tracking-wider">Online & Active</div>
            <div className="text-xl font-bold font-mono text-emerald-400 mt-0.5">{enabledCount}</div>
          </div>
          <div className="size-8 rounded-lg bg-emerald-500/10 text-emerald-400 flex items-center justify-center">
            <CheckCircle2 size={16} />
          </div>
        </div>

        <div className="p-3.5 rounded-xl border border-border bg-card shadow-sm flex items-center justify-between">
          <div>
            <div className="text-[11px] font-semibold text-amber-400 uppercase tracking-wider">Maintenance</div>
            <div className="text-xl font-bold font-mono text-amber-400 mt-0.5">{maintenanceCount}</div>
          </div>
          <div className="size-8 rounded-lg bg-amber-500/10 text-amber-400 flex items-center justify-center">
            <AlertTriangle size={16} />
          </div>
        </div>

        <div className="p-3.5 rounded-xl border border-border bg-card shadow-sm flex items-center justify-between">
          <div>
            <div className="text-[11px] font-semibold text-rose-400 uppercase tracking-wider">Disabled / Offline</div>
            <div className="text-xl font-bold font-mono text-rose-400 mt-0.5">{disabledCount}</div>
          </div>
          <div className="size-8 rounded-lg bg-rose-500/10 text-rose-400 flex items-center justify-center">
            <XCircle size={16} />
          </div>
        </div>
      </div>

      {/* ── 3. Filters & Category Tabs ──────────────────────── */}
      <div className="p-4 rounded-xl border border-border bg-card shadow-sm flex flex-col md:flex-row gap-3 items-center justify-between">
        <div className="relative w-full md:w-88">
          <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-muted" />
          <input
            id="admin-tools-search"
            name="search"
            type="text"
            placeholder="Search scanner tools by name, ID, or category..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2 text-xs bg-surface-1 border border-border/80 rounded-lg text-text-primary placeholder:text-text-muted focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
          <select
            id="admin-tools-category"
            name="category"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            aria-label="Filter by tool category"
            className="px-3 py-2 text-xs bg-surface-1 border border-border/80 rounded-lg text-text-secondary focus:outline-none focus:border-primary transition font-medium"
          >
            <option value="all">All Tool Categories ({totalCount})</option>
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* ── 4. Enhanced Fleet Table ─────────────────────────── */}
      <div className="rounded-xl border border-border bg-card overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-surface-1/90 border-b border-border text-text-secondary uppercase text-[10px] tracking-wider font-bold">
              <tr>
                <th className="py-3.5 px-5">Scanner Tool Identity</th>
                <th className="py-3.5 px-4">Category</th>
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
