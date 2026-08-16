// Path: src/app/admin/tools/page.tsx
// Authoritative Pentoolkit V2 Scanner Fleet Governance (FE-V2-PLATFORM-ADMIN-3)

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
} from 'lucide-react';
import {
  usePlatformTools,
  useUpdatePlatformTool,
} from '@/features/platform-admin/hooks/use-platform-admin';
import type { PlatformToolConfig } from '@/features/platform-admin/types';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import { useToast } from '@/contexts/toast-context';

export default function AdminToolsPage() {
  const { success, error: showError, info: showInfo, warning: showWarning } = useToast();
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');

  const { data: tools, isLoading, error, refetch } = usePlatformTools();
  const updateToolMutation = useUpdatePlatformTool();

  // Drawer / modal for tool custom configuration
  const [editingTool, setEditingTool] = useState<PlatformToolConfig | null>(null);
  const [maxConcurrent, setMaxConcurrent] = useState<number>(5);
  const [timeoutSeconds, setTimeoutSeconds] = useState<number>(300);

  // Confirmation modal for fleet status modifications
  const [confirmDialog, setConfirmDialog] = useState<{
    open: boolean;
    tool?: PlatformToolConfig;
    action?: 'enable' | 'disable' | 'maintenance';
  }>({ open: false });

  const handleExecuteAction = async () => {
    if (!confirmDialog.tool || !confirmDialog.action) return;
    const tool = confirmDialog.tool;

    try {
      if (confirmDialog.action === 'enable') {
        await updateToolMutation.mutateAsync({
          toolId: tool.tool_id,
          payload: { is_enabled: true, is_maintenance: false, reason: 'Tool enabled via Platform Admin Console' },
        });
        success(`${tool.display_name || tool.tool_id} enabled for scan execution`);
      } else if (confirmDialog.action === 'disable') {
        await updateToolMutation.mutateAsync({
          toolId: tool.tool_id,
          payload: { is_enabled: false, is_maintenance: false, reason: 'Tool disabled via Platform Admin Console' },
        });
        showInfo(`${tool.display_name || tool.tool_id} disabled platform-wide`);
      } else if (confirmDialog.action === 'maintenance') {
        await updateToolMutation.mutateAsync({
          toolId: tool.tool_id,
          payload: { is_enabled: true, is_maintenance: true, reason: 'Tool placed into maintenance mode' },
        });
        showWarning(`${tool.display_name || tool.tool_id} switched to maintenance mode`);
      }
      setConfirmDialog({ open: false });
    } catch (err: any) {
      showError(err?.response?.data?.message || err?.message || 'Failed to update tool configuration');
    }
  };

  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTool) return;

    try {
      await updateToolMutation.mutateAsync({
        toolId: editingTool.tool_id,
        payload: {
          custom_config: {
            ...editingTool.custom_config,
            max_concurrent: maxConcurrent,
            timeout_seconds: timeoutSeconds,
          },
          reason: 'Concurrency and timeout limits configured by Platform Admin',
        },
      });
      success(`Updated limits for ${editingTool.display_name || editingTool.tool_id}`);
      setEditingTool(null);
    } catch (err: any) {
      showError(err?.response?.data?.message || err?.message || 'Failed to update limits');
    }
  };

  const toolList = tools ?? [];
  const categories = Array.from(new Set(toolList.map((t) => t.category).filter(Boolean)));

  const filteredTools = toolList.filter((t) => {
    const matchesSearch =
      !search ||
      t.tool_id.toLowerCase().includes(search.toLowerCase()) ||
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
    <div className="space-y-6 p-6 max-w-7xl mx-auto">
      {/* ── Header ────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-border pb-5">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight text-text-primary">
              Scanner Fleet Governance
            </h1>
            <span className="px-2.5 py-0.5 text-xs font-semibold rounded bg-surface-2 text-text-secondary border border-border">
              {totalCount} Registered Tools
            </span>
          </div>
          <p className="text-sm text-text-muted mt-1">
            Global tool registry configuration, runtime execution parameters, maintenance mode, and fleet health.
          </p>
        </div>

        <button
          onClick={() => refetch()}
          className="inline-flex items-center gap-2 px-3 py-1.5 text-xs font-medium rounded-md border border-border bg-card hover:bg-surface-2 transition text-text-secondary self-start sm:self-auto"
        >
          <RefreshCw size={13} className={isLoading ? 'animate-spin' : ''} />
          Refresh
        </button>
      </div>

      {/* ── Summary Counters ──────────────────────────────── */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="p-4 rounded-lg border border-border bg-card">
          <div className="text-xs text-text-muted font-medium">Fleet Size</div>
          <div className="text-2xl font-bold font-mono text-text-primary mt-1">{totalCount}</div>
        </div>
        <div className="p-4 rounded-lg border border-border bg-card">
          <div className="text-xs text-emerald-400 font-medium flex items-center gap-1.5">
            <CheckCircle2 size={13} /> Active & Enabled
          </div>
          <div className="text-2xl font-bold font-mono text-emerald-400 mt-1">{enabledCount}</div>
        </div>
        <div className="p-4 rounded-lg border border-border bg-card">
          <div className="text-xs text-amber-400 font-medium flex items-center gap-1.5">
            <AlertTriangle size={13} /> Maintenance Mode
          </div>
          <div className="text-2xl font-bold font-mono text-amber-400 mt-1">{maintenanceCount}</div>
        </div>
        <div className="p-4 rounded-lg border border-border bg-card">
          <div className="text-xs text-rose-400 font-medium flex items-center gap-1.5">
            <XCircle size={13} /> Disabled / Offline
          </div>
          <div className="text-2xl font-bold font-mono text-rose-400 mt-1">{disabledCount}</div>
        </div>
      </div>

      {/* ── Filters & Search ──────────────────────────────── */}
      <div className="flex flex-col md:flex-row gap-3 items-center justify-between">
        <div className="relative w-full md:w-80">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />
          <input
            type="text"
            placeholder="Search scanner tools..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-1.5 text-xs bg-card border border-border rounded-md text-text-primary focus:outline-none focus:border-primary"
          />
        </div>

        <div className="flex items-center gap-3 w-full md:w-auto">
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="px-3 py-1.5 text-xs bg-card border border-border rounded-md text-text-secondary focus:outline-none focus:border-primary"
          >
            <option value="all">All Categories</option>
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* ── Fleet Table ───────────────────────────────────── */}
      <div className="rounded-lg border border-border bg-card overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-surface-1 border-b border-border text-text-secondary uppercase text-[10px] tracking-wider font-semibold">
              <tr>
                <th className="py-3 px-4">Tool Identity</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4">Operational Status</th>
                <th className="py-3 px-4">Execution Limits</th>
                <th className="py-3 px-4 text-right">Fleet Controls</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {isLoading ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-text-muted">
                    <RefreshCw size={20} className="animate-spin mx-auto mb-2 text-primary" />
                    Loading scanner fleet...
                  </td>
                </tr>
              ) : error ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-rose-400">
                    Failed to load fleet configuration: {(error as any)?.message}
                  </td>
                </tr>
              ) : filteredTools.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-text-muted">
                    No scanner tools found matching query.
                  </td>
                </tr>
              ) : (
                filteredTools.map((tool) => {
                  const isMaintenance = tool.is_maintenance;
                  const isEnabled = tool.is_enabled && !isMaintenance;
                  const maxConc = tool.custom_config?.max_concurrent ?? 5;
                  const timeout = tool.custom_config?.timeout_seconds ?? 300;

                  return (
                    <tr key={tool.tool_id} className="hover:bg-surface-1/50 transition-colors">
                      {/* Tool ID */}
                      <td className="py-3 px-4">
                        <div className="font-semibold text-text-primary flex items-center gap-2">
                          <Terminal size={14} className="text-primary" />
                          <span>{tool.display_name || tool.tool_id}</span>
                        </div>
                        <div className="text-[11px] text-text-muted font-mono">{tool.tool_id}</div>
                      </td>

                      {/* Category */}
                      <td className="py-3 px-4">
                        <span className="inline-flex px-2 py-0.5 rounded text-[10px] font-semibold uppercase bg-surface-2 text-text-secondary border border-border">
                          {tool.category || 'General'}
                        </span>
                      </td>

                      {/* Operational Status */}
                      <td className="py-3 px-4">
                        {isMaintenance ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded text-[11px] font-semibold bg-amber-500/10 text-amber-400 border border-amber-500/20 uppercase tracking-wide">
                            <AlertTriangle size={12} /> Maintenance
                          </span>
                        ) : isEnabled ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded text-[11px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 uppercase tracking-wide">
                            <CheckCircle2 size={12} /> Enabled
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded text-[11px] font-semibold bg-rose-500/10 text-rose-400 border border-rose-500/20 uppercase tracking-wide">
                            <XCircle size={12} /> Disabled
                          </span>
                        )}
                      </td>

                      {/* Execution Limits */}
                      <td className="py-3 px-4 text-text-muted font-mono text-[11px]">
                        <span className="flex items-center gap-1">
                          <Layers size={11} /> {maxConc} concurrent · <Clock size={11} /> {timeout}s timeout
                        </span>
                      </td>

                      {/* Fleet Controls */}
                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex items-center gap-1.5 justify-end">
                          <button
                            onClick={() => {
                              setEditingTool(tool);
                              setMaxConcurrent(tool.custom_config?.max_concurrent ?? 5);
                              setTimeoutSeconds(tool.custom_config?.timeout_seconds ?? 300);
                            }}
                            className="p-1.5 rounded border border-border hover:bg-surface-2 text-text-secondary transition"
                            title="Configure limits"
                          >
                            <Settings size={13} />
                          </button>

                          {isEnabled ? (
                            <>
                              <button
                                onClick={() => setConfirmDialog({ open: true, tool, action: 'maintenance' })}
                                className="px-2 py-1 text-[11px] rounded bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 font-medium transition"
                              >
                                Maintenance
                              </button>
                              <button
                                onClick={() => setConfirmDialog({ open: true, tool, action: 'disable' })}
                                className="px-2 py-1 text-[11px] rounded bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 font-medium transition"
                              >
                                Disable
                              </button>
                            </>
                          ) : isMaintenance ? (
                            <>
                              <button
                                onClick={() => setConfirmDialog({ open: true, tool, action: 'enable' })}
                                className="px-2 py-1 text-[11px] rounded bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 font-medium transition"
                              >
                                Enable
                              </button>
                              <button
                                onClick={() => setConfirmDialog({ open: true, tool, action: 'disable' })}
                                className="px-2 py-1 text-[11px] rounded bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 font-medium transition"
                              >
                                Disable
                              </button>
                            </>
                          ) : (
                            <button
                              onClick={() => setConfirmDialog({ open: true, tool, action: 'enable' })}
                              className="px-2.5 py-1 text-[11px] rounded bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 font-medium transition"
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

      {/* ── Edit Tool Limits Modal ────────────────────────── */}
      {editingTool && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="bg-card border border-border rounded-lg max-w-md w-full p-6 space-y-4 shadow-xl">
            <h3 className="text-base font-bold text-text-primary">
              Configure Execution Limits: {editingTool.display_name || editingTool.tool_id}
            </h3>
            <form onSubmit={handleSaveConfig} className="space-y-4 text-xs">
              <div>
                <label className="block text-text-secondary font-medium mb-1">Max Concurrency</label>
                <input
                  type="number"
                  min="1"
                  max="100"
                  value={maxConcurrent}
                  onChange={(e) => setMaxConcurrent(Number(e.target.value))}
                  className="w-full px-3 py-2 bg-surface-1 border border-border rounded text-text-primary focus:outline-none focus:border-primary font-mono"
                />
                <p className="text-[11px] text-text-muted mt-1">Maximum simultaneous scanner processes.</p>
              </div>

              <div>
                <label className="block text-text-secondary font-medium mb-1">Execution Timeout (seconds)</label>
                <input
                  type="number"
                  min="30"
                  max="3600"
                  value={timeoutSeconds}
                  onChange={(e) => setTimeoutSeconds(Number(e.target.value))}
                  className="w-full px-3 py-2 bg-surface-1 border border-border rounded text-text-primary focus:outline-none focus:border-primary font-mono"
                />
                <p className="text-[11px] text-text-muted mt-1">Hard timeout limit before job cancellation.</p>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingTool(null)}
                  className="px-3 py-1.5 text-xs rounded border border-border hover:bg-surface-2 transition text-text-secondary"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={updateToolMutation.isPending}
                  className="px-4 py-1.5 text-xs rounded bg-primary text-primary-foreground font-medium hover:bg-primary/90 transition"
                >
                  {updateToolMutation.isPending ? 'Saving...' : 'Save Configuration'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── Confirmation Dialog for Fleet Status Changes ─── */}
      {confirmDialog.open && confirmDialog.tool && (
        <ConfirmDialog
          open={confirmDialog.open}
          title={
            confirmDialog.action === 'disable'
              ? `Disable Scanner Tool: ${confirmDialog.tool.display_name || confirmDialog.tool.tool_id}`
              : confirmDialog.action === 'maintenance'
              ? `Set Maintenance Mode: ${confirmDialog.tool.display_name || confirmDialog.tool.tool_id}`
              : `Enable Scanner Tool: ${confirmDialog.tool.display_name || confirmDialog.tool.tool_id}`
          }
          message={
            confirmDialog.action === 'disable'
              ? 'WARNING: Disabling this tool affects scan execution platform-wide. Scans requesting this tool will fail closed or skip this engine.'
              : confirmDialog.action === 'maintenance'
              ? 'Placing this tool in maintenance mode will temporarily prevent new scan jobs from utilizing this tool engine across all organizations.'
              : 'Enabling this tool will make it immediately available for scan execution platform-wide.'
          }
          confirmLabel={
            confirmDialog.action === 'disable'
              ? 'Disable Tool Platform-wide'
              : confirmDialog.action === 'maintenance'
              ? 'Enter Maintenance Mode'
              : 'Enable Tool'
          }
          danger={confirmDialog.action === 'disable'}
          loading={updateToolMutation.isPending}
          onConfirm={handleExecuteAction}
          onCancel={() => setConfirmDialog({ open: false })}
        />
      )}
    </div>
  );
}
