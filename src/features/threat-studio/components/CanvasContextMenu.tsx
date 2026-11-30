'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  ShieldAlert,
  Edit3,
  Filter,
  ArrowRight,
  Copy,
  Trash2,
  Check,
  Cpu,
  Database,
  Globe,
  Radio,
} from 'lucide-react';
import { type CanvasComponent } from './ThreatCanvas';

export interface CanvasContextMenuProps {
  x: number;
  y: number;
  component: CanvasComponent;
  isDraft?: boolean;
  onClose: () => void;
  onAddThreat?: (comp: CanvasComponent) => void;
  onEditComponent?: (comp: CanvasComponent) => void;
  onFilterThreats?: (comp: CanvasComponent) => void;
  onConnectFlow?: (comp: CanvasComponent) => void;
  onDeleteComponent?: (componentId: string) => void;
}

export function CanvasContextMenu({
  x,
  y,
  component,
  isDraft = true,
  onClose,
  onAddThreat,
  onEditComponent,
  onFilterThreats,
  onConnectFlow,
  onDeleteComponent,
}: CanvasContextMenuProps) {
  const menuRef = useRef<HTMLDivElement>(null);
  const [copied, setCopied] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const copyTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Synchronous, zero-flash viewport boundary clamping
  const clampPos = (rawX: number, rawY: number) => {
    if (typeof window === 'undefined') return { x: rawX, y: rawY };
    const menuWidth = 216;
    const menuHeight = 248;
    const maxX = Math.max(16, window.innerWidth - menuWidth - 16);
    const maxY = Math.max(16, window.innerHeight - menuHeight - 16);
    return {
      x: Math.max(16, Math.min(rawX, maxX)),
      y: Math.max(16, Math.min(rawY, maxY)),
    };
  };

  const [pos, setPos] = useState(() => clampPos(x, y));
  useEffect(() => {
    setPos(clampPos(x, y));
  }, [x, y]);

  // Click outside and escape key dismiss
  useEffect(() => {
    const handleMouseDown = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        onClose();
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    document.addEventListener('mousedown', handleMouseDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleMouseDown);
      document.removeEventListener('keydown', handleKeyDown);
      if (copyTimeoutRef.current) clearTimeout(copyTimeoutRef.current);
    };
  }, [onClose]);

  const handleCopyId = async () => {
    if (component?.id) {
      try {
        if (navigator.clipboard?.writeText) {
          await navigator.clipboard.writeText(component.id);
          setCopied(true);
          if (copyTimeoutRef.current) clearTimeout(copyTimeoutRef.current);
          copyTimeoutRef.current = setTimeout(() => setCopied(false), 1500);
        }
      } catch {
        // Fallback for sandboxed or non-HTTPS contexts without clipboard access
        setCopied(false);
      }
    }
  };

  const getCompIcon = () => {
    switch (component.component_type) {
      case 'datastore':
        return <Database className="size-3 text-[var(--accent-primary-text)]" />;
      case 'gateway':
        return <Radio className="size-3 text-[var(--sev-medium-text)]" />;
      case 'external_entity':
        return <Globe className="size-3 text-[var(--sev-high-text)]" />;
      default:
        return <Cpu className="size-3 text-[var(--accent-primary-text)]" />;
    }
  };

  return (
    <div
      ref={menuRef}
      className="fixed z-50 w-54 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] p-1.5 shadow-xl backdrop-blur-md space-y-0.5 animate-in fade-in-50 zoom-in-95 duration-100 select-none text-[12px]"
      style={{ left: pos.x, top: pos.y }}
      role="menu"
      aria-label="Component Quick Actions"
    >
      {/* Element Header */}
      <div className="px-2 py-1.5 border-b border-[var(--border-subtle)] mb-1">
        <div className="flex items-center gap-1.5 min-w-0">
          {getCompIcon()}
          <span className="font-semibold text-[var(--text-primary)] truncate text-[11.5px]">
            {component.name || 'Component'}
          </span>
        </div>
        <span className="text-[10px] font-mono text-[var(--text-muted)] capitalize block truncate">
          {component.component_type || 'process'} · Tier {component.sensitivity_score ?? 1}
        </span>
      </div>

      {/* Action 1: Add Custom Threat */}
      {isDraft && onAddThreat && (
        <button
          type="button"
          role="menuitem"
          onClick={() => {
            onAddThreat(component);
            onClose();
          }}
          className="w-full flex items-center gap-2 px-2 py-1.5 rounded-lg text-left text-[var(--text-primary)] hover:bg-[var(--bg-card-hover)] transition-colors cursor-pointer"
        >
          <ShieldAlert className="size-3.5 text-[var(--accent-primary-text)] shrink-0" />
          <span className="font-medium">Add Custom Threat</span>
        </button>
      )}

      {/* Action 2: Edit Component */}
      {isDraft && onEditComponent && (
        <button
          type="button"
          role="menuitem"
          onClick={() => {
            onEditComponent(component);
            onClose();
          }}
          className="w-full flex items-center gap-2 px-2 py-1.5 rounded-lg text-left text-[var(--text-primary)] hover:bg-[var(--bg-card-hover)] transition-colors cursor-pointer"
        >
          <Edit3 className="size-3.5 text-[var(--text-secondary)] shrink-0" />
          <span className="font-medium">Edit Element</span>
        </button>
      )}

      {/* Action 3: Filter Element Threats */}
      {onFilterThreats && (
        <button
          type="button"
          role="menuitem"
          onClick={() => {
            onFilterThreats(component);
            onClose();
          }}
          className="w-full flex items-center gap-2 px-2 py-1.5 rounded-lg text-left text-[var(--text-primary)] hover:bg-[var(--bg-card-hover)] transition-colors cursor-pointer"
        >
          <Filter className="size-3.5 text-[var(--text-secondary)] shrink-0" />
          <span className="font-medium">Filter Node Threats</span>
        </button>
      )}

      {/* Action 4: Connect Flow */}
      {isDraft && onConnectFlow && (
        <button
          type="button"
          role="menuitem"
          onClick={() => {
            onConnectFlow(component);
            onClose();
          }}
          className="w-full flex items-center gap-2 px-2 py-1.5 rounded-lg text-left text-[var(--text-primary)] hover:bg-[var(--bg-card-hover)] transition-colors cursor-pointer"
        >
          <ArrowRight className="size-3.5 text-[var(--text-secondary)] shrink-0" />
          <span className="font-medium">Connect Data Flow</span>
        </button>
      )}

      {/* Action 5: Copy ID */}
      <button
        type="button"
        role="menuitem"
        onClick={handleCopyId}
        className="w-full flex items-center gap-2 px-2 py-1.5 rounded-lg text-left text-[var(--text-secondary)] hover:bg-[var(--bg-card-hover)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
      >
        {copied ? (
          <Check className="size-3.5 text-[var(--status-success)] shrink-0" />
        ) : (
          <Copy className="size-3.5 text-[var(--text-muted)] shrink-0" />
        )}
        <span className="font-medium">{copied ? 'ID Copied!' : 'Copy Element ID'}</span>
      </button>

      {/* Destructive Action: Delete */}
      {isDraft && onDeleteComponent && (
        <>
          <div className="my-1 border-t border-[var(--border-subtle)]" />
          {confirmDelete ? (
            <div className="p-1.5 bg-[var(--sev-critical-bg)]/20 rounded-lg space-y-1">
              <span className="text-[10px] text-[var(--sev-critical-text)] font-semibold block">
                Delete element &amp; flows?
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    onDeleteComponent(component.id);
                    onClose();
                  }}
                  className="flex-1 px-2 py-1 text-[10.5px] font-bold rounded bg-[var(--sev-critical-bg)] text-[var(--sev-critical-text)] border border-[var(--sev-critical-border)] hover:opacity-90 cursor-pointer"
                >
                  Confirm
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDelete(false)}
                  className="px-2 py-1 text-[10.5px] rounded text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              role="menuitem"
              onClick={() => setConfirmDelete(true)}
              className="w-full flex items-center gap-2 px-2 py-1.5 rounded-lg text-left text-[var(--sev-critical-text)] hover:bg-[var(--sev-critical-bg)] border border-transparent hover:border-[var(--sev-critical-border)] transition-colors cursor-pointer"
            >
              <Trash2 className="size-3.5 shrink-0" />
              <span className="font-medium">Delete Element</span>
            </button>
          )}
        </>
      )}
    </div>
  );
}
