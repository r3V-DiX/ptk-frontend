'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import {
  ShieldCheck,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  FileCheck2,
  Download,
  Filter,
  Search,
  ChevronDown,
  ChevronUp,
  Cpu,
  Layers,
  ArrowUpRight,
  RefreshCw,
  Award,
  BookOpen,
} from 'lucide-react';
import { firmwareService } from '@/features/firmware/services/firmware.service';
import type { FirmwareAudit, FirmwareComplianceMatrix, ComplianceClause } from '@/features/firmware/types';

export default function FirmwareCompliancePage() {
  const [audits, setAudits] = useState<FirmwareAudit[]>([]);
  const [selectedAuditId, setSelectedAuditId] = useState<string>('');
  const [complianceData, setComplianceData] = useState<FirmwareComplianceMatrix | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isAuditsLoading, setIsAuditsLoading] = useState<boolean>(true);

  // Filters
  const [activeTab, setActiveTab] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'PASS' | 'FAIL' | 'WARN'>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [expandedClauses, setExpandedClauses] = useState<Record<string, boolean>>({});

  // 1. Fetch completed audits list
  useEffect(() => {
    setIsAuditsLoading(true);
    firmwareService
      .listAudits({ status: 'completed' })
      .then((res) => {
        setAudits(res);
        if (res.length > 0) {
          setSelectedAuditId(res[0].id);
        }
      })
      .catch((err) => {
        console.error('Failed to load completed audits for compliance matrix:', err);
      })
      .finally(() => {
        setIsAuditsLoading(false);
      });
  }, []);

  // 2. Fetch compliance evaluation when selected audit changes
  useEffect(() => {
    if (!selectedAuditId) {
      setComplianceData(null);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    firmwareService
      .getAuditCompliance(selectedAuditId)
      .then((data) => {
        setComplianceData(data);
        // Default expand failing and warning clauses for quick inspection
        const initialExpanded: Record<string, boolean> = {};
        data.frameworks.forEach((fw) => {
          fw.clauses.forEach((c) => {
            if (c.status !== 'PASS') {
              initialExpanded[c.clause_id] = true;
            }
          });
        });
        setExpandedClauses(initialExpanded);
      })
      .catch((err) => {
        console.error('Failed to fetch audit compliance:', err);
        setComplianceData(null);
      })
      .finally(() => {
        setIsLoading(false);
      });
  }, [selectedAuditId]);

  const toggleClause = (clauseId: string) => {
    setExpandedClauses((prev) => ({
      ...prev,
      [clauseId]: !prev[clauseId],
    }));
  };

  const handleExportJson = () => {
    if (!complianceData) return;
    const blob = new Blob([JSON.stringify(complianceData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `compliance_report_${complianceData.asset_filename.replace(/\s+/g, '_')}_${complianceData.audit_id.slice(-8)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  // Filtered frameworks and clauses
  const filteredFrameworks = useMemo(() => {
    if (!complianceData) return [];

    return complianceData.frameworks
      .filter((fw) => (activeTab === 'all' ? true : fw.framework_id === activeTab))
      .map((fw) => {
        const matchingClauses = fw.clauses.filter((c) => {
          const matchesStatus = statusFilter === 'all' || c.status === statusFilter;
          const matchesQuery =
            !searchQuery.trim() ||
            c.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
            c.clause_id.toLowerCase().includes(searchQuery.toLowerCase()) ||
            c.framework_ref.toLowerCase().includes(searchQuery.toLowerCase()) ||
            c.description.toLowerCase().includes(searchQuery.toLowerCase());
          return matchesStatus && matchesQuery;
        });

        return {
          ...fw,
          clauses: matchingClauses,
        };
      })
      .filter((fw) => fw.clauses.length > 0 || !searchQuery.trim());
  }, [complianceData, activeTab, statusFilter, searchQuery]);

  const totalFilteredClauses = useMemo(() => {
    return filteredFrameworks.reduce((acc, fw) => acc + fw.clauses.length, 0);
  }, [filteredFrameworks]);

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'Compliant':
      case 'PASS':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
            <CheckCircle2 size={13} />
            PASS
          </span>
        );
      case 'WARN':
      case 'Partially Compliant':
      case 'Remediation Required':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-amber-500/10 text-amber-400 border border-amber-500/20">
            <AlertTriangle size={13} />
            WARN
          </span>
        );
      case 'FAIL':
      case 'Non-Compliant':
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-rose-500/10 text-rose-400 border border-rose-500/20">
            <XCircle size={13} />
            FAIL
          </span>
        );
    }
  };

  return (
    <div className="flex flex-col gap-6 w-full pb-24">
      {/* ─── TOP HEADER & AUDIT SELECTOR CARD ──────────────────────────── */}
      <div className="w-full rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-6 sm:p-7 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="space-y-2">
          <div className="flex items-center gap-3">
            <div className="size-11 rounded-xl bg-gradient-to-br from-indigo-500 via-blue-600 to-cyan-500 text-white shadow-md shadow-indigo-500/25 flex items-center justify-center shrink-0">
              <ShieldCheck size={22} strokeWidth={2.4} />
            </div>
            <div>
              <div className="flex items-center gap-2.5 flex-wrap">
                <h1 className="text-2xl sm:text-[28px] font-black tracking-tight text-[var(--text-primary)] m-0">
                  Regulatory Compliance Matrix
                </h1>
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-indigo-500/15 text-indigo-400 border border-indigo-500/30">
                  Enterprise Audit Ready
                </span>
              </div>
              <p className="text-xs sm:text-[13px] text-[var(--text-muted)] m-0 mt-0.5">
                Dynamic clause-level verification for EU CRA (2024/2847), NIST IR 8259A, and ETSI EN 303 645
              </p>
            </div>
          </div>
        </div>

        {/* Audit Switcher & Export Controls */}
        <div className="flex flex-wrap items-center gap-3">
          {audits.length > 0 && (
            <div className="flex items-center gap-2 bg-[var(--bg-elevated)] px-3 py-1.5 rounded-xl border border-[var(--border-default)]">
              <span className="text-xs font-medium text-[var(--text-secondary)] whitespace-nowrap">Target Audit:</span>
              <select
                value={selectedAuditId}
                onChange={(e) => setSelectedAuditId(e.target.value)}
                className="bg-transparent text-xs font-mono font-bold text-[var(--text-primary)] focus:outline-none cursor-pointer"
              >
                {audits.map((a) => (
                  <option key={a.id} value={a.id} className="bg-[var(--bg-elevated)] text-[var(--text-primary)]">
                    {a.id.slice(-8)} — Risk: {a.risk_score}/100 ({a.status})
                  </option>
                ))}
              </select>
            </div>
          )}

          <button
            type="button"
            onClick={handleExportJson}
            disabled={!complianceData || isLoading}
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold bg-[var(--bg-elevated)] hover:bg-[var(--bg-card)] border border-[var(--border-default)] text-[var(--text-primary)] transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed shadow-2xs"
          >
            <Download size={14} />
            <span>Export JSON Matrix</span>
          </button>
        </div>
      </div>

      {/* ─── LOADING / EMPTY STATE ─────────────────────────────────────── */}
      {isAuditsLoading || isLoading ? (
        <div className="w-full rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-12 text-center space-y-4">
          <RefreshCw size={32} className="animate-spin mx-auto text-indigo-400" />
          <p className="text-sm font-medium text-[var(--text-secondary)]">
            Evaluating regulatory compliance clauses against firmware audit findings...
          </p>
        </div>
      ) : !complianceData || audits.length === 0 ? (
        <div className="w-full rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-12 text-center space-y-4">
          <BookOpen size={40} className="mx-auto text-[var(--text-muted)]" />
          <h3 className="text-lg font-bold text-[var(--text-primary)]">No Completed Firmware Audits Found</h3>
          <p className="text-xs text-[var(--text-muted)] max-w-md mx-auto">
            To view live regulatory compliance readiness, upload a firmware image and run a security audit.
          </p>
          <Link
            href="/firmware/dashboard"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 text-white transition-all shadow-xs"
          >
            <span>Go to Firmware Dashboard</span>
            <ArrowUpRight size={14} />
          </Link>
        </div>
      ) : (
        <>
          {/* ─── EXECUTIVE SCORECARDS & POSTURE SUMMARY ────────────────────── */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* 1. Overall Readiness Gauge */}
            <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-5 shadow-xs space-y-3 relative overflow-hidden">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[var(--text-muted)] uppercase tracking-wider">
                  Overall Compliance
                </span>
                <Award size={16} className="text-indigo-400" />
              </div>
              <div className="flex items-baseline gap-3">
                <span className="text-3xl sm:text-4xl font-black tracking-tight text-[var(--text-primary)]">
                  {complianceData.overall_readiness_score}%
                </span>
                <span
                  className={`text-[11px] font-bold uppercase px-2.5 py-0.5 rounded-full border ${
                    complianceData.readiness_status === 'Compliant'
                      ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                      : complianceData.readiness_status === 'Partially Compliant'
                      ? 'bg-amber-500/15 text-amber-400 border-amber-500/30'
                      : 'bg-rose-500/15 text-rose-400 border-rose-500/30'
                  }`}
                >
                  {complianceData.readiness_status}
                </span>
              </div>
              <div className="w-full bg-[var(--bg-elevated)] h-2 rounded-full overflow-hidden">
                <div
                  className={`h-full transition-all duration-500 ${
                    complianceData.overall_readiness_score >= 80
                      ? 'bg-emerald-500'
                      : complianceData.overall_readiness_score >= 50
                      ? 'bg-amber-500'
                      : 'bg-rose-500'
                  }`}
                  style={{ width: `${complianceData.overall_readiness_score}%` }}
                />
              </div>
              <div className="text-[11px] text-[var(--text-muted)] flex items-center justify-between pt-1">
                <span>Passed: {complianceData.summary.passed_clauses}</span>
                <span>Warnings: {complianceData.summary.warn_clauses}</span>
                <span>Failed: {complianceData.summary.failed_clauses}</span>
              </div>
            </div>

            {/* 2. EU CRA Framework Card */}
            {complianceData.frameworks.map((fw) => {
              const passedCount = fw.clauses.filter((c) => c.status === 'PASS').length;
              const totalCount = fw.clauses.length;

              return (
                <div
                  key={fw.framework_id}
                  onClick={() => setActiveTab(fw.framework_id)}
                  className={`rounded-2xl border p-5 shadow-xs space-y-3 cursor-pointer transition-all ${
                    activeTab === fw.framework_id
                      ? 'bg-indigo-500/5 border-indigo-500/50 shadow-md ring-1 ring-indigo-500/30'
                      : 'bg-[var(--bg-card)] border-[var(--border-default)] hover:border-indigo-500/30'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[var(--text-primary)] truncate">{fw.name}</span>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                        fw.score === 100
                          ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                          : fw.score >= 60
                          ? 'bg-amber-500/15 text-amber-400 border-amber-500/30'
                          : 'bg-rose-500/15 text-rose-400 border-rose-500/30'
                      }`}
                    >
                      {fw.score}%
                    </span>
                  </div>
                  <div className="space-y-1">
                    <div className="text-2xl font-black text-[var(--text-primary)]">{fw.status}</div>
                    <div className="text-[11px] text-[var(--text-muted)] truncate">{fw.authority}</div>
                  </div>
                  <div className="w-full bg-[var(--bg-elevated)] h-1.5 rounded-full overflow-hidden">
                    <div
                      className={`h-full ${
                        fw.score === 100 ? 'bg-emerald-500' : fw.score >= 60 ? 'bg-amber-500' : 'bg-rose-500'
                      }`}
                      style={{ width: `${fw.score}%` }}
                    />
                  </div>
                  <div className="text-[11px] font-medium text-[var(--text-muted)] flex items-center justify-between">
                    <span>
                      {passedCount} of {totalCount} Clauses Met
                    </span>
                    <span className="text-indigo-400 font-semibold hover:underline">View Details &rarr;</span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* ─── FRAMEWORK SELECTOR & SEARCH BAR ──────────────────────────── */}
          <div className="w-full rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-4 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
            {/* Framework Tabs */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setActiveTab('all')}
                className={`px-3.5 py-1.5 text-xs font-bold rounded-xl transition-all cursor-pointer ${
                  activeTab === 'all'
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-[var(--border-default)]'
                }`}
              >
                All Frameworks
              </button>
              {complianceData.frameworks.map((fw) => (
                <button
                  key={fw.framework_id}
                  type="button"
                  onClick={() => setActiveTab(fw.framework_id)}
                  className={`px-3.5 py-1.5 text-xs font-bold rounded-xl transition-all cursor-pointer ${
                    activeTab === fw.framework_id
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-[var(--border-default)]'
                  }`}
                >
                  {fw.name}
                </button>
              ))}
            </div>

            {/* Status & Search Controls */}
            <div className="flex flex-wrap items-center gap-2.5">
              {/* Status Pills */}
              <div className="flex items-center gap-1 bg-[var(--bg-elevated)] p-1 rounded-xl border border-[var(--border-default)]">
                {(['all', 'PASS', 'WARN', 'FAIL'] as const).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setStatusFilter(st)}
                    className={`px-2.5 py-1 text-[11px] font-bold rounded-lg transition-all cursor-pointer ${
                      statusFilter === st
                        ? 'bg-[var(--bg-card)] text-[var(--text-primary)] shadow-2xs font-black'
                        : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {st === 'all' ? 'All' : st}
                  </button>
                ))}
              </div>

              {/* Keyword Search */}
              <div className="relative min-w-[200px]">
                <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
                <input
                  type="text"
                  placeholder="Filter clauses..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-8 pr-3 py-1.5 text-xs rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)] text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none focus:ring-1 focus:ring-indigo-500"
                />
              </div>
            </div>
          </div>

          {/* ─── CLAUSES MATRIX ACCORDION ─────────────────────────────────── */}
          <div className="space-y-6">
            {filteredFrameworks.map((fw) => (
              <div
                key={fw.framework_id}
                className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] overflow-hidden shadow-xs space-y-0"
              >
                {/* Framework Section Header */}
                <div className="p-5 border-b border-[var(--border-default)] bg-[var(--bg-elevated)]/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2.5">
                      <h2 className="text-base font-black text-[var(--text-primary)] m-0">{fw.name}</h2>
                      <span className="text-[11px] font-mono text-[var(--text-muted)]">({fw.authority})</span>
                    </div>
                    <p className="text-xs text-[var(--text-muted)] m-0">{fw.scope}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-xs font-medium text-[var(--text-secondary)]">
                      {fw.clauses.filter((c) => c.status === 'PASS').length} of {fw.clauses.length} Passed
                    </span>
                    <span
                      className={`text-xs font-bold px-2.5 py-0.5 rounded-full border ${
                        fw.score === 100
                          ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                          : fw.score >= 60
                          ? 'bg-amber-500/10 text-amber-400 border-amber-500/20'
                          : 'bg-rose-500/10 text-rose-400 border-rose-500/20'
                      }`}
                    >
                      {fw.score}%
                    </span>
                  </div>
                </div>

                {/* Clauses List */}
                <div className="divide-y divide-[var(--border-default)]">
                  {fw.clauses.map((clause) => {
                    const isExpanded = !!expandedClauses[clause.clause_id];
                    const isPass = clause.status === 'PASS';
                    const isWarn = clause.status === 'WARN';
                    const isFail = clause.status === 'FAIL';

                    return (
                      <div
                        key={clause.clause_id}
                        className={`transition-colors ${
                          isFail ? 'bg-rose-500/[0.02]' : isWarn ? 'bg-amber-500/[0.02]' : 'hover:bg-[var(--bg-elevated)]/20'
                        }`}
                      >
                        {/* Clause Row Header */}
                        <div
                          onClick={() => toggleClause(clause.clause_id)}
                          className="p-5 flex items-start sm:items-center justify-between gap-4 cursor-pointer select-none"
                        >
                          <div className="flex items-start gap-3.5 min-w-0">
                            {/* Status Icon */}
                            <div className="mt-0.5 sm:mt-0 shrink-0">
                              {isPass ? (
                                <div className="size-7 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 flex items-center justify-center">
                                  <CheckCircle2 size={16} />
                                </div>
                              ) : isWarn ? (
                                <div className="size-7 rounded-lg bg-amber-500/15 border border-amber-500/30 text-amber-400 flex items-center justify-center">
                                  <AlertTriangle size={16} />
                                </div>
                              ) : (
                                <div className="size-7 rounded-lg bg-rose-500/15 border border-rose-500/30 text-rose-400 flex items-center justify-center">
                                  <XCircle size={16} />
                                </div>
                              )}
                            </div>

                            {/* Title & Metadata */}
                            <div className="min-w-0">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="font-mono text-[11px] font-bold px-2 py-0.5 rounded bg-[var(--bg-elevated)] border border-[var(--border-default)] text-[var(--text-secondary)]">
                                  {clause.clause_id}
                                </span>
                                <h3 className="text-sm font-bold text-[var(--text-primary)] m-0">{clause.title}</h3>
                                {clause.is_mandatory ? (
                                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-rose-500/10 text-rose-300 border border-rose-500/20">
                                    Mandatory
                                  </span>
                                ) : (
                                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-indigo-500/10 text-indigo-300 border border-indigo-500/20">
                                    Recommended
                                  </span>
                                )}
                              </div>
                              <p className="text-xs text-[var(--text-muted)] mt-1 mb-0 leading-relaxed">
                                {clause.description}
                              </p>
                            </div>
                          </div>

                          {/* Right Controls */}
                          <div className="flex items-center gap-3 shrink-0">
                            <span className="text-[10px] font-mono text-[var(--text-muted)] hidden md:inline px-2 py-1 rounded bg-[var(--bg-elevated)] border border-[var(--border-subtle)]">
                              {clause.framework_ref}
                            </span>
                            {getStatusBadge(clause.status)}
                            <div className="text-[var(--text-muted)]">
                              {isExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                            </div>
                          </div>
                        </div>

                        {/* Expandable Clause Evidence & Remediation Drawer */}
                        {isExpanded && (
                          <div className="px-5 pb-5 pt-1 space-y-3.5 border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)]/30 text-xs">
                            {/* Evidence Box */}
                            <div>
                              <span className="font-bold text-[var(--text-secondary)]">Firmware Telemetry &amp; Evidence:</span>
                              <div className="p-3 rounded-xl bg-[var(--bg-card)] border border-[var(--border-default)] font-mono text-[11px] text-indigo-300 mt-1.5 shadow-inner">
                                {clause.evidence}
                              </div>
                            </div>

                            {/* Remediation Guidance */}
                            {clause.remediation && (
                              <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-300">
                                <div className="flex items-center gap-1.5 font-bold text-xs text-amber-400 mb-1">
                                  <ShieldCheck size={14} />
                                  <span>Compliance Remediation Action</span>
                                </div>
                                <p className="text-[11px] font-mono leading-relaxed m-0">{clause.remediation}</p>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}

            {totalFilteredClauses === 0 && (
              <div className="p-8 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] text-center text-xs text-[var(--text-muted)]">
                No compliance clauses match your selected filters.
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
