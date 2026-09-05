'use client';

import React, { useState, useMemo, useEffect, useRef } from 'react';
import {
  Folder,
  FolderOpen,
  FileText,
  Key,
  Binary,
  Cpu,
  Link2,
  Download,
  Copy,
  Check,
  Search,
  ChevronRight,
  ChevronDown,
  ChevronLeft,
  ChevronsLeft,
  ChevronsRight,
  Loader2,
  AlertCircle,
  Archive,
  Terminal,
  Settings,
  FileKey,
  Layers,
  FileCode,
  Code2,
  Hash,
  RefreshCw,
  Sliders,
} from 'lucide-react';
import {
  useFirmwareFilesystemTree,
  useFirmwareFileContent,
  useFirmwareFileHex,
  useFirmwareFileDisassembly,
  useFirmwareWorkspaceStatus,
} from '../hooks/useFirmware';
import { firmwareService } from '../services/firmware.service';
import { detectLanguage, highlightCodeLine } from '../utils/syntaxHighlighter';
import type { FileTreeNode } from '../types';

export interface FirmwareFilesystemExplorerProps {
  auditId: string;
  initialPath?: string | null;
  onPathSelect?: (path: string) => void;
}

interface FlatTreeNode {
  id: string;
  node: FileTreeNode;
  depth: number;
  isDir: boolean;
  isExpanded: boolean;
  isSelected: boolean;
  hasChildren: boolean;
}

const ROW_HEIGHT = 32;
const OVERSCAN = 12;

