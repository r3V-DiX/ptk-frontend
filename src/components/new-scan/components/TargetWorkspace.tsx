// Path: src/components/new-scan/components/TargetWorkspace.tsx
// Exact Target Workspace panel matching pentoolkit-target-scope.html

'use client';

import React, { useRef, useState, useEffect } from 'react';
import { TargetInventory } from './TargetInventory';
import { type ApiTarget } from '@/features/targets/services/targets.service';
import { cn } from '@/lib/cn';

export interface TargetItem {
  k: string;
  v: string;
  t: 'Domain' | 'IP' | 'CIDR' | 'URL' | null;
}

export interface TargetWorkspaceProps {
  scopeMode: 'single' | 'multiple';
  onScopeModeChange: (mode: 'single' | 'multiple', isAuto?: boolean) => void;
  inputValue: string;
  onInputChange: (val: string) => void;
  onImportLines: (lines: string[], fileName: string) => void;
  items: TargetItem[];
  validCount: number;
  invalidCount: number;
  duplicateCount: number;
  detectedTypeBadge: string | null;
  onRemoveTarget: (key: string) => void;
  onClearAll: () => void;
  notice?: { message: string; type: 'info' | 'warn' | 'err' } | null;
  onDismissNotice?: () => void;
  selectedHosts: Set<string>;
  onToggleAsset: (asset: ApiTarget) => void;
  onToggleVisible: (visibleAssets: ApiTarget[], selectAll: boolean) => void;
  onClearSelection: () => void;
  onSubmit?: () => void;
}

