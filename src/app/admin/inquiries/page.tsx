// Path: src/app/admin/inquiries/page.tsx
// Platform Admin Contact Inquiries & Enterprise Lead Management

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
} from 'lucide-react';
import {
  usePlatformInquiries,
  useUpdatePlatformInquiry,
  useDeletePlatformInquiry,
} from '@/features/platform-admin/hooks/use-platform-admin';
import type { PlatformContactInquiry, InquiryStatus } from '@/features/platform-admin/types';
import { useToast } from '@/contexts/toast-context';

const STATUS_BADGES: Record<
  InquiryStatus,
  { label: string; bg: string; text: string; border: string; icon: React.ReactNode }
> = {
  NEW: {
    label: 'New Lead',
    bg: 'bg-indigo-500/10 dark:bg-indigo-500/20',
    text: 'text-indigo-600 dark:text-indigo-400',
    border: 'border-indigo-500/30',
    icon: <SparklesIcon className="w-3 h-3 text-indigo-500" />,
  },
  IN_REVIEW: {
    label: 'In Review',
    bg: 'bg-amber-500/10 dark:bg-amber-500/20',
    text: 'text-amber-600 dark:text-amber-400',
    border: 'border-amber-500/30',
    icon: <Clock className="w-3 h-3 text-amber-500" />,
  },
  CONTACTED: {
    label: 'Contacted',
    bg: 'bg-emerald-500/10 dark:bg-emerald-500/20',
    text: 'text-emerald-600 dark:text-emerald-400',
    border: 'border-emerald-500/30',
    icon: <CheckCircle2 className="w-3 h-3 text-emerald-500" />,
  },
  CLOSED: {
    label: 'Closed',
    bg: 'bg-slate-500/10 dark:bg-slate-500/20',
    text: 'text-slate-600 dark:text-slate-400',
    border: 'border-slate-500/30',
    icon: <Check className="w-3 h-3 text-slate-500" />,
  },
};

function SparklesIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg {...props} fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" />
    </svg>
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

  return (
    <div className="space-y-6">
      {/* ── Top Header ── */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-border/40 pb-5">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-indigo-500/10 border border-indigo-500/20 text-indigo-500">
              <Mail className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-xl font-semibold tracking-tight text-foreground">
                Contact Inquiries &amp; Enterprise Leads
              </h1>
              <p className="text-xs text-muted-foreground">
                Prospective customer requests routed to info@rivedix.com &amp; support@pentoolkit.com
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <label className="flex items-center gap-2 text-xs text-muted-foreground cursor-pointer select-none">
            <input
              type="checkbox"
              checked={autoRefresh}
              onChange={(e) => setAutoRefresh(e.target.checked)}
              className="rounded border-border text-indigo-600 focus:ring-indigo-500 w-3.5 h-3.5"
            />
            Auto-refresh (15s)
          </label>

          <button
            onClick={() => refetch()}
            disabled={isRefetching}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border bg-card text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRefetching ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      </div>

      {/* ── KPI Cards ── */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        <div className="p-4 rounded-xl border border-border/50 bg-card/60 shadow-sm space-y-1">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>Total Inquiries</span>
            <Inbox className="w-4 h-4 text-slate-400" />
          </div>
          <div className="text-2xl font-bold tracking-tight text-foreground">{kpis.total}</div>
          <div className="text-[11px] text-muted-foreground">All logged submissions</div>
        </div>

        <div className="p-4 rounded-xl border border-indigo-500/20 bg-indigo-500/5 shadow-sm space-y-1">
          <div className="flex items-center justify-between text-xs text-indigo-600 dark:text-indigo-400">
            <span>New Leads</span>
            <SparklesIcon className="w-4 h-4 text-indigo-500" />
          </div>
          <div className="text-2xl font-bold tracking-tight text-indigo-600 dark:text-indigo-400">{kpis.new}</div>
          <div className="text-[11px] text-muted-foreground">Awaiting review</div>
        </div>

        <div className="p-4 rounded-xl border border-amber-500/20 bg-amber-500/5 shadow-sm space-y-1">
          <div className="flex items-center justify-between text-xs text-amber-600 dark:text-amber-400">
            <span>In Review</span>
            <Clock className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-2xl font-bold tracking-tight text-amber-600 dark:text-amber-400">{kpis.in_review}</div>
          <div className="text-[11px] text-muted-foreground">Assigned to engineer</div>
        </div>

        <div className="p-4 rounded-xl border border-emerald-500/20 bg-emerald-500/5 shadow-sm space-y-1">
          <div className="flex items-center justify-between text-xs text-emerald-600 dark:text-emerald-400">
            <span>Contacted</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="text-2xl font-bold tracking-tight text-emerald-600 dark:text-emerald-400">{kpis.contacted}</div>
          <div className="text-[11px] text-muted-foreground">Engaged / Proposal</div>
        </div>

        <div className="p-4 rounded-xl border border-slate-500/20 bg-slate-500/5 shadow-sm space-y-1">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Closed</span>
            <Check className="w-4 h-4 text-slate-400" />
          </div>
          <div className="text-2xl font-bold tracking-tight text-foreground">{kpis.closed}</div>
          <div className="text-[11px] text-muted-foreground">Converted or resolved</div>
        </div>
      </div>

      {/* ── Filters Bar ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 rounded-xl border border-border/50 bg-card/60">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <input
            type="text"
            placeholder="Search by prospect name, email, company, service..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(0);
            }}
            className="w-full pl-9 pr-3 py-1.5 text-xs rounded-lg border border-border bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-indigo-500"
          />
        </div>

        <div className="flex items-center gap-1 overflow-x-auto pb-1 sm:pb-0">
          {(['ALL', 'NEW', 'IN_REVIEW', 'CONTACTED', 'CLOSED'] as const).map((status) => {
            const active = statusFilter === status;
            return (
              <button
                key={status}
                onClick={() => {
                  setStatusFilter(status);
                  setPage(0);
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                  active
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'text-muted-foreground hover:text-foreground hover:bg-muted/50'
                }`}
              >
                {status === 'ALL' ? 'All Inquiries' : status.replace('_', ' ')}
              </button>
            );
          })}
        </div>
      </div>

      {/* ── Inquiries Table ── */}
      <div className="rounded-xl border border-border/50 bg-card overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-muted/40 border-b border-border/50 text-muted-foreground font-semibold uppercase tracking-wider text-[10px]">
              <tr>
                <th className="px-4 py-3">Prospect &amp; Company</th>
                <th className="px-4 py-3">Direct Contact</th>
                <th className="px-4 py-3">Service Interest &amp; Scope</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Submitted</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/30">
              {isLoading ? (
                <tr>
                  <td colSpan={6} className="px-4 py-12 text-center text-muted-foreground">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <RefreshCw className="w-5 h-5 animate-spin text-indigo-500" />
                      <span>Loading contact inquiries...</span>
                    </div>
                  </td>
                </tr>
              ) : inquiries.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-12 text-center text-muted-foreground">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <Inbox className="w-8 h-8 text-muted-foreground/40" />
                      <span className="font-medium text-foreground text-sm">No inquiries found</span>
                      <span className="text-xs">Incoming contact submissions from pentoolkit.com will appear here.</span>
                    </div>
                  </td>
                </tr>
              ) : (
                inquiries.map((inq) => {
                  const badge = STATUS_BADGES[inq.status] || STATUS_BADGES.NEW;
                  return (
                    <tr
                      key={inq.id}
                      onClick={() => setSelectedInquiry(inq)}
                      className="hover:bg-muted/30 cursor-pointer transition-colors"
                    >
                      <td className="px-4 py-3">
                        <div className="font-semibold text-foreground">{inq.name}</div>
                        <div className="text-muted-foreground text-[11px] flex items-center gap-1.5 mt-0.5">
                          <Building className="w-3 h-3 text-slate-400" />
                          <span>{inq.company || 'Individual / Practitioner'}</span>
                        </div>
                      </td>

                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1 text-indigo-600 dark:text-indigo-400 font-mono text-[11px]">
                          <Mail className="w-3 h-3" />
                          <a
                            href={`mailto:${inq.email}`}
                            onClick={(e) => e.stopPropagation()}
                            className="hover:underline"
                          >
                            {inq.email}
                          </a>
                        </div>
                        {inq.phone && (
                          <div className="text-muted-foreground text-[11px] flex items-center gap-1 mt-0.5 font-mono">
                            <Phone className="w-3 h-3 text-slate-400" />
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

                      <td className="px-4 py-3 max-w-xs">
                        <div className="font-medium text-foreground truncate">{inq.service || 'General Inquiry'}</div>
                        {inq.target && (
                          <div className="text-muted-foreground text-[11px] font-mono truncate mt-0.5 flex items-center gap-1">
                            <Globe className="w-3 h-3 text-emerald-500" />
                            <span>{inq.target}</span>
                          </div>
                        )}
                      </td>

                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold border ${badge.bg} ${badge.text} ${badge.border}`}
                        >
                          {badge.icon}
                          {badge.label}
                        </span>
                      </td>

                      <td className="px-4 py-3 text-muted-foreground whitespace-nowrap">
                        <div className="flex items-center gap-1 text-[11px]">
                          <Calendar className="w-3 h-3 text-slate-400" />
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

                      <td className="px-4 py-3 text-right" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => setSelectedInquiry(inq)}
                            className="px-2.5 py-1 rounded border border-border hover:bg-muted text-[11px] font-medium text-foreground transition-colors"
                          >
                            View
                          </button>
                          <button
                            onClick={() => handleDelete(inq.id)}
                            className="p-1 rounded text-muted-foreground hover:text-red-500 hover:bg-red-500/10 transition-colors"
                            title="Delete"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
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
          <div className="flex items-center justify-between px-4 py-3 border-t border-border/40 text-xs text-muted-foreground">
            <div>
              Showing {inquiries.length} of {total} inquiries
            </div>
            <div className="flex items-center gap-1.5">
              <button
                disabled={page === 0}
                onClick={() => setPage((p) => Math.max(0, p - 1))}
                className="px-2.5 py-1 rounded border border-border disabled:opacity-40 hover:bg-muted transition-colors"
              >
                Previous
              </button>
              <span className="px-2">
                Page {page + 1} of {totalPages}
              </span>
              <button
                disabled={page + 1 >= totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="px-2.5 py-1 rounded border border-border disabled:opacity-40 hover:bg-muted transition-colors"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      {/* ── Slide-Out Detail Drawer ── */}
      {selectedInquiry && (
        <div className="fixed inset-0 z-50 overflow-hidden bg-black/60 backdrop-blur-sm flex justify-end">
          <div className="w-full max-w-xl bg-card border-l border-border h-full shadow-2xl flex flex-col animate-in slide-in-from-right duration-200">
            {/* Drawer Header */}
            <div className="flex items-center justify-between p-5 border-b border-border/50 bg-muted/20">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-indigo-500/10 border border-indigo-500/20 text-indigo-500">
                  <Mail className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base font-semibold text-foreground">Inquiry Details</h2>
                  <p className="text-xs text-muted-foreground">ID: {selectedInquiry.id}</p>
                </div>
              </div>
              <button
                onClick={() => setSelectedInquiry(null)}
                className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Drawer Body */}
            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              {/* Prospect Card */}
              <div className="p-4 rounded-xl border border-border/50 bg-muted/20 space-y-3">
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="text-lg font-bold text-foreground">{selectedInquiry.name}</h3>
                    <div className="text-xs text-muted-foreground flex items-center gap-1.5 mt-0.5">
                      <Building className="w-3.5 h-3.5 text-slate-400" />
                      <span>{selectedInquiry.company || 'Individual / Practitioner'}</span>
                    </div>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border ${
                      STATUS_BADGES[selectedInquiry.status]?.bg
                    } ${STATUS_BADGES[selectedInquiry.status]?.text} ${STATUS_BADGES[selectedInquiry.status]?.border}`}
                  >
                    {STATUS_BADGES[selectedInquiry.status]?.icon}
                    {STATUS_BADGES[selectedInquiry.status]?.label}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3 pt-3 border-t border-border/40 text-xs">
                  <div>
                    <span className="text-muted-foreground block text-[11px]">Work Email:</span>
                    <a
                      href={`mailto:${selectedInquiry.email}`}
                      className="text-indigo-600 dark:text-indigo-400 font-medium hover:underline flex items-center gap-1 mt-0.5"
                    >
                      <Mail className="w-3.5 h-3.5" />
                      {selectedInquiry.email}
                    </a>
                  </div>

                  <div>
                    <span className="text-muted-foreground block text-[11px]">Phone / WhatsApp:</span>
                    {selectedInquiry.phone ? (
                      <a
                        href={`tel:${selectedInquiry.phone}`}
                        className="text-foreground font-medium hover:underline flex items-center gap-1 mt-0.5 font-mono"
                      >
                        <Phone className="w-3.5 h-3.5" />
                        {selectedInquiry.phone}
                      </a>
                    ) : (
                      <span className="text-muted-foreground">Not provided</span>
                    )}
                  </div>

                  <div>
                    <span className="text-muted-foreground block text-[11px]">Interest Area:</span>
                    <span className="font-semibold text-emerald-600 dark:text-emerald-400 mt-0.5 block">
                      {selectedInquiry.service || 'General'}
                    </span>
                  </div>

                  <div>
                    <span className="text-muted-foreground block text-[11px]">Target Scope:</span>
                    <span className="font-mono text-foreground mt-0.5 block truncate">
                      {selectedInquiry.target || 'Not specified'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Inquiry Message */}
              <div className="space-y-2">
                <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                  <MessageSquare className="w-3.5 h-3.5" />
                  Inquiry Message
                </label>
                <div className="p-4 rounded-xl border border-border bg-background/80 text-foreground text-xs leading-relaxed whitespace-pre-wrap font-sans">
                  {selectedInquiry.message}
                </div>
              </div>

              {/* Status Transition Control */}
              <div className="space-y-2">
                <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Update Lead Status
                </label>
                <div className="grid grid-cols-4 gap-2">
                  {(['NEW', 'IN_REVIEW', 'CONTACTED', 'CLOSED'] as const).map((st) => {
                    const active = selectedInquiry.status === st;
                    return (
                      <button
                        key={st}
                        onClick={() => handleStatusChange(selectedInquiry.id, st)}
                        className={`py-2 px-2.5 rounded-lg border text-xs font-medium text-center transition-all ${
                          active
                            ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm font-semibold'
                            : 'border-border bg-muted/20 text-muted-foreground hover:text-foreground hover:bg-muted'
                        }`}
                      >
                        {st.replace('_', ' ')}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Internal Admin Notes */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Internal Security Notes
                  </label>
                  <span className="text-[11px] text-muted-foreground">Visible to admins only</span>
                </div>
                <textarea
                  rows={4}
                  value={adminNotes}
                  onChange={(e) => setAdminNotes(e.target.value)}
                  placeholder="Add notes about discovery call, qualification, assigned engineer, or scope..."
                  className="w-full p-3 rounded-xl border border-border bg-background text-foreground text-xs placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-indigo-500"
                />
                <div className="flex justify-end">
                  <button
                    onClick={handleSaveNotes}
                    disabled={isSavingNotes}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-medium shadow-sm transition-colors disabled:opacity-50"
                  >
                    <Save className="w-3.5 h-3.5" />
                    {isSavingNotes ? 'Saving...' : 'Save Notes'}
                  </button>
                </div>
              </div>

              {/* Technical Context & Deliveries */}
              <div className="p-3.5 rounded-xl border border-border/40 bg-muted/10 space-y-2 text-[11px] text-muted-foreground">
                <div className="font-semibold text-foreground uppercase tracking-wider text-[10px]">
                  Audit &amp; Dispatch Telemetry
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <span>Origin IP:</span> <span className="font-mono text-foreground">{selectedInquiry.ip_address || 'N/A'}</span>
                  </div>
                  <div>
                    <span>DPDP Consent:</span> <span className="text-emerald-500 font-semibold">Granted</span>
                  </div>
                  <div>
                    <span>Primary Notification:</span>{' '}
                    <span className={selectedInquiry.email_sent ? 'text-emerald-500 font-semibold' : 'text-amber-500 font-semibold'}>
                      {selectedInquiry.email_sent ? 'Sent (info@rivedix.com)' : 'Queued / Standby'}
                    </span>
                  </div>
                  <div>
                    <span>Submitted:</span>{' '}
                    <span className="text-foreground">
                      {selectedInquiry.created_at ? new Date(selectedInquiry.created_at).toUTCString() : 'N/A'}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Drawer Footer Actions */}
            <div className="p-4 border-t border-border/50 bg-muted/30 flex items-center justify-between gap-3">
              <button
                onClick={() => handleDelete(selectedInquiry.id)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium text-red-600 hover:bg-red-500/10 transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Delete
              </button>

              <div className="flex items-center gap-2">
                <a
                  href={`mailto:${selectedInquiry.email}?subject=Re:%20Pentoolkit%20Inquiry%20-%20Rivedix%20Security`}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-medium shadow-sm transition-colors"
                >
                  <Send className="w-3.5 h-3.5" />
                  Reply via Email
                </a>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function AdminInquiriesPage() {
  return (
    <Suspense fallback={<div className="p-8 text-xs text-muted-foreground">Loading inquiries console...</div>}>
      <AdminInquiriesContent />
    </Suspense>
  );
}
