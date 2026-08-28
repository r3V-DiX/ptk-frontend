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

      {/* Interactive Insights Modal Preview */}
      {showInsightsModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-in fade-in duration-200">
          <div 
            className="w-full max-w-lg rounded-2xl bg-slate-900 border border-indigo-500/30 p-5 shadow-2xl animate-in zoom-in-95 duration-150"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-800 pb-3 mb-4">
              <div className="flex items-center gap-2">
                <div className="h-7 w-7 rounded-lg bg-indigo-500/20 border border-indigo-400/40 flex items-center justify-center text-indigo-300">
                  <Sparkles size={15} />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-white">AI Exploit Correlation</h4>
                  <p className="text-[11px] text-slate-400">Target: api.example.com • 3 High-Risk Findings</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowInsightsModal(false)}
                className="h-7 w-7 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 flex items-center justify-center text-xs transition-colors cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="space-y-2.5 mb-4">
              <div className="p-3 rounded-lg bg-red-950/30 border border-red-500/30">
                <div className="flex items-center justify-between text-xs font-semibold text-red-400 mb-1">
                  <span>1. Broken Object Level Authorization (BOLA)</span>
                  <span className="text-[10px] bg-red-500/20 px-1.5 py-0.5 rounded">Critical</span>
                </div>
                <p className="text-[11px] text-slate-300 leading-relaxed">
                  Endpoint <code className="font-mono text-red-300 bg-red-950/60 px-1 py-0.5 rounded">/api/v2/workspaces/{`{id}`}</code> allows arbitrary ID enumeration without tenant authorization check.
                </p>
              </div>

              <div className="p-3 rounded-lg bg-orange-950/30 border border-orange-500/30">
                <div className="flex items-center justify-between text-xs font-semibold text-orange-400 mb-1">
                  <span>2. Exposed PostgreSQL Connection String</span>
                  <span className="text-[10px] bg-orange-500/20 px-1.5 py-0.5 rounded">High</span>
                </div>
                <p className="text-[11px] text-slate-300 leading-relaxed">
                  Debug environment logs revealed database credentials in HTTP response headers.
                </p>
              </div>

              <div className="p-3 rounded-lg bg-indigo-950/30 border border-indigo-500/30">
                <div className="flex items-center justify-between text-xs font-semibold text-indigo-300 mb-1">
                  <span>3. AI Remediation Guidance</span>
                  <span className="text-[10px] bg-indigo-500/20 px-1.5 py-0.5 rounded">Automated Fix</span>
                </div>
                <p className="text-[11px] text-slate-300 leading-relaxed">
                  Apply tenant scoped validation middleware in routing layer. Generated patch ready for review.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowInsightsModal(false)}
              className="w-full py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white transition-colors"
            >
              Close Preview
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default SecurityOverviewCard;
