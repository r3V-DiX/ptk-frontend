'use client';

import React, { useState, useEffect, useMemo } from 'react';
import {
  ShieldCheck,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  RefreshCw,
  Search,
  ChevronDown,
  ChevronUp,
  Shield,
  ShieldAlert,
  Activity,
} from 'lucide-react';
import { firmwareService } from '@/features/firmware/services/firmware.service';
import { AuditSelector, FirmwareEmptyState, FirmwareUploadModal } from '@/features/firmware/components';
import type {
  FirmwareAsset,
  FirmwareAudit,
  FirmwareComplianceMatrix,
} from '@/features/firmware/types';

export default function FirmwareCompliancePage() {
  const [audits, setAudits] = useState<FirmwareAudit[]>([]);
  const [assets, setAssets] = useState<FirmwareAsset[]>([]);
  const [selectedAuditId, setSelectedAuditId] = useState<string>('');
  const [complianceMatrix, setComplianceMatrix] = useState<FirmwareComplianceMatrix | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [selectedFrameworkId, setSelectedFrameworkId] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [search, setSearch] = useState<string>('');
  const [expandedClauses, setExpandedClauses] = useState<Record<string, boolean>>({});
  const [uploadOpen, setUploadOpen] = useState<boolean>(false);

  // 1. Fetch completed audits and assets on mount
  const loadData = () => {
    setLoading(true);
    Promise.all([
      firmwareService.listAudits({ status: 'completed' }),
      firmwareService.listAssets().catch(() => []),
    ])
      .then(([auditsRes, assetsRes]) => {
        setAudits(auditsRes);
        setAssets(assetsRes);
        if (auditsRes.length > 0) {
          setSelectedAuditId((prev) => (prev && auditsRes.some((a) => a.id === prev) ? prev : auditsRes[0].id));
        } else {
          setSelectedAuditId('');
        }
      })
      .catch(() => {
        setAudits([]);
        setAssets([]);
        setSelectedAuditId('');
      })
      .finally(() => {
        setLoading(false);
      });
  };

  useEffect(() => {
    loadData();
  }, []);

  // 2. Fetch compliance evaluation when selected audit changes
  const fetchCompliance = (auditId: string) => {
    if (!auditId) {
      setComplianceMatrix(null);
      return;
    }
    setLoading(true);
    firmwareService
      .getCompliance(auditId)
      .then((data: FirmwareComplianceMatrix) => {
        setComplianceMatrix(data);
      })
      .catch(() => {
        setComplianceMatrix(null);
      })
      .finally(() => {
        setLoading(false);
        setRefreshing(false);
      });
  };

  useEffect(() => {
    if (selectedAuditId) {
      fetchCompliance(selectedAuditId);
    } else {
      setComplianceMatrix(null);
    }
  }, [selectedAuditId]);

  const handleRefresh = () => {
    if (selectedAuditId) {
      setRefreshing(true);
      fetchCompliance(selectedAuditId);
    }
  };

  const toggleClauseExpand = (clauseId: string) => {
    setExpandedClauses((prev) => ({
      ...prev,
      [clauseId]: !prev[clauseId],
    }));
  };

  // Filter frameworks and clauses based on search and selected tabs
  const filteredFrameworks = useMemo(() => {
    if (!complianceMatrix) return [];

    let frameworks = complianceMatrix.frameworks;
    if (selectedFrameworkId !== 'all') {
      frameworks = frameworks.filter((f) => f.framework_id === selectedFrameworkId);
    }

    return frameworks.map((fw) => {
      const q = search.toLowerCase();
      const filteredClauses = fw.clauses.filter((c) => {
        const matchesStatus = statusFilter === 'all' || c.status.toUpperCase() === statusFilter.toUpperCase();
        const matchesSearch =
          !search ||
          c.title.toLowerCase().includes(q) ||
          c.clause_id.toLowerCase().includes(q) ||
          c.framework_ref.toLowerCase().includes(q) ||
          c.description.toLowerCase().includes(q) ||
          c.evidence.toLowerCase().includes(q) ||
          (c.non_compliant_items && c.non_compliant_items.some((item) => item.toLowerCase().includes(q)));

        return matchesStatus && matchesSearch;
      });

      return {
        ...fw,
        clauses: filteredClauses,
      };
    });
  }, [complianceMatrix, selectedFrameworkId, statusFilter, search]);

  const totalClausesCount = complianceMatrix?.summary?.total_clauses ?? 0;
  const passedCount = complianceMatrix?.summary?.passed_clauses ?? 0;
  const failedCount = complianceMatrix?.summary?.failed_clauses ?? 0;
  const warnCount = complianceMatrix?.summary?.warn_clauses ?? 0;
  const overallScore = complianceMatrix?.overall_readiness_score ?? 0;

  return (
    <div className="flex flex-col gap-6 w-full pb-20">
      {/* ── 1. Top Header Card ────────────────────────────────────────── */}
      <div className="w-full rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-6 sm:p-7 shadow-xs flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
        <div className="space-y-1.5">
          <div className="flex items-center gap-3">
            <div className="size-10 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-md shadow-indigo-500/25 flex items-center justify-center shrink-0">
              <ShieldCheck size={20} strokeWidth={2.4} />
            </div>
            <div>
              <div className="flex items-center gap-2.5 flex-wrap">
                <h1 className="text-2xl sm:text-[28px] font-black tracking-tight text-[var(--text-primary)] m-0">
                  Regulatory Compliance Matrix
                </h1>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                  6 Frameworks Active
                </span>
              </div>
              <p className="text-xs sm:text-[13px] text-[var(--text-muted)] m-0 pt-0.5">
                Dynamic clause-level auditing for EU CRA, NIST IR 8259A, ETSI EN 303 645, OWASP IoT, ISA/IEC 62443, and ISO 27402.
              </p>
            </div>
          </div>
        </div>

        {/* Audit Selector & Actions */}
        <div className="flex flex-wrap items-center gap-3 self-start lg:self-auto">
          {audits.length > 0 && (
            <AuditSelector
              audits={audits}
              assets={assets}
              selectedAuditId={selectedAuditId}
              onSelectAuditId={setSelectedAuditId}
            />
          )}

          <button
            type="button"
            onClick={handleRefresh}
            disabled={refreshing || loading}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-primary)] shadow-2xs transition-colors cursor-pointer disabled:opacity-50"
            title="Recalculate Compliance"
          >
            <RefreshCw size={13} className={refreshing ? 'animate-spin text-indigo-400' : 'text-[var(--text-muted)]'} />
            <span>Recalculate</span>
          </button>
        </div>
      </div>

      {!loading && audits.length === 0 ? (
        <FirmwareEmptyState
          icon={ShieldCheck}
          title="No Completed Audits Found"
          description="Upload a firmware binary or container image to evaluate compliance against EU CRA, NIST IR 8259A, ETSI EN 303 645, OWASP IoT Top 10, ISA/IEC 62443, and ISO 27402."
          actionLabel="Upload Firmware Image"
          onUploadClick={() => setUploadOpen(true)}
        />
      ) : (
        <>
          {/* ── 2. KPI Score Cards ────────────────────────────────────────── */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 sm:gap-5">
            {/* Overall Readiness Score */}
            <div className="p-5 sm:p-6 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col justify-between space-y-4 hover:border-indigo-500/40 transition-all">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="size-9 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-md shadow-indigo-500/25 flex items-center justify-center shrink-0">
                    <Activity size={18} strokeWidth={2.2} />
              </div>
              <div>
                <span className="text-sm font-bold text-[var(--text-primary)] block">Readiness Score</span>
                <span className="text-[11px] text-[var(--text-muted)]">Across 6 standards</span>
              </div>
            </div>
            <span
              className={`text-xs font-mono font-bold px-2.5 py-1 rounded-md border ${
                overallScore >= 80
                  ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                  : overallScore >= 50
                  ? 'bg-amber-500/10 text-amber-400 border-amber-500/20'
                  : 'bg-rose-500/10 text-rose-400 border-rose-500/20'
              }`}
            >
              {complianceMatrix?.readiness_status || 'Evaluating'}
            </span>
          </div>

          <div>
            <div className="flex items-baseline justify-between mb-2">
              <div className="text-3xl sm:text-[34px] font-black tracking-tight text-[var(--text-primary)] tabular-nums">
                {loading ? '...' : `${overallScore}%`}
              </div>
              <span className="text-xs text-[var(--text-muted)]">
                Status: <strong className="text-[var(--text-secondary)]">{overallScore >= 80 ? 'Ready' : 'Remediation Needed'}</strong>
              </span>
            </div>
            <div className="h-2 w-full rounded-full bg-[var(--bg-elevated)] overflow-hidden border border-[var(--border-subtle)]">
              <div
                className={`h-full transition-all duration-300 ${
                  overallScore >= 80
                    ? 'bg-gradient-to-r from-emerald-500 to-teal-400 shadow-sm shadow-emerald-500/50'
                    : overallScore >= 50
                    ? 'bg-gradient-to-r from-amber-500 to-orange-500 shadow-sm shadow-amber-500/50'
                    : 'bg-gradient-to-r from-rose-500 to-pink-500 shadow-sm shadow-rose-500/50'
                }`}
                style={{ width: `${Math.min(100, Math.max(4, overallScore))}%` }}
              />
            </div>
          </div>

          <div className="flex items-center justify-between text-xs font-mono text-[var(--text-muted)] pt-3 border-t border-[var(--border-subtle)]">
            <span>Clauses Evaluated</span>
            <strong className="text-[var(--text-primary)]">{totalClausesCount} Rules</strong>
          </div>
        </div>

        {/* Passed Clauses */}
        <div className="p-5 sm:p-6 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col justify-between space-y-4 hover:border-emerald-500/40 transition-all">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="size-9 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-md shadow-emerald-500/25 flex items-center justify-center shrink-0">
                <CheckCircle2 size={18} strokeWidth={2.2} />
              </div>
              <div>
                <span className="text-sm font-bold text-[var(--text-primary)] block">Compliant Clauses</span>
                <span className="text-[11px] text-[var(--text-muted)]">Passing verification</span>
              </div>
            </div>
            <span className="text-xs font-mono font-bold px-2.5 py-1 rounded-md bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              Passed
            </span>
          </div>

          <div className="text-3xl sm:text-[34px] font-black tracking-tight text-emerald-400 tabular-nums">
            {loading ? '...' : passedCount}
          </div>

          <div className="flex items-center justify-between text-xs font-mono text-[var(--text-muted)] pt-3 border-t border-[var(--border-subtle)]">
            <span>Pass Percentage</span>
            <strong className="text-emerald-400">
              {totalClausesCount > 0 ? `${Math.round((passedCount / totalClausesCount) * 100)}%` : '0%'}
            </strong>
          </div>
        </div>

        {/* Failed Clauses */}
        <div className="p-5 sm:p-6 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col justify-between space-y-4 hover:border-rose-500/40 transition-all">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="size-9 rounded-xl bg-gradient-to-br from-rose-500 to-pink-600 text-white shadow-md shadow-rose-500/25 flex items-center justify-center shrink-0">
                <XCircle size={18} strokeWidth={2.2} />
              </div>
              <div>
                <span className="text-sm font-bold text-[var(--text-primary)] block">Violations &amp; Fails</span>
                <span className="text-[11px] text-[var(--text-muted)]">Non-compliant checks</span>
              </div>
            </div>
            <span
              className={`text-xs font-mono font-bold px-2.5 py-1 rounded-md border ${
                failedCount > 0
                  ? 'bg-rose-500/10 text-rose-400 border-rose-500/20'
                  : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
              }`}
            >
              {failedCount > 0 ? 'Action Needed' : 'Zero Fails'}
            </span>
          </div>

          <div className="text-3xl sm:text-[34px] font-black tracking-tight text-rose-400 tabular-nums">
            {loading ? '...' : failedCount}
          </div>

          <div className="flex items-center justify-between text-xs font-mono text-[var(--text-muted)] pt-3 border-t border-[var(--border-subtle)]">
            <span>Mandatory Gaps</span>
            <strong className="text-rose-400">{failedCount} Clauses Blocked</strong>
          </div>
        </div>

        {/* Warnings & Recommendations */}
        <div className="p-5 sm:p-6 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col justify-between space-y-4 hover:border-amber-500/40 transition-all">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="size-9 rounded-xl bg-gradient-to-br from-amber-500 to-orange-600 text-white shadow-md shadow-amber-500/25 flex items-center justify-center shrink-0">
                <AlertTriangle size={18} strokeWidth={2.2} />
              </div>
              <div>
                <span className="text-sm font-bold text-[var(--text-primary)] block">Warnings &amp; Advisory</span>
                <span className="text-[11px] text-[var(--text-muted)]">Partial compliance</span>
              </div>
            </div>
            <span className="text-xs font-mono font-bold px-2.5 py-1 rounded-md bg-amber-500/10 text-amber-400 border border-amber-500/20">
              Advisory
            </span>
          </div>

          <div className="text-3xl sm:text-[34px] font-black tracking-tight text-amber-400 tabular-nums">
            {loading ? '...' : warnCount}
          </div>

          <div className="flex items-center justify-between text-xs font-mono text-[var(--text-muted)] pt-3 border-t border-[var(--border-subtle)]">
            <span>Recommended Actions</span>
            <strong className="text-amber-400">{warnCount} Items</strong>
          </div>
        </div>
      </div>

      {/* ── 3. Search & Framework Filter Bar ──────────────────────────── */}
      <div className="p-4 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-3.5">
        <div className="relative flex-1 min-w-[220px] max-w-md">
          <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
          <input
            type="text"
            placeholder="Search clauses, non-compliant files, or CWEs..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 text-xs rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)] text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none focus:border-indigo-500 transition-all font-mono"
          />
        </div>

        {/* Framework Tabs */}
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setSelectedFrameworkId('all')}
            className={`px-2.5 py-1 text-[11px] font-semibold rounded-lg transition-all cursor-pointer ${
              selectedFrameworkId === 'all'
                ? 'bg-gradient-to-r from-indigo-500 to-violet-600 text-white shadow-xs'
                : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-[var(--border-default)]'
            }`}
          >
            All Frameworks (6)
          </button>
          {complianceMatrix?.frameworks.map((fw) => (
            <button
              key={fw.framework_id}
              type="button"
              onClick={() => setSelectedFrameworkId(fw.framework_id)}
              className={`px-2.5 py-1 text-[11px] font-semibold rounded-lg transition-all cursor-pointer ${
                selectedFrameworkId === fw.framework_id
                  ? 'bg-gradient-to-r from-indigo-500 to-violet-600 text-white shadow-xs'
                  : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-[var(--border-default)]'
              }`}
            >
              {fw.name.split('(')[0].trim()}
            </button>
          ))}
        </div>

        {/* Status Filter */}
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-1.5 text-xs font-mono font-semibold rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)] text-[var(--text-primary)] focus:outline-none focus:border-indigo-500 transition-colors shrink-0"
        >
          <option value="all">All Statuses</option>
          <option value="FAIL">Failed Only (Violations)</option>
          <option value="PASS">Passed Only</option>
          <option value="WARN">Warnings Only</option>
        </select>
      </div>

      {/* ── 4. Detailed Regulatory Frameworks Accordion ───────────────── */}
      {loading ? (
        <div className="p-12 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col items-center justify-center gap-3">
          <div className="size-6 border-2 border-indigo-500/30 border-t-indigo-500 rounded-full animate-spin" />
          <span className="text-xs font-mono text-[var(--text-muted)]">
            Evaluating regulatory clauses and mapping non-compliant binaries...
          </span>
        </div>
      ) : filteredFrameworks.length === 0 ? (
        <div className="p-12 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] text-center text-xs text-[var(--text-muted)] font-mono">
          No compliance frameworks or clauses matched the selected filters.
        </div>
      ) : (
        <div className="space-y-6">
          {filteredFrameworks.map((fw) => (
            <div
              key={fw.framework_id}
              className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs overflow-hidden"
            >
              {/* Framework Header Banner */}
              <div className="p-5 sm:p-6 border-b border-[var(--border-default)] bg-[var(--bg-elevated)]/30 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-3 flex-wrap">
                    <div className="size-8 rounded-xl bg-indigo-500/15 text-indigo-400 flex items-center justify-center shrink-0">
                      <Shield size={16} strokeWidth={2.4} />
                    </div>
                    <h3 className="text-base font-bold text-[var(--text-primary)] m-0">{fw.name}</h3>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-xs font-mono font-bold border ${
                        fw.score === 100
                          ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                          : fw.score >= 60
                          ? 'bg-amber-500/10 text-amber-400 border-amber-500/20'
                          : 'bg-rose-500/10 text-rose-400 border-rose-500/20'
                      }`}
                    >
                      {fw.score}% Compliant ({fw.status})
                    </span>
                  </div>
                  <p className="text-xs text-[var(--text-muted)] font-mono mt-1 m-0">
                    Authority: <strong className="text-[var(--text-secondary)]">{fw.authority}</strong> · Scope: {fw.scope}
                  </p>
                </div>

                <div className="flex items-center gap-2 font-mono text-xs text-[var(--text-muted)]">
                  <span>{fw.clauses.filter((c) => c.status === 'PASS').length} / {fw.clauses.length} Passed</span>
                </div>
              </div>

              {/* Clauses List */}
              <div className="divide-y divide-[var(--border-subtle)]">
                {fw.clauses.length === 0 ? (
                  <div className="p-6 text-center text-xs text-[var(--text-muted)] font-mono">
                    No clauses matched current search/status filters for this framework.
                  </div>
                ) : (
                  fw.clauses.map((clause) => {
                    const isPass = clause.status === 'PASS';
                    const isFail = clause.status === 'FAIL';
                    const isExpanded = !!expandedClauses[clause.clause_id];
                    const hasNonCompliantFiles = clause.non_compliant_items && clause.non_compliant_items.length > 0;

                    return (
                      <div
                        key={clause.clause_id}
                        className={`transition-colors ${
                          isFail ? 'bg-rose-500/[0.02]' : isPass ? '' : 'bg-amber-500/[0.02]'
                        }`}
                      >
                        {/* Clause Row */}
                        <div
                          onClick={() => toggleClauseExpand(clause.clause_id)}
                          className="p-5 flex items-start justify-between gap-4 cursor-pointer select-none hover:bg-[var(--bg-elevated)]/40 transition-colors"
                        >
                          <div className="flex items-start gap-3.5 min-w-0">
                            <div className="mt-0.5 shrink-0">
                              {isPass ? (
                                <CheckCircle2 size={18} className="text-emerald-400" />
                              ) : isFail ? (
                                <XCircle size={18} className="text-rose-400" />
                              ) : (
                                <AlertTriangle size={18} className="text-amber-400" />
                              )}
                            </div>

                            <div className="min-w-0 space-y-1">
                              <div className="flex items-center gap-2.5 flex-wrap">
                                <span className="text-xs font-mono font-bold px-2 py-0.5 rounded-md bg-[var(--bg-elevated)] text-indigo-400 border border-[var(--border-default)]">
                                  {clause.clause_id}
                                </span>
                                <h4 className="text-sm font-bold text-[var(--text-primary)] m-0">{clause.title}</h4>
                                <span className="text-[10px] font-mono text-[var(--text-muted)]">
                                  [{clause.framework_ref}]
                                </span>
                              </div>
                              <p className="text-xs text-[var(--text-muted)] m-0 leading-relaxed">
                                {clause.description}
                              </p>

                              {/* Direct Evidence preview */}
                              <div className="text-[11px] font-mono text-[var(--text-secondary)] pt-0.5">
                                <strong className="text-[var(--text-muted)]">Evidence: </strong>
                                <span className={isFail ? 'text-rose-300' : 'text-emerald-300'}>{clause.evidence}</span>
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-3 shrink-0 pt-0.5">
                            <span
                              className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-md border ${
                                isPass
                                  ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                                  : isFail
                                  ? 'bg-rose-500/15 text-rose-400 border-rose-500/30'
                                  : 'bg-amber-500/15 text-amber-400 border-amber-500/30'
                              }`}
                            >
                              {clause.status}
                            </span>
                            <div className="text-[var(--text-muted)]">
                              {isExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                            </div>
                          </div>
                        </div>

                        {/* Expandable Non-Compliant Files & Remediation Drawer */}
                        {isExpanded && (
                          <div className="px-5 pb-5 pt-2 border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)]/30 space-y-3.5 text-xs">
                            {/* Non-compliant Files Itemization */}
                            {hasNonCompliantFiles && (
                              <div className="space-y-1.5">
                                <div className="flex items-center gap-2 font-bold text-rose-400 text-xs">
                                  <ShieldAlert size={14} />
                                  <span>Specific Non-Compliant Binaries / Files ({clause.non_compliant_items!.length}):</span>
                                </div>
                                <div className="p-3 rounded-xl bg-[var(--bg-card)] border border-rose-500/20 space-y-1.5 shadow-inner">
                                  {clause.non_compliant_items!.map((item, iIdx) => (
                                    <div key={iIdx} className="flex items-center gap-2 font-mono text-[11px] text-rose-300">
                                      <span className="size-1.5 rounded-full bg-rose-400 shrink-0" />
                                      <span className="truncate">{item}</span>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}

                            {/* Remediation Guidance */}
                            {clause.remediation && (
                              <div className="rounded-xl border border-indigo-500/30 bg-indigo-500/5 overflow-hidden shadow-xs">
                                <div className="px-3.5 py-2 bg-indigo-500/10 border-b border-indigo-500/20 flex items-center gap-2">
                                  <div className="size-5 rounded-md bg-indigo-600 text-white flex items-center justify-center shrink-0 shadow-xs">
                                    <ShieldCheck size={13} strokeWidth={2.5} />
                                  </div>
                                  <span className="font-mono font-bold text-xs text-indigo-700 dark:text-indigo-300 tracking-wide uppercase">
                                    Actionable Regulatory Remediation Guidance
                                  </span>
                                </div>
                                <div className="p-3.5 bg-[var(--bg-card)]">
                                  <p className="text-xs text-[var(--text-primary)] font-normal leading-relaxed m-0 whitespace-pre-wrap">
                                    {clause.remediation}
                                  </p>
                                </div>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          ))}
        </div>
      )}
        </>
      )}

      {/* Upload Modal */}
      <FirmwareUploadModal
        open={uploadOpen}
        onClose={() => setUploadOpen(false)}
        onSuccess={loadData}
      />
    </div>
  );
}