export function FirmwareFilesystemExplorer({ auditId, initialPath, onPathSelect }: FirmwareFilesystemExplorerProps) {
  const { tree, loading: treeLoading, error: treeError, refetch: refetchTree } = useFirmwareFilesystemTree(auditId);
  const { status: wsStatus } = useFirmwareWorkspaceStatus(auditId);

  const [selectedPath, setSelectedPath] = useState<string | null>(initialPath || null);
  const [selectedNode, setSelectedNode] = useState<FileTreeNode | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [fileSearchQuery, setFileSearchQuery] = useState('');
  const [wrapLines, setWrapLines] = useState(false);
  const [expandedFolders, setExpandedFolders] = useState<Set<string>>(new Set(['etc', 'bin', 'sbin', 'var', 'usr', 'www', 'rootfs']));
  const [copied, setCopied] = useState(false);
  const [downloadingArchive, setDownloadingArchive] = useState(false);

  // Multi-mode viewer state: 'text' | 'hex' | 'disasm'
  const [viewerMode, setViewerMode] = useState<'text' | 'hex' | 'disasm'>('text');
  const [textPage, setTextPage] = useState(1);
  const [linesPerPage, setLinesPerPage] = useState(250);

  // Hex dump viewer state
  const [hexOffset, setHexOffset] = useState(0);
  const [hexChunkSize, setHexChunkSize] = useState(4096);
  const [hexJumpInput, setHexJumpInput] = useState('');

  // Disassembly viewer state
  const [disasmOffset, setDisasmOffset] = useState(0);
  const [disasmLimit, setDisasmLimit] = useState(200);
  const [disasmJumpInput, setDisasmJumpInput] = useState('');
  const [disasmSearchQuery, setDisasmSearchQuery] = useState('');

  // Virtualization container scroll & viewport tracking
  const treeContainerRef = React.useRef<HTMLDivElement>(null);
  const [scrollTop, setScrollTop] = useState(0);
  const [viewportHeight, setViewportHeight] = useState(600);

  // Track viewport height with ResizeObserver
  React.useEffect(() => {
    const el = treeContainerRef.current;
    if (!el) return;
    const updateHeight = () => {
      setViewportHeight(el.clientHeight || 600);
    };
    updateHeight();
    const observer = new ResizeObserver(updateHeight);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
    setScrollTop(e.currentTarget.scrollTop);
  };

  // Sync initialPath when tree loads
  React.useEffect(() => {
    if (initialPath && tree.length > 0) {
      const cleanTarget = initialPath.replace(/^\/+/, '');
      const findNode = (nodes: FileTreeNode[]): FileTreeNode | null => {
        for (const n of nodes) {
          const nClean = n.path.replace(/^\/+/, '');
          if (nClean === cleanTarget || n.path === initialPath) {
            return n;
          }
          if (n.children) {
            const found = findNode(n.children);
            if (found) return found;
          }
        }
        return null;
      };

      const matchedNode = findNode(tree);
      if (matchedNode) {
        setSelectedPath(matchedNode.path);
        setSelectedNode(matchedNode);

        // Auto-switch mode based on binary characteristics
        const isBin =
          matchedNode.category?.includes('Binary') ||
          matchedNode.name.endsWith('.bin') ||
          matchedNode.name.endsWith('.so') ||
          matchedNode.name.endsWith('.elf') ||
          matchedNode.name.endsWith('.o');
        if (isBin) {
          setViewerMode('hex');
        }

        // Auto-expand all parent segments
        const segments = matchedNode.path.split('/').filter(Boolean);
        const parentPaths: string[] = [];
        let accum = '';
        for (let i = 0; i < segments.length - 1; i++) {
          accum = accum ? `${accum}/${segments[i]}` : segments[i];
          parentPaths.push(accum);
        }
        setExpandedFolders((prev) => new Set([...Array.from(prev), ...parentPaths]));
      } else {
        setSelectedPath(initialPath);
      }
    }
  }, [initialPath, tree]);

  const { fileData, loading: fileLoading, error: fileError } = useFirmwareFileContent(
    auditId,
    selectedPath || undefined
  );

  const {
    hexData,
    loading: hexLoading,
    error: hexError,
    refetch: refetchHex,
  } = useFirmwareFileHex(
    auditId,
    viewerMode === 'hex' ? selectedPath || undefined : undefined,
    hexOffset,
    hexChunkSize
  );

  const {
    disasmData,
    loading: disasmLoading,
    error: disasmError,
    refetch: refetchDisasm,
  } = useFirmwareFileDisassembly(
    auditId,
    viewerMode === 'disasm' ? selectedPath || undefined : undefined,
    disasmOffset,
    disasmLimit
  );

  const toggleFolder = (folderPath: string) => {
    setExpandedFolders((prev) => {
      const next = new Set(prev);
      if (next.has(folderPath)) {
        next.delete(folderPath);
      } else {
        next.add(folderPath);
      }
      return next;
    });
  };

  const expandAll = () => {
    const allFolders = new Set<string>();
    const collect = (nodes: FileTreeNode[]) => {
      for (const n of nodes) {
        if (n.type === 'directory') {
          allFolders.add(n.path);
          if (n.children) collect(n.children);
        }
      }
    };
    collect(tree);
    setExpandedFolders(allFolders);
  };

  const collapseAll = () => {
    setExpandedFolders(new Set());
  };

  const handleSelectFile = (node: FileTreeNode) => {
    if (node.type === 'directory') {
      toggleFolder(node.path);
    } else {
      setSelectedPath(node.path);
      setSelectedNode(node);
      setTextPage(1);
      setHexOffset(0);
      setDisasmOffset(0);
      setHexJumpInput('');
      setDisasmJumpInput('');

      const isBin =
        node.category?.includes('Binary') ||
        node.name.endsWith('.bin') ||
        node.name.endsWith('.so') ||
        node.name.endsWith('.elf') ||
        node.name.endsWith('.o');
      if (isBin) {
        setViewerMode('hex');
      } else {
        setViewerMode('text');
      }
      onPathSelect?.(node.path);
    }
  };

  const handleCopyContent = () => {
    if (viewerMode === 'text' && fileData?.content) {
      navigator.clipboard.writeText(fileData.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } else if (viewerMode === 'hex' && hexData?.lines) {
      const hexText = hexData.lines
        .map((l) => `${l.offset}  ${l.hex_bytes}  |${l.ascii_text}|`)
        .join('\n');
      navigator.clipboard.writeText(hexText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } else if (viewerMode === 'disasm' && disasmData?.instructions) {
      const disasmText = disasmData.instructions
        .map(
          (i) =>
            `${i.address}\t${i.opcodes.padEnd(20, ' ')}\t${i.mnemonic.padEnd(8, ' ')}\t${i.operands}${
              i.comment ? `\t# ${i.comment}` : ''
            }`
        )
        .join('\n');
      navigator.clipboard.writeText(disasmText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleDownloadFile = () => {
    if (selectedPath) {
      firmwareService.downloadFile(auditId, selectedPath, selectedNode?.name);
    }
  };

  const handleDownloadRootfs = async () => {
    try {
      setDownloadingArchive(true);
      await firmwareService.downloadRootfs(auditId);
    } catch {
      // Ignored
    } finally {
      setDownloadingArchive(false);
    }
  };

  const formatFileSize = (bytes?: number) => {
    if (!bytes && bytes !== 0) return '0 B';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  };

  const getFileIcon = (node: FileTreeNode) => {
    if (node.type === 'directory') {
      return expandedFolders.has(node.path) ? (
        <FolderOpen size={15} className="text-amber-400 shrink-0" />
      ) : (
        <Folder size={15} className="text-amber-400/80 shrink-0" />
      );
    }

    if (node.type === 'symlink') {
      return <Link2 size={14} className="text-cyan-400 shrink-0" />;
    }

    const cat = node.category || '';
    if (cat.includes('Security') || cat.includes('Auth')) {
      return <Key size={14} className="text-rose-400 shrink-0" />;
    }
    if (cat.includes('Certificate') || cat.includes('Key')) {
      return <FileKey size={14} className="text-emerald-400 shrink-0" />;
    }
    if (cat.includes('Script') || cat.includes('CGI')) {
      return <FileCode size={14} className="text-indigo-400 shrink-0" />;
    }
    if (cat.includes('Configuration')) {
      return <Settings size={14} className="text-amber-300 shrink-0" />;
    }
    if (cat.includes('Binary') || cat.includes('Library') || cat.includes('Module')) {
      return <Cpu size={14} className="text-blue-400 shrink-0" />;
    }
    return <FileText size={14} className="text-[var(--text-muted)] shrink-0" />;
  };

  // Filter tree nodes when searching
  const filteredTree = useMemo(() => {
    if (!searchQuery.trim()) return tree;

    const query = searchQuery.toLowerCase();
    const filterNodes = (nodes: FileTreeNode[]): FileTreeNode[] => {
      const results: FileTreeNode[] = [];
      for (const node of nodes) {
        if (node.type === 'directory') {
          const children = node.children ? filterNodes(node.children) : [];
          if (children.length > 0 || node.name.toLowerCase().includes(query)) {
            results.push({ ...node, children });
          }
        } else {
          if (
            node.name.toLowerCase().includes(query) ||
            node.path.toLowerCase().includes(query) ||
            (node.category && node.category.toLowerCase().includes(query))
          ) {
            results.push(node);
          }
        }
      }
      return results;
    };

    return filterNodes(tree);
  }, [tree, searchQuery]);

  // Flatten the visible hierarchy for high-performance virtualized rendering
  const flatVisibleNodes = useMemo<FlatTreeNode[]>(() => {
    const list: FlatTreeNode[] = [];
    const isSearching = Boolean(searchQuery.trim());

    const traverse = (nodes: FileTreeNode[], depth = 0) => {
      for (const node of nodes) {
        const isDir = node.type === 'directory';
        // When searching, auto-expand directories that contain matching items
        const isExpanded = isSearching || expandedFolders.has(node.path);
        const isSelected = selectedPath === node.path;
        const hasChildren = Boolean(node.children && node.children.length > 0);

        list.push({
          id: node.path,
          node,
          depth,
          isDir,
          isExpanded,
          isSelected,
          hasChildren,
        });

        if (isDir && isExpanded && node.children && node.children.length > 0) {
          traverse(node.children, depth + 1);
        }
      }
    };

    traverse(filteredTree);
    return list;
  }, [filteredTree, expandedFolders, selectedPath, searchQuery]);

  // Virtual windowing calculations
  const totalCount = flatVisibleNodes.length;
  const totalHeight = totalCount * ROW_HEIGHT;

  const startIndex = Math.max(0, Math.floor(scrollTop / ROW_HEIGHT) - OVERSCAN);
  const endIndex = Math.min(totalCount, Math.ceil((scrollTop + viewportHeight) / ROW_HEIGHT) + OVERSCAN);

  const visibleItems = useMemo(() => {
    return flatVisibleNodes.slice(startIndex, endIndex);
  }, [flatVisibleNodes, startIndex, endIndex]);

  const topSpacerHeight = startIndex * ROW_HEIGHT;
  const bottomSpacerHeight = Math.max(0, (totalCount - endIndex) * ROW_HEIGHT);

  // Keyboard navigation across virtual list
  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (flatVisibleNodes.length === 0) return;

    const currentIndex = flatVisibleNodes.findIndex((item) => item.id === selectedPath);

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      const nextIndex = Math.min(flatVisibleNodes.length - 1, currentIndex + 1);
      const nextItem = flatVisibleNodes[nextIndex];
      if (nextItem) {
        handleSelectFile(nextItem.node);
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      const prevIndex = Math.max(0, currentIndex - 1);
      const prevItem = flatVisibleNodes[prevIndex];
      if (prevItem) {
        handleSelectFile(prevItem.node);
      }
    } else if (e.key === 'ArrowRight') {
      const currentItem = flatVisibleNodes[currentIndex];
      if (currentItem && currentItem.isDir && !currentItem.isExpanded) {
        e.preventDefault();
        toggleFolder(currentItem.node.path);
      }
    } else if (e.key === 'ArrowLeft') {
      const currentItem = flatVisibleNodes[currentIndex];
      if (currentItem && currentItem.isDir && currentItem.isExpanded) {
        e.preventDefault();
        toggleFolder(currentItem.node.path);
      }
    }
  };

  return (
    <div className="space-y-4">
      {/* Top Bar: Workspace Status & Actions */}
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
            onClick={handleDownloadRootfs}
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

      {/* Main Split Explorer Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 min-h-[620px]">
        {/* Left Pane: Directory Tree */}
        <div
          tabIndex={0}
          onKeyDown={handleKeyDown}
          className="lg:col-span-4 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col overflow-hidden max-h-[720px] focus:outline-none focus:ring-1 focus:ring-indigo-500/30"
        >
          {/* Search & Collapse Controls */}
          <div className="p-3.5 border-b border-[var(--border-default)] bg-[var(--bg-elevated)] space-y-2.5">
            <div className="relative">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search files (/etc/shadow, .sh)..."
                className="w-full bg-[var(--bg-card)] border border-[var(--border-default)] rounded-xl pl-9 pr-8 py-1.5 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-indigo-500 transition-colors font-mono"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-primary)] p-0.5 text-xs font-mono"
                >
                  &times;
                </button>
              )}
            </div>

            <div className="flex items-center justify-between text-[11px] font-mono text-[var(--text-muted)] pt-0.5">
              <div className="flex items-center gap-2">
                <span>{flatVisibleNodes.length} Visible Nodes</span>
                {flatVisibleNodes.length >= 200 && (
                  <span className="px-1.5 py-0.2 rounded text-[9px] font-mono font-bold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                    Virtualized
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={expandAll}
                  className="hover:text-[var(--text-primary)] transition-colors cursor-pointer"
                >
                  Expand All
                </button>
                <span>·</span>
                <button
                  type="button"
                  onClick={collapseAll}
                  className="hover:text-[var(--text-primary)] transition-colors cursor-pointer"
                >
                  Collapse All
                </button>
              </div>
            </div>
          </div>

          {/* Virtualized Tree Scroll Area */}
          <div
            ref={treeContainerRef}
            onScroll={handleScroll}
            className="p-2 overflow-y-auto flex-1 relative min-h-[400px] select-none"
          >
            {treeLoading ? (
              <div className="flex flex-col items-center justify-center py-16 text-center text-xs text-[var(--text-muted)] space-y-2">
                <Loader2 size={20} className="animate-spin text-indigo-400" />
                <span>Reading sandbox rootfs directory tree...</span>
              </div>
            ) : treeError ? (
              <div className="p-4 text-xs text-rose-400 space-y-1">
                <p className="font-semibold flex items-center gap-1.5">
                  <AlertCircle size={14} /> Tree Loading Warning
                </p>
                <p className="text-[11px] opacity-80">{treeError}</p>
                <button
                  type="button"
                  onClick={() => refetchTree()}
                  className="mt-2 px-3 py-1 bg-rose-500/10 border border-rose-500/20 rounded-md text-[11px] font-bold text-rose-300 hover:bg-rose-500/20 cursor-pointer"
                >
                  Retry Indexing
                </button>
              </div>
            ) : flatVisibleNodes.length === 0 ? (
              <div className="py-16 text-center text-xs text-[var(--text-muted)]">
                {searchQuery ? 'No matching files found.' : 'No extracted rootfs directory found.'}
              </div>
            ) : (
              <div>
                {/* Top spacer */}
                {topSpacerHeight > 0 && <div style={{ height: `${topSpacerHeight}px` }} />}

                {/* Windowed virtual nodes */}
                {visibleItems.map((item) => {
                  const { node, depth, isDir, isExpanded, isSelected } = item;

                  return (
                    <div
                      key={item.id}
                      style={{
                        height: `${ROW_HEIGHT}px`,
                        paddingLeft: `${depth * 14 + 6}px`,
                      }}
                      onClick={() => handleSelectFile(node)}
                      className={`flex items-center justify-between gap-1.5 pr-2.5 rounded-lg text-xs cursor-pointer transition-colors ${
                        isSelected
                          ? 'bg-indigo-500/15 text-indigo-600 dark:text-indigo-300 font-semibold border border-indigo-500/30'
                          : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      <div className="flex items-center gap-1.5 min-w-0 truncate">
                        {isDir ? (
                          <span className="text-[var(--text-muted)] shrink-0 w-3.5 flex justify-center">
                            {isExpanded ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
                          </span>
                        ) : (
                          <span className="w-3.5 shrink-0" />
                        )}
                        {getFileIcon(node)}
                        <span className="truncate font-mono text-[11.5px]">{node.name}</span>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        {node.is_suid && (
                          <span className="text-[9px] font-mono font-bold px-1.5 py-0.2 rounded bg-rose-500/20 text-rose-600 dark:text-rose-300 border border-rose-500/30">
                            SUID
                          </span>
                        )}
                        {node.permissions && (
                          <span className="text-[9px] font-mono text-[var(--text-muted)] opacity-60 hidden sm:inline">
                            {node.permissions}
                          </span>
                        )}
                        {!isDir && (
                          <span className="text-[10px] font-mono text-[var(--text-muted)] opacity-75">
                            {formatFileSize(node.size)}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}

                {/* Bottom spacer */}
                {bottomSpacerHeight > 0 && <div style={{ height: `${bottomSpacerHeight}px` }} />}
              </div>
            )}
          </div>
        </div>

        {/* Right Pane: Multi-Mode Chunked File Viewer */}
        <div className="lg:col-span-8 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col overflow-hidden max-h-[720px]">
          {selectedPath && selectedNode ? (
            <>
              {/* File Header Bar with Mode Switcher */}
              <div className="px-5 py-3.5 border-b border-[var(--border-default)] bg-[var(--bg-elevated)] flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2">
                    {getFileIcon(selectedNode)}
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
                      onClick={handleCopyContent}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-[var(--bg-card)] hover:bg-[var(--bg-hover)] border border-[var(--border-default)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-all cursor-pointer shadow-2xs"
                      title="Copy visible chunk"
                    >
                      {copied ? <Check size={13} className="text-emerald-400" /> : <Copy size={13} />}
                      <span>{copied ? 'Copied' : 'Copy'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleDownloadFile}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-indigo-500/15 hover:bg-indigo-500/25 border border-indigo-500/30 text-indigo-300 transition-all cursor-pointer shadow-2xs"
                      title="Download this file"
                    >
                      <Download size={13} />
                      <span>Download</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* MODE 1: TEXT / CODE VIEWER */}
              {viewerMode === 'text' && (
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
                        {/* Search in text */}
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

                        {/* Wrap Lines Toggle */}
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

                  {/* Text Line Pagination Bar (Shown when lines exceed chunk size) */}
                  {!fileData?.is_binary && fileData?.content && (
                    <div className="px-5 py-2 border-b border-[var(--border-subtle)] bg-[var(--bg-card)] flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
                      {(() => {
                        const lines = fileData.content.split('\n');
                        const totalFiltered = fileSearchQuery
                          ? lines.filter((l) => l.toLowerCase().includes(fileSearchQuery.toLowerCase())).length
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
                              {/* Lines per page */}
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

                              {/* Paging Buttons */}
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
                            onClick={() => setViewerMode('hex')}
                            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-bold rounded-xl bg-indigo-500/15 hover:bg-indigo-500/25 text-indigo-300 border border-indigo-500/30 transition-all cursor-pointer shadow-2xs"
                          >
                            <Hash size={14} />
                            <span>View Hex Dump</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setViewerMode('disasm')}
                            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-bold rounded-xl bg-purple-500/15 hover:bg-purple-500/25 text-purple-300 border border-purple-500/30 transition-all cursor-pointer shadow-2xs"
                          >
                            <Cpu size={14} />
                            <span>View Disassembly</span>
                          </button>
                          <button
                            type="button"
                            onClick={handleDownloadFile}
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
                            const lineItems = rawLines.map((line, idx) => ({ line, originalIdx: idx }));
                            const filtered = fileSearchQuery
                              ? lineItems.filter((i) => i.line.toLowerCase().includes(fileSearchQuery.toLowerCase()))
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

                            return visibleLines.map((item) => {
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
              )}

              {/* MODE 2: HEX DUMP VIEWER */}
              {viewerMode === 'hex' && (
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
                      {/* Jump to Offset */}
                      <form
                        onSubmit={(e) => {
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
                        }}
                        className="flex items-center gap-1"
                      >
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

                      {/* Chunk Size */}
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

                      {/* Chunk Prev / Next buttons */}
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
                        {/* Hex Column Header */}
                        <div className="flex items-center pb-2 mb-2 border-b border-[var(--border-subtle)] text-[11px] font-bold text-[var(--text-muted)] select-none">
                          <span className="w-24 shrink-0 text-indigo-400">Offset</span>
                          <span className="w-[360px] shrink-0">
                            00 01 02 03 04 05 06 07  08 09 0A 0B 0C 0D 0E 0F
                          </span>
                          <span className="flex-1 pl-4">Decoded Text</span>
                        </div>

                        {/* Hex Rows */}
                        <div className="space-y-0.5">
                          {hexData.lines.map((line, idx) => {
                            return (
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
                            );
                          })}
                        </div>
                      </div>
                    ) : (
                      <div className="py-12 text-center text-xs text-[var(--text-muted)] italic">
                        No bytes to display at this offset (Empty or EOF).
                      </div>
                    )}
                  </div>
                </>
              )}

              {/* MODE 3: DISASSEMBLY VIEWER */}
              {viewerMode === 'disasm' && (
                <>
                  {/* Disassembly Meta & Instructions Toolbar */}
                  <div className="px-5 py-2.5 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 flex flex-wrap items-center justify-between gap-3 text-[11px] font-mono">
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[var(--text-muted)]">
                      {disasmData?.architecture && (
                        <span className="px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider bg-purple-500/10 text-purple-400 border border-purple-500/20">
                          {disasmData.architecture}
                        </span>
                      )}
                      <span>
                        Total Inst:{' '}
                        <strong className="text-purple-400">
                          {disasmData?.total_instructions ? disasmData.total_instructions.toLocaleString() : '0'}
                        </strong>
                      </span>
                      {disasmData && (
                        <span>
                          Range:{' '}
                          <strong className="text-[var(--text-primary)]">
                            {disasmOffset + 1} - {Math.min(disasmData.total_instructions, disasmOffset + disasmLimit)}
                          </strong>
                        </span>
                      )}
                    </div>

                    {/* Instruction Search & Jump */}
                    <div className="flex items-center gap-2 flex-wrap">
                      {/* Filter Instructions */}
                      <div className="relative flex items-center">
                        <Search size={12} className="absolute left-2.5 text-[var(--text-muted)]" />
                        <input
                          type="text"
                          placeholder="Filter opcode, mnemonic..."
                          value={disasmSearchQuery}
                          onChange={(e) => setDisasmSearchQuery(e.target.value)}
                          className="pl-7 pr-2.5 py-1 text-[11px] rounded-lg bg-[var(--bg-card)] border border-[var(--border-default)] text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none focus:border-purple-500 w-36 sm:w-44 transition-all"
                        />
                        {disasmSearchQuery && (
                          <button
                            type="button"
                            onClick={() => setDisasmSearchQuery('')}
                            className="absolute right-2 text-[var(--text-muted)] hover:text-[var(--text-primary)] p-0.5"
                          >
                            &times;
                          </button>
                        )}
                      </div>

                      {/* Jump to instruction offset */}
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          if (!disasmJumpInput.trim()) return;
                          const parsed = parseInt(disasmJumpInput, 10);
                          if (!isNaN(parsed) && parsed >= 0) {
                            const maxOffset = Math.max(0, (disasmData?.total_instructions || 0) - 1);
                            setDisasmOffset(Math.min(parsed, maxOffset));
                          }
                        }}
                        className="flex items-center gap-1"
                      >
                        <input
                          type="text"
                          placeholder="Jump #"
                          value={disasmJumpInput}
                          onChange={(e) => setDisasmJumpInput(e.target.value)}
                          className="px-2 py-1 text-[11px] rounded-lg bg-[var(--bg-card)] border border-[var(--border-default)] text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none focus:border-purple-500 w-20 font-mono"
                        />
                        <button
                          type="submit"
                          className="px-2 py-1 rounded-lg text-[11px] font-bold bg-[var(--bg-card)] hover:bg-[var(--bg-hover)] border border-[var(--border-default)] text-[var(--text-primary)] cursor-pointer"
                        >
                          Go
                        </button>
                      </form>

                      {/* Disassembly Prev / Next buttons */}
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setDisasmOffset(0)}
                          disabled={disasmOffset === 0 || disasmLoading}
                          className="p-1 rounded bg-[var(--bg-card)] hover:bg-[var(--bg-hover)] disabled:opacity-30 border border-[var(--border-default)] text-[var(--text-primary)] cursor-pointer"
                          title="First instruction"
                        >
                          <ChevronsLeft size={13} />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDisasmOffset((prev) => Math.max(0, prev - disasmLimit))}
                          disabled={disasmOffset === 0 || disasmLoading}
                          className="p-1 rounded bg-[var(--bg-card)] hover:bg-[var(--bg-hover)] disabled:opacity-30 border border-[var(--border-default)] text-[var(--text-primary)] cursor-pointer"
                          title="Previous instructions"
                        >
                          <ChevronLeft size={13} />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (disasmData?.next_offset !== null && disasmData?.next_offset !== undefined) {
                              setDisasmOffset(disasmData.next_offset);
                            } else {
                              setDisasmOffset((prev) => prev + disasmLimit);
                            }
                          }}
                          disabled={!disasmData?.has_more || disasmLoading}
                          className="p-1 rounded bg-[var(--bg-card)] hover:bg-[var(--bg-hover)] disabled:opacity-30 border border-[var(--border-default)] text-[var(--text-primary)] cursor-pointer"
                          title="Next instructions"
                        >
                          <ChevronRight size={13} />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (disasmData?.total_instructions) {
                              const lastOffset = Math.max(0, disasmData.total_instructions - disasmLimit);
                              setDisasmOffset(lastOffset);
                            }
                          }}
                          disabled={!disasmData?.has_more || disasmLoading}
                          className="p-1 rounded bg-[var(--bg-card)] hover:bg-[var(--bg-hover)] disabled:opacity-30 border border-[var(--border-default)] text-[var(--text-primary)] cursor-pointer"
                          title="Last instructions"
                        >
                          <ChevronsRight size={13} />
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Disassembly Table Content */}
                  <div className="flex-1 overflow-auto p-4 font-mono text-xs bg-[var(--bg-card)] select-text">
                    {disasmLoading ? (
                      <div className="flex flex-col items-center justify-center py-24 text-center text-xs text-[var(--text-muted)] space-y-2">
                        <Loader2 size={20} className="animate-spin text-purple-400" />
                        <span>Extracting machine instructions via objdump engine...</span>
                      </div>
                    ) : disasmError ? (
                      <div className="p-4 rounded-xl border border-rose-500/20 bg-rose-500/5 text-rose-300 text-xs space-y-1">
                        <p className="font-bold flex items-center gap-2">
                          <AlertCircle size={15} /> Unable to Disassemble Binary
                        </p>
                        <p className="text-[11px]">{disasmError}</p>
                      </div>
                    ) : disasmData?.instructions && disasmData.instructions.length > 0 ? (
                      <div className="min-w-[650px]">
                        {/* Table Header */}
                        <div className="grid grid-cols-12 pb-2 mb-2 border-b border-[var(--border-subtle)] text-[11px] font-bold text-[var(--text-muted)] select-none">
                          <span className="col-span-2 text-indigo-400">Address</span>
                          <span className="col-span-3 text-[var(--text-muted)]">Opcodes</span>
                          <span className="col-span-2 text-purple-400">Mnemonic</span>
                          <span className="col-span-3 text-[var(--text-primary)]">Operands</span>
                          <span className="col-span-2 text-emerald-400">Symbol / Target</span>
                        </div>

                        {/* Instructions Rows */}
                        <div className="space-y-0.5">
                          {(() => {
                            const q = disasmSearchQuery.toLowerCase();
                            const filtered = disasmSearchQuery
                              ? disasmData.instructions.filter(
                                  (i) =>
                                    i.address.toLowerCase().includes(q) ||
                                    i.mnemonic.toLowerCase().includes(q) ||
                                    i.operands.toLowerCase().includes(q) ||
                                    (i.comment && i.comment.toLowerCase().includes(q))
                                )
                              : disasmData.instructions;

                            if (filtered.length === 0) {
                              return (
                                <div className="py-12 text-center text-xs text-[var(--text-muted)] italic">
                                  No instructions match "{disasmSearchQuery}"
                                </div>
                              );
                            }

                            return filtered.map((inst, idx) => {
                              const m = inst.mnemonic.toLowerCase();
                              let mnemonicStyle = 'text-cyan-400';
                              if (['call', 'bl', 'blr', 'jal', 'jalr', 'callq'].includes(m)) {
                                mnemonicStyle = 'text-purple-400 font-bold';
                              } else if (['jmp', 'b', 'bx', 'beq', 'bne', 'bgt', 'blt', 'bge', 'ble', 'j', 'jz', 'jnz', 'je', 'jne'].some((p) => m.startsWith(p))) {
                                mnemonicStyle = 'text-amber-400 font-bold';
                              } else if (['ret', 'retq', 'bx lr', 'sysret', 'rfe'].includes(m)) {
                                mnemonicStyle = 'text-rose-400 font-bold';
                              } else if (['cmp', 'test', 'tst'].includes(m)) {
                                mnemonicStyle = 'text-indigo-400 font-semibold';
                              }

                              return (
                                <div
                                  key={idx}
                                  className="grid grid-cols-12 items-center hover:bg-[var(--bg-elevated)] rounded px-1 py-0.5 transition-colors font-mono text-[11.5px]"
                                >
                                  <span className="col-span-2 text-indigo-400 font-bold opacity-90 select-none">
                                    0x{inst.address}
                                  </span>
                                  <span className="col-span-3 text-[var(--text-muted)] tracking-wider text-[11px] truncate">
                                    {inst.opcodes}
                                  </span>
                                  <span className={`col-span-2 ${mnemonicStyle}`}>
                                    {inst.mnemonic}
                                  </span>
                                  <span className="col-span-3 text-[var(--text-primary)] truncate font-semibold">
                                    {inst.operands || '-'}
                                  </span>
                                  <span className="col-span-2 text-emerald-400/90 text-[11px] truncate">
                                    {inst.comment ? `<${inst.comment}>` : ''}
                                  </span>
                                </div>
                              );
                            });
                          })()}
                        </div>
                      </div>
                    ) : (
                      <div className="py-12 text-center text-xs text-[var(--text-muted)] italic">
                        No disassembled instructions available for this file format or section.
                      </div>
                    )}
                  </div>
                </>
              )}
            </>
          ) : (
            /* Empty State */
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center space-y-4">
              <div className="size-14 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 flex items-center justify-center">
                <Terminal size={26} strokeWidth={2} />
              </div>
              <div className="space-y-1.5 max-w-sm">
                <h4 className="text-sm font-bold text-[var(--text-primary)]">
                  Select a File to Inspect
                </h4>
                <p className="text-xs text-[var(--text-muted)] leading-relaxed">
                  Click any file in the left directory tree to inspect configurations, analyze scripts, or download binaries.
                </p>
              </div>

              {/* Quick Jump Shortcuts */}
              <div className="pt-3 border-t border-[var(--border-subtle)] w-full max-w-sm space-y-2">
                <span className="text-[10px] font-mono text-[var(--text-muted)] uppercase block">
                  Quick Triage Targets
                </span>
                <div className="flex flex-wrap items-center justify-center gap-2">
                  {[
                    'etc/shadow',
                    'etc/passwd',
                    'etc/inittab',
                    'etc/resolv.conf',
                    'bin/busybox',
                  ].map((samplePath) => (
                    <button
                      key={samplePath}
                      type="button"
                      onClick={() => {
                        setSelectedPath(samplePath);
                        setSelectedNode({
                          name: samplePath.split('/').pop()!,
                          path: samplePath,
                          type: 'file',
                        });
                      }}
                      className="px-2.5 py-1 rounded-lg bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-default)] text-[11px] font-mono text-indigo-400 hover:text-indigo-300 transition-colors cursor-pointer"
                    >
                      /{samplePath}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
