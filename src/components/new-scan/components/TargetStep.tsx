// Path: src/components/new-scan/components/TargetStep.tsx
// Exact Target Scope step implementation matching pentoolkit-target-scope.html

'use client';

import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { Info } from 'lucide-react';
import { type ScanMode } from './ModeSwitcher';
import { TargetWorkspace, type TargetItem } from './TargetWorkspace';
import { ScopeIntelligence } from './ScopeIntelligence';
import { type ApiTarget } from '@/features/targets/services/targets.service';
import { useToast } from '@/contexts/toast-context';
import '../target-scope.css';

export type TargetType = 'domain' | 'ip' | 'cidr' | 'url' | 'unknown';

export interface TargetStepProps {
  mode: ScanMode;
  target: string;
  setTarget: (v: string) => void;
  targets: string;
  setTargets: (v: string) => void;
  error: string | null;
  clearError: () => void;
  onTargetSelect?: (host: string, id: string) => void;
  onSubmit?: (overrideTarget?: string) => void;
  onScopeModeChange?: (scopeMode: 'single' | 'multiple') => void;
}

export function classifyTarget(raw: string): { type: TargetType; label: string; isValid: boolean } | null {
  const v = raw.trim();
  if (!v) return null;

  if (v.startsWith('http://') || v.startsWith('https://')) {
    return { type: 'url', label: 'Web URL', isValid: true };
  }

  const ipv4CidrRegex =
    /^(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(?:\.(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}\/(?:[0-9]|[1-2][0-9]|3[0-2])$/;
  if (ipv4CidrRegex.test(v)) {
    return { type: 'cidr', label: 'CIDR Subnet', isValid: true };
  }

  const ipv4Regex =
    /^(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(?:\.(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}$/;
  if (ipv4Regex.test(v)) {
    return { type: 'ip', label: 'IP Address', isValid: true };
  }

  const domainRegex =
    /^(localhost|(?:[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?\.)+[a-zA-Z]{2,})$/;
  if (domainRegex.test(v)) {
    return { type: 'domain', label: 'Domain', isValid: true };
  }

  return { type: 'unknown', label: 'Custom Target', isValid: false };
}

export default function TargetStep({
  mode,
  target,
  setTarget,
  targets,
  setTargets,
  error,
  clearError,
  onTargetSelect,
  onSubmit,
  onScopeModeChange,
}: TargetStepProps) {
  const initialIsMulti =
    mode === 'bulk' ||
    Boolean(targets && (targets.includes('\n') || targets.includes(',')));

  const [scopeMode, setScopeMode] = useState<'single' | 'multiple'>(
    initialIsMulti ? 'multiple' : 'single'
  );
  const [autoSwitched, setAutoSwitched] = useState(false);
  const [isValidating, setIsValidating] = useState(false);
  const validatingTimerRef = useRef<NodeJS.Timeout | null>(null);

  const { info: toastInfo, warning: toastWarn, error: toastErr } = useToast();

  const showNotice = useCallback(
    (message: string, type: 'info' | 'warn' | 'err' = 'info', _ms?: number) => {
      if (type === 'err') {
        toastErr(message);
      } else if (type === 'warn') {
        toastWarn(message);
      } else {
        toastInfo(message);
      }
    },
    [toastInfo, toastWarn, toastErr]
  );

  // Shown inline, not as a toast: toasts sit bottom-right, on top of the wizard's primary button.
  const [switchNotice, setSwitchNotice] = useState(false);
  const switchTimerRef = useRef<NodeJS.Timeout | null>(null);
  const announceSwitch = useCallback(() => {
    setSwitchNotice(true);
    if (switchTimerRef.current) clearTimeout(switchTimerRef.current);
    switchTimerRef.current = setTimeout(() => setSwitchNotice(false), 5000);
  }, []);

  useEffect(() => {
    if (error) {
      showNotice(error, 'err', 5000);
    }
  }, [error, showNotice]);

  const rawText = scopeMode === 'multiple' ? targets || target : target || targets;

  const { items, duplicateCount, validCount, invalidCount, typeCounts, detectedTypeBadge } = useMemo(() => {
    const lines = rawText
      .split(/[\r\n,;]+/)
      .map((l) => l.trim())
      .filter(Boolean);

    const seen = new Set<string>();
    const itemList: TargetItem[] = [];
    let dups = 0;
    const counts = { Domain: 0, IP: 0, CIDR: 0, URL: 0 };
    const detectedTypesSet = new Set<string>();

    lines.forEach((line) => {
      const key = line.toLowerCase();
      if (seen.has(key)) {
        dups++;
        return;
      }
      seen.add(key);

      const classified = classifyTarget(line);
      let mappedType: 'Domain' | 'IP' | 'CIDR' | 'URL' | null = null;
      if (classified && classified.isValid) {
        if (classified.type === 'domain') mappedType = 'Domain';
        else if (classified.type === 'ip') mappedType = 'IP';
        else if (classified.type === 'cidr') mappedType = 'CIDR';
        else if (classified.type === 'url') mappedType = 'URL';
      }

      if (mappedType) {
        counts[mappedType]++;
        detectedTypesSet.add(mappedType);
      }

      itemList.push({
        k: key,
        v: line,
        t: mappedType,
      });
    });

    const valids = itemList.filter((i) => Boolean(i.t)).length;
    const invalids = itemList.length - valids;

    let badge: string | null = null;
    if (detectedTypesSet.size > 1) {
      badge = 'Mixed';
    } else if (detectedTypesSet.size === 1) {
      badge = Array.from(detectedTypesSet)[0];
    }

    return {
      items: itemList,
      duplicateCount: dups,
      validCount: valids,
      invalidCount: invalids,
      typeCounts: counts,
      detectedTypeBadge: badge,
    };
  }, [rawText]);

  const triggerValidationDelay = useCallback(() => {
    if (validatingTimerRef.current) clearTimeout(validatingTimerRef.current);
    setIsValidating(true);
    validatingTimerRef.current = setTimeout(() => {
      setIsValidating(false);
    }, 350);
  }, []);

  const handleInputChange = useCallback(
    (newVal: string) => {
      clearError();
      triggerValidationDelay();

      const lines = newVal
        .split(/[\r\n,;]+/)
        .map((l) => l.trim())
        .filter(Boolean);

      const isSwitchingToMulti = scopeMode === 'single' && lines.length > 1;
      const isSwitchingToSingle = scopeMode === 'multiple' && autoSwitched && lines.length <= 1;

      if (isSwitchingToMulti) {
        setScopeMode('multiple');
        setAutoSwitched(true);
        if (mode !== 'schedule') {
          onScopeModeChange?.('multiple');
        }
        announceSwitch();
      } else if (isSwitchingToSingle) {
        setScopeMode('single');
        setAutoSwitched(false);
        if (mode !== 'schedule') {
          onScopeModeChange?.('single');
        }
      }

      if (scopeMode === 'single' && !isSwitchingToMulti) {
        setTarget(newVal);
        setTargets(newVal);
      } else {
        setTargets(newVal);
        const first = lines[0] || '';
        setTarget(first);
      }
    },
    [scopeMode, autoSwitched, mode, onScopeModeChange, setTarget, setTargets, clearError, triggerValidationDelay, showNotice, announceSwitch]
  );

  const handleScopeModeChange = useCallback(
    (newMode: 'single' | 'multiple', isAuto = false) => {
      if (newMode === scopeMode) return;

      if (newMode === 'single' && items.length > 1) {
        showNotice('Single Target allows one target. Remove the extra targets first.', 'warn');
        return;
      }

      setScopeMode(newMode);
      setAutoSwitched(isAuto);
      if (mode !== 'schedule') {
        onScopeModeChange?.(newMode);
      }

      if (isAuto) {
        announceSwitch();
      }
    },
    [scopeMode, items.length, mode, onScopeModeChange, showNotice, announceSwitch]
  );

  const handleRemoveTarget = useCallback(
    (keyToRemove: string) => {
      triggerValidationDelay();
      const currentLines = rawText.split(/[\r\n,;]+/).map((l) => l.trim()).filter(Boolean);
      const remaining = currentLines.filter((l) => l.toLowerCase() !== keyToRemove);
      const nextText = remaining.join('\n');

      setTargets(nextText);
      setTarget(remaining[0] || '');

      if (remaining.length <= 1 && autoSwitched) {
        setScopeMode('single');
        setAutoSwitched(false);
        if (mode !== 'schedule') onScopeModeChange?.('single');
      }
    },
    [rawText, autoSwitched, mode, onScopeModeChange, setTargets, setTarget, triggerValidationDelay]
  );

  const handleClearAll = useCallback(() => {
    setTarget('');
    setTargets('');
    clearError();
    triggerValidationDelay();
    if (autoSwitched && scopeMode === 'multiple') {
      setScopeMode('single');
      setAutoSwitched(false);
      if (mode !== 'schedule') onScopeModeChange?.('single');
    }
    showNotice('All targets cleared.', 'info');
  }, [setTarget, setTargets, clearError, triggerValidationDelay, showNotice, autoSwitched, scopeMode, mode, onScopeModeChange]);

  const handleImportLines = useCallback(
    (importedLines: string[], fileName: string) => {
      if (importedLines.length === 0) {
        if (fileName) {
          showNotice('File is too large (max 1 MB) or contains no targets.', 'err');
        }
        return;
      }

      triggerValidationDelay();
      const currentLines = rawText.split(/[\r\n,;]+/).map((l) => l.trim()).filter(Boolean);
      const combined = [...currentLines, ...importedLines];
      const nextText = combined.join('\n');

      if (combined.length >= 2 && scopeMode === 'single') {
        setScopeMode('multiple');
        setAutoSwitched(true);
        if (mode !== 'schedule') onScopeModeChange?.('multiple');
        announceSwitch();
      }

      setTargets(nextText);
      setTarget(combined[0] || '');

      showNotice(`Imported ${importedLines.length} line${importedLines.length > 1 ? 's' : ''} from ${fileName}.`, 'info');
    },
    [rawText, scopeMode, mode, onScopeModeChange, setTargets, setTarget, triggerValidationDelay, showNotice, announceSwitch]
  );

  const selectedHosts = useMemo(() => {
    const set = new Set<string>();
    items.forEach((it) => set.add(it.k));
    return set;
  }, [items]);

  const handleToggleAsset = useCallback(
    (asset: ApiTarget) => {
      triggerValidationDelay();
      const hostKey = asset.host.trim().toLowerCase();
      const currentLines = rawText.split(/[\r\n,;]+/).map((l) => l.trim()).filter(Boolean);
      const isAlreadySelected = currentLines.some((l) => l.toLowerCase() === hostKey);

      let nextLines: string[];
      if (isAlreadySelected) {
        nextLines = currentLines.filter((l) => l.toLowerCase() !== hostKey);
      } else {
        nextLines = [...currentLines, asset.host];
        if (currentLines.length === 0) {
          onTargetSelect?.(asset.host, asset.id);
        }
      }

      const nextText = nextLines.join('\n');
      setTargets(nextText);
      setTarget(nextLines[0] || '');

      if (nextLines.length >= 2 && scopeMode === 'single') {
        setScopeMode('multiple');
        setAutoSwitched(true);
        if (mode !== 'schedule') {
          onScopeModeChange?.('multiple');
        }
        announceSwitch();
      } else if (nextLines.length <= 1 && scopeMode === 'multiple' && autoSwitched) {
        setScopeMode('single');
        setAutoSwitched(false);
        if (mode !== 'schedule') {
          onScopeModeChange?.('single');
        }
      }
    },
    [
      rawText,
      scopeMode,
      autoSwitched,
      mode,
      onScopeModeChange,
      onTargetSelect,
      setTarget,
      setTargets,
      triggerValidationDelay,
      showNotice,
      announceSwitch,
    ]
  );

  const handleToggleVisible = useCallback(
    (visibleAssets: ApiTarget[], selectAll: boolean) => {
      triggerValidationDelay();
      const currentLines = rawText.split(/[\r\n,;]+/).map((l) => l.trim()).filter(Boolean);
      const visibleHostKeys = new Set(visibleAssets.map((a) => a.host.trim().toLowerCase()));

      if (!selectAll) {
        const nextLines = currentLines.filter((l) => !visibleHostKeys.has(l.toLowerCase()));
        setTargets(nextLines.join('\n'));
        setTarget(nextLines[0] || '');

        if (nextLines.length <= 1 && scopeMode === 'multiple' && autoSwitched) {
          setScopeMode('single');
          setAutoSwitched(false);
          if (mode !== 'schedule') onScopeModeChange?.('single');
        }
      } else {
        const missing = visibleAssets.filter(
          (a) => !currentLines.some((l) => l.toLowerCase() === a.host.trim().toLowerCase())
        );
        const nextLines = [...currentLines, ...missing.map((a) => a.host)];

        if (nextLines.length >= 2 && scopeMode === 'single') {
          setScopeMode('multiple');
          setAutoSwitched(true);
          if (mode !== 'schedule') onScopeModeChange?.('multiple');
          announceSwitch();
        }

        setTargets(nextLines.join('\n'));
        setTarget(nextLines[0] || '');
      }
    },
    [rawText, scopeMode, autoSwitched, mode, onScopeModeChange, setTargets, setTarget, triggerValidationDelay, showNotice, announceSwitch]
  );

  const handleClearSelection = useCallback(() => {
    triggerValidationDelay();
    setTarget('');
    setTargets('');
    if (autoSwitched && scopeMode === 'multiple') {
      setScopeMode('single');
      setAutoSwitched(false);
      if (mode !== 'schedule') onScopeModeChange?.('single');
    }
    showNotice('Workspace target selection cleared.', 'info');
  }, [setTarget, setTargets, triggerValidationDelay, showNotice, autoSwitched, scopeMode, mode, onScopeModeChange]);

  const totalCount = items.length;
  const status: 'empty' | 'validating' | 'ready' | 'error' | 'need2' = useMemo(() => {
    if (totalCount === 0) return 'empty';
    if (isValidating) return 'validating';
    if (invalidCount > 0 || totalCount > 500) return 'error';
    if (scopeMode === 'multiple' && totalCount < 2) return 'need2';
    return 'ready';
  }, [totalCount, isValidating, invalidCount, scopeMode]);

  useEffect(() => {
    return () => {
      if (validatingTimerRef.current) clearTimeout(validatingTimerRef.current);
      if (switchTimerRef.current) clearTimeout(switchTimerRef.current);
    };
  }, []);

  return (
    <div className="ptk-target-scope">
      {switchNotice && (
        <div
          role="status"
          className="mb-3 flex items-center gap-2 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--accent-subtle)] px-3 py-2 text-[13px] font-medium text-[var(--text-primary)]"
        >
          <Info size={14} className="shrink-0 text-[var(--accent-primary)]" aria-hidden />
          Multiple targets detected. Switched to Multiple Targets.
        </div>
      )}
      <div className="cols-host">
      <div className="cols">
        <TargetWorkspace
          scopeMode={scopeMode}
          onScopeModeChange={handleScopeModeChange}
          inputValue={rawText}
          onInputChange={handleInputChange}
          onImportLines={handleImportLines}
          items={items}
          validCount={validCount}
          invalidCount={invalidCount}
          duplicateCount={duplicateCount}
          detectedTypeBadge={detectedTypeBadge}
          onRemoveTarget={handleRemoveTarget}
          onClearAll={handleClearAll}
          selectedHosts={selectedHosts}
          onToggleAsset={handleToggleAsset}
          onToggleVisible={handleToggleVisible}
          onClearSelection={handleClearSelection}
          onSubmit={onSubmit}
        />

        <ScopeIntelligence
          status={status}
          items={items}
          totalCount={totalCount}
          validCount={validCount}
          invalidCount={invalidCount}
          isValidating={isValidating}
          isScheduled={mode === 'schedule'}
          typeCounts={typeCounts}
        />
      </div>
      </div>
    </div>
  );
}