export function TargetWorkspace({
  scopeMode,
  onScopeModeChange,
  inputValue,
  onInputChange,
  onImportLines,
  items,
  validCount,
  invalidCount,
  duplicateCount,
  detectedTypeBadge,
  onRemoveTarget,
  onClearAll,
  notice,
  selectedHosts,
  onToggleAsset,
  onToggleVisible,
  onClearSelection,
  onSubmit,
}: TargetWorkspaceProps) {
  const singleBtnRef = useRef<HTMLButtonElement | null>(null);
  const multiBtnRef = useRef<HTMLButtonElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const [editing, setEditing] = useState(false);

  const [pillStyle, setPillStyle] = useState<{ width: number; transform: string }>({
    width: 0,
    transform: 'translateX(0px)',
  });

  useEffect(() => {
    const activeBtn = scopeMode === 'single' ? singleBtnRef.current : multiBtnRef.current;
    if (activeBtn) {
      setPillStyle({
        width: activeBtn.offsetWidth,
        transform: `translateX(${activeBtn.offsetLeft}px)`,
      });
    }
  }, [scopeMode]);

  const handleModeClick = (newMode: 'single' | 'multiple') => {
    if (newMode === 'single' && items.length > 1) {
      onScopeModeChange('multiple');
      return;
    }
    onScopeModeChange(newMode, false);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (file.size > 1e6) {
      onImportLines([], file.name);
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result || '');
      const lines = text
        .split(/[\r\n,;]+/)
        .map((x) => x.trim())
        .filter(Boolean)
        .slice(0, 2000);

      onImportLines(lines, file.name);
    };
    reader.readAsText(file);
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    const pasted = e.clipboardData.getData('text');
    if (!pasted) return;

    const lines = pasted.split(/[\r\n,;]+/).map((x) => x.trim()).filter(Boolean);
    if (lines.length > 1 && scopeMode === 'single') {
      onScopeModeChange('multiple', true);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && scopeMode === 'single' && !e.shiftKey) {
      e.preventDefault();
      if (inputValue.trim() && onSubmit) {
        onSubmit();
      }
    }
  };

  const isMulti = scopeMode === 'multiple';
  // Multi mode: when not typing, show targets side by side as compact chips inside the box.
  const showInlineChips = isMulti && !editing && items.length > 0;

  useEffect(() => {
    if (editing) textareaRef.current?.focus();
  }, [editing]);

  // Multi mode: grow the textarea to fit every target (compact, capped), so the chips row is not needed.
  useEffect(() => {
    const el = textareaRef.current;
    if (!el || !isMulti) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(Math.max(el.scrollHeight, 44), 110)}px`;
  }, [inputValue, isMulti]);

  return (
    <section className={cn('card rv', isMulti ? 'multi' : 'single')} id="L">
      <div className="ch" style={{ justifyContent: 'space-between' }}>
        <div className="ttl">
          <span className="gi" aria-hidden="true">
            <svg className="ico" viewBox="0 0 24 24" width="18" height="18">
              <circle cx="12" cy="12" r="9" />
              <circle cx="12" cy="12" r="4" />
              <path d="M12 3v3M12 18v3M3 12h3M18 12h3" />
            </svg>
          </span>
          <div>
            <h2>Select targets</h2>
            <p>
              {isMulti
                ? 'Paste or import several targets, or pick from your inventory.'
                : 'Enter one target, or pick it from your inventory.'}
            </p>
          </div>
        </div>
        <div className="act">
          <div className="seg" id="tmode" role="group" aria-label="Target mode">
            <span
              className="pill"
              style={
                pillStyle.width > 0
                  ? { width: `${pillStyle.width}px`, transform: pillStyle.transform }
                  : undefined
              }
            />
            <button
              ref={singleBtnRef}
              data-tm="single"
              aria-pressed={!isMulti}
              onClick={() => handleModeClick('single')}
            >
              Single Target
            </button>
            <button
              ref={multiBtnRef}
              data-tm="multi"
              aria-pressed={isMulti}
              onClick={() => handleModeClick('multiple')}
            >
              Multiple Targets (Bulk)
            </button>
          </div>

          <button
            className="btn"
            id="imp"
            type="button"
            onClick={() => fileInputRef.current?.click()}
          >
            <svg className="ico up" viewBox="0 0 24 24">
              <path d="M12 16V4m0 0l-4 4m4-4l4 4M5 20h14" />
            </svg>
            Import TXT/CSV
          </button>
          <input
            ref={fileInputRef}
            type="file"
            id="file"
            accept=".txt,.csv"
            hidden
            onChange={handleFileChange}
          />
        </div>
      </div>

      <div className={cn('tbox', invalidCount > 0 && 'err')} id="tbox">
        <svg className="ico" viewBox="0 0 24 24">
          <circle cx="11" cy="11" r="7" />
          <path d="M21 21l-4.3-4.3" />
        </svg>
        {showInlineChips && (
          <div
            className="inline-chips"
            role="button"
            tabIndex={0}
            aria-label="Edit targets"
            onClick={() => setEditing(true)}
            onKeyDown={(e) => {
              if (e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) {
                e.preventDefault();
                setEditing(true);
              }
            }}
          >
            {items.slice(0, 60).map((it) => (
              <span key={it.k} className={cn('chip', !it.t && 'x')}>
                <span className="mono">{it.v}</span>
                <button
                  type="button"
                  aria-label={`Remove ${it.v}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    onRemoveTarget(it.k);
                  }}
                >
                  <svg className="ico" viewBox="0 0 24 24">
                    <path d="M6 6l12 12M18 6L6 18" />
                  </svg>
                </button>
              </span>
            ))}
            {items.length > 60 && (
              <span className="chip">
                <span className="mono">+{items.length - 60} more</span>
              </span>
            )}
          </div>
        )}
        <textarea
          style={showInlineChips ? { display: 'none' } : undefined}
          onFocus={() => setEditing(true)}
          onBlur={() => setEditing(false)}
          ref={textareaRef}
          id="ta"
          data-no-focus-outline
          className="outline-none"
          aria-label="Scan targets"
          spellCheck={false}
          autoComplete="off"
          rows={1}
          value={inputValue}
          onChange={(e) => onInputChange(e.target.value)}
          onPaste={handlePaste}
          onKeyDown={handleKeyDown}
          placeholder={
            isMulti
              ? 'Paste one target per line, or import a TXT/CSV file'
              : 'example.com, 192.168.1.1, 10.0.0.0/24 or https://app.example.com'
          }
        />
        <span className={cn('tag', !detectedTypeBadge && 'hide')} id="type">
          {detectedTypeBadge}
        </span>
      </div>

      <p className="hint">Supports domains, IP addresses, CIDR ranges and full web app URLs.</p>

      <div className="stats">
        <span className="v">
          <i />
          Valid <b id="cv" className="bump">{validCount}</b>
        </span>
        <span className="i">
          <i />
          Invalid <b id="ci" className="bump">{invalidCount}</b>
        </span>
        <span className="d">
          <i />
          Duplicates <b id="cd" className="bump">{duplicateCount}</b>
        </span>
        <span style={{ flex: 1 }} />
        <button
          className="lk"
          id="clr"
          type="button"
          disabled={!inputValue.trim()}
          onClick={onClearAll}
        >
          Clear all
        </button>
      </div>

      <div className={cn('cw', isMulti && items.length > 0 && 'on')} id="cw">
        <div>
          <div className="chips" id="chips">
            {items.slice(0, 60).map((it) => (
              <span
                key={it.k}
                className={cn('chip in', !it.t && 'x')}
                data-k={it.k}
              >
                <span className="mono">{it.v}</span>
                <em>{it.t || 'Invalid'}</em>
                <button
                  type="button"
                  aria-label={`Remove ${it.v}`}
                  onClick={() => onRemoveTarget(it.k)}
                >
                  <svg className="ico" viewBox="0 0 24 24">
                    <path d="M6 6l12 12M18 6L6 18" />
                  </svg>
                </button>
              </span>
            ))}
            {items.length > 60 && (
              <span className="chip in">
                <span className="mono">+{items.length - 60} more</span>
              </span>
            )}
          </div>
        </div>
      </div>

      <TargetInventory
        selectedHosts={selectedHosts}
        onToggleAsset={onToggleAsset}
        onToggleVisible={onToggleVisible}
        onClearSelection={onClearSelection}
        selectedCount={selectedHosts.size}
      />
    </section>
  );
}

export default TargetWorkspace;
