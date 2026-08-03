// Path: src/components/new-scan/components/BulkTargetsInput.tsx

import React, { useState, useRef, useCallback } from 'react';
import { MONO } from '../shared';

interface BulkTargetsInputProps {
  value:    string;
  onChange: (v: string) => void;
  error:    string | null;
  onClear:  () => void;
}

type Tab = 'paste' | 'upload';

export default function BulkTargetsInput({ value, onChange, error, onClear }: BulkTargetsInputProps) {
  const [tab,        setTab]        = useState<Tab>('paste');
  const [dragging,   setDragging]   = useState(false);
  const [uploadName, setUploadName] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const count = value.split('\n').filter(l => l.trim()).length;

  const processFile = useCallback((file: File) => {
    const reader = new FileReader();
    reader.onload = e => {
      const text = (e.target?.result as string) ?? '';
      onChange(text.trim());
      onClear();
      setUploadName(file.name);
      setTab('paste');
    };
    reader.readAsText(file);
  }, [onChange, onClear]);

  return (
    <div style={{ width: '100%' }}>
      {/* Tab row + count badge */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8, flexWrap: 'wrap', gap: 8 }}>
        <div style={{ display: 'flex' }}>
          {(['paste', 'upload'] as Tab[]).map(t => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              style={{
                ...MONO,
                fontSize:        9,
                fontWeight:      700,
                textTransform:   'uppercase',
                letterSpacing:   '0.12em',
                padding:         '5px 12px',
                cursor:          'pointer',
                border:          '1px solid var(--border-default)',
                borderRight:     t === 'paste' ? 'none' : undefined,
                borderRadius:    t === 'paste' ? '2px 0 0 2px' : '0 2px 2px 0',
                backgroundColor: tab === t ? 'var(--accent-dim)' : 'var(--bg-hover)',
                color:           tab === t ? 'var(--accent)'     : 'var(--text-ghost)',
              }}
            >
              {t === 'paste' ? '⌨ Paste' : '⬆ Upload .txt'}
            </button>
          ))}
        </div>

        {count > 0 && (
          <span style={{
            ...MONO,
            fontSize:        9,
            fontWeight:      700,
            padding:         '2px 8px',
            borderRadius:    2,
            border:          '1px solid var(--accent-border)',
            backgroundColor: 'var(--accent-dim)',
            color:           'var(--accent)',
          }}>
            {count} target{count !== 1 ? 's' : ''}
          </span>
        )}
      </div>

      {/* Paste tab */}
      {tab === 'paste' && (
        <textarea
          aria-label="Bulk targets — one per line"
          value={value}
          onChange={e => { onChange(e.target.value); onClear(); setUploadName(null); }}
          placeholder={'example.com\nOther Domain or \n subdomains'}
          rows={9}
          style={{
            width:           '100%',
            padding:         '14px 16px',
            ...MONO,
            fontSize:        13,
            lineHeight:      1.9,
            color:           'var(--text-primary)',
            backgroundColor: 'var(--bg-card)',
            border:          `1.5px solid ${error ? 'var(--danger-border)' : 'var(--border-strong)'}`,
            borderRadius:    2,
            outline:         'none',
            resize:          'vertical',
            boxSizing:       'border-box',
          }}
          onFocus={e => { if (!error) e.currentTarget.style.borderColor = 'var(--accent-border)'; }}
          onBlur={e  => { if (!error) e.currentTarget.style.borderColor = 'var(--border-strong)'; }}
        />
      )}

      {/* Upload tab */}
      {tab === 'upload' && (
        <div
          onDragOver={e  => { e.preventDefault(); setDragging(true); }}
          onDragLeave={() => setDragging(false)}
          onDrop={e => {
            e.preventDefault();
            setDragging(false);
            const f = e.dataTransfer.files[0];
            if (f) processFile(f);
          }}
          onClick={() => fileRef.current?.click()}
          style={{
            width:           '100%',
            height:          200,
            display:         'flex',
            flexDirection:   'column',
            alignItems:      'center',
            justifyContent:  'center',
            gap:             12,
            border:          `1.5px dashed ${dragging ? 'var(--accent)' : 'var(--border-strong)'}`,
            borderRadius:    2,
            cursor:          'pointer',
            backgroundColor: dragging ? 'var(--accent-dim)' : 'var(--bg-card)',
            transition:      'border-color .15s, background-color .15s',
          }}
        >
          <p style={{ ...MONO, fontSize: 12, fontWeight: 700, color: dragging ? 'var(--accent)' : 'var(--text-muted)', margin: 0 }}>
            {dragging ? 'Drop to load' : 'Drop a .txt file here'}
          </p>
          <p style={{ ...MONO, fontSize: 10, color: 'var(--text-ghost)', margin: 0 }}>
            or click to browse — one target per line
          </p>
          {uploadName && (
            <p style={{ ...MONO, fontSize: 9, color: 'var(--accent)', margin: 0 }}>
              ✓ {uploadName}
            </p>
          )}
          <input
            ref={fileRef}
            type="file"
            accept=".txt,text/plain"
            style={{ display: 'none' }}
            onChange={e => {
              const f = e.target.files?.[0];
              if (f) processFile(f);
              e.target.value = '';
            }}
          />
        </div>
      )}

      {error && (
        <p style={{ ...MONO, fontSize: 10, color: 'var(--danger)', marginTop: 6 }}>{error}</p>
      )}
    </div>
  );
}