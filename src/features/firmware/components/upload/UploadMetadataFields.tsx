'use client';

import React from 'react';
import { Sparkles } from 'lucide-react';

interface UploadMetadataFieldsProps {
  vendor: string;
  setVendor: (val: string) => void;
  deviceModel: string;
  setDeviceModel: (val: string) => void;
  version: string;
  setVersion: (val: string) => void;
  architecture: string;
  setArchitecture: (val: string) => void;
  autoAudit: boolean;
  setAutoAudit: (val: boolean) => void;
  uploading: boolean;
}

export function UploadMetadataFields({
  vendor,
  setVendor,
  deviceModel,
  setDeviceModel,
  version,
  setVersion,
  architecture,
  setArchitecture,
  autoAudit,
  setAutoAudit,
  uploading,
}: UploadMetadataFieldsProps) {
  return (
    <>
      {/* ── Device & Binary Metadata Grid ────────────────────── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="block text-[11px] font-mono uppercase font-bold text-[var(--text-muted)] mb-1">
            Vendor <span className="font-normal lowercase text-[10px]">(optional)</span>
          </label>
          <input
            type="text"
            placeholder="e.g. TP-Link, Cisco, Ubiquiti"
            value={vendor}
            onChange={(e) => setVendor(e.target.value)}
            disabled={uploading}
            className="w-full px-3 py-2 text-xs rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none focus:border-indigo-500 transition-all font-sans"
          />
        </div>

        <div>
          <label className="block text-[11px] font-mono uppercase font-bold text-[var(--text-muted)] mb-1">
            Model <span className="font-normal lowercase text-[10px]">(optional)</span>
          </label>
          <input
            type="text"
            placeholder="e.g. Archer C7 v5, WRT54G"
            value={deviceModel}
            onChange={(e) => setDeviceModel(e.target.value)}
            disabled={uploading}
            className="w-full px-3 py-2 text-xs rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none focus:border-indigo-500 transition-all font-sans"
          />
        </div>

        <div>
          <label className="block text-[11px] font-mono uppercase font-bold text-[var(--text-muted)] mb-1">
            Firmware Version
          </label>
          <input
            type="text"
            placeholder="1.0.0"
            value={version}
            onChange={(e) => setVersion(e.target.value)}
            disabled={uploading}
            className="w-full px-3 py-2 text-xs rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none focus:border-indigo-500 transition-all font-mono"
          />
        </div>

        <div>
          <label className="block text-[11px] font-mono uppercase font-bold text-[var(--text-muted)] mb-1">
            CPU Architecture
          </label>
          <select
            value={architecture}
            onChange={(e) => setArchitecture(e.target.value)}
            disabled={uploading}
            className="w-full px-3 py-2 text-xs rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] text-[var(--text-primary)] focus:outline-none focus:border-indigo-500 transition-all font-mono"
          >
            <option value="Auto-Detect">Auto-Detect (ELF Header Analyzer)</option>
            <option value="ARM (32-bit / AArch64)">ARM (32-bit / AArch64)</option>
            <option value="MIPS / MIPS64">MIPS / MIPS64</option>
            <option value="x86 / x86_64">x86 / x86_64</option>
            <option value="RISC-V">RISC-V</option>
            <option value="PowerPC">PowerPC</option>
          </select>
        </div>
      </div>

      {/* ── Auto-Audit Toggle Strip ──────────────────────────── */}
      <div className="flex items-center justify-between px-3.5 py-2.5 rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] shadow-2xs">
        <div className="flex items-center gap-2.5">
          <div className="size-6 rounded-lg bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
            <Sparkles size={14} />
          </div>
          <div>
            <span className="text-xs font-bold text-[var(--text-primary)] block">
              Trigger Deep Security Audit Immediately
            </span>
            <span className="text-[10px] text-[var(--text-secondary)] font-mono">
              Extracts rootfs, executes checksec, indexes CVEs, and discovers secrets
            </span>
          </div>
        </div>

        <label className="relative inline-flex items-center cursor-pointer shrink-0 ml-2">
          <input
            type="checkbox"
            checked={autoAudit}
            onChange={(e) => setAutoAudit(e.target.checked)}
            disabled={uploading}
            className="sr-only peer"
          />
          <div className="w-9 h-5 bg-slate-300 dark:bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-indigo-600"></div>
        </label>
      </div>
    </>
  );
}
