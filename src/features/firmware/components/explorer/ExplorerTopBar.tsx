'use client';

import React from 'react';
import { Layers, Archive, Loader2 } from 'lucide-react';

interface ExplorerTopBarProps {
  downloadingArchive: boolean;
  onDownloadRootfs: () => void;
}

export function ExplorerTopBar({
  downloadingArchive,
  onDownloadRootfs,
}: ExplorerTopBarProps) {
  return (
    <div className="p-4 sm:p-5 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col md:flex-row md:items-center md:justify-between gap-4">
      <div className="flex items-center gap-3">
        <div className="size-10 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-md shadow-indigo-500/25 flex items-center justify-center shrink-0">
          <Layers size={20} strokeWidth={2.4} />
        </div>
        <div>
          <h3 className="text-base font-bold text-[var(--text-primary)] m-0 flex items-center gap-2">
            <span>Interactive RootFS Filesystem Explorer</span>
            <span className="text-xs font-normal text-indigo-400 font-mono bg-indigo-500/10 px-2 py-0.5 rounded-full border border-indigo-500/20">
              Live Sandbox
            </span>
          </h3>
          <p className="text-xs text-[var(--text-muted)] font-mono m-0 mt-0.5">
            Browse unpacked directory hierarchy, audit configuration daemons, and inspect scripts.
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2.5">
        <button
          type="button"
          onClick={onDownloadRootfs}
          disabled={downloadingArchive}
          className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-bold rounded-xl bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-default)] text-[var(--text-primary)] transition-all shadow-2xs cursor-pointer disabled:opacity-50"
          title="Download full rootfs compressed bundle"
        >
          {downloadingArchive ? (
            <Loader2 size={14} className="animate-spin text-indigo-400" />
          ) : (
            <Archive size={14} className="text-indigo-400" />
          )}
          <span>Download RootFS (.tar.gz)</span>
        </button>
      </div>
    </div>
  );
}
