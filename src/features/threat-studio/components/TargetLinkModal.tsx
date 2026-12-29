'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Target, X, Search, Check, AlertCircle, Loader2, Unlink } from 'lucide-react';
import { TS_BUTTONS, TS_SURFACES, TS_TYPOGRAPHY } from '../constants/theme';
import type { TargetSummary } from '@/features/graph/useTargetsGraph';

interface TargetLinkModalProps {
  isOpen: boolean;
  currentTargetId: string | null;
  targets: TargetSummary[];
  isLoadingTargets?: boolean;
  isSubmitting: boolean;
  error: string | null;
  onClose: () => void;
  onSave: (targetId: string | null) => Promise<void>;
}

export function TargetLinkModal({
  isOpen,
  currentTargetId,
  targets,
  isLoadingTargets = false,
  isSubmitting,
  error,
  onClose,
  onSave,
}: TargetLinkModalProps) {
  const [selectedId, setSelectedId] = useState<string | null>(currentTargetId);
  const [searchQuery, setSearchQuery] = useState('');
  const modalRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setSelectedId(currentTargetId);
      setSearchQuery('');
      const timer = setTimeout(() => searchInputRef.current?.focus(), 60);
      return () => clearTimeout(timer);
    }
  }, [isOpen, currentTargetId]);

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isSubmitting) {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isSubmitting, onClose]);

  const filteredTargets = useMemo(() => {
    if (!searchQuery.trim()) return targets;
    const q = searchQuery.toLowerCase();
    return targets.filter(
      (t) =>
        t.host.toLowerCase().includes(q) ||
        (t.name && t.name.toLowerCase().includes(q))
    );
  }, [targets, searchQuery]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onSave(selectedId);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--bg-overlay)] p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="target-link-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isSubmitting) onClose();
      }}
    >
      <div
        ref={modalRef}
        className={`${TS_SURFACES.modal} w-full max-w-lg p-6 space-y-4 animate-in fade-in-0 zoom-in-95 duration-150 flex flex-col max-h-[85vh]`}
      >
        <div className="flex items-start justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="flex size-9 items-center justify-center rounded-xl bg-[var(--accent-subtle)] border border-[var(--accent-border)] text-[var(--accent-primary-text)]">
              <Target className="size-4" />
            </div>
            <div>
              <h2 id="target-link-modal-title" className={TS_TYPOGRAPHY.cardHeader}>
                Link Target Scope
              </h2>
              <p className="text-xs text-[var(--text-muted)]">
                Connect this threat model to an attack surface asset
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer disabled:opacity-50"
            aria-label="Close link target modal"
          >
            <X className="size-4" />
          </button>
        </div>

        {error && (
          <div
            role="alert"
            className="flex items-center gap-2 rounded-xl border border-[var(--sev-critical-border)] bg-[var(--sev-critical-bg)] p-3 text-xs text-[var(--sev-critical-text)] shrink-0"
          >
            <AlertCircle className="size-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Search Filter */}
        <div className="relative shrink-0">
          <Search className="absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-[var(--text-muted)]" />
          <input
            ref={searchInputRef}
            type="text"
            placeholder="Search targets by hostname or label..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className={`${TS_SURFACES.input} pl-9 text-xs h-9`}
          />
        </div>

        {/* Target List */}
        <div className="flex-1 overflow-y-auto space-y-2 pr-1 min-h-[160px]">
          {isLoadingTargets ? (
            <div className="flex flex-col items-center justify-center py-12 gap-2 text-xs text-[var(--text-muted)]">
              <Loader2 className="size-5 animate-spin text-[var(--accent-primary)]" />
              <span>Loading workspace targets...</span>
            </div>
          ) : (
            <>
              {/* Option: Unlink / None */}
              <button
                type="button"
                onClick={() => setSelectedId(null)}
                className={`w-full text-left p-3 rounded-xl border transition-all flex items-center justify-between cursor-pointer ${
                  selectedId === null
                    ? 'border-[var(--accent-primary)] bg-[var(--accent-subtle)]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)]'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <div className="flex size-7 items-center justify-center rounded-lg bg-[var(--bg-card)] border border-[var(--border-subtle)] text-[var(--text-muted)]">
                    <Unlink className="size-3.5" />
                  </div>
                  <div>
                    <div className="text-xs font-semibold text-[var(--text-primary)]">
                      No Linked Target
                    </div>
                    <div className="text-[11px] text-[var(--text-muted)]">
                      Standalone architectural threat model without active target scope
                    </div>
                  </div>
                </div>
                {selectedId === null && (
                  <Check className="size-4 text-[var(--accent-primary)] shrink-0" />
                )}
              </button>

              {/* Filtered targets */}
              {filteredTargets.map((t) => {
                const isSelected = selectedId === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setSelectedId(t.id)}
                    className={`w-full text-left p-3 rounded-xl border transition-all flex items-center justify-between cursor-pointer ${
                      isSelected
                        ? 'border-[var(--accent-primary)] bg-[var(--accent-subtle)]'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)]'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="flex size-7 items-center justify-center rounded-lg bg-[var(--bg-card)] border border-[var(--border-subtle)] text-[var(--accent-primary-text)] shrink-0">
                        <Target className="size-3.5" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-[var(--text-primary)] truncate">
                          {t.name || t.host}
                        </div>
                        <div className="text-[11px] font-mono text-[var(--text-muted)] truncate">
                          {t.host}
                        </div>
                      </div>
                    </div>
                    {isSelected && (
                      <Check className="size-4 text-[var(--accent-primary)] shrink-0 ml-2" />
                    )}
                  </button>
                );
              })}

              {targets.length === 0 && (
                <div className="p-8 text-center text-xs text-[var(--text-muted)] space-y-1">
                  <div className="font-semibold text-[var(--text-primary)]">No targets discovered</div>
                  <div>Add targets in your workspace to link them to threat models.</div>
                </div>
              )}

              {targets.length > 0 && filteredTargets.length === 0 && searchQuery && (
                <div className="p-6 text-center text-xs text-[var(--text-muted)]">
                  No targets matching &ldquo;{searchQuery}&rdquo;
                </div>
              )}
            </>
          )}
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-[var(--border-subtle)] shrink-0">
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className={TS_BUTTONS.secondary}
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            disabled={isSubmitting}
            className={TS_BUTTONS.primary}
          >
            {isSubmitting ? (
              <>
                <Loader2 className="size-3.5 animate-spin" />
                <span>Saving Target Scope...</span>
              </>
            ) : (
              <span>Save Target Scope</span>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
