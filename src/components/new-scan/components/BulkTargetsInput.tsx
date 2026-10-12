// Path: src/components/new-scan/components/BulkTargetsInput.tsx
'use client';

import React, { useState, useRef, useCallback, useMemo } from 'react';
import {
  UploadSimple,
  TextT,
  Sparkle,
  CheckCircle,
  WarningCircle,
  Trash,
} from '@phosphor-icons/react';
import { cn } from '@/lib/cn';

interface BulkTargetsInputProps {
  value: string;
  onChange: (v: string) => void;
  error: string | null;
  onClear: () => void;
}

type Tab = 'paste' | 'upload';

function normalizeLine(line: string): string {
  let cleaned = line.trim();
  if (cleaned.startsWith('https://')) cleaned = cleaned.replace('https://', '');
  else if (cleaned.startsWith('http://')) cleaned = cleaned.replace('http://', '');
  if (cleaned.includes('/') && !/^\d{1,3}(\.\d{1,3}){3}\/\d{1,2}$/.test(cleaned)) {
    cleaned = cleaned.split('/')[0];
  }
  return cleaned;
}

export default function BulkTargetsInput({
  value,
  onChange,
  error,
  onClear,
}: BulkTargetsInputProps) {
  const [tab, setTab] = useState<Tab>('paste');
  const [dragging, setDragging] = useState(false);
  const [uploadName, setUploadName] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const rawLines = useMemo(
    () => value.split('\n').map((l) => l.trim()).filter(Boolean),
    [value]
  );

  const stats = useMemo(() => {
    const unique = new Set(rawLines.map(normalizeLine));
    const ipCount = Array.from(unique).filter((h) =>
      /^\d{1,3}(\.\d{1,3}){3}$/.test(h) || h.includes('/')
    ).length;
    const domainCount = unique.size - ipCount;
    const duplicates = rawLines.length - unique.size;

    return {
      total: rawLines.length,
      unique: unique.size,
      duplicates,
      ipCount,
      domainCount,
    };
  }, [rawLines]);

  const handleDeduplicate = () => {
    const unique = Array.from(
      new Set(rawLines.map(normalizeLine).filter(Boolean))
    );
    onChange(unique.join('\n'));
    onClear();
  };

  const handleClear = () => {
    onChange('');
    onClear();
    setUploadName(null);
  };

  const processFile = useCallback(
    (file: File) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const text = (e.target?.result as string) ?? '';
        const lines = text
          .split('\n')
          .map(normalizeLine)
          .filter(Boolean);
        const unique = Array.from(new Set(lines));
        onChange(unique.join('\n'));
        onClear();
        setUploadName(file.name);
        setTab('paste');
      };
      reader.readAsText(file);
    },
    [onChange, onClear]
  );

  return (
    <div className="w-full space-y-3">
      {/* Tab bar + telemetry strip */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 rounded-lg border border-border bg-surface-1 p-1">
          <button
            type="button"
            onClick={() => setTab('paste')}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-all',
              tab === 'paste'
                ? 'bg-card text-text-primary shadow-sm border border-border'
                : 'text-text-muted hover:text-text-primary'
            )}
          >
            <TextT size={14} weight="bold" />
            Direct Paste
          </button>
          <button
            type="button"
            onClick={() => setTab('upload')}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-all',
              tab === 'upload'
                ? 'bg-card text-text-primary shadow-sm border border-border'
                : 'text-text-muted hover:text-text-primary'
            )}
          >
            <UploadSimple size={14} weight="bold" />
            Upload File
          </button>
        </div>

        {/* Telemetry Actions */}
        <div className="flex items-center gap-2">
          {stats.total > 0 && (
            <div className="flex items-center gap-2 rounded-lg border border-border bg-surface-1 px-3 py-1 text-xs font-mono text-text-secondary">
              <span className="font-semibold text-text-primary">{stats.unique} unique</span>
              <span>·</span>
              <span>{stats.domainCount} hosts</span>
              <span>·</span>
              <span>{stats.ipCount} IPs</span>
            </div>
          )}

          {stats.duplicates > 0 && (
            <button
              type="button"
              onClick={handleDeduplicate}
              title="Remove duplicate and format target lines"
              className="inline-flex items-center gap-1.5 rounded-lg border border-primary/30 bg-primary/10 px-3 py-1 text-xs font-semibold text-primary hover:bg-primary/20 transition-colors"
            >
              <Sparkle size={13} weight="fill" />
              Deduplicate ({stats.duplicates})
            </button>
          )}

          {stats.total > 0 && (
            <button
              type="button"
              onClick={handleClear}
              title="Clear all targets"
              className="rounded-lg p-1.5 text-text-muted hover:bg-surface-2 hover:text-red-400 transition-colors"
            >
              <Trash size={15} />
            </button>
          )}
        </div>
      </div>

      {/* Paste tab */}
      {tab === 'paste' && (
        <textarea
          aria-label="Bulk targets — one per line"
          value={value}
          onChange={(e) => {
            onChange(e.target.value);
            onClear();
            setUploadName(null);
          }}
          placeholder={'api.example.com\nPublic IP address\n45.126.253.45/24\nauth.service.internal'}
          rows={9}
          className={cn(
            'w-full rounded-xl border bg-card p-4 font-mono text-sm leading-relaxed text-text-primary outline-none shadow-sm transition-all duration-150 placeholder:text-text-muted',
            error
              ? 'border-red-500/50 ring-2 ring-red-500/20'
              : 'border-border hover:border-border-strong focus:border-primary focus:ring-2 focus:ring-primary/20'
          )}
        />
      )}

      {/* Upload tab */}
      {tab === 'upload' && (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            const f = e.dataTransfer.files[0];
            if (f) processFile(f);
          }}
          onClick={() => fileRef.current?.click()}
          className={cn(
            'flex h-56 w-full cursor-pointer flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed transition-all duration-150',
            dragging
              ? 'border-primary bg-primary/5'
              : 'border-border bg-card hover:border-primary/50 hover:bg-surface-1'
          )}
        >
          <div className="flex size-11 items-center justify-center rounded-xl border border-border bg-surface-2 text-primary shadow-sm">
            <UploadSimple size={22} weight="bold" />
          </div>
          <div className="text-center">
            <p className="text-sm font-semibold text-text-primary">
              {dragging ? 'Drop manifest file here' : 'Drop target manifest (.txt) here'}
            </p>
            <p className="mt-0.5 text-xs text-text-muted">
              or click to browse from local filesystem (plain text, one target per line)
            </p>
          </div>
          {uploadName && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-400">
              <CheckCircle size={13} weight="fill" /> {uploadName} loaded
            </span>
          )}
          <input
            ref={fileRef}
            type="file"
            accept=".txt,text/plain"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) processFile(f);
              e.target.value = '';
            }}
          />
        </div>
      )}

      {error && (
        <div className="flex items-center gap-2 text-xs font-medium text-red-400">
          <WarningCircle size={15} weight="fill" className="shrink-0" />
          <span>{error}</span>
        </div>
      )}
    </div>
  );
}