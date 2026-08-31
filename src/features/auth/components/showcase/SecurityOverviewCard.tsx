'use client';

import React, { useState, useEffect } from 'react';
import { 
  Globe, 
  Layers, 
  AlertTriangle, 
  ShieldAlert, 
  CheckCircle2, 
  Sparkles, 
  ChevronDown, 
  ChevronRight,
  Shield,
  ExternalLink,
  Server,
  Code2
} from 'lucide-react';

interface MetricData {
  assetsScanned: string;
  assetsChange: string;
  findings: string;
  findingsChange: string;
  critical: string;
  criticalChange: string;
  resolved: string;
  resolvedChange: string;
}

const TIMEFRAME_DATA: Record<string, MetricData> = {
  'Last 24 hours': {
    assetsScanned: '842',
    assetsChange: '↑ 8%',
    findings: '184',
    findingsChange: '↑ 4%',
    critical: '3',
    criticalChange: '↓ 50%',
    resolved: '48',
    resolvedChange: '↑ 14%',
  },
  'Last 7 days': {
    assetsScanned: '1,248',
    assetsChange: '↑ 18%',
    findings: '312',
    findingsChange: '↑ 12%',
    critical: '7',
    criticalChange: '↓ 22%',
    resolved: '152',
    resolvedChange: '↑ 38%',
  },
  'Last 30 days': {
    assetsScanned: '4,890',
    assetsChange: '↑ 32%',
    findings: '1,040',
    findingsChange: '↑ 19%',
    critical: '24',
    criticalChange: '↓ 15%',
    resolved: '610',
    resolvedChange: '↑ 52%',
  },
};

const TARGET_ROWS = [
  {
    target: 'api.example.com',
    type: 'API',
    typeIcon: Code2,
    risk: 'Critical',
    riskColor: 'bg-red-500/10 text-red-400 border-red-500/20',
    status: '2 new',
    statusDot: 'bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.8)]',
    isPulsing: true,
    updated: '2h ago',
  },
  {
    target: 'app.example.com',
    type: 'Web App',
    typeIcon: Globe,
    risk: 'High',
    riskColor: 'bg-orange-500/10 text-orange-400 border-orange-500/20',
    status: '1 new',
    statusDot: 'bg-orange-400 shadow-[0_0_8px_rgba(251,146,60,0.8)]',
    isPulsing: true,
    updated: '4h ago',
  },
  {
    target: 'payments.example.com',
    type: 'Infrastructure',
    typeIcon: Server,
    risk: 'Medium',
    riskColor: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
    status: 'Clean',
    statusDot: 'bg-emerald-400',
    isPulsing: false,
    updated: '6h ago',
  },
  {
    target: 'auth.example.com',
    type: 'API',
    typeIcon: Code2,
    risk: 'Low',
    riskColor: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
    status: 'Clean',
    statusDot: 'bg-emerald-400',
    isPulsing: false,
    updated: '8h ago',
  },
];

