'use client';

import React, { useMemo } from 'react';
import {
  Search,
  ChevronRight,
  ChevronDown,
  Loader2,
  AlertCircle,
} from 'lucide-react';
import type { FileTreeNode } from '../../types';
import { formatFileSize, getFileIcon } from './explorerUtils';

export interface FlatTreeNode {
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

interface ExplorerTreeSidebarProps {
  tree: FileTreeNode[];
  treeLoading: boolean;
  treeError: string | null;
  onRefetchTree: () => void;
  selectedPath: string | null;
  onSelectNode: (node: FileTreeNode) => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  expandedFolders: Set<string>;
  onToggleFolder: (path: string) => void;
  onExpandAll: () => void;
  onCollapseAll: () => void;
}

export function ExplorerTreeSidebar({
  tree,
  treeLoading,
  treeError,
  onRefetchTree,
  selectedPath,
  onSelectNode,
  searchQuery,
  onSearchChange,
  expandedFolders,
  onToggleFolder,
  onExpandAll,
  onCollapseAll,
}: ExplorerTreeSidebarProps) {
  const treeContainerRef = React.useRef<HTMLDivElement>(null);
  const [scrollTop, setScrollTop] = React.useState(0);
  const [viewportHeight, setViewportHeight] = React.useState(600);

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

  // Flatten visible nodes
  const flatVisibleNodes = useMemo<FlatTreeNode[]>(() => {
    const list: FlatTreeNode[] = [];
    const isSearching = Boolean(searchQuery.trim());

    const traverse = (nodes: FileTreeNode[], depth = 0) => {
      for (const node of nodes) {
        const isDir = node.type === 'directory';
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

  // Windowing calculations
  const totalCount = flatVisibleNodes.length;
  const startIndex = Math.max(0, Math.floor(scrollTop / ROW_HEIGHT) - OVERSCAN);
  const endIndex = Math.min(totalCount, Math.ceil((scrollTop + viewportHeight) / ROW_HEIGHT) + OVERSCAN);

  const visibleItems = useMemo(() => {
    return flatVisibleNodes.slice(startIndex, endIndex);
  }, [flatVisibleNodes, startIndex, endIndex]);

  const topSpacerHeight = startIndex * ROW_HEIGHT;
  const bottomSpacerHeight = Math.max(0, (totalCount - endIndex) * ROW_HEIGHT);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (flatVisibleNodes.length === 0) return;
    const currentIndex = flatVisibleNodes.findIndex((item) => item.id === selectedPath);

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      const nextIndex = Math.min(flatVisibleNodes.length - 1, currentIndex + 1);
      const nextItem = flatVisibleNodes[nextIndex];
      if (nextItem) onSelectNode(nextItem.node);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      const prevIndex = Math.max(0, currentIndex - 1);
      const prevItem = flatVisibleNodes[prevIndex];
      if (prevItem) onSelectNode(prevItem.node);
    } else if (e.key === 'ArrowRight') {
      const currentItem = flatVisibleNodes[currentIndex];
      if (currentItem && currentItem.isDir && !currentItem.isExpanded) {
        e.preventDefault();
        onToggleFolder(currentItem.node.path);
      }
    } else if (e.key === 'ArrowLeft') {
      const currentItem = flatVisibleNodes[currentIndex];
      if (currentItem && currentItem.isDir && currentItem.isExpanded) {
        e.preventDefault();
        onToggleFolder(currentItem.node.path);
      }
    }
  };

  return (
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
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search files (/etc/shadow, .sh)..."
            className="w-full bg-[var(--bg-card)] border border-[var(--border-default)] rounded-xl pl-9 pr-8 py-1.5 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-indigo-500 transition-colors font-mono"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-primary)] p-0.5 text-xs font-mono"
            >
              &times;
            </button>
          )}
        </div>

        <div className="flex items-center justify-between text-[11px] font-mono text-[var(--text-muted)] pt-0.5">
          <div className="flex items-center gap-2">
            <span>{flatVisibleNodes.length.toLocaleString()} Visible Nodes</span>
            {flatVisibleNodes.length >= 200 && (
              <span className="px-1.5 py-0.5 rounded text-[9px] font-mono font-bold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                {flatVisibleNodes.length >= 1000
                  ? `Virtualized (${flatVisibleNodes.length.toLocaleString()})`
                  : 'Virtualized'}
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onExpandAll}
              className="hover:text-[var(--text-primary)] transition-colors cursor-pointer"
            >
              Expand All
            </button>
            <span>·</span>
            <button
              type="button"
              onClick={onCollapseAll}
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
              onClick={onRefetchTree}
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
            {topSpacerHeight > 0 && <div style={{ height: `${topSpacerHeight}px` }} />}

            {visibleItems.map((item) => {
              const { node, depth, isDir, isExpanded, isSelected } = item;

              return (
                <div
                  key={item.id}
                  style={{
                    height: `${ROW_HEIGHT}px`,
                    paddingLeft: `${depth * 14 + 6}px`,
                  }}
                  onClick={() => onSelectNode(node)}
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
                    {getFileIcon(node, expandedFolders)}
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

            {bottomSpacerHeight > 0 && <div style={{ height: `${bottomSpacerHeight}px` }} />}
          </div>
        )}
      </div>
    </div>
  );
}
