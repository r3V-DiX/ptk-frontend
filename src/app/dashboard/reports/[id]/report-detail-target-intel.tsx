'use client';
// src/app/dashboard/reports/[id]/report-detail-target-intel.tsx
// Authoritative Pentoolkit V2 Target & Attack Surface Intelligence

import React from 'react';
import { Globe, Shield, Server, Activity, Lock, Cpu, CheckCircle2, AlertOctagon } from 'lucide-react';
import { getToolDisplayName } from '@/lib/config/tools';

interface ReportDetailTargetIntelProps {
  target: string;
  tools: string[];
  preset?: string | null;
  scanMode?: string | null;
  totalFindings: number;
  criticalCount: number;
  highCount: number;
  completedAt: string | null | undefined;
}

export function ReportDetailTargetIntel({
  target,
  tools,
  preset,
  scanMode,
  totalFindings,
  criticalCount,
  highCount,
}: ReportDetailTargetIntelProps) {
  // Determine security grade & risk assessment
  let grade = 'A';
  let gradeColor = 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30';
  let riskLabel = 'Low Risk';
  let riskColor = 'text-emerald-400';

  if (criticalCount > 0) {
    grade = 'F';
    gradeColor = 'text-rose-400 bg-rose-500/10 border-rose-500/30';
    riskLabel = 'Critical Risk';
    riskColor = 'text-rose-400';
  } else if (highCount > 2) {
    grade = 'D';
    gradeColor = 'text-orange-400 bg-orange-500/10 border-orange-500/30';
    riskLabel = 'High Risk';
    riskColor = 'text-orange-400';
  } else if (highCount > 0) {
    grade = 'C';
    gradeColor = 'text-amber-400 bg-amber-500/10 border-amber-500/30';
    riskLabel = 'Elevated Risk';
    riskColor = 'text-amber-400';
  } else if (totalFindings > 5) {
    grade = 'B';
    gradeColor = 'text-blue-400 bg-blue-500/10 border-blue-500/30';
    riskLabel = 'Moderate Risk';
    riskColor = 'text-blue-400';
  }

  // Derive target type (IP, Domain, URL)
  const isUrl = target.startsWith('http://') || target.startsWith('https://');
  const isIp = /^(\d{1,3}\.){3}\d{1,3}$/.test(target);
  const targetType = isIp ? 'IPv4 Address' : isUrl ? 'Web Application (URL)' : 'Hostname / FQDN';
  const cleanHost = target.replace(/^https?:\/\//, '').split('/')[0];

  return (
    <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-5 sm:p-7 shadow-xs space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[var(--border-subtle)] pb-5">
        <div>
          <h3 className="text-base font-bold text-[var(--text-primary)] m-0 flex items-center gap-2.5">
            <Globe size={18} className="text-indigo-400" />
            <span>Target Security Profile &amp; Posture</span>
          </h3>
          <p className="text-xs text-[var(--text-muted)] mt-1 m-0">
            Comprehensive telemetry and perimeter asset analysis
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="text-right">
            <div className="text-[11px] uppercase tracking-wider font-bold text-[var(--text-muted)]">
              Security Grade
            </div>
            <div className={`text-xs font-bold ${riskColor}`}>{riskLabel}</div>
          </div>
          <div
            className={`size-12 rounded-2xl border flex items-center justify-center text-xl font-black font-mono shadow-xs ${gradeColor}`}
          >
            {grade}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] space-y-1.5">
          <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
            <Server size={14} className="text-indigo-400" />
            <span>Asset Scope</span>
          </div>
          <div className="text-sm font-bold font-mono text-[var(--text-primary)] truncate" title={cleanHost}>
            {cleanHost}
          </div>
          <div className="text-[11px] text-[var(--text-secondary)]">{targetType}</div>
        </div>

        <div className="p-4 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] space-y-1.5">
          <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
            <Lock size={14} className="text-emerald-400" />
            <span>Transport Protocol</span>
          </div>
          <div className="text-sm font-bold font-mono text-[var(--text-primary)]">
            {target.startsWith('http://') ? 'HTTP (Port 80)' : 'HTTPS / TLS (Port 443)'}
          </div>
          <div className="text-[11px] text-emerald-400 font-semibold flex items-center gap-1">
            <CheckCircle2 size={12} />
            <span>Encrypted Surface</span>
          </div>
        </div>

        <div className="p-4 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] space-y-1.5">
          <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
            <Activity size={14} className="text-violet-400" />
            <span>Scan Profile</span>
          </div>
          <div className="text-sm font-bold text-[var(--text-primary)] capitalize">
            {preset || 'Comprehensive Audit'}
          </div>
          <div className="text-[11px] text-[var(--text-secondary)] font-mono">
            Mode: {scanMode || 'Autonomous'}
          </div>
        </div>

        <div className="p-4 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] space-y-1.5">
          <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
            <Cpu size={14} className="text-amber-400" />
            <span>Active Tool Arsenal</span>
          </div>
          <div className="text-sm font-bold font-mono text-[var(--text-primary)]">
            {tools.length} Scanner Engine{tools.length !== 1 ? 's' : ''}
          </div>
          <div className="text-[11px] text-[var(--text-muted)] truncate">
            {tools.map((t) => getToolDisplayName(t)).join(', ') || 'Custom'}
          </div>
        </div>
      </div>
    </div>
  );
}
