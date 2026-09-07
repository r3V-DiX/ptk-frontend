'use client';

import React from 'react';
import {
  Folder,
  FolderOpen,
  FileText,
  Key,
  Cpu,
  Link2,
  FileKey,
  FileCode,
  Settings,
} from 'lucide-react';
import type { FileTreeNode } from '../../types';

export function formatFileSize(bytes?: number): string {
  if (!bytes && bytes !== 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function getFileIcon(node: FileTreeNode, expandedFolders?: Set<string>): React.ReactNode {
  if (node.type === 'directory') {
    const isExpanded = expandedFolders ? expandedFolders.has(node.path) : false;
    return isExpanded ? (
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
}
