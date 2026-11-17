'use client';

import React from 'react';
import { Sparkles, ShieldAlert, Server, Shield, ChevronRight } from 'lucide-react';

interface SecurityInsightModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function SecurityInsightModal({ isOpen, onClose }: SecurityInsightModalProps) {
  if (!isOpen) return null;

  return (
    <div 
      role="presentation"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/75 backdrop-blur-md animate-in fade-in duration-200"
    >
      <div 
        role="dialog"
        aria-modal="true"
        aria-labelledby="insights-modal-title"
        className="w-full max-w-2xl rounded-3xl bg-[#0b0f19] border border-indigo-500/30 p-5 sm:p-7 shadow-[0_0_50px_rgba(99,102,241,0.15)] animate-in zoom-in-95 duration-150 space-y-4 sm:space-y-5 flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="size-10 sm:size-12 rounded-2xl bg-indigo-500/15 border border-indigo-500/30 flex items-center justify-center text-indigo-400 shadow-md shadow-indigo-500/10 shrink-0">
              <Sparkles size={20} className="sm:size-[22px] text-indigo-400" />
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
            onClick={onClose}
            className="size-8 sm:size-9 rounded-xl bg-slate-800/80 hover:bg-slate-800 border border-slate-700/80 text-slate-400 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
            aria-label="Close modal"
          >
            <span className="text-sm font-semibold">&times;</span>
          </button>
        </div>

        {/* Finding Cards List */}
        <div className="space-y-2.5 sm:space-y-3">
          {/* Card 1: Critical BOLA */}
          <div className="rounded-2xl border border-red-500/30 bg-red-950/20 p-3.5 sm:p-4 flex items-center justify-between gap-3 sm:gap-4 transition-all hover:border-red-500/40">
            <div className="flex items-start gap-3 min-w-0">
              <div className="size-9 sm:size-10 rounded-xl bg-red-500/15 border border-red-500/30 text-red-400 flex items-center justify-center shrink-0 mt-0.5">
                <ShieldAlert size={18} className="sm:size-[20px]" strokeWidth={2} />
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

            <span className="shrink-0 px-2.5 sm:px-3 py-1 rounded-full bg-[#801b2a] text-red-100 border border-red-500/40 text-[10px] sm:text-[11px] font-bold shadow-xs">
              Critical
            </span>
          </div>

          {/* Card 2: High Exposed Database */}
          <div className="rounded-2xl border border-amber-500/30 bg-amber-950/20 p-3.5 sm:p-4 flex items-center justify-between gap-3 sm:gap-4 transition-all hover:border-amber-500/40">
            <div className="flex items-start gap-3 min-w-0">
              <div className="size-9 sm:size-10 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-400 flex items-center justify-center shrink-0 mt-0.5">
                <Server size={18} className="sm:size-[20px]" strokeWidth={2} />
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

            <span className="shrink-0 px-2.5 sm:px-3 py-1 rounded-full bg-[#7c3a1d] text-amber-100 border border-amber-500/40 text-[10px] sm:text-[11px] font-bold shadow-xs">
              High
            </span>
          </div>

          {/* Card 3: AI Remediation Guidance */}
          <div className="rounded-2xl border border-indigo-500/30 bg-indigo-950/20 p-3.5 sm:p-4 flex items-center justify-between gap-3 sm:gap-4 transition-all hover:border-indigo-500/40">
            <div className="flex items-start gap-3 min-w-0">
              <div className="size-9 sm:size-10 rounded-xl bg-indigo-500/15 border border-indigo-500/30 text-indigo-400 flex items-center justify-center shrink-0 mt-0.5">
                <Sparkles size={18} className="sm:size-[20px]" strokeWidth={2} />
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

            <span className="shrink-0 px-2.5 sm:px-3 py-1 rounded-full bg-[#2d3774] text-indigo-100 border border-indigo-500/40 text-[10px] sm:text-[11px] font-bold shadow-xs">
              Automated Fix
            </span>
          </div>
        </div>

        {/* Action CTA */}
        <div className="pt-1">
          <button
            type="button"
            onClick={onClose}
            className="w-full py-3 px-5 sm:py-3.5 sm:px-6 rounded-2xl bg-gradient-to-r from-blue-600 via-indigo-600 to-indigo-700 hover:from-blue-500 hover:to-indigo-600 text-white font-bold text-sm shadow-lg shadow-indigo-600/30 flex items-center justify-center gap-2 transition-all cursor-pointer hover:shadow-indigo-600/50 active:scale-[0.99]"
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
  );
}

export default SecurityInsightModal;
