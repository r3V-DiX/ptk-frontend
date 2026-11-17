'use client';

import React, { useState, useEffect } from 'react';
import { Sparkles, ChevronDown, ChevronRight } from 'lucide-react';
import { TIMEFRAME_DATA, TARGET_ROWS } from './mockSecurityData';
import { SecurityMetricGrid } from './SecurityMetricGrid';
import { SecurityScanTable } from './SecurityScanTable';
import { SecurityInsightModal } from './SecurityInsightModal';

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
    <div className="auth-overview-card w-full max-w-[560px] p-3.5 sm:p-4 lg:p-5 select-none">
      {/* Laser / Radar Scan Sweep Line */}
      <div className="auth-radar-sweep" />

      {/* Card Header */}
      <div className="flex items-center justify-between mb-3 sm:mb-4">
        <div className="flex items-center gap-2">
          <span className="text-xs sm:text-sm font-semibold text-white tracking-tight">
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
      <SecurityMetricGrid metrics={metrics} />

      {/* Target Scans Table */}
      <SecurityScanTable rows={TARGET_ROWS} activeScanIndex={activeScanIndex} />

      {/* AI Insight Sub-Card */}
      <div className="auth-ai-insight-box rounded-xl p-2.5 sm:p-3 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2.5 sm:gap-3">
        <div className="flex items-start gap-2.5">
          <div className="h-6 w-6 rounded-md bg-indigo-500/20 border border-indigo-400/40 flex items-center justify-center text-indigo-300 shrink-0 mt-0.5 sm:mt-0">
            <Sparkles size={13} />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-bold text-indigo-300 tracking-tight">
                AI insight
              </span>
            </div>
            <p className="text-[11px] sm:text-xs text-slate-200 mt-0.5 leading-snug">
              We detected 3 high-risk findings that match known exploit patterns.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setShowInsightsModal(true)}
          className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1 sm:px-3 rounded-lg bg-indigo-600/40 hover:bg-indigo-600/60 border border-indigo-400/40 text-xs font-semibold text-indigo-100 hover:text-white transition-all cursor-pointer shadow-sm hover:shadow active:scale-95 ml-auto sm:ml-0"
        >
          <span>View insights</span>
          <ChevronRight size={13} />
        </button>
      </div>

      {/* Interactive Insights Modal Preview */}
      <SecurityInsightModal 
        isOpen={showInsightsModal} 
        onClose={() => setShowInsightsModal(false)} 
      />
    </div>
  );
}

export default SecurityOverviewCard;
