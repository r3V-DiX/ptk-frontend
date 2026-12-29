'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { Skeleton, SkeletonContainer } from '@/lib/ui/Skeleton';
import {
  ShieldCheck,
  RefreshCw,
  Search,
} from 'lucide-react';
import { firmwareService } from '@/features/firmware/services/firmware.service';
import {
  AuditSelector,
  FirmwareEmptyState,
  FirmwareUploadModal,
  ComplianceKpiCards,
  ComplianceFrameworkCard,
} from '@/features/firmware/components';
import { extractApiError } from '@/lib/utils/api-error';
import { ErrorRetryBanner } from '@/components/ui/ErrorRetryBanner';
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
  const [loadError, setLoadError] = useState<string | null>(null);
  const [complianceError, setComplianceError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [selectedFrameworkId, setSelectedFrameworkId] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [search, setSearch] = useState<string>('');
  const [expandedClauses, setExpandedClauses] = useState<Record<string, boolean>>({});
  const [uploadOpen, setUploadOpen] = useState<boolean>(false);

  // 1. Fetch completed audits and assets on mount
  const loadData = () => {
    setLoading(true);
    setLoadError(null);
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
      .catch((err: unknown) => {
        setAudits([]);
        setAssets([]);
        setSelectedAuditId('');
        setLoadError(extractApiError(err, 'Failed to load firmware audits. Please try again.'));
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
    setComplianceError(null);
    firmwareService
      .getCompliance(auditId)
      .then((data: FirmwareComplianceMatrix) => {
        setComplianceMatrix(data);
        setComplianceError(null);
      })
      .catch((err: unknown) => {
        setComplianceMatrix(null);
        setComplianceError(extractApiError(err, 'Failed to evaluate regulatory compliance matrix. Please try again.'));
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
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-primary)] shadow-2xs transition-colors cursor-pointer disabled:opacity-50"
            title="Recalculate Compliance"
          >
            <RefreshCw size={13} className={refreshing ? 'animate-spin text-indigo-400' : 'text-[var(--text-muted)]'} />
            <span>Recalculate</span>
          </button>
        </div>
      </div>

      {loadError ? (
        <ErrorRetryBanner
          error={loadError}
          title="Failed to load firmware audits"
          onRetry={loadData}
          retryLabel="Retry Loading Audits"
        />
      ) : !loading && audits.length === 0 ? (
        <FirmwareEmptyState
          icon={ShieldCheck}
          title="No Completed Audits Found"
          description="Upload a firmware binary or container image to evaluate compliance against EU CRA, NIST IR 8259A, ETSI EN 303 645, OWASP IoT Top 10, ISA/IEC 62443, and ISO 27402."
          actionLabel="Upload Firmware Image"
          onUploadClick={() => setUploadOpen(true)}
        />
      ) : (
        <>
          {complianceError && (
            <ErrorRetryBanner
              error={complianceError}
              title="Failed to evaluate regulatory compliance"
              onRetry={() => {
                if (selectedAuditId) fetchCompliance(selectedAuditId);
                else loadData();
              }}
              retryLabel="Retry Evaluation"
            />
          )}

          {/* ── 2. KPI Score Cards ────────────────────────────────────────── */}
          <ComplianceKpiCards complianceMatrix={complianceMatrix} loading={loading} />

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
                className={`px-3 py-1.5 text-[11px] font-semibold rounded-lg transition-all cursor-pointer ${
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
                  className={`px-3 py-1.5 text-[11px] font-semibold rounded-lg transition-all cursor-pointer ${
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
            <SkeletonContainer label="Loading compliance frameworks" className="space-y-4">
              {[0, 1, 2].map((i) => (
                <div key={i} className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-5 space-y-3">
                  <div className="flex items-center justify-between gap-4">
                    <Skeleton width={200} height={16} />
                    <Skeleton width={76} height={22} radius={999} />
                  </div>
                  <Skeleton width="100%" height={12} />
                </div>
              ))}
            </SkeletonContainer>
          ) : filteredFrameworks.length === 0 ? (
            <div className="p-12 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] text-center text-xs text-[var(--text-muted)] font-mono">
              No compliance frameworks or clauses matched the selected filters.
            </div>
          ) : (
            <div className="space-y-6">
              {filteredFrameworks.map((fw) => (
                <ComplianceFrameworkCard
                  key={fw.framework_id}
                  framework={fw}
                  expandedClauses={expandedClauses}
                  onToggleClause={toggleClauseExpand}
                />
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
