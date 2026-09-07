'use client';

import React, { useState } from 'react';
import {
  Search,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Loader2,
  AlertCircle,
  Binary,
  Hash,
  Cpu,
  Download,
} from 'lucide-react';
import { detectLanguage, highlightCodeLine } from '../../utils/syntaxHighlighter';
import { formatFileSize } from './explorerUtils';
import type { FileTreeNode, FileContentResponse } from '../../types';

interface ExplorerTextViewerProps {
  selectedPath: string;
  selectedNode: FileTreeNode;
  fileData: FileContentResponse | null;
  fileLoading: boolean;
  fileError: string | null;
  onSwitchMode: (mode: 'hex' | 'disasm') => void;
  onDownloadFile: () => void;
}

export function ExplorerTextViewer({
  selectedPath,
  selectedNode,
  fileData,
  fileLoading,
  fileError,
  onSwitchMode,
  onDownloadFile,
}: ExplorerTextViewerProps) {
  const [fileSearchQuery, setFileSearchQuery] = useState('');
  const [wrapLines, setWrapLines] = useState(false);
  const [textPage, setTextPage] = useState(1);
  const [linesPerPage, setLinesPerPage] = useState(250);

  return (
    <>
      {/* File Meta Info & Search Toolbar */}
      <div className="px-5 py-2.5 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 flex flex-wrap items-center justify-between gap-3 text-[11px] font-mono">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[var(--text-muted)]">
          <span className="px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
            {detectLanguage(selectedPath)}
          </span>
          <span>Size: <strong className="text-[var(--text-primary)]">{formatFileSize(fileData?.size ?? selectedNode.size)}</strong></span>
          <span>Permissions: <strong className="text-[var(--text-primary)]">{selectedNode.permissions || '0644'}</strong></span>
          {fileData?.line_count !== undefined && !fileData?.is_binary && (
            <span>Lines: <strong className="text-indigo-400">{fileData.line_count.toLocaleString()}</strong></span>
          )}
          {fileData?.is_truncated && (
            <span className="text-amber-400 font-semibold">
              (Truncated to 2MB preview)
            </span>
          )}
        </div>

        {/* In-File Search and Controls */}
        {!fileData?.is_binary && fileData?.content && (
          <div className="flex items-center gap-2.5 flex-wrap">
            <div className="relative flex items-center">
              <Search size={12} className="absolute left-2.5 text-[var(--text-muted)]" />
              <input
                type="text"
                placeholder="Find in file..."
                value={fileSearchQuery}
                onChange={(e) => {
                  setFileSearchQuery(e.target.value);
                  setTextPage(1);
                }}
                className="pl-7 pr-2.5 py-1 text-[11px] rounded-lg bg-[var(--bg-card)] border border-[var(--border-default)] text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none focus:border-indigo-500 w-36 sm:w-44 transition-all"
              />
              {fileSearchQuery && (
                <button
                  type="button"
                  onClick={() => {
                    setFileSearchQuery('');
                    setTextPage(1);
                  }}
                  className="absolute right-2 text-[var(--text-muted)] hover:text-[var(--text-primary)] p-0.5"
                >
                  &times;
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() => setWrapLines((prev) => !prev)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer ${
                wrapLines
                  ? 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30'
                  : 'bg-[var(--bg-card)] text-[var(--text-muted)] border-[var(--border-default)] hover:text-[var(--text-primary)]'
              }`}
              title="Toggle Line Wrapping"
            >
              {wrapLines ? 'Wrap: On' : 'Wrap: Off'}
            </button>
          </div>
        )}
      </div>

      {/* Text Line Pagination Bar */}
      {!fileData?.is_binary && fileData?.content && (
        <div className="px-5 py-2 border-b border-[var(--border-subtle)] bg-[var(--bg-card)] flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
          {(() => {
            const lines = fileData.content.split('\n');
            const totalFiltered = fileSearchQuery
              ? lines.filter((l: string) => l.toLowerCase().includes(fileSearchQuery.toLowerCase())).length
              : lines.length;
            const totalPages = linesPerPage === -1 ? 1 : Math.max(1, Math.ceil(totalFiltered / linesPerPage));
            const startLine = (textPage - 1) * linesPerPage + 1;
            const endLine = Math.min(textPage * linesPerPage, totalFiltered);

            return (
              <>
                <div className="flex items-center gap-2 text-[var(--text-muted)]">
                  <span>
                    Showing {linesPerPage === -1 ? 'all' : `${startLine.toLocaleString()} - ${endLine.toLocaleString()}`} of {totalFiltered.toLocaleString()} lines
                    {fileSearchQuery && ' (filtered)'}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <div className="flex items-center gap-1 text-[11px] text-[var(--text-muted)]">
                    <span>Per page:</span>
                    <select
                      value={linesPerPage}
                      onChange={(e) => {
                        setLinesPerPage(Number(e.target.value));
                        setTextPage(1);
                      }}
                      className="bg-[var(--bg-elevated)] border border-[var(--border-default)] text-[var(--text-primary)] rounded px-1.5 py-0.5 text-[11px] focus:outline-none"
                    >
                      <option value={100}>100</option>
                      <option value={250}>250</option>
                      <option value={500}>500</option>
                      <option value={1000}>1,000</option>
                      <option value={-1}>All</option>
                    </select>
                  </div>

                  {linesPerPage !== -1 && totalPages > 1 && (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setTextPage(1)}
                        disabled={textPage === 1}
                        className="p-1 rounded bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] disabled:opacity-30 border border-[var(--border-default)] text-[var(--text-primary)] cursor-pointer"
                        title="First Page"
                      >
                        <ChevronsLeft size={13} />
                      </button>
                      <button
                        type="button"
                        onClick={() => setTextPage((p) => Math.max(1, p - 1))}
                        disabled={textPage === 1}
                        className="p-1 rounded bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] disabled:opacity-30 border border-[var(--border-default)] text-[var(--text-primary)] cursor-pointer"
                        title="Previous Page"
                      >
                        <ChevronLeft size={13} />
                      </button>

                      <span className="px-2 py-0.5 text-[11px] font-bold text-indigo-400 bg-indigo-500/10 rounded border border-indigo-500/20">
                        {textPage} / {totalPages}
                      </span>

                      <button
                        type="button"
                        onClick={() => setTextPage((p) => Math.min(totalPages, p + 1))}
                        disabled={textPage === totalPages}
                        className="p-1 rounded bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] disabled:opacity-30 border border-[var(--border-default)] text-[var(--text-primary)] cursor-pointer"
                        title="Next Page"
                      >
                        <ChevronRight size={13} />
                      </button>
                      <button
                        type="button"
                        onClick={() => setTextPage(totalPages)}
                        disabled={textPage === totalPages}
                        className="p-1 rounded bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] disabled:opacity-30 border border-[var(--border-default)] text-[var(--text-primary)] cursor-pointer"
                        title="Last Page"
                      >
                        <ChevronsRight size={13} />
                      </button>
                    </div>
                  )}
                </div>
              </>
            );
          })()}
        </div>
      )}

      {/* Code Content Area */}
      <div className="flex-1 overflow-auto p-4 font-mono text-xs bg-[var(--bg-card)] select-text">
        {fileLoading ? (
          <div className="flex flex-col items-center justify-center py-24 text-center text-xs text-[var(--text-muted)] space-y-2">
            <Loader2 size={20} className="animate-spin text-indigo-400" />
            <span>Reading file from isolated sandbox...</span>
          </div>
        ) : fileError ? (
          <div className="p-4 rounded-xl border border-rose-500/20 bg-rose-500/5 text-rose-300 text-xs space-y-1">
            <p className="font-bold flex items-center gap-2">
              <AlertCircle size={15} /> Unable to Read File
            </p>
            <p className="text-[11px]">{fileError}</p>
          </div>
        ) : fileData?.is_binary ? (
          <div className="p-8 text-center space-y-5">
            <div className="size-14 rounded-2xl bg-blue-500/10 border border-blue-500/20 text-blue-400 flex items-center justify-center mx-auto shadow-sm">
              <Binary size={26} />
            </div>
            <div className="space-y-1.5 max-w-md mx-auto">
              <h4 className="text-sm font-bold text-[var(--text-primary)]">
                Compiled Binary Object ({formatFileSize(fileData.size)})
              </h4>
              <p className="text-xs text-[var(--text-muted)] leading-relaxed">
                This is a compiled machine code ELF binary or raw container. Inspect its bytes in the Hex Dump tab or analyze functions in Disassembly mode.
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => onSwitchMode('hex')}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-bold rounded-xl bg-indigo-500/15 hover:bg-indigo-500/25 text-indigo-300 border border-indigo-500/30 transition-all cursor-pointer shadow-2xs"
              >
                <Hash size={14} />
                <span>View Hex Dump</span>
              </button>
              <button
                type="button"
                onClick={() => onSwitchMode('disasm')}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-bold rounded-xl bg-purple-500/15 hover:bg-purple-500/25 text-purple-300 border border-purple-500/30 transition-all cursor-pointer shadow-2xs"
              >
                <Cpu size={14} />
                <span>View Disassembly</span>
              </button>
              <button
                type="button"
                onClick={onDownloadFile}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-bold rounded-xl bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-default)] text-[var(--text-primary)] transition-all cursor-pointer shadow-2xs"
              >
                <Download size={14} />
                <span>Download Binary</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="table w-full">
            {fileData?.content ? (
              (() => {
                const rawLines = fileData.content.split('\n');
                const lineItems = rawLines.map((line: string, idx: number) => ({ line, originalIdx: idx }));
                const filtered = fileSearchQuery
                  ? lineItems.filter((i: { line: string; originalIdx: number }) => i.line.toLowerCase().includes(fileSearchQuery.toLowerCase()))
                  : lineItems;
                const sliceStart = linesPerPage === -1 ? 0 : (textPage - 1) * linesPerPage;
                const sliceEnd = linesPerPage === -1 ? filtered.length : sliceStart + linesPerPage;
                const visibleLines = filtered.slice(sliceStart, sliceEnd);

                if (visibleLines.length === 0) {
                  return (
                    <div className="py-12 text-center text-xs text-[var(--text-muted)] italic">
                      No matching lines found for query "{fileSearchQuery}"
                    </div>
                  );
                }

                return visibleLines.map((item: { line: string; originalIdx: number }) => {
                  const lineMatchesSearch =
                    fileSearchQuery &&
                    item.line.toLowerCase().includes(fileSearchQuery.toLowerCase());

                  const highlightedHtml = highlightCodeLine(item.line, selectedPath);

                  return (
                    <div
                      key={item.originalIdx}
                      className={`table-row leading-relaxed group transition-colors ${
                        lineMatchesSearch
                          ? 'bg-amber-500/20 hover:bg-amber-500/30 ring-1 ring-amber-500/40'
                          : 'hover:bg-[var(--bg-elevated)]'
                      }`}
                    >
                      <span className="table-cell select-none text-right pr-4 pl-1 text-[var(--text-muted)] opacity-50 w-12 text-[11px] font-mono shrink-0">
                        {item.originalIdx + 1}
                      </span>
                      <span
                        className={`table-cell font-mono text-[var(--text-primary)] ${
                          wrapLines ? 'whitespace-pre-wrap break-all' : 'whitespace-pre'
                        }`}
                        dangerouslySetInnerHTML={{ __html: highlightedHtml }}
                      />
                    </div>
                  );
                });
              })()
            ) : (
              <div className="py-12 text-center text-xs text-[var(--text-muted)] italic">
                Empty file (0 bytes)
              </div>
            )}
          </div>
        )}
      </div>
    </>
  );
}
