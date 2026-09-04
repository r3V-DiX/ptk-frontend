'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import {
  CaretLeft,
  Cpu,
  ShieldWarning,
  ChartLine,
  ShieldCheck,
  Package,
  FileText,
  DownloadSimple,
  ArrowsClockwise,
  CheckCircle,
  XCircle,
} from '@phosphor-icons/react';

import {
  useFirmwareAudit,
  useFirmwareEntropy,
  useFirmwareFindings,
  useFirmwareMitigations,
  useFirmwareSbom,
} from '@/features/firmware/hooks/useFirmware';
import { firmwareService } from '@/features/firmware/services/firmware.service';
import {
  FirmwareEntropyChart,
  FirmwareMitigationsTable,
  FirmwareFindingsList,
  FirmwareSbomTable,
} from '@/features/firmware/components';

export default function FirmwareAuditDetailPage() {
  const params = useParams();
  const auditId = params?.id as string;

  const [activeTab, setActiveTab] = useState<'findings' | 'entropy' | 'mitigations' | 'sbom'>('findings');

  const { audit, loading: auditLoading, refetch: refetchAudit } = useFirmwareAudit(auditId, { poll: true });
  const { entropy, loading: entropyLoading } = useFirmwareEntropy(auditId);
  const { findings, loading: findingsLoading } = useFirmwareFindings(auditId);
  const { mitigations, loading: mitigationsLoading } = useFirmwareMitigations(auditId);
  const { sbom, loading: sbomLoading } = useFirmwareSbom(auditId);

  const getStatusBadge = (status?: string) => {
    switch (status) {
      case 'completed':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
            <CheckCircle size={14} weight="fill" />
            <span>Audit Complete</span>
          </span>
        );
      case 'extracting':
      case 'analyzing':
      case 'pending':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-purple-500/10 text-purple-400 border border-purple-500/20">
            <div className="w-2 h-2 rounded-full bg-purple-400 animate-pulse" />
            <span className="capitalize">{audit?.current_stage || status}</span>
          </span>
        );
      case 'failed':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-500/10 text-rose-400 border border-rose-500/20">
            <XCircle size={14} weight="fill" />
            <span>Audit Failed</span>
          </span>
        );
      default:
        return null;
    }
  };

  const handleOpenReport = () => {
    firmwareService.downloadReport(auditId, 'html');
  };

  return (
    <div className="space-y-6">
      {/* Top Back Nav & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[var(--border-subtle)]">
        <div className="flex items-center gap-3">
          <Link
            href="/dashboard/firmware"
            className="p-2 text-[var(--text-secondary)] hover:text-[var(--text-primary)] bg-[var(--surface-subtle)] hover:bg-[var(--surface-hover)] border border-[var(--border-subtle)] rounded-lg transition-colors"
          >
            <CaretLeft size={18} />
          </Link>
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="text-lg font-bold text-[var(--text-primary)] font-mono">{auditId}</h1>
              {getStatusBadge(audit?.status)}
            </div>
            <p className="text-xs text-[var(--text-secondary)] mt-0.5">
              Firmware security evaluation, binary hardening posture, and component SBOM
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={() => refetchAudit()}
            className="p-2 text-[var(--text-secondary)] hover:text-[var(--text-primary)] bg-[var(--surface-subtle)] hover:bg-[var(--surface-hover)] border border-[var(--border-subtle)] rounded-lg transition-colors"
            title="Refresh"
          >
            <ArrowsClockwise size={16} />
          </button>

          <button
            onClick={handleOpenReport}
            className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-purple-600 hover:bg-purple-500 rounded-lg shadow transition-colors"
          >
            <FileText size={16} weight="bold" />
            <span>Executive Report</span>
          </button>
        </div>
      </div>

      {/* Progress Bar if in-progress */}
      {audit && (audit.status === 'extracting' || audit.status === 'analyzing' || audit.status === 'pending') && (
        <div className="p-4 rounded-xl bg-purple-500/5 border border-purple-500/20 space-y-2 animate-in fade-in duration-150">
          <div className="flex items-center justify-between text-xs">
            <span className="text-purple-300 font-medium">Stage: {audit.current_stage || 'Processing'}</span>
            <span className="text-purple-400 font-mono font-bold">{audit.progress_percentage}%</span>
          </div>
          <div className="w-full h-2 rounded-full bg-[var(--surface-base)] overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-purple-500 to-indigo-500 transition-all duration-500"
              style={{ width: `${audit.progress_percentage}%` }}
            />
          </div>
        </div>
      )}

      {/* Audit Highlights Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
        <div className="p-4 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border-subtle)]">
          <span className="text-xs text-[var(--text-secondary)]">Risk Score</span>
          <div className="text-xl font-bold text-[var(--text-primary)] mt-1">
            <span
              className={`px-2 py-0.5 rounded-lg text-sm ${
                (audit?.risk_score || 0) >= 70
                  ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                  : (audit?.risk_score || 0) >= 40
                  ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                  : 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
              }`}
            >
              {audit?.risk_score || 0} / 100
            </span>
          </div>
        </div>

        <div className="p-4 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border-subtle)]">
          <span className="text-xs text-[var(--text-secondary)]">Hardcoded Secrets</span>
          <div className="text-xl font-bold text-rose-400 mt-1">{audit?.secrets_count || 0}</div>
        </div>

        <div className="p-4 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border-subtle)]">
          <span className="text-xs text-[var(--text-secondary)]">Mitigations Pass Rate</span>
          <div className="text-xl font-bold text-emerald-400 mt-1">
            {audit?.binary_mitigations_pass_rate || 0}%
          </div>
        </div>

        <div className="p-4 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border-subtle)]">
          <span className="text-xs text-[var(--text-secondary)]">SBOM Components</span>
          <div className="text-xl font-bold text-purple-400 mt-1">{audit?.total_sbom_components || 0}</div>
        </div>
      </div>

      {/* Tabs Navigation */}
      <div className="flex items-center gap-2 border-b border-[var(--border-subtle)] pb-px">
        <button
          onClick={() => setActiveTab('findings')}
          className={`flex items-center gap-2 px-4 py-2.5 text-xs font-semibold border-b-2 transition-all ${
            activeTab === 'findings'
              ? 'border-purple-500 text-purple-400'
              : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
          }`}
        >
          <ShieldWarning size={16} weight={activeTab === 'findings' ? 'fill' : 'regular'} />
          <span>Findings & Secrets ({findings.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('entropy')}
          className={`flex items-center gap-2 px-4 py-2.5 text-xs font-semibold border-b-2 transition-all ${
            activeTab === 'entropy'
              ? 'border-purple-500 text-purple-400'
              : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
          }`}
        >
          <ChartLine size={16} weight={activeTab === 'entropy' ? 'fill' : 'regular'} />
          <span>Block Entropy Map</span>
        </button>

        <button
          onClick={() => setActiveTab('mitigations')}
          className={`flex items-center gap-2 px-4 py-2.5 text-xs font-semibold border-b-2 transition-all ${
            activeTab === 'mitigations'
              ? 'border-purple-500 text-purple-400'
              : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
          }`}
        >
          <ShieldCheck size={16} weight={activeTab === 'mitigations' ? 'fill' : 'regular'} />
          <span>Exploit Mitigations ({mitigations.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('sbom')}
          className={`flex items-center gap-2 px-4 py-2.5 text-xs font-semibold border-b-2 transition-all ${
            activeTab === 'sbom'
              ? 'border-purple-500 text-purple-400'
              : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
          }`}
        >
          <Package size={16} weight={activeTab === 'sbom' ? 'fill' : 'regular'} />
          <span>Software Bill of Materials ({sbom.length})</span>
        </button>
      </div>

      {/* Tab Content Panels */}
      <div className="animate-in fade-in duration-100">
        {activeTab === 'findings' && (
          <FirmwareFindingsList findings={findings} loading={findingsLoading} />
        )}

        {activeTab === 'entropy' && (
          <FirmwareEntropyChart entropyData={entropy} loading={entropyLoading} />
        )}

        {activeTab === 'mitigations' && (
          <FirmwareMitigationsTable mitigations={mitigations} loading={mitigationsLoading} />
        )}

        {activeTab === 'sbom' && (
          <FirmwareSbomTable auditId={auditId} packages={sbom} loading={sbomLoading} />
        )}
      </div>
    </div>
  );
}
