// Path: src/app/admin/tools/_components/ToolFleetTable.tsx
// Authoritative Pentoolkit V2 Scanner Fleet Engine Table Component

'use client';

import React from 'react';
import {
  Wrench,
  Terminal,
  Layers,
  Clock,
  Sliders,
  AlertTriangle,
  RefreshCw,
  Power,
  PowerOff,
  PauseCircle,
  Play,
} from 'lucide-react';
import type { PlatformToolConfig } from '@/features/platform-admin/types';

interface ToolFleetTableProps {
  tools: PlatformToolConfig[];
  isLoading: boolean;
  error: unknown;
  onConfigureLimits: (tool: PlatformToolConfig) => void;
  onRequestAction: (tool: PlatformToolConfig, action: 'enable' | 'disable' | 'maintenance') => void;
  onQuickRun?: (tool: PlatformToolConfig) => void;
}

export function ToolFleetTable({
  tools,
  isLoading,
  error,
  onConfigureLimits,
  onRequestAction,
  onQuickRun,
}: ToolFleetTableProps) {
  return (
    <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] overflow-hidden shadow-xs">
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
              <th className="py-3.5 px-4 sm:px-6">Scanner Engine</th>
              <th className="py-3.5 px-4">Category</th>
              <th className="py-3.5 px-4">Operational Status</th>
              <th className="py-3.5 px-4">Execution Limits</th>
              <th className="py-3.5 px-4 sm:px-6 text-right">Fleet Controls</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-subtle)] text-xs">
            {isLoading ? (
              <tr>
                <td colSpan={5} className="py-24 text-center text-[var(--text-muted)]">
                  <RefreshCw size={28} className="animate-spin mx-auto mb-3 text-indigo-500" />
                  <span className="font-medium text-xs">Loading scanner fleet configuration...</span>
                </td>
              </tr>
            ) : error ? (
              <tr>
                <td colSpan={5} className="py-16 text-center text-rose-400">
                  <AlertTriangle size={32} className="mx-auto mb-2 text-rose-400" />
                  <p className="font-bold text-sm text-[var(--text-primary)] m-0">Failed to load fleet configuration</p>
                  <p className="text-xs text-[var(--text-muted)] mt-1">{(error as any)?.message}</p>
                </td>
              </tr>
            ) : tools.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-20 text-center text-[var(--text-muted)]">
                  <Wrench size={36} className="mx-auto mb-2 text-[var(--text-muted)]/50" />
                  <p className="font-bold text-sm text-[var(--text-primary)] m-0">No scanner engines found</p>
                  <p className="text-xs text-[var(--text-muted)] mt-0.5">No tools match the selected category or search filter.</p>
                </td>
              </tr>
            ) : (
              tools.map((tool) => {
                const toolId = tool.tool_id || (tool as any).name;
                const isMaintenance = tool.is_maintenance;
                const isEnabled = tool.is_enabled && !isMaintenance;
                const maxConc = tool.custom_config?.max_concurrent ?? 5;
                const timeout = tool.custom_config?.timeout_seconds ?? 300;

                return (
                  <tr key={toolId} className="hover:bg-[var(--bg-elevated)]/40 transition-colors group">
                    {/* Scanner Engine */}
                    <td className="py-3.5 px-4 sm:px-6">
                      <div className="flex items-center gap-3">
                        <div className="size-9 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 flex items-center justify-center shrink-0 shadow-2xs group-hover:border-indigo-500/40 transition-all">
                          <Terminal size={16} strokeWidth={2.2} />
                        </div>
                        <div className="min-w-0 space-y-0.5">
                          <div className="font-bold text-sm text-[var(--text-primary)] flex items-center gap-2">
                            <span>{tool.display_name || toolId}</span>
                          </div>
                          <div className="text-[11px] text-[var(--text-muted)] font-mono truncate max-w-[200px]">
                            {toolId}
                          </div>
                        </div>
                      </div>
                    </td>

                    {/* Category */}
                    <td className="py-3.5 px-4">
                      {(() => {
                        const cat = (tool.category || 'General').toLowerCase();
                        let badgeColor = 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20';
                        if (cat.includes('web') || cat.includes('dast')) {
                          badgeColor = 'bg-cyan-500/10 text-cyan-400 border-cyan-500/20';
                        } else if (cat.includes('network')) {
                          badgeColor = 'bg-purple-500/10 text-purple-400 border-purple-500/20';
                        } else if (cat.includes('recon')) {
                          badgeColor = 'bg-blue-500/10 text-blue-400 border-blue-500/20';
                        } else if (cat.includes('cms')) {
                          badgeColor = 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20';
                        } else if (cat.includes('email')) {
                          badgeColor = 'bg-sky-500/10 text-sky-400 border-sky-500/20';
                        } else if (cat.includes('injection') || cat.includes('fuzz')) {
                          badgeColor = 'bg-rose-500/10 text-rose-400 border-rose-500/20';
                        } else if (cat.includes('cloud') || cat.includes('devsecops')) {
                          badgeColor = 'bg-amber-500/10 text-amber-400 border-amber-500/20';
                        } else if (cat.includes('intel')) {
                          badgeColor = 'bg-violet-500/10 text-violet-400 border-violet-500/20';
                        }

                        return (
                          <span className={`inline-flex items-center px-2.5 py-1 rounded-md text-[10px] font-mono font-bold uppercase tracking-wider border shadow-2xs ${badgeColor}`}>
                            {tool.category || 'General'}
                          </span>
                        );
                      })()}
                    </td>

                    {/* Operational Status */}
                    <td className="py-3.5 px-4">
                      {isMaintenance ? (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-500/15 text-amber-400 border border-amber-500/30 shadow-2xs">
                          <AlertTriangle size={12} />
                          Maintenance
                        </span>
                      ) : isEnabled ? (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 shadow-2xs">
                          <span className="size-2 rounded-full bg-emerald-500 shadow-sm shadow-emerald-500/50 animate-pulse" />
                          Enabled
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-500/15 text-rose-400 border border-rose-500/30 shadow-2xs">
                          <span className="size-2 rounded-full bg-rose-400 shadow-sm shadow-rose-400/50" />
                          Disabled
                        </span>
                      )}
                    </td>

                    {/* Execution Limits */}
                    <td className="py-3.5 px-4 font-mono text-[11px]">
                      <div className="flex items-center gap-2">
                        <span className="inline-flex items-center gap-1.5 bg-[var(--bg-elevated)] px-2.5 py-1 rounded-lg border border-[var(--border-subtle)] text-[var(--text-secondary)] shadow-2xs">
                          <Layers size={11} className="text-indigo-400" />
                          <span>{maxConc} parallel</span>
                        </span>
                        <span className="inline-flex items-center gap-1.5 bg-[var(--bg-elevated)] px-2.5 py-1 rounded-lg border border-[var(--border-subtle)] text-[var(--text-secondary)] shadow-2xs">
                          <Clock size={11} className="text-amber-400" />
                          <span>{timeout}s</span>
                        </span>
                      </div>
                    </td>

                    {/* Fleet Controls */}
                    <td className="py-3.5 px-4 sm:px-6 text-right">
                      <div className="inline-flex items-center gap-2 justify-end">
                        {onQuickRun && isEnabled && (
                          <button
                            type="button"
                            onClick={() => onQuickRun(tool)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-xl border border-indigo-500/30 bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-400 transition-all shadow-2xs cursor-pointer"
                            title="Run single-tool diagnostic scan"
                          >
                            <Play size={11} className="fill-current" />
                            <span>Run</span>
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => onConfigureLimits(tool)}
                          className="p-2 rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-primary)] transition-all shadow-2xs cursor-pointer"
                          title="Configure execution limits"
                        >
                          <Sliders size={14} />
                        </button>

                        {isEnabled ? (
                          <>
                            <button
                              type="button"
                              onClick={() => onRequestAction(tool, 'maintenance')}
                              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-bold rounded-xl border border-amber-500/30 bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 transition-all shadow-2xs cursor-pointer"
                            >
                              <PauseCircle size={12} />
                              <span>Maintenance</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => onRequestAction(tool, 'disable')}
                              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-bold rounded-xl border border-rose-500/30 bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 transition-all shadow-2xs cursor-pointer"
                            >
                              <PowerOff size={12} />
                              <span>Disable</span>
                            </button>
                          </>
                        ) : isMaintenance ? (
                          <>
                            <button
                              type="button"
                              onClick={() => onRequestAction(tool, 'enable')}
                              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-bold rounded-xl border border-emerald-500/30 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 transition-all shadow-2xs cursor-pointer"
                            >
                              <Power size={12} />
                              <span>Enable</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => onRequestAction(tool, 'disable')}
                              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-bold rounded-xl border border-rose-500/30 bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 transition-all shadow-2xs cursor-pointer"
                            >
                              <PowerOff size={12} />
                              <span>Disable</span>
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            onClick={() => onRequestAction(tool, 'enable')}
                            className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-bold rounded-xl border border-emerald-500/30 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 transition-all shadow-2xs cursor-pointer"
                          >
                            <Power size={12} />
                            <span>Enable Tool</span>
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
  );
}
