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
import { MONO } from '../shared';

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
  if (cleaned.includes('/') && !cleaned.includes('/') && !/^\d{1,3}(\.\d{1,3}){3}\/\d{1,2}$/.test(cleaned)) {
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
    <div style={{ width: '100%' }}>
      {/* Tab bar + telemetry strip */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: 10,
          flexWrap: 'wrap',
          gap: 10,
        }}
      >
        <div
          style={{
            display: 'flex',
            background: 'var(--bg-elevated)',
            padding: 2,
            borderRadius: 'var(--radius-sm)',
            border: '1px solid var(--border-default)',
          }}
        >
          <button
            type="button"
            onClick={() => setTab('paste')}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 5,
              padding: '5px 12px',
              fontSize: 12,
              fontWeight: tab === 'paste' ? 600 : 500,
              background: tab === 'paste' ? 'var(--bg-card)' : 'transparent',
              color: tab === 'paste' ? 'var(--text-primary)' : 'var(--text-muted)',
              border: 'none',
              borderRadius: 'var(--radius-xs, 4px)',
              cursor: 'pointer',
              boxShadow: tab === 'paste' ? 'var(--shadow-sm)' : 'none',
            }}
          >
            <TextT size={13} />
            Direct Paste
          </button>
          <button
            type="button"
            onClick={() => setTab('upload')}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 5,
              padding: '5px 12px',
              fontSize: 12,
              fontWeight: tab === 'upload' ? 600 : 500,
              background: tab === 'upload' ? 'var(--bg-card)' : 'transparent',
              color: tab === 'upload' ? 'var(--text-primary)' : 'var(--text-muted)',
              border: 'none',
              borderRadius: 'var(--radius-xs, 4px)',
              cursor: 'pointer',
              boxShadow: tab === 'upload' ? 'var(--shadow-sm)' : 'none',
            }}
          >
            <UploadSimple size={13} />
            Upload File
          </button>
        </div>

        {/* Telemetry Actions */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {stats.total > 0 && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                fontSize: 11,
                fontFamily: 'var(--font-mono)',
                color: 'var(--text-secondary)',
                background: 'var(--bg-elevated)',
                padding: '3px 8px',
                borderRadius: 'var(--radius-sm)',
                border: '1px solid var(--border-default)',
              }}
            >
              <span>{stats.unique} unique</span>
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
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
                padding: '4px 10px',
                borderRadius: 'var(--radius-sm)',
                background: 'var(--accent-subtle)',
                border: '1px solid var(--accent-border)',
                color: 'var(--accent-primary)',
                fontSize: 11,
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              <Sparkle size={12} weight="fill" />
              Deduplicate ({stats.duplicates})
            </button>
          )}

          {stats.total > 0 && (
            <button
              type="button"
              onClick={handleClear}
              title="Clear all targets"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                background: 'none',
                border: 'none',
                color: 'var(--text-muted)',
                cursor: 'pointer',
                padding: 4,
              }}
            >
              <Trash size={13} />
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
          placeholder={'api.example.com\n192.168.1.1\n10.0.0.0/24\nauth.service.internal'}
          rows={10}
          style={{
            width: '100%',
            padding: '14px 16px',
            fontFamily: 'var(--font-mono)',
            fontSize: 13,
            lineHeight: 1.8,
            color: 'var(--text-primary)',
            backgroundColor: 'var(--bg-card)',
            border: `1px solid ${error ? 'var(--sev-high-border)' : 'var(--border-default)'}`,
            borderRadius: 'var(--radius-md)',
            outline: 'none',
            resize: 'vertical',
            boxSizing: 'border-box',
            boxShadow: error ? '0 0 0 3px var(--sev-high-bg)' : 'none',
            transition: 'border-color var(--transition-fast)',
          }}
          onFocus={(e) => {
            if (!error) e.currentTarget.style.borderColor = 'var(--accent-primary)';
          }}
          onBlur={(e) => {
            if (!error) e.currentTarget.style.borderColor = 'var(--border-default)';
          }}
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
          style={{
            width: '100%',
            height: 220,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 12,
            border: `1.5px dashed ${dragging ? 'var(--accent-primary)' : 'var(--border-strong)'}`,
            borderRadius: 'var(--radius-md)',
            cursor: 'pointer',
            backgroundColor: dragging ? 'var(--accent-subtle)' : 'var(--bg-card)',
            transition: 'all var(--transition-fast)',
          }}
        >
          <div
            style={{
              width: 42,
              height: 42,
              borderRadius: 'var(--radius-md)',
              background: 'var(--bg-elevated)',
              border: '1px solid var(--border-default)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'var(--accent-primary)',
            }}
          >
            <UploadSimple size={20} weight="bold" />
          </div>
          <div style={{ textAlign: 'center' }}>
            <p
              style={{
                fontSize: 13,
                fontWeight: 600,
                color: 'var(--text-primary)',
                margin: '0 0 4px',
              }}
            >
              {dragging ? 'Release to upload target manifest' : 'Drop target manifest (.txt) here'}
            </p>
            <p style={{ fontSize: 12, color: 'var(--text-muted)', margin: 0 }}>
              or click to browse from filesystem (plain text, one target per line)
            </p>
          </div>
          {uploadName && (
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
                fontSize: 11,
                fontWeight: 600,
                color: 'var(--status-success)',
                background: 'var(--status-success-bg)',
                padding: '3px 10px',
                borderRadius: 'var(--radius-sm)',
                border: '1px solid var(--status-success-border)',
              }}
            >
              <CheckCircle size={12} weight="fill" /> {uploadName} loaded
            </span>
          )}
          <input
            ref={fileRef}
            type="file"
            accept=".txt,text/plain"
            style={{ display: 'none' }}
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) processFile(f);
              e.target.value = '';
            }}
          />
        </div>
      )}

      {error && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            color: 'var(--sev-high-text)',
            fontSize: 12,
            marginTop: 8,
          }}
        >
          <WarningCircle size={14} weight="fill" />
          <span>{error}</span>
        </div>
      )}
    </div>
  );
}