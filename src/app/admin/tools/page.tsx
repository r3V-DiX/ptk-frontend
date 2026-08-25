// Path: src/app/admin/tools/page.tsx
// Authoritative Pentoolkit V2 Platform Tools & Fleet Governance (FE-V2-PLATFORM-ADMIN-3)

'use client';

import React, { useState } from 'react';
import {
  Wrench,
  Search,
  RefreshCw,
  Radio,
} from 'lucide-react';
import {
  usePlatformTools,
  useUpdatePlatformTool,
} from '@/features/platform-admin/hooks/use-platform-admin';
import type { PlatformToolConfig } from '@/features/platform-admin/types';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import { useToast } from '@/contexts/toast-context';
import { ToolKpiCards } from './_components/ToolKpiCards';
import { ToolLimitsModal } from './_components/ToolLimitsModal';
import { ToolFleetTable } from './_components/ToolFleetTable';

export default function AdminToolsPage() {
  const { success, error: showError, info: showInfo } = useToast();
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');

  const { data: tools, isLoading, error, refetch, isFetching, dataUpdatedAt } = usePlatformTools();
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

  const secondsAgo = dataUpdatedAt ? Math.max(0, Math.floor((Date.now() - dataUpdatedAt) / 1000)) : 0;
  const updatedString = secondsAgo === 0 ? 'just now' : `${secondsAgo}s ago`;

  return (
    <div className="flex flex-col gap-8 w-full pb-20">
      {/* ── 1. Top Summary & Action Header ───────────────────────────────── */}
      <div className="w-full rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-6 sm:p-7 shadow-xs flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-3">
            <div className="size-10 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-md shadow-indigo-500/25 flex items-center justify-center">
              <Wrench size={20} strokeWidth={2.4} />
            </div>
            <h1 className="text-2xl sm:text-[28px] font-black tracking-tight text-[var(--text-primary)] m-0">
              Platform Scanner Fleet &amp; Runtime Governance
            </h1>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 shadow-2xs">
              <span className="size-2 rounded-full bg-emerald-500 shadow-sm shadow-emerald-500/50" />
              {enabledCount}/{totalCount} Active
            </span>
          </div>

          <p className="text-xs sm:text-[13px] text-[var(--text-muted)] font-mono m-0 flex flex-wrap items-center gap-x-2.5 pt-0.5">
            <span>Production Environment</span>
            <span>·</span>
            <span>{totalCount} Registered Engines</span>
            <span>·</span>
            <span>Execution Realm</span>
            <span>·</span>
            <span>Updated {updatedString}</span>
          </p>
        </div>

        {/* Polling & Refresh Controls */}
        <div className="flex items-center gap-3 self-start lg:self-auto shrink-0 pt-1 lg:pt-0">
          <label className="inline-flex items-center gap-2 text-xs font-semibold text-[var(--text-secondary)] cursor-pointer bg-[var(--bg-elevated)] px-3 py-2.5 border border-[var(--border-default)] rounded-xl shadow-2xs hover:bg-[var(--bg-hover)] transition-colors">
            <input
              type="checkbox"
              checked={autoRefresh}
              onChange={(e) => setAutoRefresh(e.target.checked)}
              className="rounded border-[var(--border-default)] text-indigo-600 focus:ring-0 cursor-pointer"
            />
            <span className="flex items-center gap-1.5">
              <Radio size={13} className={autoRefresh ? 'text-emerald-500 animate-pulse' : 'text-[var(--text-muted)]'} />
              <span>Auto-poll (15s)</span>
            </span>
          </label>

          <button
            type="button"
            onClick={() => refetch()}
            disabled={isFetching}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-bold rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] transition-all text-[var(--text-primary)] shadow-2xs cursor-pointer disabled:opacity-50"
          >
            <RefreshCw
              size={14}
              strokeWidth={2.4}
              className={isFetching || isLoading ? 'animate-spin text-indigo-500' : 'text-[var(--text-muted)]'}
            />
            <span>Poll Now</span>
          </button>
        </div>
      </div>

      {/* ── 2. Telemetry KPI Cards ──────────────────────────────────────── */}
      <ToolKpiCards
        totalCount={totalCount}
        enabledCount={enabledCount}
        maintenanceCount={maintenanceCount}
        disabledCount={disabledCount}
      />

      {/* ── 3. Filters & Search Section ─────────────────────────────────── */}
      <section aria-labelledby="fleet-table-title" className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-0.5">
          <h2 id="fleet-table-title" className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] m-0 flex items-center gap-2">
            <span className="size-2 rounded-full bg-blue-500" />
            Scanner Engine Fleet &amp; Runtime Configurations
          </h2>
          <span className="text-[11px] font-mono text-[var(--text-muted)]">
            Showing <strong className="text-[var(--text-primary)]">{filteredTools.length}</strong> of{' '}
            <strong className="text-[var(--text-primary)]">{totalCount}</strong> engines
          </span>
        </div>

        {/* Search & Category Filter Bar */}
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] pointer-events-none" />
            <input
              type="text"
              placeholder="Search scanners by name, category, or engine ID..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-3.5 py-2.5 text-xs rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-indigo-500 transition-colors shadow-2xs"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1.5 bg-[var(--bg-card)] border border-[var(--border-default)] p-1 rounded-xl shadow-2xs">
            {['all', 'dast', 'sast', 'network', 'cloud', 'recon', 'infra'].map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer whitespace-nowrap ${
                  categoryFilter === cat
                    ? 'bg-gradient-to-r from-indigo-500 to-violet-600 text-white shadow-xs'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]'
                }`}
              >
                {cat.toUpperCase()}
              </button>
            ))}
          </div>
        </div>

        {/* ── 4. Scanner Fleet Table ────────────────────────────────────── */}
        <ToolFleetTable
          tools={filteredTools}
          isLoading={isLoading}
          error={error}
          onConfigureLimits={(tool) => {
            setEditingTool(tool);
            setMaxConcurrent(tool.custom_config?.max_concurrent ?? 5);
            setTimeoutSeconds(tool.custom_config?.timeout_seconds ?? 300);
          }}
          onRequestAction={(tool, action) => setConfirmDialog({ open: true, tool, action })}
        />
      </section>

      {/* ── 5. Edit Tool Limits Modal ───────────────────────────────────── */}
      {editingTool && (
        <ToolLimitsModal
          tool={editingTool}
          maxConcurrent={maxConcurrent}
          timeoutSeconds={timeoutSeconds}
          loading={updateToolMutation.isPending}
          onMaxConcurrentChange={setMaxConcurrent}
          onTimeoutSecondsChange={setTimeoutSeconds}
          onSave={handleSaveLimits}
          onClose={() => setEditingTool(null)}
        />
      )}

      {/* ── 6. Confirmation Modal ────────────────────────────────────────── */}
      <ConfirmDialog
        open={confirmDialog.open}
        title={
          confirmDialog.action === 'enable'
            ? 'Enable Scanner Tool'
            : confirmDialog.action === 'disable'
            ? 'Disable Scanner Tool'
            : 'Set Tool to Maintenance'
        }
        badgeLabel={
          confirmDialog.action === 'disable'
            ? 'EMERGENCY ACTION'
            : confirmDialog.action === 'maintenance'
            ? 'MAINTENANCE WINDOW'
            : 'FLEET ACTIVATION'
        }
        message={
          confirmDialog.action === 'enable'
            ? `Re-enable scanner tool "${confirmDialog.tool?.display_name || confirmDialog.tool?.tool_id}"? Tenants will immediately be able to launch scans with this tool.`
            : confirmDialog.action === 'disable'
            ? `Disable scanner tool "${confirmDialog.tool?.display_name || confirmDialog.tool?.tool_id}"? All future scans requiring this tool will be prevented.`
            : `Set scanner tool "${confirmDialog.tool?.display_name || confirmDialog.tool?.tool_id}" to maintenance mode? New executions will be queued or paused.`
        }
        detail={
          confirmDialog.action === 'disable'
            ? 'Existing running containers will terminate, and queued scans will be halted.'
            : 'Execution concurrency and timeout parameters will remain preserved.'
        }
        structuredDetails={
          confirmDialog.tool
            ? {
                warningTitle:
                  confirmDialog.action === 'disable'
                    ? 'This will immediately disable the scanner engine'
                    : confirmDialog.action === 'maintenance'
                    ? 'This will set the scanner to maintenance mode'
                    : 'This will bring the scanner engine online',
                warningText: `Are you sure you want to update operational status for scanner engine "${confirmDialog.tool.display_name || confirmDialog.tool.tool_id}"?`,
                warningSubtext:
                  confirmDialog.action === 'disable'
                    ? 'This action will prevent all future scan executions using this engine.'
                    : 'Worker dispatch channels will be updated across the cluster.',
                sectionTitle: 'Scanner Engine Details',
                scheduleName: confirmDialog.tool.display_name || confirmDialog.tool.tool_id,
                scheduleSubname: confirmDialog.tool.tool_id,
                target: confirmDialog.tool.category ? `Category: ${confirmDialog.tool.category.toUpperCase()}` : 'General Category',
                targetCount: `${confirmDialog.tool.custom_config?.max_concurrent ?? 5} max parallel`,
                nextRun: `Timeout: ${confirmDialog.tool.custom_config?.timeout_seconds ?? 300}s`,
                whatHappensNext: [
                  confirmDialog.action === 'disable'
                    ? 'Engine becomes unavailable for tenant scans'
                    : confirmDialog.action === 'maintenance'
                    ? 'Engine enters maintenance queue'
                    : 'Engine becomes available for cluster dispatches',
                  'Celery task dispatchers update routing tables',
                  'You can modify this status anytime',
                ],
                auditLogged: true,
              }
            : undefined
        }
        confirmLabel={
          confirmDialog.action === 'enable'
            ? 'Enable Tool'
            : confirmDialog.action === 'disable'
            ? 'Disable Tool'
            : 'Set Maintenance'
        }
        variant={confirmDialog.action === 'disable' ? 'danger' : confirmDialog.action === 'maintenance' ? 'warning' : 'info'}
        loading={updateToolMutation.isPending}
        onConfirm={handleExecuteAction}
        onCancel={() => setConfirmDialog({ open: false })}
      />
    </div>
  );
}
