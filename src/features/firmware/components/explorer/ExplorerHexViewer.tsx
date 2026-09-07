'use client';

import React from 'react';
import {
  ChevronsLeft,
  ChevronLeft,
  ChevronRight,
  ChevronsRight,
  Loader2,
  AlertCircle,
} from 'lucide-react';
import { formatFileSize } from './explorerUtils';
import type { FileTreeNode, HexDumpResponse, HexDumpLine } from '../../types';

interface ExplorerHexViewerProps {
  selectedNode: FileTreeNode;
  hexData: HexDumpResponse | null;
  hexLoading: boolean;
  hexError: string | null;
  hexOffset: number;
  setHexOffset: React.Dispatch<React.SetStateAction<number>>;
  hexChunkSize: number;
  setHexChunkSize: (sz: number) => void;
  hexJumpInput: string;
  setHexJumpInput: (val: string) => void;
}

export function ExplorerHexViewer({
  selectedNode,
  hexData,
  hexLoading,
  hexError,
  hexOffset,
  setHexOffset,
  hexChunkSize,
  setHexChunkSize,
  hexJumpInput,
  setHexJumpInput,
}: ExplorerHexViewerProps) {
  const handleJumpSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!hexJumpInput.trim()) return;
    let parsed = 0;
    if (hexJumpInput.toLowerCase().startsWith('0x')) {
      parsed = parseInt(hexJumpInput, 16);
    } else {
      parsed = parseInt(hexJumpInput, 10);
    }
    if (!isNaN(parsed) && parsed >= 0) {
      const maxOffset = Math.max(0, (hexData?.file_size || 0) - 1);
      const clamped = Math.min(parsed, maxOffset);
      setHexOffset(Math.floor(clamped / 16) * 16);
    }
  };

  return (
    <>
      {/* Hex Meta & Chunk Navigation Toolbar */}
      <div className="px-5 py-2.5 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 flex flex-wrap items-center justify-between gap-3 text-[11px] font-mono">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[var(--text-muted)]">
          <span>
            Size: <strong className="text-[var(--text-primary)]">{formatFileSize(hexData?.file_size ?? selectedNode.size)}</strong>
          </span>
          <span>
            Offset:{' '}
            <strong className="text-indigo-400">
              0x{hexOffset.toString(16).padStart(8, '0').toUpperCase()}
            </strong>
          </span>
          {hexData && (
            <span>
              Bytes:{' '}
              <strong className="text-[var(--text-primary)]">
                {hexOffset.toLocaleString()} - {Math.min(hexData.file_size, hexOffset + hexChunkSize).toLocaleString()} of {hexData.file_size.toLocaleString()}
              </strong>
            </span>
          )}
        </div>

        {/* Chunk navigation & Jump controls */}
        <div className="flex items-center gap-2 flex-wrap">
          <form onSubmit={handleJumpSubmit} className="flex items-center gap-1">
            <input
              type="text"
              placeholder="Jump (0x0, 4096)..."
              value={hexJumpInput}
              onChange={(e) => setHexJumpInput(e.target.value)}
              className="px-2 py-1 text-[11px] rounded-lg bg-[var(--bg-card)] border border-[var(--border-default)] text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none focus:border-indigo-500 w-32 font-mono"
            />
            <button
              type="submit"
              className="px-2 py-1 rounded-lg text-[11px] font-bold bg-[var(--bg-card)] hover:bg-[var(--bg-hover)] border border-[var(--border-default)] text-[var(--text-primary)] cursor-pointer"
            >
              Go
            </button>
          </form>

          <div className="flex items-center gap-1 text-[11px] text-[var(--text-muted)]">
            <span>Chunk:</span>
            <select
              value={hexChunkSize}
              onChange={(e) => setHexChunkSize(Number(e.target.value))}
              className="bg-[var(--bg-card)] border border-[var(--border-default)] text-[var(--text-primary)] rounded px-1.5 py-0.5 text-[11px] focus:outline-none"
            >
              <option value={1024}>1 KB</option>
              <option value={4096}>4 KB</option>
              <option value={8192}>8 KB</option>
              <option value={16384}>16 KB</option>
            </select>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setHexOffset(0)}
              disabled={hexOffset === 0 || hexLoading}
              className="p-1 rounded bg-[var(--bg-card)] hover:bg-[var(--bg-hover)] disabled:opacity-30 border border-[var(--border-default)] text-[var(--text-primary)] cursor-pointer"
              title="Start of file (0x00000000)"
            >
              <ChevronsLeft size={13} />
            </button>
            <button
              type="button"
              onClick={() => setHexOffset((prev) => Math.max(0, prev - hexChunkSize))}
              disabled={hexOffset === 0 || hexLoading}
              className="p-1 rounded bg-[var(--bg-card)] hover:bg-[var(--bg-hover)] disabled:opacity-30 border border-[var(--border-default)] text-[var(--text-primary)] cursor-pointer"
              title="Previous chunk"
            >
              <ChevronLeft size={13} />
            </button>
            <button
              type="button"
              onClick={() => {
                if (hexData?.next_offset !== null && hexData?.next_offset !== undefined) {
                  setHexOffset(hexData.next_offset);
                } else {
                  setHexOffset((prev) => prev + hexChunkSize);
                }
              }}
              disabled={!hexData?.has_more || hexLoading}
              className="p-1 rounded bg-[var(--bg-card)] hover:bg-[var(--bg-hover)] disabled:opacity-30 border border-[var(--border-default)] text-[var(--text-primary)] cursor-pointer"
              title="Next chunk"
            >
              <ChevronRight size={13} />
            </button>
            <button
              type="button"
              onClick={() => {
                if (hexData?.file_size) {
                  const lastOffset = Math.max(0, hexData.file_size - hexChunkSize);
                  setHexOffset(Math.floor(lastOffset / 16) * 16);
                }
              }}
              disabled={!hexData?.has_more || hexLoading}
              className="p-1 rounded bg-[var(--bg-card)] hover:bg-[var(--bg-hover)] disabled:opacity-30 border border-[var(--border-default)] text-[var(--text-primary)] cursor-pointer"
              title="End of file"
            >
              <ChevronsRight size={13} />
            </button>
          </div>
        </div>
      </div>

      {/* Hex Grid Content */}
      <div className="flex-1 overflow-auto p-4 font-mono text-xs bg-[var(--bg-card)] select-text">
        {hexLoading ? (
          <div className="flex flex-col items-center justify-center py-24 text-center text-xs text-[var(--text-muted)] space-y-2">
            <Loader2 size={20} className="animate-spin text-indigo-400" />
            <span>Generating hex dump window...</span>
          </div>
        ) : hexError ? (
          <div className="p-4 rounded-xl border border-rose-500/20 bg-rose-500/5 text-rose-300 text-xs space-y-1">
            <p className="font-bold flex items-center gap-2">
              <AlertCircle size={15} /> Unable to Read Hex Dump
            </p>
            <p className="text-[11px]">{hexError}</p>
          </div>
        ) : hexData?.lines && hexData.lines.length > 0 ? (
          <div className="min-w-[620px]">
            <div className="flex items-center pb-2 mb-2 border-b border-[var(--border-subtle)] text-[11px] font-bold text-[var(--text-muted)] select-none">
              <span className="w-24 shrink-0 text-indigo-400">Offset</span>
              <span className="w-[360px] shrink-0">
                00 01 02 03 04 05 06 07  08 09 0A 0B 0C 0D 0E 0F
              </span>
              <span className="flex-1 pl-4">Decoded Text</span>
            </div>

            <div className="space-y-0.5">
              {hexData.lines.map((line: HexDumpLine, idx: number) => (
                <div
                  key={idx}
                  className="flex items-center hover:bg-[var(--bg-elevated)] rounded px-1 py-0.5 transition-colors font-mono"
                >
                  <span className="w-24 shrink-0 font-bold text-indigo-400 opacity-90 select-none">
                    {line.offset}
                  </span>
                  <span className="w-[360px] shrink-0 text-[var(--text-primary)] tracking-wide">
                    {line.hex_bytes}
                  </span>
                  <span className="flex-1 pl-4 text-emerald-400/90 border-l border-[var(--border-subtle)] font-mono whitespace-pre">
                    {line.ascii_text}
                  </span>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="py-12 text-center text-xs text-[var(--text-muted)] italic">
            No bytes to display at this offset (Empty or EOF).
          </div>
        )}
      </div>
    </>
  );
}
