'use client';

import React from 'react';
import {
  Code2,
  Hash,
  Cpu,
  Copy,
  Check,
  Download,
} from 'lucide-react';
import type { FileTreeNode, FileContentResponse } from '../../types';
import { getFileIcon } from './explorerUtils';

interface ExplorerViewerHeaderProps {
  selectedNode: FileTreeNode;
  selectedPath: string;
  expandedFolders: Set<string>;
  fileData: FileContentResponse | null;
  viewerMode: 'text' | 'hex' | 'disasm';
  setViewerMode: (mode: 'text' | 'hex' | 'disasm') => void;
  copied: boolean;
  onCopyContent: () => void;
  onDownloadFile: () => void;
}

export function ExplorerViewerHeader({
  selectedNode,
  selectedPath,
  expandedFolders,
  fileData,
  viewerMode,
  setViewerMode,
  copied,
  onCopyContent,
  onDownloadFile,
}: ExplorerViewerHeaderProps) {
  return (
    <div className="px-5 py-3.5 border-b border-[var(--border-default)] bg-[var(--bg-elevated)] flex flex-wrap items-center justify-between gap-3">
      <div className="space-y-1 min-w-0">
        <div className="flex items-center gap-2">
          {getFileIcon(selectedNode, expandedFolders)}
          <span className="text-sm font-bold font-mono text-[var(--text-primary)] truncate">
            {selectedNode.name}
          </span>
          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
            {fileData?.category || selectedNode.category || 'File'}
          </span>
          {selectedNode.is_suid && (
            <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-rose-500/15 text-rose-400 border border-rose-500/30">
              SUID Binary
            </span>
          )}
        </div>
        <p className="text-[11px] font-mono text-[var(--text-muted)] truncate m-0">
          /{selectedPath}
          {selectedNode.symlink_target && (
            <span className="text-cyan-400 ml-1.5">
              &rarr; {selectedNode.symlink_target}
            </span>
          )}
        </p>
      </div>

      {/* Right controls: View Mode Tabs & Action Buttons */}
      <div className="flex items-center gap-2.5 flex-wrap">
        {/* Mode Switcher Tabs */}
        <div className="flex items-center bg-[var(--bg-card)] p-1 rounded-xl border border-[var(--border-default)] shadow-2xs">
          <button
            type="button"
            onClick={() => setViewerMode('text')}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
              viewerMode === 'text'
                ? 'bg-indigo-500/15 text-indigo-400 border border-indigo-500/30 shadow-2xs font-bold'
                : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
            }`}
            title="View file text/script lines"
          >
            <Code2 size={13} />
            <span>Text</span>
          </button>

          <button
            type="button"
            onClick={() => setViewerMode('hex')}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
              viewerMode === 'hex'
                ? 'bg-indigo-500/15 text-indigo-400 border border-indigo-500/30 shadow-2xs font-bold'
                : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
            }`}
            title="View raw hexadecimal dump"
          >
            <Hash size={13} />
            <span>Hex</span>
          </button>

          <button
            type="button"
            onClick={() => setViewerMode('disasm')}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
              viewerMode === 'disasm'
                ? 'bg-indigo-500/15 text-indigo-400 border border-indigo-500/30 shadow-2xs font-bold'
                : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
            }`}
            title="Disassemble machine code instructions"
          >
            <Cpu size={13} />
            <span>Disasm</span>
          </button>
        </div>

        {/* Copy & Download */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onCopyContent}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-[var(--bg-card)] hover:bg-[var(--bg-hover)] border border-[var(--border-default)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-all cursor-pointer shadow-2xs"
            title="Copy visible chunk"
          >
            {copied ? <Check size={13} className="text-emerald-400" /> : <Copy size={13} />}
            <span>{copied ? 'Copied' : 'Copy'}</span>
          </button>

          <button
            type="button"
            onClick={onDownloadFile}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-indigo-500/15 hover:bg-indigo-500/25 border border-indigo-500/30 text-indigo-300 transition-all cursor-pointer shadow-2xs"
            title="Download this file"
          >
            <Download size={13} />
            <span>Download</span>
          </button>
        </div>
      </div>
    </div>
  );
}
