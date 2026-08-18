'use client';

import {
    Crosshair,
    Sparkle as Sparkles,
    Plus,
    UploadSimple as Upload,
    Globe,
    Stack as Layers,
    FileCsv as FileSpreadsheet,
    ArrowRight,
} from '@phosphor-icons/react';

export default function ZeroState({
    onAdd,
    onImport,
}: {
    onAdd: () => void;
    onImport: () => void;
}) {
    return (
        <div className="flex-1 w-full py-8 px-2 flex flex-col justify-center space-y-6">
            <div className="w-full rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-8 sm:p-10 shadow-xs text-center relative overflow-hidden">
                <div className="relative z-10 max-w-2xl mx-auto flex flex-col items-center">
                    <div className="w-16 h-16 rounded-2xl bg-[var(--accent-subtle)] border border-[var(--accent-border)] flex items-center justify-center text-[var(--accent-primary)] mb-4 shadow-2xs">
                        <Crosshair size={32} weight="bold" />
                    </div>
                    <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-default)] text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)] mb-3 shadow-2xs">
                        <Sparkles size={12} weight="bold" className="text-[var(--accent-primary-text)]" />
                        <span>Attack Surface Inventory</span>
                    </div>
                    <h2 className="text-2xl sm:text-3xl font-black text-[var(--text-primary)] m-0 tracking-tight">
                        No Target Assets Configured
                    </h2>
                    <p className="text-xs sm:text-sm text-[var(--text-secondary)] mt-2.5 mb-7 leading-relaxed max-w-xl">
                        Catalog your external assets, root domains, CIDR network subnets, and host endpoints to enable automated vulnerability scanning, asset discovery, and perimeter tracking.
                    </p>
                    <div className="flex items-center justify-center flex-wrap gap-3">
                        <button
                            type="button"
                            onClick={onAdd}
                            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl text-xs sm:text-sm font-bold bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-[var(--text-inverse)] transition-all cursor-pointer shadow-xs"
                        >
                            <Plus size={15} weight="bold" />
                            <span>Add Single Target (N)</span>
                        </button>
                        <button
                            type="button"
                            onClick={onImport}
                            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-primary)] border border-[var(--border-default)] transition-all cursor-pointer shadow-xs"
                        >
                            <Upload size={15} />
                            <span>Bulk CSV / Text Import (B)</span>
                        </button>
                    </div>
                </div>
            </div>

            <div className="w-full grid grid-cols-1 md:grid-cols-3 gap-5">
                <div
                    onClick={onAdd}
                    className="p-6 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] hover:border-[var(--accent-border)] hover:bg-[var(--bg-elevated)] transition-all cursor-pointer shadow-2xs group flex flex-col justify-between"
                >
                    <div>
                        <div className="w-11 h-11 rounded-xl bg-[var(--accent-subtle)] border border-[var(--accent-border)] flex items-center justify-center text-[var(--accent-primary)] mb-4 group-hover:scale-105 transition-transform shadow-2xs">
                            <Globe size={20} />
                        </div>
                        <h3 className="text-sm font-bold text-[var(--text-primary)] group-hover:text-[var(--accent-primary)] transition-colors m-0">
                            Root Domains &amp; Web Apps
                        </h3>
                        <p className="text-xs text-[var(--text-muted)] mt-2 leading-relaxed m-0">
                            Track apex domains and web applications for sub-domain enumeration, DNS records, and SSL/TLS checks.
                        </p>
                    </div>
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--accent-primary-text)] mt-5">
                        Add Domain <ArrowRight size={13} className="group-hover:translate-x-0.5 transition-transform" />
                    </span>
                </div>

                <div
                    onClick={onAdd}
                    className="p-6 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] hover:border-[var(--accent-border)] hover:bg-[var(--bg-elevated)] transition-all cursor-pointer shadow-2xs group flex flex-col justify-between"
                >
                    <div>
                        <div className="w-11 h-11 rounded-xl bg-[var(--accent-subtle)] border border-[var(--accent-border)] flex items-center justify-center text-[var(--accent-primary)] mb-4 group-hover:scale-105 transition-transform shadow-2xs">
                            <Layers size={20} />
                        </div>
                        <h3 className="text-sm font-bold text-[var(--text-primary)] group-hover:text-[var(--accent-primary)] transition-colors m-0">
                            CIDR IP Ranges &amp; Subnets
                        </h3>
                        <p className="text-xs text-[var(--text-muted)] mt-2 leading-relaxed m-0">
                            Define network subnets (e.g. <span className="font-mono text-[var(--text-secondary)]">192.168.1.0/24</span>) to automatically discover and audit responsive hosts.
                        </p>
                    </div>
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--accent-primary-text)] mt-5">
                        Define Subnet <ArrowRight size={13} className="group-hover:translate-x-0.5 transition-transform" />
                    </span>
                </div>

                <div
                    onClick={onImport}
                    className="p-6 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] hover:border-[var(--accent-border)] hover:bg-[var(--bg-elevated)] transition-all cursor-pointer shadow-2xs group flex flex-col justify-between"
                >
                    <div>
                        <div className="w-11 h-11 rounded-xl bg-[var(--accent-subtle)] border border-[var(--accent-border)] flex items-center justify-center text-[var(--accent-primary)] mb-4 group-hover:scale-105 transition-transform shadow-2xs">
                            <FileSpreadsheet size={20} />
                        </div>
                        <h3 className="text-sm font-bold text-[var(--text-primary)] group-hover:text-[var(--accent-primary)] transition-colors m-0">
                            Bulk Asset Upload
                        </h3>
                        <p className="text-xs text-[var(--text-muted)] mt-2 leading-relaxed m-0">
                            Paste hundreds of target hostnames, IP addresses, or upload raw discovery files in seconds.
                        </p>
                    </div>
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--accent-primary-text)] mt-5">
                        Import List <ArrowRight size={13} className="group-hover:translate-x-0.5 transition-transform" />
                    </span>
                </div>
            </div>
        </div>
    );
}
