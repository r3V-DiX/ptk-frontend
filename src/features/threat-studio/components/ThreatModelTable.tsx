'use client';

import React from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Trash2,
  Lock,
  FileEdit,
  Crosshair,
} from 'lucide-react';
import type { ThreatModelListItem } from '../types/threatStudio';
import { TS_SURFACES, TS_TYPOGRAPHY } from '../constants/theme';
import { formatArchetype, timeAgo } from '../utils/formatters';

interface ThreatModelTableProps {
  models: ThreatModelListItem[];
  canDelete: boolean;
  onDelete: (model: ThreatModelListItem) => void;
}

export function ThreatModelTable({
  models,
  canDelete,
  onDelete,
}: ThreatModelTableProps) {
  return (
    <div className={`${TS_SURFACES.card} overflow-hidden`}>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            <tr>
              <th scope="col" className="px-4 py-3">
                Architecture &amp; Target
              </th>
              <th scope="col" className="px-3 py-3">
                Archetype
              </th>
              <th scope="col" className="px-3 py-3">
                Version
              </th>
              <th scope="col" className="px-3 py-3 text-center">
                Components
              </th>
              <th scope="col" className="px-3 py-3">
                STRIDE Exposure
              </th>
              <th scope="col" className="px-3 py-3 text-center">
                Quality
              </th>
              <th scope="col" className="px-3 py-3">
                Updated
              </th>
              <th scope="col" className="px-4 py-3 text-right">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-subtle)]">
            {models.map((m) => {
              const archetypeMeta = formatArchetype(m.archetype);
              const ArchetypeIcon = archetypeMeta.icon;
              const crit = m.threats_by_severity?.critical || 0;
              const high = m.threats_by_severity?.high || 0;
              const med = m.threats_by_severity?.medium || 0;

              const qualityColor =
                m.quality_score >= 80
                  ? 'border-[var(--status-success-border)] bg-[var(--status-success-bg)] text-[var(--status-success)]'
                  : m.quality_score >= 50
                  ? 'border-[var(--sev-medium-border)] bg-[var(--sev-medium-bg)] text-[var(--sev-medium-text)]'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-muted)]';

              return (
                <tr
                  key={m.id}
                  className="transition-colors hover:bg-[var(--bg-elevated)]/40"
                >
                  {/* Name & Target */}
                  <td className="px-4 py-3.5">
                    <div className="flex items-center gap-2.5">
                      <div className="flex size-7 shrink-0 items-center justify-center rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--accent-primary-text)]">
                        <ArchetypeIcon className="size-3.5" />
                      </div>
                      <div>
                        <Link
                          href={`/threat-studio/${m.id}`}
                          className="font-semibold text-[var(--text-primary)] hover:text-[var(--accent-primary-text)] hover:underline"
                        >
                          {m.name}
                        </Link>
                        <div className="flex items-center gap-1 text-xs text-[var(--text-muted)]">
                          <Crosshair className="size-3 text-[var(--text-muted)]" />
                          {m.target_name || m.target_host ? (
                            <span className="font-mono">
                              {m.target_name || m.target_host}
                            </span>
                          ) : (
                            <span className="italic">Unlinked</span>
                          )}
                        </div>
                      </div>
                    </div>
                  </td>

                  {/* Archetype */}
                  <td className="px-3 py-3.5 text-xs text-[var(--text-secondary)]">
                    {archetypeMeta.label}
                  </td>

                  {/* Version */}
                  <td className="px-3 py-3.5">
                    <span
                      className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-mono font-medium ${
                        m.is_draft
                          ? 'border border-[var(--accent-border)] bg-[var(--accent-subtle)] text-[var(--accent-primary-text)]'
                          : 'border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
                      }`}
                    >
                      {m.is_draft ? (
                        <>
                          <FileEdit className="size-3" />
                          v{m.current_version_num} Draft
                        </>
                      ) : (
                        <>
                          <Lock className="size-3" />
                          v{m.current_version_num} Published
                        </>
                      )}
                    </span>
                  </td>

                  {/* Components */}
                  <td className={`px-3 py-3.5 text-center text-xs font-bold ${TS_TYPOGRAPHY.monoMetric}`}>
                    {m.components_count}
                  </td>

                  {/* STRIDE Threats */}
                  <td className="px-3 py-3.5">
                    <div className="flex items-center gap-2">
                      <span className={`text-xs font-bold ${TS_TYPOGRAPHY.monoMetric}`}>
                        {m.threats_count}
                      </span>
                      {m.threats_count > 0 && (
                        <div className="flex items-center gap-1.5 font-mono text-[11px] text-[var(--text-muted)]">
                          {crit > 0 && (
                            <span className="inline-flex items-center gap-0.5 text-[var(--sev-critical-text)]">
                              <span className="size-1.5 rounded-full bg-[var(--sev-critical)]" />
                              {crit}
                            </span>
                          )}
                          {high > 0 && (
                            <span className="inline-flex items-center gap-0.5 text-[var(--sev-high-text)]">
                              <span className="size-1.5 rounded-full bg-[var(--sev-high)]" />
                              {high}
                            </span>
                          )}
                          {med > 0 && (
                            <span className="inline-flex items-center gap-0.5 text-[var(--sev-medium-text)]">
                              <span className="size-1.5 rounded-full bg-[var(--sev-medium)]" />
                              {med}
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  </td>

                  {/* Quality */}
                  <td className="px-3 py-3.5 text-center">
                    <span
                      className={`inline-flex items-center rounded border px-1.5 py-0.5 text-[11px] font-semibold font-mono ${qualityColor}`}
                    >
                      {m.quality_score}%
                    </span>
                  </td>

                  {/* Updated */}
                  <td className="px-3 py-3.5 text-xs text-[var(--text-muted)]">
                    {timeAgo(m.updated_at)}
                  </td>

                  {/* Actions */}
                  <td className="px-4 py-3.5 text-right">
                    <div className="flex items-center justify-end gap-1.5">
                      <Link
                        href={`/threat-studio/${m.id}`}
                        aria-label={`Open ${m.name} in studio`}
                        className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold text-[var(--accent-primary-text)] hover:bg-[var(--accent-subtle)]"
                      >
                        Open
                        <ArrowRight className="size-3" />
                      </Link>

                      {canDelete && (
                        <button
                          type="button"
                          onClick={() => onDelete(m)}
                          aria-label={`Delete ${m.name}`}
                          className="rounded-md p-1.5 text-[var(--text-muted)] transition-colors hover:bg-[var(--sev-critical-bg)] hover:text-[var(--sev-critical-text)]"
                        >
                          <Trash2 className="size-3.5" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
