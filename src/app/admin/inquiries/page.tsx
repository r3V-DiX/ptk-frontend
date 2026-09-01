// Path: src/app/admin/inquiries/page.tsx
// Authoritative Pentoolkit V2 Contact Inquiries & Enterprise Leads Management (FE-V2-PLATFORM-ADMIN-INQUIRIES)

'use client';

import React, { useState, useEffect, Suspense } from 'react';
import {
  Mail,
  RefreshCw,
  Search,
  Building,
  Phone,
  Calendar,
  ExternalLink,
  ShieldCheck,
  CheckCircle2,
  Clock,
  Inbox,
  Send,
  Trash2,
  X,
  MessageSquare,
  Globe,
  Tag,
  AlertCircle,
  Save,
  Check,
  Radio,
  Sparkles,
  ChevronRight,
  User,
  ArrowUpRight,
} from 'lucide-react';
import {
  usePlatformInquiries,
  useUpdatePlatformInquiry,
  useDeletePlatformInquiry,
} from '@/features/platform-admin/hooks/use-platform-admin';
import type { PlatformContactInquiry, InquiryStatus } from '@/features/platform-admin/types';
import { useToast } from '@/contexts/toast-context';

function StatusIndicator({
  status,
}: {
  status: InquiryStatus | string;
}) {
  const s = (status || 'NEW').toUpperCase();

  if (s === 'NEW') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 shadow-2xs">
        <span className="size-2 rounded-full bg-indigo-500 shadow-sm shadow-indigo-500/50 animate-pulse" />
        New Lead
      </span>
    );
  }

  if (s === 'IN_REVIEW') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-500/15 text-amber-400 border border-amber-500/30 shadow-2xs">
        <span className="size-2 rounded-full bg-amber-400 shadow-sm shadow-amber-400/50" />
        In Review
      </span>
    );
  }

  if (s === 'CONTACTED') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 shadow-2xs">
        <span className="size-2 rounded-full bg-emerald-500 shadow-sm shadow-emerald-500/50" />
        Contacted
      </span>
    );
  }

  if (s === 'CLOSED') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-[var(--bg-elevated)] text-[var(--text-muted)] border border-[var(--border-subtle)]">
        <span className="size-2 rounded-full bg-[var(--text-muted)]" />
        Closed
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-[var(--bg-elevated)] text-[var(--text-muted)] border border-[var(--border-subtle)]">
      <span className="size-2 rounded-full bg-[var(--text-muted)]" />
      {s}
    </span>
  );
}