export function SecurityOverviewCard() {
  const [selectedTimeframe, setSelectedTimeframe] = useState('Last 7 days');
  const [timeframeOpen, setTimeframeOpen] = useState(false);
  const [showInsightsModal, setShowInsightsModal] = useState(false);
  const [activeScanIndex, setActiveScanIndex] = useState(0);

  const metrics = TIMEFRAME_DATA[selectedTimeframe];

  // Cycling simulation indicator
  useEffect(() => {
    const interval = setInterval(() => {
      setActiveScanIndex((prev) => (prev + 1) % TARGET_ROWS.length);
    }, 4000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="auth-overview-card w-full max-w-[560px] p-4 sm:p-5 select-none">
      {/* Laser / Radar Scan Sweep Line */}
      <div className="auth-radar-sweep" />

      {/* Card Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <span className="text-sm font-semibold text-white tracking-tight">
            Security overview
          </span>
          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-[10px] font-medium text-indigo-300">
            <span className="h-1.5 w-1.5 rounded-full bg-indigo-400 animate-pulse" />
            Live
          </span>
        </div>

        {/* Timeframe Dropdown */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setTimeframeOpen(!timeframeOpen)}
            className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-800/80 hover:bg-slate-800 border border-slate-700/80 text-xs font-medium text-slate-300 hover:text-white transition-all cursor-pointer shadow-sm"
          >
            <span>{selectedTimeframe}</span>
            <ChevronDown size={13} className={`text-slate-400 transition-transform duration-200 ${timeframeOpen ? 'rotate-180' : ''}`} />
          </button>

          {timeframeOpen && (
            <div className="absolute right-0 mt-1.5 w-36 rounded-lg bg-slate-900/95 backdrop-blur-md border border-slate-700/90 shadow-xl py-1 z-30 animate-in fade-in zoom-in-95 duration-150">
              {Object.keys(TIMEFRAME_DATA).map((tf) => (
                <button
                  key={tf}
                  type="button"
                  onClick={() => {
                    setSelectedTimeframe(tf);
                    setTimeframeOpen(false);
                  }}
                  className={`w-full text-left px-3 py-1.5 text-xs transition-colors cursor-pointer ${
                    selectedTimeframe === tf 
                      ? 'bg-indigo-600/30 text-indigo-300 font-semibold' 
                      : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
                  }`}
                >
                  {tf}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Top 4 Stat Metric Cards */}
      <div className="grid grid-cols-4 gap-2 sm:gap-2.5 mb-4">
        {/* Assets scanned */}
        <div className="bg-slate-900/70 border border-slate-800/90 rounded-xl p-2 sm:p-2.5 flex flex-col justify-between hover:border-slate-700 transition-colors">
          <div className="flex items-center justify-between mb-1">
            <div className="h-6 w-6 rounded-md bg-indigo-500/15 border border-indigo-500/30 flex items-center justify-center text-indigo-400">
              <Layers size={13} />
            </div>
          </div>
          <div>
            <div className="text-[10px] sm:text-[11px] font-medium text-slate-400 truncate">
              Assets scanned
            </div>
            <div className="flex items-baseline gap-1 mt-0.5">
              <span className="text-base sm:text-lg font-bold text-white tracking-tight">
                {metrics.assetsScanned}
              </span>
              <span className="text-[9px] sm:text-[10px] font-medium text-emerald-400">
                {metrics.assetsChange}
              </span>
            </div>
          </div>
        </div>

        {/* Findings */}
        <div className="bg-slate-900/70 border border-slate-800/90 rounded-xl p-2 sm:p-2.5 flex flex-col justify-between hover:border-slate-700 transition-colors">
          <div className="flex items-center justify-between mb-1">
            <div className="h-6 w-6 rounded-md bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400">
              <AlertTriangle size={13} />
            </div>
          </div>
          <div>
            <div className="text-[10px] sm:text-[11px] font-medium text-slate-400 truncate">
              Findings
            </div>
            <div className="flex items-baseline gap-1 mt-0.5">
              <span className="text-base sm:text-lg font-bold text-white tracking-tight">
                {metrics.findings}
              </span>
              <span className="text-[9px] sm:text-[10px] font-medium text-amber-400">
                {metrics.findingsChange}
              </span>
            </div>
          </div>
        </div>

        {/* Critical */}
        <div className="bg-slate-900/70 border border-slate-800/90 rounded-xl p-2 sm:p-2.5 flex flex-col justify-between hover:border-slate-700 transition-colors">
          <div className="flex items-center justify-between mb-1">
            <div className="h-6 w-6 rounded-md bg-red-500/15 border border-red-500/30 flex items-center justify-center text-red-400">
              <ShieldAlert size={13} />
            </div>
          </div>
          <div>
            <div className="text-[10px] sm:text-[11px] font-medium text-slate-400 truncate">
              Critical
            </div>
            <div className="flex items-baseline gap-1 mt-0.5">
              <span className="text-base sm:text-lg font-bold text-white tracking-tight">
                {metrics.critical}
              </span>
              <span className="text-[9px] sm:text-[10px] font-medium text-emerald-400">
                {metrics.criticalChange}
              </span>
            </div>
          </div>
        </div>

        {/* Resolved */}
        <div className="bg-slate-900/70 border border-slate-800/90 rounded-xl p-2 sm:p-2.5 flex flex-col justify-between hover:border-slate-700 transition-colors">
          <div className="flex items-center justify-between mb-1">
            <div className="h-6 w-6 rounded-md bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
              <CheckCircle2 size={13} />
            </div>
          </div>
          <div>
            <div className="text-[10px] sm:text-[11px] font-medium text-slate-400 truncate">
              Resolved
            </div>
            <div className="flex items-baseline gap-1 mt-0.5">
              <span className="text-base sm:text-lg font-bold text-white tracking-tight">
                {metrics.resolved}
              </span>
              <span className="text-[9px] sm:text-[10px] font-medium text-emerald-400">
                {metrics.resolvedChange}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Target Scans Table */}
      <div className="rounded-xl bg-slate-900/50 border border-slate-800/80 overflow-hidden mb-3.5">
        {/* Table Header */}
        <div className="grid grid-cols-12 px-3 py-2 text-[10px] font-semibold uppercase tracking-wider text-slate-400 border-b border-slate-800/80 bg-slate-900/60">
          <div className="col-span-4">Scan target</div>
          <div className="col-span-3">Type</div>
          <div className="col-span-2">Risk</div>
          <div className="col-span-2">Status</div>
          <div className="col-span-1 text-right">Updated</div>
        </div>

        {/* Table Body */}
        <div className="divide-y divide-slate-800/50">
          {TARGET_ROWS.map((row, idx) => {
            const isRowScanning = idx === activeScanIndex;
            return (
              <div
                key={row.target}
                className={`grid grid-cols-12 items-center px-3 py-2 text-xs transition-colors duration-200 ${
                  isRowScanning ? 'bg-indigo-500/10' : 'hover:bg-slate-800/40'
                }`}
              >
                {/* Target */}
                <div className="col-span-4 flex items-center gap-1.5 overflow-hidden pr-1">
                  <Globe size={12} className="text-indigo-400 shrink-0" />
                  <span className="font-mono text-[11px] text-slate-200 truncate font-medium">
                    {row.target}
                  </span>
                </div>

                {/* Type */}
                <div className="col-span-3 flex items-center gap-1 text-[11px] text-slate-300">
                  <row.typeIcon size={11} className="text-slate-400 shrink-0" />
                  <span className="truncate">{row.type}</span>
                </div>

                {/* Risk */}
                <div className="col-span-2">
                  <span
                    className={`inline-block px-1.5 py-0.5 rounded text-[10px] font-medium border ${row.riskColor}`}
                  >
                    {row.risk}
                  </span>
                </div>

                {/* Status */}
                <div className="col-span-2 flex items-center gap-1.5">
                  <span className="relative flex h-2 w-2">
                    {row.isPulsing && (
                      <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${row.statusDot}`} />
                    )}
                    <span className={`relative inline-flex rounded-full h-2 w-2 ${row.statusDot}`} />
                  </span>
                  <span className="text-[11px] text-slate-300 font-medium">
                    {row.status}
                  </span>
                </div>

                {/* Updated */}
                <div className="col-span-1 text-right text-[10px] text-slate-400 font-mono">
                  {row.updated}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* AI Insight Sub-Card */}
      <div className="auth-ai-insight-box rounded-xl p-3 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <div className="h-6 w-6 rounded-md bg-indigo-500/20 border border-indigo-400/40 flex items-center justify-center text-indigo-300 shrink-0 mt-0.5 sm:mt-0">
            <Sparkles size={13} className="animate-spin-slow" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-bold text-indigo-300 tracking-tight">
                AI insight
              </span>
            </div>
            <p className="text-xs text-slate-200 mt-0.5 leading-snug">
              We detected 3 high-risk findings that match known exploit patterns.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setShowInsightsModal(true)}
          className="shrink-0 inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-indigo-600/40 hover:bg-indigo-600/60 border border-indigo-400/40 text-xs font-semibold text-indigo-100 hover:text-white transition-all cursor-pointer shadow-sm hover:shadow active:scale-95 ml-auto sm:ml-0"
        >
          <span>View insights</span>
          <ChevronRight size={13} />
        </button>
      </div>

      {/* Interactive Insights Modal Preview (High Fidelity) */}
      {showInsightsModal && (
        <div 
          role="presentation"
          onClick={() => setShowInsightsModal(false)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/75 backdrop-blur-md animate-in fade-in duration-200"
        >
          <div 
            role="dialog"
            aria-modal="true"
            aria-labelledby="insights-modal-title"
            className="w-full max-w-2xl rounded-3xl bg-[#0b0f19] border border-indigo-500/30 p-6 sm:p-7 shadow-[0_0_50px_rgba(99,102,241,0.15)] animate-in zoom-in-95 duration-150 space-y-5 flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3.5">
                <div className="size-11 sm:size-12 rounded-2xl bg-indigo-500/15 border border-indigo-500/30 flex items-center justify-center text-indigo-400 shadow-md shadow-indigo-500/10 shrink-0">
                  <Sparkles size={22} className="text-indigo-400" />
                </div>
                <div>
                  <h3 id="insights-modal-title" className="text-base sm:text-lg font-bold text-white tracking-tight m-0">
                    AI Exploit Correlation
                  </h3>
                  <p className="text-xs text-slate-400 m-0 mt-0.5 font-medium">
                    Target: <span className="font-mono text-slate-300">api.example.com</span> &bull; 3 High-Risk Findings
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowInsightsModal(false)}
                className="size-8 sm:size-9 rounded-xl bg-slate-800/80 hover:bg-slate-800 border border-slate-700/80 text-slate-400 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
                aria-label="Close modal"
              >
                <span className="text-sm font-semibold">&times;</span>
              </button>
            </div>

            {/* Finding Cards List */}
            <div className="space-y-3">
              {/* Card 1: Critical BOLA */}
              <div className="rounded-2xl border border-red-500/30 bg-red-950/20 p-4 sm:p-4.5 flex items-center justify-between gap-4 transition-all hover:border-red-500/40">
                <div className="flex items-start gap-3.5 min-w-0">
                  <div className="size-10 rounded-xl bg-red-500/15 border border-red-500/30 text-red-400 flex items-center justify-center shrink-0 mt-0.5">
                    <ShieldAlert size={20} strokeWidth={2} />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <div className="w-1 h-3.5 rounded-full bg-red-500 shrink-0" />
                      <h4 className="text-xs sm:text-sm font-bold text-white tracking-tight m-0 truncate">
                        Broken Object Level Authorization (BOLA)
                      </h4>
                    </div>
                    <p className="text-xs text-slate-300 font-normal m-0 mt-1 leading-relaxed">
                      Endpoint <code className="font-mono text-red-300 bg-red-950/60 px-1 py-0.5 rounded text-[11px]">/api/v2/workspaces/{'{id}'}</code> allows arbitrary ID enumeration without tenant authorization check.
                    </p>
                  </div>
                </div>

                <span className="shrink-0 px-3.5 py-1 rounded-full bg-[#801b2a] text-red-100 border border-red-500/40 text-[11px] font-bold shadow-xs">
                  Critical
                </span>
              </div>

              {/* Card 2: High Exposed Database */}
              <div className="rounded-2xl border border-amber-500/30 bg-amber-950/20 p-4 sm:p-4.5 flex items-center justify-between gap-4 transition-all hover:border-amber-500/40">
                <div className="flex items-start gap-3.5 min-w-0">
                  <div className="size-10 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-400 flex items-center justify-center shrink-0 mt-0.5">
                    <Server size={20} strokeWidth={2} />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <div className="w-1 h-3.5 rounded-full bg-amber-500 shrink-0" />
                      <h4 className="text-xs sm:text-sm font-bold text-white tracking-tight m-0 truncate">
                        Exposed PostgreSQL Connection String
                      </h4>
                    </div>
                    <p className="text-xs text-slate-300 font-normal m-0 mt-1 leading-relaxed">
                      Debug environment logs revealed database credentials in HTTP response headers.
                    </p>
                  </div>
                </div>

                <span className="shrink-0 px-3.5 py-1 rounded-full bg-[#7c3a1d] text-amber-100 border border-amber-500/40 text-[11px] font-bold shadow-xs">
                  High
                </span>
              </div>

              {/* Card 3: AI Remediation Guidance */}
              <div className="rounded-2xl border border-indigo-500/30 bg-indigo-950/20 p-4 sm:p-4.5 flex items-center justify-between gap-4 transition-all hover:border-indigo-500/40">
                <div className="flex items-start gap-3.5 min-w-0">
                  <div className="size-10 rounded-xl bg-indigo-500/15 border border-indigo-500/30 text-indigo-400 flex items-center justify-center shrink-0 mt-0.5">
                    <Sparkles size={20} strokeWidth={2} />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <div className="w-1 h-3.5 rounded-full bg-indigo-500 shrink-0" />
                      <h4 className="text-xs sm:text-sm font-bold text-white tracking-tight m-0 truncate">
                        AI Remediation Guidance
                      </h4>
                    </div>
                    <p className="text-xs text-slate-300 font-normal m-0 mt-1 leading-relaxed">
                      Apply tenant-scoped validation middleware in routing layer. Generated patch ready for review.
                    </p>
                  </div>
                </div>

                <span className="shrink-0 px-3.5 py-1 rounded-full bg-[#2d3774] text-indigo-100 border border-indigo-500/40 text-[11px] font-bold shadow-xs">
                  Automated Fix
                </span>
              </div>
            </div>

            {/* Action CTA */}
            <div className="pt-2">
              <button
                type="button"
                onClick={() => setShowInsightsModal(false)}
                className="w-full py-3.5 px-6 rounded-2xl bg-gradient-to-r from-blue-600 via-indigo-600 to-indigo-700 hover:from-blue-500 hover:to-indigo-600 text-white font-bold text-sm shadow-lg shadow-indigo-600/30 flex items-center justify-center gap-2 transition-all cursor-pointer hover:shadow-indigo-600/50 active:scale-[0.99]"
              >
                <span>Review Correlation</span>
                <ChevronRight size={16} strokeWidth={2.4} />
              </button>
            </div>

            {/* Footer subtext */}
            <div className="flex items-center justify-center gap-1.5 text-xs text-slate-400 font-medium text-center">
              <Shield size={13} className="text-indigo-400" />
              <span>Correlation powered by Pentoolkit AI</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default SecurityOverviewCard;
