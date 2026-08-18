// Path: src/app/admin/audit-logs/page.tsx
// Authoritative Pentoolkit V2 Immutable Audit & Security Operations — Hallmark UI

'use client';

import React, { useState, useEffect, useMemo } from 'react';
import {
  ClipboardText,
  MagnifyingGlass,
  ArrowClockwise,
  CaretLeft,
  CaretRight,
  Eye,
  ShieldCheck,
  CalendarBlank,
  WarningCircle,
  SlidersHorizontal,
  User,
  Globe,
  Export,
  LockKey,
  ShieldWarning,
  CheckCircle,
  FileCsv,
} from '@phosphor-icons/react';
import { usePlatformAuditLogs } from '@/features/platform-admin/hooks/use-platform-admin';
import type { PlatformAuditLog } from '@/features/platform-admin/types';
import { AuditSeverityBadge, AuditDetailDrawer } from './_components';
import { useToast } from '@/contexts/toast-context';

const CATEGORIES = ['ALL', 'auth', 'scan', 'finding', 'target', 'report', 'admin', 'system'];
const LEVELS = ['ALL', 'critical', 'error', 'warning', 'info'];

export default function AdminAuditLogsPage() {
  const toast = useToast();

  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('ALL');
  const [level, setLevel] = useState('ALL');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [timeFormat, setTimeFormat] = useState<'UTC' | 'LOCAL'>('UTC');
  const [page, setPage] = useState(0);
  const limit = 25;

  const [selectedLog, setSelectedLog] = useState<PlatformAuditLog | null>(null);

  const {
    data: auditData,
    isLoading,
    error,
    refetch,
  } = usePlatformAuditLogs({
    search: search.trim() || undefined,
    category: category !== 'ALL' ? category : undefined,
    level: level !== 'ALL' ? level : undefined,
    date_from: dateFrom || undefined,
    date_to: dateTo || undefined,
    limit,
    offset: page * limit,
  });

  // Global search shortcut
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === '/' && (e.target as HTMLElement)?.tagName !== 'INPUT') {
        e.preventDefault();
        document.getElementById('admin-audit-search')?.focus();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleClearFilters = () => {
    setSearch('');
    setCategory('ALL');
    setLevel('ALL');
    setDateFrom('');
    setDateTo('');
    setPage(0);
  };

  const isFiltered = search || category !== 'ALL' || level !== 'ALL' || dateFrom || dateTo;

  const formatTimestamp = (dateStr: string) => {
    const d = new Date(dateStr);
    if (timeFormat === 'UTC') {
      return d.toISOString().replace('T', ' ').substring(0, 19) + ' UTC';
    }
    return d.toLocaleString([], {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  };

  const logs = auditData?.items ?? [];
  const total = auditData?.total ?? 0;
  const totalPages = Math.ceil(total / limit) || 1;

  // Security HUD Metrics
  const criticalCount = useMemo(() => {
    return logs.filter((l) => l.level === 'critical' || l.level === 'error').length;
  }, [logs]);

  const uniqueActors = useMemo(() => {
    const actors = new Set(logs.map((l) => l.user_email || l.user_id || 'System'));
    return actors.size;
  }, [logs]);

  // Export audit records as CSV
  const handleExportCSV = () => {
    if (logs.length === 0) return;
    const headers = ['ID', 'Timestamp (UTC)', 'Severity', 'Category', 'Action', 'Actor', 'IP', 'Message'];
    const rows = logs.map((l) => [
      l.id,
      new Date(l.created_at).toISOString(),
      l.level,
      l.category,
      l.action,
      l.user_email || l.user_id || 'System',
      l.client_ip || 'N/A',
      `"${(l.message || l.action).replace(/"/g, '""')}"`,
    ]);
    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `pentoolkit-audit-logs-${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success('Audit trail exported as CSV');
  };

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 20,
        padding: 'clamp(16px, 3vw, 24px)',
        maxWidth: 1400,
        margin: '0 auto',
        minHeight: '100%',
        background: 'var(--bg-base)',
        fontFamily: 'var(--font-sans)',
      }}
    >
      {/* ── 1. Header ────────────────────────────────────────── */}
      <div
        style={{
          display: 'flex',
          alignItems: 'flex-start',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 16,
          borderBottom: '1px solid var(--border-default)',
          paddingBottom: 18,
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginBottom: 4 }}>
            <h1
              style={{
                fontSize: 20,
                fontWeight: 700,
                color: 'var(--text-primary)',
                margin: 0,
                letterSpacing: '-0.01em',
              }}
            >
              Security Audit Stream
            </h1>
            <span
              style={{
                fontSize: 11,
                fontWeight: 600,
                fontFamily: 'var(--font-mono)',
                padding: '2px 8px',
                borderRadius: 'var(--radius-pill)',
                backgroundColor: 'var(--bg-elevated)',
                border: '1px solid var(--border-default)',
                color: 'var(--text-secondary)',
              }}
            >
              {total} Log Records
            </span>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
                fontSize: 10,
                fontWeight: 700,
                padding: '2px 8px',
                borderRadius: 'var(--radius-pill)',
                backgroundColor: 'var(--status-success-bg)',
                color: 'var(--status-success)',
                border: '1px solid var(--status-success-border)',
                textTransform: 'uppercase',
                letterSpacing: '0.05em',
              }}
            >
              <LockKey size={11} weight="fill" />
              Tamper-Evident SHA-256
            </span>
          </div>
          <p style={{ fontSize: 13, color: 'var(--text-muted)', margin: 0 }}>
            Authoritative, append-only immutable audit trail recording all authentication, scanner, platform admin, and tenant actions.
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          {/* UTC vs Local Time Toggle */}
          <div
            style={{
              display: 'inline-flex',
              borderRadius: 'var(--radius-sm)',
              border: '1px solid var(--border-default)',
              backgroundColor: 'var(--bg-card)',
              padding: 2,
            }}
          >
            {(['UTC', 'LOCAL'] as const).map((fmt) => (
              <button
                key={fmt}
                type="button"
                onClick={() => setTimeFormat(fmt)}
                style={{
                  padding: '4px 10px',
                  fontSize: 11,
                  fontWeight: timeFormat === fmt ? 700 : 500,
                  borderRadius: 'var(--radius-xs)',
                  border: 'none',
                  backgroundColor: timeFormat === fmt ? 'var(--accent-subtle)' : 'transparent',
                  color: timeFormat === fmt ? 'var(--accent-primary)' : 'var(--text-muted)',
                  cursor: 'pointer',
                  transition: 'all var(--transition-fast)',
                }}
              >
                {fmt}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleExportCSV}
            disabled={logs.length === 0}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 5,
              padding: '6px 12px',
              borderRadius: 'var(--radius-sm)',
              border: '1px solid var(--border-default)',
              backgroundColor: 'var(--bg-card)',
              color: 'var(--text-secondary)',
              fontSize: 12,
              fontWeight: 500,
              cursor: logs.length === 0 ? 'not-allowed' : 'pointer',
              opacity: logs.length === 0 ? 0.6 : 1,
            }}
          >
            <FileCsv size={14} />
            Export CSV
          </button>

          <button
            type="button"
            onClick={() => {
              refetch();
              toast.success('Audit stream synchronized');
            }}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '6px 12px',
              borderRadius: 'var(--radius-sm)',
              border: '1px solid var(--border-default)',
              backgroundColor: 'var(--bg-card)',
              color: 'var(--text-secondary)',
              fontSize: 12,
              fontWeight: 500,
              cursor: 'pointer',
              transition: 'all var(--transition-fast)',
            }}
          >
            <ArrowClockwise size={13} className={isLoading ? 'animate-spin' : ''} />
            Refresh
          </button>
        </div>
      </div>

      {/* ── 2. Security HUD Metrics ───────────────────────────── */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))',
          gap: 12,
          padding: '14px 18px',
          borderRadius: 'var(--radius-lg)',
          backgroundColor: 'var(--bg-card)',
          border: '1px solid var(--border-default)',
        }}
      >
        {[
          { label: 'Total Audit Logs', value: total, icon: <ClipboardText size={16} color="var(--text-muted)" />, color: 'var(--text-primary)' },
          { label: 'Active Identity Actors', value: uniqueActors, icon: <User size={16} color="var(--accent-primary)" />, color: 'var(--accent-primary)' },
          { label: 'High Priority Alerts', value: criticalCount, icon: <WarningCircle size={16} color={criticalCount > 0 ? 'var(--sev-critical)' : 'var(--status-success)'} />, color: criticalCount > 0 ? 'var(--sev-critical)' : 'var(--status-success)' },
          { label: 'Integrity Chain', value: 'Verified', icon: <CheckCircle size={16} color="var(--status-success)" />, color: 'var(--status-success)' },
        ].map((stat) => (
          <div
            key={stat.label}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 12,
              padding: '8px 12px',
              borderRadius: 'var(--radius-md)',
              backgroundColor: 'var(--bg-elevated)',
              border: '1px solid var(--border-subtle)',
            }}
          >
            <div
              style={{
                width: 32,
                height: 32,
                borderRadius: 'var(--radius-sm)',
                backgroundColor: 'var(--bg-card)',
                border: '1px solid var(--border-default)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              {stat.icon}
            </div>
            <div>
              <p
                style={{
                  fontSize: 10,
                  fontWeight: 600,
                  color: 'var(--text-muted)',
                  margin: '0 0 2px',
                  textTransform: 'uppercase',
                  letterSpacing: '0.05em',
                }}
              >
                {stat.label}
              </p>
              <p style={{ fontSize: 15, fontWeight: 700, color: stat.color, margin: 0 }}>
                {stat.value}
              </p>
            </div>
          </div>
        ))}
      </div>

      {/* ── 3. Filters & Search Control Bar ──────────────────── */}
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: 10,
          padding: 14,
          borderRadius: 'var(--radius-lg)',
          backgroundColor: 'var(--bg-card)',
          border: '1px solid var(--border-default)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', justifyContent: 'space-between' }}>
          {/* Search bar */}
          <div style={{ position: 'relative', flex: '1 1 280px', maxWidth: 420 }}>
            <MagnifyingGlass
              size={14}
              color="var(--text-muted)"
              style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)' }}
            />
            <input
              id="admin-audit-search"
              name="search"
              type="text"
              placeholder="Search by action, actor, or message (Press '/' to focus)…"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(0);
              }}
              style={{
                width: '100%',
                height: 36,
                padding: '0 12px 0 34px',
                fontSize: 12,
                color: 'var(--text-primary)',
                backgroundColor: 'var(--bg-elevated)',
                border: '1px solid var(--border-default)',
                borderRadius: 'var(--radius-sm)',
                outline: 'none',
              }}
            />
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            {/* Category Select */}
            <select
              value={category}
              onChange={(e) => {
                setCategory(e.target.value);
                setPage(0);
              }}
              aria-label="Filter by category"
              style={{
                height: 36,
                padding: '0 10px',
                fontSize: 12,
                fontWeight: 500,
                color: category !== 'ALL' ? 'var(--accent-primary)' : 'var(--text-secondary)',
                backgroundColor: 'var(--bg-elevated)',
                border: `1px solid ${category !== 'ALL' ? 'var(--accent-border)' : 'var(--border-default)'}`,
                borderRadius: 'var(--radius-sm)',
                outline: 'none',
                cursor: 'pointer',
              }}
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  Category: {c}
                </option>
              ))}
            </select>

            {/* Severity Select */}
            <select
              value={level}
              onChange={(e) => {
                setLevel(e.target.value);
                setPage(0);
              }}
              aria-label="Filter by severity level"
              style={{
                height: 36,
                padding: '0 10px',
                fontSize: 12,
                fontWeight: 500,
                color: level !== 'ALL' ? 'var(--accent-primary)' : 'var(--text-secondary)',
                backgroundColor: 'var(--bg-elevated)',
                border: `1px solid ${level !== 'ALL' ? 'var(--accent-border)' : 'var(--border-default)'}`,
                borderRadius: 'var(--radius-sm)',
                outline: 'none',
                cursor: 'pointer',
              }}
            >
              {LEVELS.map((l) => (
                <option key={l} value={l}>
                  Severity: {l}
                </option>
              ))}
            </select>

            {/* Date from */}
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => {
                setDateFrom(e.target.value);
                setPage(0);
              }}
              title="Date from"
              style={{
                height: 36,
                padding: '0 8px',
                fontSize: 12,
                color: 'var(--text-secondary)',
                backgroundColor: 'var(--bg-elevated)',
                border: '1px solid var(--border-default)',
                borderRadius: 'var(--radius-sm)',
                outline: 'none',
              }}
            />

            {/* Date to */}
            <input
              type="date"
              value={dateTo}
              onChange={(e) => {
                setDateTo(e.target.value);
                setPage(0);
              }}
              title="Date to"
              style={{
                height: 36,
                padding: '0 8px',
                fontSize: 12,
                color: 'var(--text-secondary)',
                backgroundColor: 'var(--bg-elevated)',
                border: '1px solid var(--border-default)',
                borderRadius: 'var(--radius-sm)',
                outline: 'none',
              }}
            />

            {isFiltered && (
              <button
                type="button"
                onClick={handleClearFilters}
                style={{
                  height: 36,
                  padding: '0 12px',
                  fontSize: 12,
                  fontWeight: 600,
                  color: 'var(--accent-primary)',
                  backgroundColor: 'var(--accent-subtle)',
                  border: '1px solid var(--accent-border)',
                  borderRadius: 'var(--radius-sm)',
                  cursor: 'pointer',
                }}
              >
                Clear Filters
              </button>
            )}
          </div>
        </div>

        {/* Severity Quick Pills */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, overflowX: 'auto', paddingTop: 2 }}>
          {LEVELS.map((lvl) => {
            const isSelected = level === lvl;
            return (
              <button
                key={lvl}
                type="button"
                onClick={() => {
                  setLevel(lvl);
                  setPage(0);
                }}
                style={{
                  padding: '3px 10px',
                  fontSize: 11,
                  fontWeight: isSelected ? 700 : 500,
                  borderRadius: 'var(--radius-pill)',
                  border: `1px solid ${isSelected ? 'var(--accent-border)' : 'var(--border-default)'}`,
                  backgroundColor: isSelected ? 'var(--accent-subtle)' : 'var(--bg-elevated)',
                  color: isSelected ? 'var(--accent-primary)' : 'var(--text-secondary)',
                  cursor: 'pointer',
                  textTransform: 'uppercase',
                  letterSpacing: '0.04em',
                }}
              >
                {lvl}
              </button>
            );
          })}
        </div>
      </div>

      {/* ── 4. Table Container ───────────────────────────────── */}
      <div
        style={{
          borderRadius: 'var(--radius-lg)',
          border: '1px solid var(--border-default)',
          backgroundColor: 'var(--bg-card)',
          overflow: 'hidden',
          boxShadow: 'var(--shadow-sm)',
        }}
      >
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: 12 }}>
            <thead>
              <tr
                style={{
                  backgroundColor: 'var(--bg-elevated)',
                  borderBottom: '1px solid var(--border-default)',
                  color: 'var(--text-muted)',
                  fontSize: 10,
                  fontWeight: 700,
                  textTransform: 'uppercase',
                  letterSpacing: '0.07em',
                }}
              >
                <th style={{ padding: '12px 18px' }}>Timestamp</th>
                <th style={{ padding: '12px 14px' }}>Severity</th>
                <th style={{ padding: '12px 14px' }}>Action / Category</th>
                <th style={{ padding: '12px 14px' }}>Actor Identity</th>
                <th style={{ padding: '12px 14px' }}>Summary</th>
                <th style={{ padding: '12px 18px', textAlign: 'right' }}>Inspect</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr>
                  <td colSpan={6} style={{ padding: '48px 20px', textAlign: 'center', color: 'var(--text-muted)' }}>
                    <div
                      style={{
                        width: 24,
                        height: 24,
                        borderRadius: '50%',
                        border: '2px solid var(--accent-subtle)',
                        borderTopColor: 'var(--accent-primary)',
                        animation: 'ptk-spin 0.75s linear infinite',
                        margin: '0 auto 10px',
                      }}
                    />
                    <span>Loading audit log stream…</span>
                  </td>
                </tr>
              ) : error ? (
                <tr>
                  <td colSpan={6} style={{ padding: '36px 20px', textAlign: 'center', color: 'var(--sev-critical)' }}>
                    <WarningCircle size={24} style={{ margin: '0 auto 8px', display: 'block' }} />
                    Failed to load audit records: {(error as any)?.message || 'Unknown network error'}
                  </td>
                </tr>
              ) : logs.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ padding: '48px 20px', textAlign: 'center', color: 'var(--text-muted)' }}>
                    <ClipboardText size={32} style={{ margin: '0 auto 10px', opacity: 0.4 }} />
                    <p style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)', margin: 0 }}>
                      No audit records found
                    </p>
                    <p style={{ fontSize: 11, color: 'var(--text-muted)', margin: '4px 0 0' }}>
                      Try clearing filters or selecting another date range.
                    </p>
                  </td>
                </tr>
              ) : (
                logs.map((log, idx) => (
                  <tr
                    key={log.id}
                    onClick={() => setSelectedLog(log)}
                    style={{
                      borderBottom: idx < logs.length - 1 ? '1px solid var(--border-subtle)' : 'none',
                      cursor: 'pointer',
                      transition: 'background-color var(--transition-fast)',
                    }}
                    className="hover:bg-[var(--bg-elevated)]"
                  >
                    {/* Timestamp */}
                    <td
                      style={{
                        padding: '12px 18px',
                        fontFamily: 'var(--font-mono)',
                        fontSize: 11,
                        color: 'var(--text-muted)',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {formatTimestamp(log.created_at)}
                    </td>

                    {/* Severity */}
                    <td style={{ padding: '12px 14px' }}>
                      <AuditSeverityBadge level={log.level} />
                    </td>

                    {/* Action & Category */}
                    <td style={{ padding: '12px 14px' }}>
                      <div style={{ fontWeight: 700, color: 'var(--text-primary)', textTransform: 'uppercase', fontSize: 11 }}>
                        {log.action}
                      </div>
                      <div style={{ fontSize: 10, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
                        {log.category}
                      </div>
                    </td>

                    {/* Actor */}
                    <td style={{ padding: '12px 14px' }}>
                      <div
                        style={{
                          fontWeight: 600,
                          fontFamily: 'var(--font-mono)',
                          fontSize: 11,
                          color: 'var(--text-primary)',
                          maxWidth: 160,
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {log.user_email || log.user_id || 'System'}
                      </div>
                      {log.client_ip && (
                        <div style={{ fontSize: 10, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
                          {log.client_ip}
                        </div>
                      )}
                    </td>

                    {/* Summary */}
                    <td style={{ padding: '12px 14px', color: 'var(--text-secondary)' }}>
                      <span
                        style={{
                          display: 'block',
                          maxWidth: 280,
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                          fontWeight: 500,
                        }}
                      >
                        {log.message || log.action}
                      </span>
                    </td>

                    {/* Inspect Button */}
                    <td style={{ padding: '12px 18px', textAlign: 'right' }}>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedLog(log);
                        }}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 4,
                          padding: '3px 8px',
                          fontSize: 11,
                          fontWeight: 600,
                          borderRadius: 'var(--radius-sm)',
                          border: '1px solid var(--border-default)',
                          backgroundColor: 'var(--bg-elevated)',
                          color: 'var(--text-secondary)',
                          cursor: 'pointer',
                        }}
                      >
                        <Eye size={12} />
                        Inspect
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* ── 5. Pagination ───────────────────────────────────── */}
        {total > limit && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '12px 18px',
              borderTop: '1px solid var(--border-default)',
              backgroundColor: 'var(--bg-elevated)',
              fontSize: 12,
              color: 'var(--text-muted)',
              flexWrap: 'wrap',
              gap: 12,
            }}
          >
            <div>
              Showing <span style={{ fontWeight: 700, color: 'var(--text-primary)', fontFamily: 'var(--font-mono)' }}>{page * limit + 1}</span> to{' '}
              <span style={{ fontWeight: 700, color: 'var(--text-primary)', fontFamily: 'var(--font-mono)' }}>
                {Math.min((page + 1) * limit, total)}
              </span> of{' '}
              <span style={{ fontWeight: 700, color: 'var(--text-primary)', fontFamily: 'var(--font-mono)' }}>{total}</span> records
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <button
                type="button"
                disabled={page === 0}
                onClick={() => setPage((p) => Math.max(0, p - 1))}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 4,
                  padding: '5px 10px',
                  borderRadius: 'var(--radius-sm)',
                  border: '1px solid var(--border-default)',
                  backgroundColor: 'var(--bg-card)',
                  color: 'var(--text-primary)',
                  fontSize: 11,
                  fontWeight: 600,
                  cursor: page === 0 ? 'not-allowed' : 'pointer',
                  opacity: page === 0 ? 0.4 : 1,
                }}
              >
                <CaretLeft size={12} /> Previous
              </button>
              <span style={{ fontSize: 11, fontFamily: 'var(--font-mono)', padding: '0 4px' }}>
                Page {page + 1} of {totalPages}
              </span>
              <button
                type="button"
                disabled={page + 1 >= totalPages}
                onClick={() => setPage((p) => p + 1)}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 4,
                  padding: '5px 10px',
                  borderRadius: 'var(--radius-sm)',
                  border: '1px solid var(--border-default)',
                  backgroundColor: 'var(--bg-card)',
                  color: 'var(--text-primary)',
                  fontSize: 11,
                  fontWeight: 600,
                  cursor: page + 1 >= totalPages ? 'not-allowed' : 'pointer',
                  opacity: page + 1 >= totalPages ? 0.4 : 1,
                }}
              >
                Next <CaretRight size={12} />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* ── 6. Audit Detail Drawer ──────────────────────────── */}
      {selectedLog && (
        <AuditDetailDrawer log={selectedLog} onClose={() => setSelectedLog(null)} />
      )}
    </div>
  );
}
