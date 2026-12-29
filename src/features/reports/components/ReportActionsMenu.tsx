'use client';

/**
 * src/features/reports/components/ReportActionsMenu.tsx
 *
 * Per-row "…" actions menu (Chunk 5), built on the existing, previously
 * unused ContextMenu primitive (src/components/ui/ptk/overlays/ContextMenu.tsx)
 * — it already handles outside-click, Escape, separators, disabled/danger
 * items, and ARIA menu roles, so this component only computes the trigger
 * button's position and builds the item list. No new dropdown primitive
 * was written.
 *
 * Only actions the existing product already supports are offered: View,
 * per-available-format Download, Copy Link, and View Scan — never
 * Delete/Regenerate/Share, which have no backend support.
 *
 * Download options are derived strictly from `available_formats` — a
 * format never appears here just because the format enum has five values.
 */

import { useRef, useState } from 'react';
import { FileText, FileCode, Table as TableIcon, Copy, ExternalLink, ArrowRight, Share2, FilePlus } from 'lucide-react';
import { ContextMenu } from '@/components/ui/ptk/overlays/ContextMenu';
import type { ReportFormat } from '../types';

const FORMAT_ICON: Record<ReportFormat, React.ReactNode> = {
  pdf:  <FileText size={14} className="text-[#B45309]" />,
  html: <FileCode size={14} className="text-[#6366F1]" />,
  docx: <FileText size={14} className="text-[#2563EB]" />,
  csv:  <TableIcon size={14} className="text-[#047857]" />,
  json: <FileCode size={14} className="text-[#8B5CF6]" />,
};

const FORMAT_LABEL: Record<ReportFormat, string> = {
  pdf: 'Download PDF',
  html: 'Download HTML',
  docx: 'Download Word (DOCX)',
  csv: 'Export CSV Data',
  json: 'Export JSON Payload',
};

export interface ReportActionsMenuProps {
  scanId: string;
  availableFormats: ReportFormat[];
  canView: boolean;
  onView: () => void;
  onDownload: (format: ReportFormat) => void;
  onShare?: () => void;
  onGenerateDeliverable?: () => void;
  downloadingFormats?: ReportFormat[];
}

export function ReportActionsMenu({
  scanId,
  availableFormats,
  canView,
  onView,
  onDownload,
  onShare,
  onGenerateDeliverable,
  downloadingFormats = [],
}: ReportActionsMenuProps) {
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null);
  const btnRef = useRef<HTMLButtonElement>(null);

  const open = (e: React.MouseEvent) => {
    e.stopPropagation();
    const rect = btnRef.current?.getBoundingClientRect();
    if (!rect) return;
    // Anchor just below-left of the trigger, matching this feature's
    // existing dropdown placement convention (right-aligned, small gap).
    setPos({ x: Math.max(8, rect.right - 208), y: rect.bottom + 4 });
  };

  const items = [
    {
      id: 'view',
      label: 'View Report',
      icon: <ArrowRight size={13} className="text-[var(--accent-primary)]" aria-hidden="true" />,
      disabled: !canView,
      onClick: onView,
    },
    ...(onGenerateDeliverable
      ? [
          {
            id: 'generate-deliverable',
            label: 'Generate Deliverable…',
            icon: <FilePlus size={13} className="text-indigo-400" aria-hidden="true" />,
            onClick: onGenerateDeliverable,
          },
        ]
      : []),
    ...(onShare
      ? [
          {
            id: 'share',
            label: 'Share Report…',
            icon: <Share2 size={13} className="text-emerald-400" aria-hidden="true" />,
            disabled: !canView,
            onClick: onShare,
          },
        ]
      : []),
    ...(availableFormats.length > 0 ? ['sep' as const] : []),
    ...availableFormats.map((fmt) => ({
      id: `download-${fmt}`,
      label: downloadingFormats.includes(fmt) ? `${FORMAT_LABEL[fmt]}…` : FORMAT_LABEL[fmt],
      icon: FORMAT_ICON[fmt],
      disabled: downloadingFormats.includes(fmt),
      onClick: () => onDownload(fmt),
    })),
    'sep' as const,
    {
      id: 'copy-link',
      label: 'Copy Report Link',
      icon: <Copy size={13} aria-hidden="true" />,
      onClick: () => {
        if (typeof window !== 'undefined') {
          navigator.clipboard.writeText(`${window.location.origin}/dashboard/reports/${scanId}`);
        }
      },
    },
    {
      id: 'view-scan',
      label: 'View Scan Telemetry',
      icon: <ExternalLink size={13} aria-hidden="true" />,
      onClick: () => {
        if (typeof window !== 'undefined') {
          window.location.href = `/dashboard/scans/${scanId}`;
        }
      },
    },
  ];

  return (
    <div onClick={(e) => e.stopPropagation()}>
      <button
        ref={btnRef}
        type="button"
        onClick={open}
        aria-label="More report actions"
        aria-haspopup="menu"
        className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--accent-primary-text)] hover:bg-[var(--accent-subtle)] border border-[var(--border-default)] hover:border-[var(--accent-border)] transition-colors duration-150 cursor-pointer"
      >
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <circle cx="5" cy="12" r="1.6" fill="currentColor" />
          <circle cx="12" cy="12" r="1.6" fill="currentColor" />
          <circle cx="19" cy="12" r="1.6" fill="currentColor" />
        </svg>
      </button>

      {pos && (
        <ContextMenu items={items} x={pos.x} y={pos.y} onClose={() => setPos(null)} />
      )}
    </div>
  );
}
