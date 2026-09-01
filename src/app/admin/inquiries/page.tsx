// Path: src/app/admin/inquiries/page.tsx
// Authoritative Pentoolkit V2 Platform Contact Inquiries & Enterprise Lead Management (FE-V2-PLATFORM-ADMIN-INQUIRIES)

'use client';

import React, { useState, useEffect, Suspense } from 'react';
import {
  Mail,
  RefreshCw,
  Search,
  Building,
  Phone,
  Calendar,
  Globe,
  Radio,
  Sparkles,
  Clock,
  CheckCircle2,
  Check,
  Inbox,
  Trash2,
  User,
  ArrowRight,
} from 'lucide-react';
import {
  usePlatformInquiries,
  useUpdatePlatformInquiry,
  useDeletePlatformInquiry,
} from '@/features/platform-admin/hooks/use-platform-admin';
import type { PlatformContactInquiry, InquiryStatus } from '@/features/platform-admin/types';
import { useToast } from '@/contexts/toast-context';
import { InquiryDetailDrawer } from './_components/InquiryDetailDrawer';

function InquiryStatusBadge({ status }: { status: InquiryStatus | string }) {
  const s = (status || 'NEW').toUpperCase();

  if (s === 'NEW') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-indigo-500/10 text-indigo-400 border border-indigo-500/25 shadow-2xs">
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
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 shadow-2xs">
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

  const {
    data: inquiriesData,
    isLoading,
    isFetching,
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

  const handleSaveNotes = async (inquiryId: string, notes: string) => {
    try {
      await updateMutation.mutateAsync({
        id: inquiryId,
        payload: { admin_notes: notes },
      });
      toast.success('Admin security notes saved');
      if (selectedInquiry && selectedInquiry.id === inquiryId) {
        setSelectedInquiry({ ...selectedInquiry, admin_notes: notes });
      }
    } catch {
      toast.error('Failed to save notes');
      throw new Error('Save failed');
    }
  };

  const handleDelete = async (inquiryId: string) => {
    if (!confirm('Are you sure you want to delete this inquiry record?')) return;
    try {
      await deleteMutation.mutateAsync(inquiryId);
      toast.success('Inquiry record deleted');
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
      {/* ── 1. Top Health & Telemetry Header Card (Aligned with System Health) ── */}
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
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 shadow-2xs">
                <span className="size-2 rounded-full bg-emerald-500 shadow-sm shadow-emerald-500/50" />
                Live Inquiries Feed
              </span>
            </div>
          </div>

          <p className="text-xs sm:text-[13px] text-[var(--text-muted)] font-mono m-0 flex flex-wrap items-center gap-x-2.5 pt-0.5">
            <span>Primary: <strong className="text-[var(--text-primary)] font-semibold">info@rivedix.com</strong></span>
            <span>·</span>
            <span>CC: <strong className="text-[var(--text-primary)] font-semibold">support@pentoolkit.com</strong></span>
            <span>·</span>
            <span>SLA: <strong className="text-emerald-400 font-semibold">&le; 4 Business Hrs</strong></span>
            <span>·</span>
            <span>Updated {updatedString}</span>
          </p>
        </div>

        {/* Polling & Action Controls */}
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
            disabled={isFetching}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-bold rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] transition-all text-[var(--text-primary)] shadow-2xs cursor-pointer disabled:opacity-50"
          >
            <RefreshCw
              size={14}
              strokeWidth={2.4}
              className={isFetching || isLoading ? 'animate-spin text-indigo-500' : 'text-[var(--text-muted)]'}
            />
            <span>Poll Now</span>
          </button>
        </div>
      </div>

      {/* ── 2. KPI Summary Grid ────────────────────────────────────────── */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        {/* Total Inquiries */}
        <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-5 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs font-mono text-[var(--text-muted)] uppercase tracking-wider">
            <span>Total Inquiries</span>
            <Inbox size={16} className="text-slate-400" />
          </div>
          <div className="mt-3">
            <div className="text-3xl font-black tracking-tight text-[var(--text-primary)]">{kpis.total}</div>
            <div className="text-[11px] text-[var(--text-muted)] mt-1 font-mono">Logged submissions</div>
          </div>
        </div>

        {/* New Leads */}
        <div className="rounded-2xl border border-indigo-500/30 bg-indigo-500/5 p-5 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs font-mono text-indigo-400 uppercase tracking-wider font-bold">
            <span>New Leads</span>
            <Sparkles size={16} className="text-indigo-400 animate-pulse" />
          </div>
          <div className="mt-3">
            <div className="text-3xl font-black tracking-tight text-indigo-400">{kpis.new}</div>
            <div className="text-[11px] text-[var(--text-muted)] mt-1 font-mono">Awaiting initial review</div>
          </div>
        </div>

        {/* In Review */}
        <div className="rounded-2xl border border-amber-500/30 bg-amber-500/5 p-5 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs font-mono text-amber-400 uppercase tracking-wider font-bold">
            <span>In Review</span>
            <Clock size={16} className="text-amber-400" />
          </div>
          <div className="mt-3">
            <div className="text-3xl font-black tracking-tight text-amber-400">{kpis.in_review}</div>
            <div className="text-[11px] text-[var(--text-muted)] mt-1 font-mono">Assigned to engineer</div>
          </div>
        </div>

        {/* Contacted */}
        <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/5 p-5 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs font-mono text-emerald-400 uppercase tracking-wider font-bold">
            <span>Contacted</span>
            <CheckCircle2 size={16} className="text-emerald-400" />
          </div>
          <div className="mt-3">
            <div className="text-3xl font-black tracking-tight text-emerald-400">{kpis.contacted}</div>
            <div className="text-[11px] text-[var(--text-muted)] mt-1 font-mono">Proposal / Meeting scheduled</div>
          </div>
        </div>

        {/* Closed */}
        <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-5 shadow-xs flex flex-col justify-between col-span-2 sm:col-span-1">
          <div className="flex items-center justify-between text-xs font-mono text-[var(--text-muted)] uppercase tracking-wider">
            <span>Closed</span>
            <Check size={16} className="text-slate-400" />
          </div>
          <div className="mt-3">
            <div className="text-3xl font-black tracking-tight text-[var(--text-primary)]">{kpis.closed}</div>
            <div className="text-[11px] text-[var(--text-muted)] mt-1 font-mono">Converted or resolved</div>
          </div>
        </div>
      </div>

      {/* ── 3. Filters & Search Bar Card ───────────────────────────────── */}
      <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-4 sm:p-5 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" size={15} />
          <input
            type="text"
            placeholder="Search name, company, email, service..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(0);
            }}
            className="w-full pl-10 pr-4 py-2.5 text-xs font-mono rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-indigo-500 transition-colors"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0">
          {(['ALL', 'NEW', 'IN_REVIEW', 'CONTACTED', 'CLOSED'] as const).map((st) => {
            const active = statusFilter === st;
            return (
              <button
                key={st}
                type="button"
                onClick={() => {
                  setStatusFilter(st);
                  setPage(0);
                }}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-gradient-to-r from-indigo-500 to-violet-600 text-white shadow-sm shadow-indigo-500/25'
                    : 'border border-[var(--border-default)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)]'
                }`}
              >
                {st === 'ALL' && 'All Inquiries'}
                {st === 'NEW' && 'New Leads'}
                {st === 'IN_REVIEW' && 'In Review'}
                {st === 'CONTACTED' && 'Contacted'}
                {st === 'CLOSED' && 'Closed'}
              </button>
            );
          })}
        </div>
      </div>

      {/* ── 4. Inquiries Data Table Card ───────────────────────────────── */}
      <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="bg-[var(--bg-elevated)] border-b border-[var(--border-default)] text-[var(--text-muted)] font-mono uppercase text-[11px] font-bold">
              <tr>
                <th className="px-5 py-3.5">Prospect &amp; Organization</th>
                <th className="px-5 py-3.5">Contact Telemetry</th>
                <th className="px-5 py-3.5">Requested Service &amp; Scope</th>
                <th className="px-5 py-3.5">Lifecycle Status</th>
                <th className="px-5 py-3.5">Submitted</th>
                <th className="px-5 py-3.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {isLoading ? (
                <tr>
                  <td colSpan={6} className="px-6 py-16 text-center text-[var(--text-muted)]">
                    <div className="flex flex-col items-center justify-center gap-3">
                      <RefreshCw className="size-6 animate-spin text-indigo-500" />
                      <span className="font-mono text-xs">Loading contact inquiries telemetry...</span>
                    </div>
                  </td>
                </tr>
              ) : inquiries.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-16 text-center text-[var(--text-muted)]">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <Inbox size={32} className="text-[var(--text-muted)] opacity-40" />
                      <span className="font-bold text-[var(--text-primary)] text-sm">No Inquiries Found</span>
                      <span className="text-xs text-[var(--text-muted)] font-mono max-w-sm">
                        Incoming contact form submissions from pentoolkit.com and Rivedix landing pages will appear here.
                      </span>
                    </div>
                  </td>
                </tr>
              ) : (
                inquiries.map((inq) => {
                  return (
                    <tr
                      key={inq.id}
                      onClick={() => setSelectedInquiry(inq)}
                      className="hover:bg-[var(--bg-hover)] cursor-pointer transition-colors group"
                    >
                      {/* Prospect & Company */}
                      <td className="px-5 py-4">
                        <div className="font-bold text-[var(--text-primary)] text-sm group-hover:text-indigo-400 transition-colors">
                          {inq.name}
                        </div>
                        <div className="text-[var(--text-muted)] text-xs flex items-center gap-1.5 mt-0.5">
                          <Building size={12} className="text-slate-400" />
                          <span>{inq.company || 'Individual Practitioner'}</span>
                        </div>
                      </td>

                      {/* Contact Info */}
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-1.5 font-mono text-xs text-indigo-400">
                          <Mail size={12} />
                          <a
                            href={`mailto:${inq.email}`}
                            onClick={(e) => e.stopPropagation()}
                            className="hover:underline font-semibold"
                          >
                            {inq.email}
                          </a>
                        </div>
                        {inq.phone && (
                          <div className="text-[var(--text-muted)] text-[11px] font-mono flex items-center gap-1.5 mt-1">
                            <Phone size={12} className="text-slate-400" />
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

                      {/* Service & Scope */}
                      <td className="px-5 py-4 max-w-xs">
                        <div className="font-semibold text-[var(--text-primary)] truncate text-xs">
                          {inq.service || 'General Inquiry'}
                        </div>
                        {inq.target && (
                          <div className="text-[var(--text-muted)] text-[11px] font-mono truncate mt-0.5 flex items-center gap-1.5">
                            <Globe size={11} className="text-emerald-400" />
                            <span className="text-emerald-400">{inq.target}</span>
                          </div>
                        )}
                      </td>

                      {/* Status */}
                      <td className="px-5 py-4">
                        <InquiryStatusBadge status={inq.status} />
                      </td>

                      {/* Submitted */}
                      <td className="px-5 py-4 text-[var(--text-muted)] whitespace-nowrap font-mono text-xs">
                        <div className="flex items-center gap-1.5">
                          <Calendar size={12} />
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

                      {/* Action */}
                      <td className="px-5 py-4 text-right whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setSelectedInquiry(inq)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-xs font-bold text-[var(--text-primary)] transition-all cursor-pointer shadow-2xs"
                          >
                            <span>Inspect</span>
                            <ArrowRight size={12} />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(inq.id)}
                            className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer"
                            title="Delete Record"
                          >
                            <Trash2 size={14} />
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

        {/* ── Table Pagination Footer ─────────────────────────────────── */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between px-5 py-4 border-t border-[var(--border-default)] bg-[var(--bg-elevated)] text-xs font-mono text-[var(--text-muted)]">
            <div>
              Showing <span className="text-[var(--text-primary)] font-bold">{inquiries.length}</span> of{' '}
              <span className="text-[var(--text-primary)] font-bold">{total}</span> inquiries
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={page === 0}
                onClick={() => setPage((p) => Math.max(0, p - 1))}
                className="px-3 py-1.5 rounded-lg border border-[var(--border-default)] bg-[var(--bg-card)] disabled:opacity-40 hover:bg-[var(--bg-hover)] text-[var(--text-primary)] font-bold transition-colors cursor-pointer"
              >
                Previous
              </button>
              <span className="px-2 font-bold text-[var(--text-primary)]">
                Page {page + 1} / {totalPages}
              </span>
              <button
                type="button"
                disabled={page + 1 >= totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="px-3 py-1.5 rounded-lg border border-[var(--border-default)] bg-[var(--bg-card)] disabled:opacity-40 hover:bg-[var(--bg-hover)] text-[var(--text-primary)] font-bold transition-colors cursor-pointer"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      {/* ── 5. Slide-Out Detail Drawer (High Contrast & Z-Index) ───────── */}
      <InquiryDetailDrawer
        inquiry={selectedInquiry}
        onClose={() => setSelectedInquiry(null)}
        onStatusChange={handleStatusChange}
        onSaveNotes={handleSaveNotes}
        onDelete={handleDelete}
      />
    </div>
  );
}

export default function AdminInquiriesPage() {
  return (
    <Suspense
      fallback={
        <div className="p-8 text-xs font-mono text-[var(--text-muted)] flex items-center gap-2">
          <RefreshCw className="size-4 animate-spin text-indigo-500" />
          <span>Loading Contact Inquiries Console...</span>
        </div>
      }
    >
      <AdminInquiriesContent />
    </Suspense>
  );
}
