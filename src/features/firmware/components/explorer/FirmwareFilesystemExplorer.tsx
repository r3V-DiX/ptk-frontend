'use client';

import React, { useState, useEffect } from 'react';
import {
  useFirmwareFilesystemTree,
  useFirmwareFileContent,
  useFirmwareFileHex,
  useFirmwareFileDisassembly,
} from '../../hooks/useFirmware';
import { firmwareService } from '../../services/firmware.service';
import type { FileTreeNode } from '../../types';
import { ExplorerTopBar } from './ExplorerTopBar';
import { ExplorerTreeSidebar } from './ExplorerTreeSidebar';
import { ExplorerViewerHeader } from './ExplorerViewerHeader';
import { ExplorerTextViewer } from './ExplorerTextViewer';
import { ExplorerHexViewer } from './ExplorerHexViewer';
import { ExplorerDisassemblyViewer } from './ExplorerDisassemblyViewer';
import { ExplorerEmptyState } from './ExplorerEmptyState';

export interface FirmwareFilesystemExplorerProps {
  auditId: string;
  initialPath?: string | null;
  onPathSelect?: (path: string) => void;
}

export function FirmwareFilesystemExplorer({
  auditId,
  initialPath,
  onPathSelect,
}: FirmwareFilesystemExplorerProps) {
  const { tree, loading: treeLoading, error: treeError, refetch: refetchTree } = useFirmwareFilesystemTree(auditId);

  const [selectedPath, setSelectedPath] = useState<string | null>(initialPath || null);
  const [selectedNode, setSelectedNode] = useState<FileTreeNode | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedFolders, setExpandedFolders] = useState<Set<string>>(
    new Set(['etc', 'bin', 'sbin', 'var', 'usr', 'www', 'rootfs'])
  );
  const [copied, setCopied] = useState(false);
  const [downloadingArchive, setDownloadingArchive] = useState(false);

  // Multi-mode viewer state: 'text' | 'hex' | 'disasm'
  const [viewerMode, setViewerMode] = useState<'text' | 'hex' | 'disasm'>('text');

  // Hex dump viewer state
  const [hexOffset, setHexOffset] = useState(0);
  const [hexChunkSize, setHexChunkSize] = useState(4096);
  const [hexJumpInput, setHexJumpInput] = useState('');

  // Disassembly viewer state
  const [disasmOffset, setDisasmOffset] = useState(0);
  const [disasmLimit] = useState(200);
  const [disasmJumpInput, setDisasmJumpInput] = useState('');
  const [disasmSearchQuery, setDisasmSearchQuery] = useState('');

  // Sync initialPath when tree loads
  useEffect(() => {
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

        const isBin =
          matchedNode.category?.includes('Binary') ||
          matchedNode.name.endsWith('.bin') ||
          matchedNode.name.endsWith('.so') ||
          matchedNode.name.endsWith('.elf') ||
          matchedNode.name.endsWith('.o');
        if (isBin) setViewerMode('hex');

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
  } = useFirmwareFileDisassembly(
    auditId,
    viewerMode === 'disasm' ? selectedPath || undefined : undefined,
    disasmOffset,
    disasmLimit
  );

  const toggleFolder = (folderPath: string) => {
    setExpandedFolders((prev) => {
      const next = new Set(prev);
      if (next.has(folderPath)) next.delete(folderPath);
      else next.add(folderPath);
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

  return (
    <div className="space-y-4">
      {/* Top Bar */}
      <ExplorerTopBar
        downloadingArchive={downloadingArchive}
        onDownloadRootfs={handleDownloadRootfs}
      />

      {/* Main Split Explorer Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 min-h-[620px]">
        {/* Left Pane: Directory Tree */}
        <ExplorerTreeSidebar
          tree={tree}
          treeLoading={treeLoading}
          treeError={treeError}
          onRefetchTree={refetchTree}
          selectedPath={selectedPath}
          onSelectNode={handleSelectFile}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          expandedFolders={expandedFolders}
          onToggleFolder={toggleFolder}
          onExpandAll={expandAll}
          onCollapseAll={collapseAll}
        />

        {/* Right Pane: Multi-Mode Chunked File Viewer */}
        <div className="lg:col-span-8 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col overflow-hidden max-h-[720px]">
          {selectedPath && selectedNode ? (
            <>
              {/* File Header Bar with Mode Switcher */}
              <ExplorerViewerHeader
                selectedNode={selectedNode}
                selectedPath={selectedPath}
                expandedFolders={expandedFolders}
                fileData={fileData}
                viewerMode={viewerMode}
                setViewerMode={setViewerMode}
                copied={copied}
                onCopyContent={handleCopyContent}
                onDownloadFile={handleDownloadFile}
              />

              {viewerMode === 'text' && (
                <ExplorerTextViewer
                  selectedPath={selectedPath}
                  selectedNode={selectedNode}
                  fileData={fileData}
                  fileLoading={fileLoading}
                  fileError={fileError}
                  onSwitchMode={(mode) => setViewerMode(mode)}
                  onDownloadFile={handleDownloadFile}
                />
              )}

              {viewerMode === 'hex' && (
                <ExplorerHexViewer
                  selectedNode={selectedNode}
                  hexData={hexData}
                  hexLoading={hexLoading}
                  hexError={hexError}
                  hexOffset={hexOffset}
                  setHexOffset={setHexOffset}
                  hexChunkSize={hexChunkSize}
                  setHexChunkSize={setHexChunkSize}
                  hexJumpInput={hexJumpInput}
                  setHexJumpInput={setHexJumpInput}
                />
              )}

              {viewerMode === 'disasm' && (
                <ExplorerDisassemblyViewer
                  disasmData={disasmData}
                  disasmLoading={disasmLoading}
                  disasmError={disasmError}
                  disasmOffset={disasmOffset}
                  setDisasmOffset={setDisasmOffset}
                  disasmLimit={disasmLimit}
                  disasmJumpInput={disasmJumpInput}
                  setDisasmJumpInput={setDisasmJumpInput}
                  disasmSearchQuery={disasmSearchQuery}
                  setDisasmSearchQuery={setDisasmSearchQuery}
                />
              )}
            </>
          ) : (
            <ExplorerEmptyState onSelectQuickTarget={handleSelectFile} />
          )}
        </div>
      </div>
    </div>
  );
}

export default FirmwareFilesystemExplorer;