function AdminInquiriesContent() {
  const toast = useToast();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [page, setPage] = useState(0);
  const [autoRefresh, setAutoRefresh] = useState(true);
  const limit = 20;

  const [selectedInquiry, setSelectedInquiry] = useState<PlatformContactInquiry | null>(null);
  const [adminNotes, setAdminNotes] = useState('');
  const [isSavingNotes, setIsSavingNotes] = useState(false);

  const {
    data: inquiriesData,
    isLoading,
    isRefetching,
    refetch,
    dataUpdatedAt,
  } = usePlatformInquiries({
    search: search.trim() || undefined,
    status: statusFilter !== 'ALL' ? statusFilter : undefined,
    limit,
    offset: page * limit,
  });

  const updateMutation = useUpdatePlatformInquiry();
  const deleteMutation = useDeletePlatformInquiry();

  // Auto-refresh interval (15s)
  useEffect(() => {
    if (!autoRefresh) return;
    const interval = setInterval(() => {
      refetch();
    }, 15_000);
    return () => clearInterval(interval);
  }, [autoRefresh, refetch]);

  // Sync selected inquiry notes when drawer opens
  useEffect(() => {
    if (selectedInquiry) {
      setAdminNotes(selectedInquiry.admin_notes || '');
    }
  }, [selectedInquiry]);

  const handleStatusChange = async (inquiryId: string, newStatus: InquiryStatus) => {
    try {
      await updateMutation.mutateAsync({
        id: inquiryId,
        payload: { status: newStatus },
      });
      toast.success(`Status updated to ${newStatus}`);
      if (selectedInquiry && selectedInquiry.id === inquiryId) {
        setSelectedInquiry({ ...selectedInquiry, status: newStatus });
      }
    } catch {
      toast.error('Failed to update status');
    }
  };

  const handleSaveNotes = async () => {
    if (!selectedInquiry) return;
    setIsSavingNotes(true);
    try {
      await updateMutation.mutateAsync({
        id: selectedInquiry.id,
        payload: { admin_notes: adminNotes },
      });
      toast.success('Admin notes saved');
      setSelectedInquiry({ ...selectedInquiry, admin_notes: adminNotes });
    } catch {
      toast.error('Failed to save notes');
    } finally {
      setIsSavingNotes(false);
    }
  };

  const handleDelete = async (inquiryId: string) => {
    if (!confirm('Are you sure you want to delete this inquiry record?')) return;
    try {
      await deleteMutation.mutateAsync(inquiryId);
      toast.success('Inquiry deleted');
      if (selectedInquiry?.id === inquiryId) {
        setSelectedInquiry(null);
      }
    } catch {
      toast.error('Failed to delete inquiry');
    }
  };

  const kpis = inquiriesData?.kpis || { total: 0, new: 0, in_review: 0, contacted: 0, closed: 0 };
  const inquiries = inquiriesData?.items || [];
  const total = inquiriesData?.total || 0;
  const totalPages = Math.ceil(total / limit);

  const secondsAgo = dataUpdatedAt ? Math.max(0, Math.floor((Date.now() - dataUpdatedAt) / 1000)) : 0;
  const updatedString = secondsAgo === 0 ? 'just now' : `${secondsAgo}s ago`;

  return (
    <div className="flex flex-col gap-8 w-full pb-20">
      {/* ── 1. Top Summary & Action Header (Identical to System Health) ── */}
      <div className="w-full rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-6 sm:p-7 shadow-xs flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-3">
            <div className="size-10 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-md shadow-indigo-500/25 flex items-center justify-center">
              <Mail size={20} strokeWidth={2.4} />
            </div>
            <h1 className="text-2xl sm:text-[28px] font-black tracking-tight text-[var(--text-primary)] m-0">
              Contact Inquiries &amp; Enterprise Leads
            </h1>

            {/* Standardized header status badge */}
            <div className="flex items-center pl-1">
              <StatusIndicator status={kpis.new > 0 ? 'NEW' : 'CLOSED'} />
            </div>
          </div>

          <p className="text-xs sm:text-[13px] text-[var(--text-muted)] font-mono m-0 flex flex-wrap items-center gap-x-2.5 pt-0.5">
            <span>Inbound Pipeline</span>
            <span>·</span>
            <span>Routing: <strong>info@rivedix.com</strong></span>
            <span>·</span>
            <span>Total Leads: <strong className="text-[var(--text-primary)] font-semibold">{kpis.total}</strong></span>
            <span>·</span>
            <span>Updated {updatedString}</span>
          </p>
        </div>

        {/* Polling Controls */}
        <div className="flex items-center gap-3 self-start lg:self-auto shrink-0 pt-1 lg:pt-0">
          <label className="inline-flex items-center gap-2 text-xs font-semibold text-[var(--text-secondary)] cursor-pointer bg-[var(--bg-elevated)] px-3 py-2.5 border border-[var(--border-default)] rounded-xl shadow-2xs hover:bg-[var(--bg-hover)] transition-colors">
            <input
              id="admin-inquiries-autopoll"
              name="autopoll"
              type="checkbox"
              checked={autoRefresh}
              onChange={(e) => setAutoRefresh(e.target.checked)}
              className="rounded border-[var(--border-default)] text-indigo-600 focus:ring-0 cursor-pointer"
            />
            <span className="flex items-center gap-1.5">
              <Radio size={13} className={autoRefresh ? 'text-emerald-500 animate-pulse' : 'text-[var(--text-muted)]'} />
              <span>Auto-poll (15s)</span>
            </span>
          </label>

          <button
            type="button"
            onClick={() => refetch()}
            disabled={isRefetching}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-bold rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] transition-all text-[var(--text-primary)] shadow-2xs cursor-pointer disabled:opacity-50"
          >
            <RefreshCw
              size={14}
              strokeWidth={2.4}
              className={isRefetching || isLoading ? 'animate-spin text-indigo-500' : 'text-[var(--text-muted)]'}
            />
            <span>Poll Now</span>
          </button>
        </div>
      </div>

      {/* ── 2. KPI Telemetry Row (System Health Bold Style) ── */}
      <section aria-labelledby="kpi-resources-title" className="space-y-4">
        <div className="flex items-center justify-between px-0.5">
          <h2 id="kpi-resources-title" className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] m-0 flex items-center gap-2">
            <span className="size-2 rounded-full bg-indigo-500" />
            Lead Lifecycle Telemetry &amp; Inbound Pipeline
          </h2>
          <span className="text-[11px] font-mono text-[var(--text-muted)] hidden sm:inline">Enterprise Funnel</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {/* Total Inquiries */}
          <div className="p-5 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col justify-between space-y-4 hover:border-indigo-500/40 transition-all">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="size-9 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-md shadow-indigo-500/25 flex items-center justify-center">
                  <Inbox size={18} strokeWidth={2.2} />
                </div>
                <div>
                  <span className="text-sm font-bold text-[var(--text-primary)] block">Total Leads</span>
                  <span className="text-[11px] text-[var(--text-muted)]">All submissions</span>
                </div>
              </div>
            </div>
            <div>
              <div className="text-3xl sm:text-[34px] font-black tracking-tight text-[var(--text-primary)] tabular-nums">
                {kpis.total}
              </div>
              <div className="h-1.5 w-full rounded-full bg-[var(--bg-elevated)] overflow-hidden border border-[var(--border-subtle)] mt-2">
                <div className="h-full bg-gradient-to-r from-indigo-500 to-violet-500 w-full" />
              </div>
            </div>
          </div>

          {/* New Leads */}
          <div className="p-5 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col justify-between space-y-4 hover:border-indigo-500/40 transition-all">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="size-9 rounded-xl bg-gradient-to-br from-indigo-500 to-cyan-500 text-white shadow-md shadow-indigo-500/25 flex items-center justify-center">
                  <Sparkles size={18} strokeWidth={2.2} />
                </div>
                <div>
                  <span className="text-sm font-bold text-[var(--text-primary)] block">New Leads</span>
                  <span className="text-[11px] text-[var(--text-muted)]">Awaiting action</span>
                </div>
              </div>
              <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                ACTIVE
              </span>
            </div>
            <div>
              <div className="text-3xl sm:text-[34px] font-black tracking-tight text-indigo-400 tabular-nums">
                {kpis.new}
              </div>
              <div className="h-1.5 w-full rounded-full bg-[var(--bg-elevated)] overflow-hidden border border-[var(--border-subtle)] mt-2">
                <div
                  className="h-full bg-gradient-to-r from-indigo-500 to-cyan-400"
                  style={{ width: `${kpis.total ? Math.min(100, Math.max(5, (kpis.new / kpis.total) * 100)) : 0}%` }}
                />
              </div>
            </div>
          </div>

          {/* In Review */}
          <div className="p-5 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col justify-between space-y-4 hover:border-amber-500/40 transition-all">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="size-9 rounded-xl bg-gradient-to-br from-amber-500 to-orange-600 text-white shadow-md shadow-amber-500/25 flex items-center justify-center">
                  <Clock size={18} strokeWidth={2.2} />
                </div>
                <div>
                  <span className="text-sm font-bold text-[var(--text-primary)] block">In Review</span>
                  <span className="text-[11px] text-[var(--text-muted)]">Engineering scope</span>
                </div>
              </div>
            </div>
            <div>
              <div className="text-3xl sm:text-[34px] font-black tracking-tight text-amber-400 tabular-nums">
                {kpis.in_review}
              </div>
              <div className="h-1.5 w-full rounded-full bg-[var(--bg-elevated)] overflow-hidden border border-[var(--border-subtle)] mt-2">
                <div
                  className="h-full bg-gradient-to-r from-amber-500 to-orange-400"
                  style={{ width: `${kpis.total ? Math.min(100, Math.max(5, (kpis.in_review / kpis.total) * 100)) : 0}%` }}
                />
              </div>
            </div>
          </div>

          {/* Contacted */}
          <div className="p-5 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col justify-between space-y-4 hover:border-emerald-500/40 transition-all">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="size-9 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-md shadow-emerald-500/25 flex items-center justify-center">
                  <CheckCircle2 size={18} strokeWidth={2.2} />
                </div>
                <div>
                  <span className="text-sm font-bold text-[var(--text-primary)] block">Contacted</span>
                  <span className="text-[11px] text-[var(--text-muted)]">Proposal sent</span>
                </div>
              </div>
            </div>
            <div>
              <div className="text-3xl sm:text-[34px] font-black tracking-tight text-emerald-400 tabular-nums">
                {kpis.contacted}
              </div>
              <div className="h-1.5 w-full rounded-full bg-[var(--bg-elevated)] overflow-hidden border border-[var(--border-subtle)] mt-2">
                <div
                  className="h-full bg-gradient-to-r from-emerald-500 to-teal-400"
                  style={{ width: `${kpis.total ? Math.min(100, Math.max(5, (kpis.contacted / kpis.total) * 100)) : 0}%` }}
                />
              </div>
            </div>
          </div>

          {/* Closed */}
          <div className="p-5 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col justify-between space-y-4 hover:border-slate-500/40 transition-all">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="size-9 rounded-xl bg-[var(--bg-elevated)] text-[var(--text-secondary)] border border-[var(--border-subtle)] flex items-center justify-center">
                  <Check size={18} strokeWidth={2.2} />
                </div>
                <div>
                  <span className="text-sm font-bold text-[var(--text-primary)] block">Closed</span>
                  <span className="text-[11px] text-[var(--text-muted)]">Resolved/Converted</span>
                </div>
              </div>
            </div>
            <div>
              <div className="text-3xl sm:text-[34px] font-black tracking-tight text-[var(--text-secondary)] tabular-nums">
                {kpis.closed}
              </div>
              <div className="h-1.5 w-full rounded-full bg-[var(--bg-elevated)] overflow-hidden border border-[var(--border-subtle)] mt-2">
                <div
                  className="h-full bg-slate-500"
                  style={{ width: `${kpis.total ? Math.min(100, Math.max(5, (kpis.closed / kpis.total) * 100)) : 0}%` }}
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── 3. Filters & Search Section ── */}
      <div className="w-full rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-4 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--text-muted)]" />
          <input
            type="text"
            placeholder="Search by prospect name, email, company, service..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(0);
            }}
            className="w-full pl-10 pr-4 py-2 text-xs rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-indigo-500 transition-colors"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
          {(['ALL', 'NEW', 'IN_REVIEW', 'CONTACTED', 'CLOSED'] as const).map((status) => {
            const active = statusFilter === status;
            return (
              <button
                key={status}
                onClick={() => {
                  setStatusFilter(status);
                  setPage(0);
                }}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  active
                    ? 'bg-gradient-to-r from-indigo-500 to-violet-600 text-white shadow-xs'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]'
                }`}
              >
                {status === 'ALL' ? 'All Leads' : status.replace('_', ' ')}
              </button>
            );
          })}
        </div>
      </div>

      {/* ── 4. Inquiries Data Table ── */}
      <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[var(--bg-elevated)]/60 border-b border-[var(--border-subtle)] text-[var(--text-muted)] font-mono text-[11px] uppercase tracking-wider">
              <tr>
                <th className="px-5 py-3.5">Prospect &amp; Company</th>
                <th className="px-5 py-3.5">Direct Contact</th>
                <th className="px-5 py-3.5">Interest Area &amp; Scope</th>
                <th className="px-5 py-3.5">Status</th>
                <th className="px-5 py-3.5">Submitted</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {isLoading ? (
                <tr>
                  <td colSpan={6} className="px-5 py-14 text-center text-[var(--text-muted)]">
                    <div className="flex flex-col items-center justify-center gap-2.5">
                      <RefreshCw className="w-5 h-5 animate-spin text-indigo-500" />
                      <span className="font-mono text-xs">Loading contact inquiries...</span>
                    </div>
                  </td>
                </tr>
              ) : inquiries.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-14 text-center text-[var(--text-muted)]">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <div className="size-10 rounded-xl bg-[var(--bg-elevated)] flex items-center justify-center text-[var(--text-muted)]">
                        <Inbox size={20} />
                      </div>
                      <span className="font-bold text-[var(--text-primary)] text-sm">No inquiries found</span>
                      <span className="text-xs">Incoming contact submissions will stream here live.</span>
                    </div>
                  </td>
                </tr>
              ) : (
                inquiries.map((inq) => {
                  return (
                    <tr
                      key={inq.id}
                      onClick={() => setSelectedInquiry(inq)}
                      className="hover:bg-[var(--bg-elevated)]/50 cursor-pointer transition-colors"
                    >
                      <td className="px-5 py-4">
                        <div className="font-bold text-[var(--text-primary)]">{inq.name}</div>
                        <div className="text-[var(--text-muted)] text-[11px] flex items-center gap-1.5 mt-0.5">
                          <Building className="w-3.5 h-3.5 text-[var(--text-muted)]" />
                          <span>{inq.company || 'Individual / Practitioner'}</span>
                        </div>
                      </td>

                      <td className="px-5 py-4 font-mono">
                        <div className="flex items-center gap-1.5 text-indigo-400">
                          <Mail className="w-3.5 h-3.5" />
                          <a
                            href={`mailto:${inq.email}`}
                            onClick={(e) => e.stopPropagation()}
                            className="hover:underline"
                          >
                            {inq.email}
                          </a>
                        </div>
                        {inq.phone && (
                          <div className="text-[var(--text-muted)] text-[11px] flex items-center gap-1.5 mt-0.5">
                            <Phone className="w-3.5 h-3.5" />
                            <a
                              href={`tel:${inq.phone}`}
                              onClick={(e) => e.stopPropagation()}
                              className="hover:underline"
                            >
                              {inq.phone}
                            </a>
                          </div>
                        )}
                      </td>

                      <td className="px-5 py-4 max-w-xs">
                        <div className="font-semibold text-[var(--text-primary)] truncate">{inq.service || 'General Inquiry'}</div>
                        {inq.target && (
                          <div className="text-[var(--text-muted)] text-[11px] font-mono truncate mt-0.5 flex items-center gap-1">
                            <Globe className="w-3 h-3 text-emerald-400" />
                            <span>{inq.target}</span>
                          </div>
                        )}
                      </td>

                      <td className="px-5 py-4">
                        <StatusIndicator status={inq.status} />
                      </td>

                      <td className="px-5 py-4 text-[var(--text-muted)] whitespace-nowrap font-mono text-[11px]">
                        <div className="flex items-center gap-1.5">
                          <Calendar className="w-3.5 h-3.5" />
                          <span>
                            {inq.created_at
                              ? new Date(inq.created_at).toLocaleDateString(undefined, {
                                  month: 'short',
                                  day: 'numeric',
                                  hour: '2-digit',
                                  minute: '2-digit',
                                })
                              : 'N/A'}
                          </span>
                        </div>
                      </td>

                      <td className="px-5 py-4 text-right" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => setSelectedInquiry(inq)}
                            className="px-3 py-1.5 rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-xs font-bold text-[var(--text-primary)] transition-all flex items-center gap-1"
                          >
                            <span>Inspect</span>
                            <ChevronRight size={13} />
                          </button>
                          <button
                            onClick={() => handleDelete(inq.id)}
                            className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
                            title="Delete Inquiry"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between px-5 py-4 border-t border-[var(--border-subtle)] text-xs font-mono text-[var(--text-muted)]">
            <div>
              Showing {inquiries.length} of {total} inquiries
            </div>
            <div className="flex items-center gap-2">
              <button
                disabled={page === 0}
                onClick={() => setPage((p) => Math.max(0, p - 1))}
                className="px-3 py-1.5 rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] disabled:opacity-40 hover:bg-[var(--bg-hover)] transition-colors cursor-pointer"
              >
                Previous
              </button>
              <span className="px-2">
                Page {page + 1} of {totalPages}
              </span>
              <button
                disabled={page + 1 >= totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="px-3 py-1.5 rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] disabled:opacity-40 hover:bg-[var(--bg-hover)] transition-colors cursor-pointer"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      {/* ── 5. System Health Aligned Detail Drawer ── */}
      {selectedInquiry && (
        <div
          className="fixed inset-0 z-[100] overflow-hidden bg-black/60 backdrop-blur-xs flex justify-end animate-fadeIn"
          onClick={() => setSelectedInquiry(null)}
        >
          <div
            className="w-full max-w-xl bg-[var(--bg-card)] border-l border-[var(--border-strong,#334155)] h-full shadow-2xl p-6 sm:p-7 flex flex-col space-y-6 overflow-y-auto z-[101]"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Drawer Header (Matches System Health) */}
            <div className="flex items-center justify-between border-b border-[var(--border-default)] pb-4">
              <div className="flex items-center gap-3">
                <div className="size-10 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-md shadow-indigo-500/25 flex items-center justify-center">
                  <Mail size={20} strokeWidth={2.4} />
                </div>
                <div>
                  <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-indigo-400">
                    Lead Telemetry
                  </span>
                  <h2 className="text-base font-bold text-[var(--text-primary)] m-0 truncate max-w-sm">
                    {selectedInquiry.name}
                  </h2>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedInquiry(null)}
                className="text-[var(--text-muted)] hover:text-[var(--text-primary)] p-1.5 rounded-lg hover:bg-[var(--bg-hover)] transition-colors cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            {/* Prospect Identity Card */}
            <div className="p-5 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-default)] space-y-4">
              <div className="flex items-start justify-between">
                <div>
                  <div className="text-base font-bold text-[var(--text-primary)]">{selectedInquiry.name}</div>
                  <div className="text-xs text-[var(--text-muted)] flex items-center gap-1.5 mt-0.5">
                    <Building className="w-3.5 h-3.5" />
                    <span>{selectedInquiry.company || 'Individual / Practitioner'}</span>
                  </div>
                </div>
                <StatusIndicator status={selectedInquiry.status} />
              </div>

              <div className="grid grid-cols-2 gap-3 pt-3 border-t border-[var(--border-subtle)] text-xs font-mono">
                <div>
                  <span className="text-[10px] uppercase text-[var(--text-muted)] block font-bold">Email Address</span>
                  <a
                    href={`mailto:${selectedInquiry.email}`}
                    className="text-indigo-400 hover:underline font-semibold mt-0.5 block truncate"
                  >
                    {selectedInquiry.email}
                  </a>
                </div>
                <div>
                  <span className="text-[10px] uppercase text-[var(--text-muted)] block font-bold">Phone Number</span>
                  <span className="text-[var(--text-primary)] font-semibold mt-0.5 block">
                    {selectedInquiry.phone || 'Not provided'}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] uppercase text-[var(--text-muted)] block font-bold">Requested Service</span>
                  <span className="text-emerald-400 font-semibold mt-0.5 block truncate">
                    {selectedInquiry.service || 'General'}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] uppercase text-[var(--text-muted)] block font-bold">Target Scope</span>
                  <span className="text-[var(--text-primary)] font-semibold mt-0.5 block truncate">
                    {selectedInquiry.target || 'Not specified'}
                  </span>
                </div>
              </div>
            </div>

            {/* Inquiry Message Box */}
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                <MessageSquare size={14} className="text-indigo-400" />
                <span>Inquiry Content</span>
              </div>
              <div className="p-4 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)] text-xs text-[var(--text-primary)] leading-relaxed whitespace-pre-wrap font-sans">
                {selectedInquiry.message || '<No message content>'}
              </div>
            </div>

            {/* Lifecycle Status Switcher */}
            <div className="space-y-2">
              <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] block">
                Update Lead Status
              </span>
              <div className="grid grid-cols-4 gap-2">
                {(['NEW', 'IN_REVIEW', 'CONTACTED', 'CLOSED'] as const).map((st) => {
                  const active = selectedInquiry.status === st;
                  return (
                    <button
                      key={st}
                      onClick={() => handleStatusChange(selectedInquiry.id, st)}
                      className={`py-2 px-2 rounded-xl border text-xs font-bold text-center transition-all cursor-pointer ${
                        active
                          ? 'bg-gradient-to-r from-indigo-500 to-violet-600 text-white border-transparent shadow-xs'
                          : 'border-[var(--border-default)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]'
                      }`}
                    >
                      {st.replace('_', ' ')}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Internal Notes Section */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                  Internal Security Notes
                </span>
                <span className="text-[10px] text-[var(--text-muted)] font-mono">Platform Admin Eyes Only</span>
              </div>
              <textarea
                rows={3}
                value={adminNotes}
                onChange={(e) => setAdminNotes(e.target.value)}
                placeholder="Add scoping notes, discovery meeting takeaways, or assigned engineer..."
                className="w-full p-3.5 rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-indigo-500 transition-colors"
              />
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={handleSaveNotes}
                  disabled={isSavingNotes}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold rounded-xl bg-gradient-to-r from-indigo-500 to-violet-600 text-white hover:opacity-90 transition-all cursor-pointer shadow-xs disabled:opacity-50"
                >
                  <Save size={13} />
                  <span>{isSavingNotes ? 'Saving...' : 'Save Notes'}</span>
                </button>
              </div>
            </div>

            {/* Delivery & Telemetry Box */}
            <div className="p-4 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)] space-y-2.5 text-xs font-mono">
              <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-2 text-[10px] uppercase tracking-wider text-[var(--text-muted)] font-bold">
                <span>Dispatch &amp; Audit Telemetry</span>
                <span className="text-emerald-400 flex items-center gap-1">
                  <ShieldCheck size={12} /> DPDP Verified
                </span>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-[var(--text-muted)]">Origin IP</span>
                <span className="text-[var(--text-primary)]">{selectedInquiry.ip_address || '127.0.0.1'}</span>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-[var(--text-muted)]">Resend Email</span>
                <span className={selectedInquiry.email_sent ? 'text-emerald-400 font-bold' : 'text-amber-400 font-bold'}>
                  {selectedInquiry.email_sent ? 'Delivered (info@rivedix.com)' : 'Standby'}
                </span>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-[var(--text-muted)]">Submitted Timestamp</span>
                <span className="text-[var(--text-primary)]">
                  {selectedInquiry.created_at ? new Date(selectedInquiry.created_at).toLocaleString() : 'N/A'}
                </span>
              </div>
            </div>

            {/* Drawer Footer Actions */}
            <div className="pt-4 border-t border-[var(--border-default)] flex items-center justify-between gap-3 mt-auto">
              <button
                type="button"
                onClick={() => handleDelete(selectedInquiry.id)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-rose-400 hover:bg-rose-500/10 rounded-xl transition-colors cursor-pointer"
              >
                <Trash2 size={14} />
                <span>Delete</span>
              </button>

              <a
                href={`mailto:${selectedInquiry.email}?subject=Re:%20Pentoolkit%20Inquiry%20-%20Rivedix%20Security&body=Hi%20${encodeURIComponent(selectedInquiry.name)},%0D%0A%0D%0AThank%20you%20for%20reaching%20out%20to%20Pentoolkit.%0D%0A`}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-bold rounded-xl bg-gradient-to-r from-indigo-500 to-violet-600 text-white hover:opacity-90 transition-all cursor-pointer shadow-md"
              >
                <Send size={13} />
                <span>Reply via Email</span>
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function AdminInquiriesPage() {
  return (
    <Suspense fallback={<div className="p-8 text-xs text-muted-foreground font-mono">Loading inquiries telemetry...</div>}>
      <AdminInquiriesContent />
    </Suspense>
  );
}

