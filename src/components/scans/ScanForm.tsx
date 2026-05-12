// // src/components/scans/ScanForm.tsx
// src/components/scans/ScanForm.tsx
'use client';

import React, { useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import apiClient from '@/lib/api/client';
import {
  TOOLS,
  getTool,
  getToolDefaults,
  ToolDefinition,
  ToolOptionField,
  SelectField,
  ToggleField,
  NumberField,
} from '@/lib/config/tools';

// ─── Types ────────────────────────────────────────────────────────────────────
type SelectField_ = SelectField;
type ToggleField_ = ToggleField;
type NumberField_ = NumberField;

// ─── Shared style tokens (match the rest of the app exactly) ─────────────────
const mono: React.CSSProperties = {
  fontFamily: "'JetBrains Mono', 'Fira Code', monospace",
};

function extractErrorMessage(err: unknown): string {
  if (!err) return 'An unknown error occurred';
  const e = err as any;
  if (e?.response?.data) {
    const d = e.response.data;
    if (Array.isArray(d?.detail))
      return d.detail
        .map((x: any) => {
          const f = Array.isArray(x.loc) ? x.loc.join(' → ') : '';
          return f ? `${f}: ${x.msg}` : x.msg;
        })
        .join('\n');
    if (typeof d?.detail  === 'string') return d.detail;
    if (typeof d?.message === 'string') return d.message;
    if (typeof d          === 'string') return d;
  }
  if (err instanceof Error) return err.message;
  return 'Failed to create scan';
}

// ─── Field renderers ─────────────────────────────────────────────────────────

function SelectFieldView({
  field,
  value,
  onChange,
}: {
  field: SelectField_;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div>
      <p className="text-xs uppercase tracking-wider mb-3" style={{ color: 'var(--text-faint)', ...mono }}>
        {field.label}
      </p>
      <div className="flex flex-col gap-2">
        {field.choices.map((choice) => {
          const on = value === choice.value;
          return (
            <div
              key={choice.value}
              onClick={() => onChange(choice.value)}
              className="flex items-start gap-3 p-3 rounded-sm cursor-pointer transition-all"
              style={{
                border: `1px solid ${on ? 'var(--accent-border)' : 'var(--border-default)'}`,
                backgroundColor: on ? 'var(--accent-dim)' : 'var(--bg-hover)',
              }}
              onMouseEnter={(e) => {
                if (!on) (e.currentTarget as HTMLElement).style.borderColor = 'var(--border-strong)';
              }}
              onMouseLeave={(e) => {
                if (!on) (e.currentTarget as HTMLElement).style.borderColor = 'var(--border-default)';
              }}
            >
              {/* Radio dot */}
              <div
                className="flex-shrink-0 mt-0.5"
                style={{
                  width: 13,
                  height: 13,
                  borderRadius: '50%',
                  border: `1.5px solid ${on ? 'var(--accent)' : 'var(--border-strong)'}`,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  transition: 'border-color .12s',
                }}
              >
                {on && (
                  <div
                    style={{
                      width: 5,
                      height: 5,
                      borderRadius: '50%',
                      backgroundColor: 'var(--accent)',
                    }}
                  />
                )}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span
                    className="text-xs font-semibold"
                    style={{ color: on ? 'var(--accent)' : 'var(--text-secondary)', ...mono }}
                  >
                    {choice.label}
                  </span>
                  {choice.requiresNote && (
                    <span
                      className="text-xs px-1.5 py-0.5 rounded-sm"
                      style={{
                        color: 'var(--warn)',
                        backgroundColor: 'var(--warn-dim)',
                        border: '1px solid rgba(255,170,0,.15)',
                        ...mono,
                        fontSize: 9,
                      }}
                    >
                      {choice.requiresNote}
                    </span>
                  )}
                  <span
                    className="ml-auto text-xs px-1.5 py-0.5 rounded-sm flex-shrink-0"
                    style={{
                      color: 'var(--text-faint)',
                      backgroundColor: 'var(--bg-base)',
                      border: '1px solid var(--border-default)',
                      ...mono,
                      fontSize: 9,
                    }}
                  >
                    {choice.time}
                  </span>
                </div>
                <p className="text-xs mt-1" style={{ color: 'var(--text-faint)', ...mono, lineHeight: 1.6 }}>
                  {choice.desc}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function ToggleFieldView({
  field,
  value,
  onChange,
}: {
  field: ToggleField_;
  value: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <div
      className="flex items-center justify-between gap-6 p-3 rounded-sm"
      style={{
        border: '1px solid var(--border-default)',
        backgroundColor: 'var(--bg-hover)',
      }}
    >
      <div>
        <p className="text-xs font-semibold mb-1" style={{ color: 'var(--text-secondary)', ...mono }}>
          {field.label}
        </p>
        <p className="text-xs" style={{ color: 'var(--text-faint)', ...mono, lineHeight: 1.6 }}>
          {field.desc}
        </p>
      </div>
      <button
        type="button"
        onClick={() => onChange(!value)}
        className="flex-shrink-0"
        style={{
          position: 'relative',
          width: 38,
          height: 20,
          borderRadius: 10,
          background: value ? 'var(--accent-dim)' : 'var(--bg-base)',
          border: `1px solid ${value ? 'var(--accent-border)' : 'var(--border-strong)'}`,
          cursor: 'pointer',
          transition: 'all .2s',
        }}
      >
        <span
          style={{
            position: 'absolute',
            top: 2,
            left: value ? 'calc(100% - 17px)' : 2,
            width: 14,
            height: 14,
            borderRadius: '50%',
            background: value ? 'var(--accent)' : 'var(--border-strong)',
            transition: 'all .2s',
          }}
        />
      </button>
    </div>
  );
}

function NumberFieldView({
  field,
  value,
  onChange,
}: {
  field: NumberField_;
  value: number;
  onChange: (v: number) => void;
}) {
  return (
    <div
      className="p-3 rounded-sm"
      style={{ border: '1px solid var(--border-default)', backgroundColor: 'var(--bg-hover)' }}
    >
      <div className="flex items-baseline justify-between mb-1">
        <p className="text-xs font-semibold" style={{ color: 'var(--text-secondary)', ...mono }}>
          {field.label}
        </p>
        <span
          className="text-base font-bold"
          style={{ color: 'var(--accent)', letterSpacing: '-0.02em', ...mono }}
        >
          {value}
        </span>
      </div>
      <p className="text-xs mb-3" style={{ color: 'var(--text-faint)', ...mono, lineHeight: 1.6 }}>
        {field.desc}
      </p>
      <input
        type="range"
        min={field.min}
        max={field.max}
        value={value}
        onChange={(e) => onChange(parseInt(e.target.value, 10))}
        style={{
          width: '100%',
          accentColor: 'var(--accent)',
          cursor: 'pointer',
        }}
      />
      <div
        className="flex justify-between mt-1 text-xs"
        style={{ color: 'var(--text-faint)', ...mono, fontSize: 9 }}
      >
        <span>{field.min}</span>
        <span>{field.max}</span>
      </div>
    </div>
  );
}

function FieldView({
  field,
  value,
  onChange,
}: {
  field: ToolOptionField;
  value: any;
  onChange: (k: string, v: any) => void;
}) {
  if (field.type === 'select')
    return <SelectFieldView field={field} value={value} onChange={(v) => onChange(field.key, v)} />;
  if (field.type === 'toggle')
    return <ToggleFieldView field={field} value={value} onChange={(v) => onChange(field.key, v)} />;
  if (field.type === 'number')
    return <NumberFieldView field={field} value={value} onChange={(v) => onChange(field.key, v)} />;
  return null;
}

// ─── Tool row ─────────────────────────────────────────────────────────────────

function ToolRow({
  tool,
  selected,
  active,
  modified,
  onCheck,
  onOpen,
}: {
  tool: ToolDefinition;
  selected: boolean;
  active: boolean;
  modified: boolean;
  onCheck: () => void;
  onOpen: () => void;
}) {
  const [hov, setHov] = useState(false);
  const highlight = active || hov;

  return (
    <div
      className="flex items-center gap-3 px-3 py-2.5 rounded-sm cursor-pointer transition-all group"
      onMouseEnter={() => setHov(true)}
      onMouseLeave={() => setHov(false)}
      style={{
        border: `1px solid ${active ? 'var(--border-default)' : 'transparent'}`,
        backgroundColor: active
          ? 'var(--bg-card)'
          : hov
          ? 'var(--bg-hover)'
          : 'transparent',
        position: 'relative',
      }}
    >
      {/* Active left bar */}
      {active && (
        <div
          style={{
            position: 'absolute',
            left: 0,
            top: 6,
            bottom: 6,
            width: 2,
            borderRadius: 1,
            backgroundColor: tool.color,
          }}
        />
      )}

      {/* Checkbox */}
      <div
        onClick={(e) => {
          e.stopPropagation();
          onCheck();
        }}
        className="flex-shrink-0"
        style={{
          width: 14,
          height: 14,
          borderRadius: 2,
          border: `1.5px solid ${selected ? tool.color : 'var(--border-strong)'}`,
          backgroundColor: selected ? tool.color : 'transparent',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          transition: 'all .12s',
        }}
      >
        {selected && (
          <svg width="8" height="8" viewBox="0 0 8 8" fill="none">
            <path d="M1 4l2 2 4-4" stroke="var(--bg-base)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        )}
      </div>

      {/* Label */}
      <div className="flex-1 min-w-0" onClick={onOpen}>
        <p
          className="text-xs font-semibold truncate transition-colors"
          style={{ color: selected ? tool.color : highlight ? 'var(--text-secondary)' : 'var(--text-muted)', ...mono }}
        >
          {tool.label}
        </p>
        <p className="text-xs truncate mt-0.5" style={{ color: 'var(--text-faint)', ...mono, fontSize: 10 }}>
          {tool.desc}
        </p>
      </div>

      {/* Modified dot */}
      {modified && (
        <div
          className="w-1.5 h-1.5 rounded-full flex-shrink-0"
          style={{ backgroundColor: 'var(--accent)' }}
          title="Customised"
        />
      )}

      {/* Chevron when selected */}
      {selected && (
        <span className="flex-shrink-0 text-xs" style={{ color: active ? 'var(--accent)' : 'var(--text-faint)', ...mono }}>
          ›
        </span>
      )}
    </div>
  );
}

// ─── Config panel right side ──────────────────────────────────────────────────

function ConfigPanel({
  tool,
  options,
  nonDefaultCount,
  onFieldChange,
}: {
  tool: ToolDefinition | null;
  options: Record<string, any>;
  nonDefaultCount: number;
  onFieldChange: (k: string, v: any) => void;
}) {
  if (!tool) {
    return (
      <div
        className="flex-1 flex flex-col items-center justify-center gap-3"
        style={{ color: 'var(--text-faint)' }}
      >
        <div
          className="w-10 h-10 rounded-sm flex items-center justify-center"
          style={{ border: '1px solid var(--border-default)', backgroundColor: 'var(--bg-hover)' }}
        >
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
            <path d="M8 2l1.5 3h3l-2.5 2 1 3L8 8.5 5 10l1-3L3.5 5h3z" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" />
          </svg>
        </div>
        <div className="text-center">
          <p className="text-xs font-semibold mb-1" style={{ color: 'var(--text-muted)', ...mono }}>
            No tool selected
          </p>
          <p className="text-xs" style={{ color: 'var(--text-faint)', ...mono }}>
            Select a tool to configure it
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      {/* Tool header — matches card sub-header style from rest of app */}
      <div
        className="px-5 py-4 flex-shrink-0"
        style={{ borderBottom: '1px solid var(--border-default)', backgroundColor: 'var(--bg-hover)' }}
      >
        <div className="flex items-center gap-2 mb-1">
          <div
            className="w-2 h-2 rounded-full flex-shrink-0"
            style={{ backgroundColor: tool.color, boxShadow: `0 0 6px ${tool.color}66` }}
          />
          <span className="text-xs" style={{ color: 'var(--accent)', ...mono }}>$</span>
          <span className="text-xs tracking-wider" style={{ color: 'var(--text-faint)', ...mono }}>
            config --tool {tool.id}
          </span>
        </div>

        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold" style={{ color: tool.color, ...mono }}>
            {tool.label}
          </h2>
          <div className="flex items-center gap-2">
            <span
              className="text-xs px-2 py-0.5 rounded-sm"
              style={{
                color: 'var(--text-faint)',
                backgroundColor: 'var(--bg-base)',
                border: '1px solid var(--border-default)',
                ...mono,
              }}
            >
              {tool.fields.length} option{tool.fields.length !== 1 ? 's' : ''}
            </span>
            {nonDefaultCount > 0 && (
              <span
                className="text-xs px-2 py-0.5 rounded-sm"
                style={{
                  color: 'var(--accent)',
                  backgroundColor: 'var(--accent-dim)',
                  border: '1px solid var(--accent-border)',
                  ...mono,
                }}
              >
                ✦ {nonDefaultCount} modified
              </span>
            )}
          </div>
        </div>
        <p className="text-xs mt-1" style={{ color: 'var(--text-muted)', ...mono }}>
          {tool.desc}
        </p>
      </div>

      {/* Fields */}
      <div className="flex-1 overflow-y-auto p-5 space-y-4">
        {tool.fields.length > 0 ? (
          tool.fields.map((field) => (
            <div key={field.key}>
              <FieldView
                field={field}
                value={options[field.key] !== undefined ? options[field.key] : field.default}
                onChange={onFieldChange}
              />
            </div>
          ))
        ) : (
          <div
            className="flex items-start gap-3 p-4 rounded-sm"
            style={{
              border: '1px solid var(--border-default)',
              backgroundColor: 'var(--bg-hover)',
            }}
          >
            <div
              className="w-8 h-8 rounded-sm flex items-center justify-center flex-shrink-0"
              style={{
                backgroundColor: 'var(--accent-dim)',
                border: '1px solid var(--accent-border)',
                color: 'var(--accent)',
              }}
            >
              <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                <path d="M2 6l3 3 5-5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
            <div>
              <p className="text-xs font-semibold mb-1" style={{ color: 'var(--text-secondary)', ...mono }}>
                Runs with optimal defaults
              </p>
              <p className="text-xs" style={{ color: 'var(--text-faint)', ...mono, lineHeight: 1.6 }}>
                {tool.label} requires no configuration. Select it and launch.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Main ScanForm ────────────────────────────────────────────────────────────

export default function ScanForm() {
  const router = useRouter();

  const [target,    setTarget]    = useState('');
  const [selected,  setSelected]  = useState<string[]>([]);
  const [options,   setOptions]   = useState<Record<string, Record<string, any>>>({});
  const [activeTab, setActiveTab] = useState<string | null>(null);
  const [loading,   setLoading]   = useState(false);
  const [error,     setError]     = useState<string | null>(null);

  const isSelected  = (id: string) => selected.includes(id);
  const canLaunch   = !loading && !!target.trim() && selected.length > 0;

  const getNonDefaults = useCallback(
    (id: string) => {
      const tool = getTool(id);
      const opts = options[id] ?? {};
      if (!tool) return 0;
      return tool.fields.filter(
        (f) => opts[f.key] !== undefined && opts[f.key] !== f.default
      ).length;
    },
    [options]
  );

  const handleCheck = useCallback((id: string) => {
    setSelected((prev) => {
      if (prev.includes(id)) {
        const next = prev.filter((t) => t !== id);
        setOptions((o) => { const c = { ...o }; delete c[id]; return c; });
        setActiveTab((at) => (at === id ? (next[next.length - 1] ?? null) : at));
        return next;
      }
      setActiveTab(id);
      return [...prev, id];
    });
  }, []);

  const handleOpen = useCallback(
    (id: string) => {
      if (!selected.includes(id)) setSelected((p) => [...p, id]);
      setActiveTab(id);
    },
    [selected]
  );

  const handleFieldChange = useCallback((toolId: string, key: string, val: any) => {
    setOptions((prev) => ({
      ...prev,
      [toolId]: { ...(prev[toolId] ?? getToolDefaults(toolId)), [key]: val },
    }));
  }, []);

  const handleSubmit = async () => {
    setError(null);
    if (!target.trim()) { setError('Enter a target domain or IP address.'); return; }
    if (!selected.length) { setError('Select at least one tool.'); return; }
    setLoading(true);
    try {
      const filtered: Record<string, any> = {};
      for (const id of selected) {
        const o = options[id];
        if (o && Object.keys(o).length) filtered[id] = o;
      }
      const res = await apiClient.post('/api/v1/scans', {
        target: target.trim(),
        tools: selected,
        ...(Object.keys(filtered).length ? { options: filtered } : {}),
      });
      const sid = res.data?.scan_id ?? res.data?.id;
      router.push(sid ? `/dashboard/scans/${sid}` : '/dashboard/scans');
    } catch (e) {
      setError(extractErrorMessage(e));
    } finally {
      setLoading(false);
    }
  };

  const activeToolDef = activeTab ? (getTool(activeTab) ?? null) : null;
  const activeOpts    = activeTab ? (options[activeTab] ?? {}) : {};
  const showConfig    = activeToolDef && isSelected(activeToolDef.id);

  return (
    <div className="flex flex-col h-full" style={{ ...mono, overflow: 'hidden' }}>

      {/* ── Page header — matches all other dashboard pages ── */}
      <div className="px-6 py-5 flex-shrink-0" style={{ borderBottom: '1px solid var(--border-default)' }}>
        <div className="flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="text-xs" style={{ color: 'var(--accent)' }}>$</span>
              <span className="text-xs tracking-wider" style={{ color: 'var(--text-faint)' }}>
                scan --new
              </span>
            </div>
            <h1 className="text-xl font-bold" style={{ color: 'var(--text-primary)' }}>
              New Scan
            </h1>
            <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
              Configure target and tools, then launch
            </p>
          </div>
          <Link
            href="/dashboard/scans"
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-sm transition-colors"
            style={{
              color: 'var(--text-muted)',
              backgroundColor: 'var(--bg-hover)',
              border: '1px solid var(--border-default)',
            }}
            onMouseEnter={(e) => ((e.currentTarget as HTMLElement).style.color = 'var(--text-primary)')}
            onMouseLeave={(e) => ((e.currentTarget as HTMLElement).style.color = 'var(--text-muted)')}
          >
            <svg width="11" height="11" viewBox="0 0 11 11" fill="none">
              <path d="M7 2L4 5.5 7 9" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            Back to Scans
          </Link>
        </div>
      </div>

      {/* ── Target input row ── */}
      <div
        className="px-6 py-4 flex-shrink-0"
        style={{ borderBottom: '1px solid var(--border-default)', backgroundColor: 'var(--bg-card)' }}
      >
        <div className="flex items-center gap-3 max-w-3xl">
          {/* Input */}
          <div
            className="flex-1 flex items-center rounded-sm overflow-hidden transition-all"
            style={{
              border: '1px solid var(--border-strong)',
              backgroundColor: 'var(--bg-input, var(--bg-hover))',
            }}
            onFocusCapture={(e) => (e.currentTarget.style.borderColor = 'var(--accent-border)')}
            onBlurCapture={(e) => (e.currentTarget.style.borderColor = 'var(--border-strong)')}
          >
            <span
              className="px-3 text-sm select-none"
              style={{ color: 'var(--accent)' }}
            >
              ▸
            </span>
            <input
              type="text"
              value={target}
              autoFocus
              disabled={loading}
              onChange={(e) => { setTarget(e.target.value); setError(null); }}
              onKeyDown={(e) => e.key === 'Enter' && handleSubmit()}
              placeholder="example.com  ·  Domain/Subdomains"
              className="flex-1 py-2.5 pr-3 text-xs bg-transparent outline-none"
              style={{ color: 'var(--text-primary)', ...mono }}
            />
          </div>

          {/* Launch button */}
          <button
            type="button"
            onClick={handleSubmit}
            disabled={!canLaunch}
            className="flex items-center gap-2 px-5 py-2.5 text-xs font-bold tracking-wider uppercase rounded-sm transition-all"
            style={{
              color: 'var(--accent)',
              backgroundColor: 'var(--accent-dim)',
              border: '1px solid var(--accent-border)',
              opacity: canLaunch ? 1 : 0.25,
              cursor: canLaunch ? 'pointer' : 'not-allowed',
            }}
            onMouseEnter={(e) => {
              if (canLaunch) (e.currentTarget as HTMLElement).style.backgroundColor = 'rgba(0,217,126,0.15)';
            }}
            onMouseLeave={(e) => {
              (e.currentTarget as HTMLElement).style.backgroundColor = 'var(--accent-dim)';
            }}
          >
            {loading ? (
              <>
                <span
                  className="w-3 h-3 rounded-full animate-spin"
                  style={{
                    borderWidth: 1.5,
                    borderStyle: 'solid',
                    borderTopColor: 'transparent',
                    borderRightColor: 'var(--accent)',
                    borderBottomColor: 'var(--accent)',
                    borderLeftColor: 'var(--accent)',
                  }}
                />
                Launching...
              </>
            ) : (
              <>
                <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <polygon points="5 3 19 12 5 21 5 3" />
                </svg>
                Launch Scan
              </>
            )}
          </button>
        </div>

        {/* Hints + quick fills */}
        <div className="flex items-center gap-3 mt-2.5">
          <span className="text-xs" style={{ color: 'var(--text-faint)', ...mono }}>Try:</span>
          {[ 'example.com'].map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => { setTarget(q); setError(null); }}
              className="text-xs px-2 py-0.5 rounded-sm transition-colors"
              style={{
                color: 'var(--text-muted)',
                border: '1px solid var(--border-default)',
                backgroundColor: 'transparent',
                ...mono,
              }}
              onMouseEnter={(e) => {
                (e.currentTarget as HTMLElement).style.color = 'var(--accent)';
                (e.currentTarget as HTMLElement).style.borderColor = 'var(--accent-border)';
              }}
              onMouseLeave={(e) => {
                (e.currentTarget as HTMLElement).style.color = 'var(--text-muted)';
                (e.currentTarget as HTMLElement).style.borderColor = 'var(--border-default)';
              }}
            >
              {q}
            </button>
          ))}

          {/* Error inline */}
          {error && (
            <span
              className="flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-sm ml-2"
              style={{
                color: 'var(--danger)',
                backgroundColor: 'var(--danger-dim)',
                border: '1px solid var(--danger-border)',
                ...mono,
              }}
            >
              <svg width="10" height="10" viewBox="0 0 12 12" fill="none">
                <circle cx="6" cy="6" r="5" stroke="currentColor" strokeWidth="1.2" />
                <path d="M6 4v2.2M6 7.8h.01" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
              </svg>
              {error}
            </span>
          )}
        </div>
      </div>

      {/* ── Body: Tools list + Config panel ── */}
      <div className="flex flex-1 overflow-hidden">

        {/* LEFT: tools list */}
        <div
          className="flex flex-col flex-shrink-0"
          style={{
            width: 240,
            borderRight: '1px solid var(--border-default)',
            backgroundColor: 'var(--bg-base)',
            overflow: 'hidden',
          }}
        >
          {/* Sub-header — matches table sub-headers throughout app */}
          <div
            className="flex items-center justify-between px-4 py-3 flex-shrink-0"
            style={{ borderBottom: '1px solid var(--border-default)', backgroundColor: 'var(--bg-hover)' }}
          >
            <div className="flex items-center gap-2">
              <span className="text-xs" style={{ color: 'var(--accent)' }}>$</span>
              <span className="text-xs tracking-wider uppercase" style={{ color: 'var(--text-muted)', ...mono }}>
                Tools
              </span>
            </div>
            {/* Selected count badge */}
            <span
              className="text-xs px-2 py-0.5 rounded-sm font-bold"
              style={{
                color: selected.length > 0 ? 'var(--accent)' : 'var(--text-ghost)',
                backgroundColor: selected.length > 0 ? 'var(--accent-dim)' : 'transparent',
                border: `1px solid ${selected.length > 0 ? 'var(--accent-border)' : 'var(--border-default)'}`,
                transition: 'all .2s',
                ...mono,
              }}
            >
              {selected.length}
            </span>
          </div>

          {/* Tool rows */}
          <div className="flex-1 overflow-y-auto p-2">
            {TOOLS.map((tool) => (
              <ToolRow
                key={tool.id}
                tool={tool}
                selected={isSelected(tool.id)}
                active={activeTab === tool.id}
                modified={getNonDefaults(tool.id) > 0}
                onCheck={() => handleCheck(tool.id)}
                onOpen={() => handleOpen(tool.id)}
              />
            ))}
          </div>

          {/* Footer actions */}
          <div
            className="flex items-center gap-3 px-4 py-2.5 flex-shrink-0"
            style={{ borderTop: '1px solid var(--border-default)' }}
          >
            <button
              type="button"
              onClick={() => {
                setSelected(TOOLS.map((t) => t.id));
                if (!activeTab) setActiveTab(TOOLS[0]?.id ?? null);
              }}
              className="text-xs transition-colors"
              style={{ color: 'var(--text-faint)', ...mono }}
              onMouseEnter={(e) => ((e.currentTarget as HTMLElement).style.color = 'var(--accent)')}
              onMouseLeave={(e) => ((e.currentTarget as HTMLElement).style.color = 'var(--text-faint)')}
            >
              Select all
            </button>
            <span style={{ color: 'var(--text-ghost)', ...mono, fontSize: 10 }}>·</span>
            <button
              type="button"
              onClick={() => { setSelected([]); setOptions({}); setActiveTab(null); }}
              className="text-xs transition-colors"
              style={{ color: 'var(--text-faint)', ...mono }}
              onMouseEnter={(e) => ((e.currentTarget as HTMLElement).style.color = 'var(--danger)')}
              onMouseLeave={(e) => ((e.currentTarget as HTMLElement).style.color = 'var(--text-faint)')}
            >
              Clear
            </button>
          </div>
        </div>

        {/* RIGHT: config panel */}
        <div
          className="flex flex-1 overflow-hidden"
          style={{ backgroundColor: 'var(--bg-base)' }}
        >
          <div
            className="flex flex-col flex-1 overflow-hidden"
            style={{
              backgroundColor: 'var(--bg-card)',
              borderLeft: 'none',
            }}
          >
            <ConfigPanel
              tool={showConfig ? activeToolDef : null}
              options={activeOpts}
              nonDefaultCount={activeTab ? getNonDefaults(activeTab) : 0}
              onFieldChange={(k, v) => activeTab && handleFieldChange(activeTab, k, v)}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
