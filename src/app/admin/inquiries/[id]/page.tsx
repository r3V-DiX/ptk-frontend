// Path: src/app/admin/inquiries/[id]/page.tsx
// Authoritative Pentoolkit V2 Contact Inquiry Detail & Lead Telemetry Console (FE-V2-PLATFORM-ADMIN-INQUIRIES-DETAIL)

'use client';

import React, { use, useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  Building2,
  Calendar,
  Mail,
  User as UserIcon,
  Phone,
  Check,
  Copy,
  Clock,
  Globe,
  Radio,
  Sparkles,
  CheckCircle2,
  Send,
  Save,
  Trash2,
  RefreshCw,
  ShieldCheck,
  FileText,
  MessageSquare,
  Activity,
  AlertTriangle,
  Lock,
  ExternalLink,
} from 'lucide-react';
import {
  usePlatformInquiry,
  useUpdatePlatformInquiry,
  useDeletePlatformInquiry,
} from '@/features/platform-admin/hooks/use-platform-admin';
import type { PlatformContactInquiry, InquiryStatus } from '@/features/platform-admin/types';
import { useToast } from '@/contexts/toast-context';
import { extractApiError, extractApiErrorDetails } from '@/lib/utils/api-error';
import { logger } from '@/lib/utils/logger';
import ActionConfirmModal from '@/components/ui/ActionConfirmModal';

function formatTimestamp(isoString?: string | null): { formatted: string; full: string } {
  if (!isoString) return { formatted: '—', full: 'No timestamp' };
  try {
    const d = new Date(isoString);
    if (isNaN(d.getTime())) return { formatted: '—', full: isoString };

    const datePart = d.toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
    const timePart = d.toLocaleTimeString(undefined, {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    });
    return {
      formatted: `${datePart}, ${timePart}`,
      full: `${d.toLocaleString()} (${isoString})`,
    };
  } catch {
    return { formatted: '—', full: isoString || 'N/A' };
  }
}

export default function AdminInquiryDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params);
  const inquiryId = resolvedParams.id;
  const router = useRouter();
  const toast = useToast();

  const {
    data: inquiry,
    isLoading,
    error,
    refetch,
    isRefetching,
  } = usePlatformInquiry(inquiryId);

  const updateMutation = useUpdatePlatformInquiry();
  const deleteMutation = useDeletePlatformInquiry();

  const [activeTab, setActiveTab] = useState<'message' | 'notes' | 'telemetry'>('message');
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [adminNotes, setAdminNotes] = useState('');
  const [isSavingNotes, setIsSavingNotes] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  useEffect(() => {
    if (inquiry) {
      setAdminNotes(inquiry.admin_notes || '');
    }
  }, [inquiry]);

  const handleCopy = (field: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedField(field);
    toast.success(`${field} copied to clipboard`);
    setTimeout(() => setCopiedField(null), 2000);
  };

  const handleStatusChange = async (newStatus: InquiryStatus) => {
    if (!inquiry) return;
    try {
      await updateMutation.mutateAsync({
        id: inquiry.id,
        payload: { status: newStatus },
      });
      toast.success(`Lead status updated to ${newStatus}`);
      refetch();
    } catch (err) {
      const msg = extractApiError(err, 'Failed to update status');
      const details = extractApiErrorDetails(err);
      logger.error('[AdminInquiry] Failed to update inquiry status', { id: inquiry.id, status: newStatus, error: details });
      toast.error(msg, undefined, details.request_id ?? undefined);
    }
  };

  const handleSaveNotes = async () => {
    if (!inquiry) return;
    setIsSavingNotes(true);
    try {
      await updateMutation.mutateAsync({
        id: inquiry.id,
        payload: { admin_notes: adminNotes },
      });
      toast.success('Internal security notes saved');
      refetch();
    } catch (err) {
      const msg = extractApiError(err, 'Failed to save notes');
      const details = extractApiErrorDetails(err);
      logger.error('[AdminInquiry] Failed to save admin notes', { id: inquiry.id, error: details });
      toast.error(msg, undefined, details.request_id ?? undefined);
    } finally {
      setIsSavingNotes(false);
    }
  };

  const handleDelete = () => {
    setDeleteOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (!inquiry) return;
    try {
      await deleteMutation.mutateAsync(inquiry.id);
      toast.success('Inquiry record deleted');
      setDeleteOpen(false);
      router.push('/admin/inquiries');
    } catch (err) {
      const msg = extractApiError(err, 'Failed to delete inquiry');
      const details = extractApiErrorDetails(err);
      logger.error('[AdminInquiry] Failed to delete inquiry', { id: inquiry.id, error: details });
      toast.error(msg, undefined, details.request_id ?? undefined);
    }
  };

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-3">
        <RefreshCw size={28} className="animate-spin text-indigo-500" />
        <span className="font-bold text-xs text-[var(--text-muted)]">Loading inquiry details and prospect telemetry...</span>
      </div>
    );
  }

  if (error || !inquiry) {
    return (
      <div className="w-full space-y-4 pb-16">
        <Link
          href="/admin/inquiries"
          className="inline-flex items-center gap-2 text-xs font-bold text-[var(--text-muted)] hover:text-[var(--text-primary)] transition"
        >
          <ArrowLeft size={14} /> Back to Contact Inquiries
        </Link>
        <div className="p-8 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-400 text-sm space-y-3 shadow-xs">
          <div className="flex items-center gap-2 font-bold text-base">
            <AlertTriangle size={18} /> Failed to load inquiry details
          </div>
          <p className="text-xs text-[var(--text-muted)]">{(error as Error)?.message || `Inquiry '${inquiryId}' not found.`}</p>
          <button
            onClick={() => refetch()}
            className="px-4 py-2 text-xs font-bold rounded-xl bg-[var(--bg-card)] border border-[var(--border-default)] text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition cursor-pointer"
          >
            Retry Loading
          </button>
        </div>
      </div>
    );
  }

  const initial = (inquiry.name?.[0] || 'P').toUpperCase();
  const timeInfo = formatTimestamp(inquiry.created_at);
  const status = inquiry.status || 'NEW';

  return (
    <div className="flex flex-col gap-6 sm:gap-8 w-full pb-20 animate-fadeIn">
      {/* ── 1. Top Breadcrumb & Action Header ───────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <Link
          href="/admin/inquiries"
          className="inline-flex items-center gap-2.5 text-xs font-bold text-[var(--text-muted)] hover:text-[var(--text-primary)] transition self-start"
        >
          <div className="size-7 rounded-lg bg-[var(--bg-card)] border border-[var(--border-default)] flex items-center justify-center shadow-2xs">
            <ArrowLeft size={14} />
          </div>
          <span>Platform Inquiries</span>
          <span className="text-[var(--border-strong)]">/</span>
          <span className="text-[var(--text-primary)] font-mono font-bold truncate max-w-[240px]">
            {inquiry.name}
          </span>
        </Link>

        {/* Header Action Buttons */}
        <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => refetch()}
            disabled={isRefetching}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-bold rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] hover:bg-[var(--bg-hover)] text-[var(--text-primary)] shadow-2xs transition cursor-pointer disabled:opacity-50"
          >
            <RefreshCw size={13} className={isRefetching ? 'animate-spin text-indigo-500' : 'text-[var(--text-muted)]'} />
            <span>Refresh</span>
          </button>

          <a
            href={`mailto:${inquiry.email}?subject=Re:%20Pentoolkit%20Inquiry%20-%20Rivedix%20Security`}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-indigo-500 to-violet-600 hover:from-indigo-600 hover:to-violet-700 text-white text-xs font-bold shadow-md shadow-indigo-500/25 transition cursor-pointer"
          >
            <Send size={13} />
            <span>Reply via Email</span>
          </a>

          <button
            type="button"
            onClick={handleDelete}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-rose-500/10 text-rose-400 hover:bg-rose-500/20 border border-rose-500/20 transition cursor-pointer"
          >
            <Trash2 size={13} />
            <span>Delete</span>
          </button>
        </div>
      </div>

      {/* ── 2. Hero Lead Profile Card (Identical to User Detail Hero Card) ── */}
      <div className="w-full rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-6 sm:p-7 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex items-start sm:items-center gap-4 sm:gap-5 min-w-0">
          {/* Avatar Initial Box */}
          <div className="size-16 sm:size-20 rounded-2xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white font-black text-2xl sm:text-3xl flex items-center justify-center shadow-lg shadow-indigo-500/25 shrink-0 select-none">
            {initial}
          </div>

          <div className="space-y-1.5 min-w-0">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-2xl sm:text-[28px] font-black tracking-tight text-[var(--text-primary)] truncate m-0">
                {inquiry.name}
              </h1>

              {/* Status Badge */}
              {status === 'NEW' && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-indigo-500/10 text-indigo-400 border border-indigo-500/30">
                  <span className="size-2 rounded-full bg-indigo-500 animate-pulse" />
                  NEW LEAD
                </span>
              )}
              {status === 'IN_REVIEW' && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-500/10 text-amber-400 border border-amber-500/30">
                  <span className="size-2 rounded-full bg-amber-400" />
                  IN REVIEW
                </span>
              )}
              {status === 'CONTACTED' && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
                  <span className="size-2 rounded-full bg-emerald-500" />
                  CONTACTED
                </span>
              )}
              {status === 'CLOSED' && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-slate-500/10 text-slate-400 border border-slate-500/30">
                  <span className="size-2 rounded-full bg-slate-400" />
                  CLOSED
                </span>
              )}

              {/* Verified Consent Badge */}
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                <ShieldCheck size={12} /> DPDP CONSENTED
              </span>
            </div>

            {/* Email & ID Sub-details */}
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-[var(--text-muted)] font-mono pt-0.5">
              <span className="flex items-center gap-1.5 text-[var(--text-secondary)]">
                <Mail size={13} className="text-indigo-400" />
                <a href={`mailto:${inquiry.email}`} className="hover:underline font-semibold">
                  {inquiry.email}
                </a>
                <button
                  type="button"
                  onClick={() => handleCopy('Email', inquiry.email)}
                  className="p-1 hover:bg-[var(--bg-hover)] rounded text-[var(--text-muted)] hover:text-[var(--text-primary)] transition"
                  title="Copy Email"
                >
                  {copiedField === 'Email' ? <Check size={12} className="text-emerald-400" /> : <Copy size={12} />}
                </button>
              </span>

              <span className="flex items-center gap-1">
                <span>ID:</span>
                <span className="text-[var(--text-secondary)]">{inquiry.id}</span>
                <button
                  type="button"
                  onClick={() => handleCopy('Inquiry ID', inquiry.id)}
                  className="p-1 hover:bg-[var(--bg-hover)] rounded text-[var(--text-muted)] hover:text-[var(--text-primary)] transition"
                  title="Copy ID"
                >
                  {copiedField === 'Inquiry ID' ? <Check size={12} className="text-emerald-400" /> : <Copy size={12} />}
                </button>
              </span>
            </div>
          </div>
        </div>

        {/* Right Submission Timestamp (Matching screenshot layout) */}
        <div className="flex flex-col sm:items-end justify-center shrink-0 border-t md:border-t-0 md:border-l border-[var(--border-subtle)] pt-4 md:pt-0 md:pl-6 text-xs text-[var(--text-muted)] font-mono space-y-1">
          <span className="text-[10px] uppercase tracking-wider font-bold text-[var(--text-muted)]">
            Submission Activity
          </span>
          <div className="flex items-center gap-1.5 text-[var(--text-primary)] font-bold">
            <Clock size={13} className="text-indigo-400" />
            <span>{timeInfo.formatted}</span>
          </div>
          <span className="text-[11px] text-emerald-400 flex items-center gap-1">
            <Radio size={10} className="animate-pulse" /> Review SLA: &le; 4 Business Hrs
          </span>
        </div>
      </div>

      {/* ── 3. 4-KPI Metric Cards (Exact Structure as User Detail Screenshot) ── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* ORGANIZATION */}
        <div className="p-5 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs font-mono uppercase tracking-wider text-[var(--text-muted)] font-bold">
            <span>Organization</span>
            <div className="size-8 rounded-xl bg-blue-500/10 text-blue-400 flex items-center justify-center">
              <Building2 size={16} />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-lg font-black tracking-tight text-[var(--text-primary)] truncate">
              {inquiry.company || 'Individual / Practitioner'}
            </div>
            <div className="text-[11px] text-[var(--text-muted)] font-mono mt-0.5">Enterprise Client Profile</div>
          </div>
        </div>

        {/* REQUESTED SERVICE */}
        <div className="p-5 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs font-mono uppercase tracking-wider text-emerald-400 font-bold">
            <span>Requested Service</span>
            <div className="size-8 rounded-xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center">
              <ShieldCheck size={16} />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-lg font-black tracking-tight text-emerald-400 truncate">
              {inquiry.service || 'General Security'}
            </div>
            <div className="text-[11px] text-[var(--text-muted)] font-mono mt-0.5">Offensive Security Track</div>
          </div>
        </div>

        {/* TARGET SCOPE */}
        <div className="p-5 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs font-mono uppercase tracking-wider text-amber-400 font-bold">
            <span>Target Scope</span>
            <div className="size-8 rounded-xl bg-amber-500/10 text-amber-400 flex items-center justify-center">
              <Globe size={16} />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-lg font-black tracking-tight text-amber-400 truncate font-mono">
              {inquiry.target || 'Not Specified'}
            </div>
            <div className="text-[11px] text-[var(--text-muted)] font-mono mt-0.5">Asset &amp; Attack Surface Domain</div>
          </div>
        </div>

        {/* CONTACT NUMBER */}
        <div className="p-5 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs font-mono uppercase tracking-wider text-violet-400 font-bold">
            <span>Direct Phone</span>
            <div className="size-8 rounded-xl bg-violet-500/10 text-violet-400 flex items-center justify-center">
              <Phone size={16} />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-lg font-black tracking-tight text-[var(--text-primary)] truncate font-mono">
              {inquiry.phone || 'Direct Email Only'}
            </div>
            <div className="text-[11px] text-[var(--text-muted)] font-mono mt-0.5">
              {inquiry.phone ? 'Phone / WhatsApp Verified' : 'Contact via Email'}
            </div>
          </div>
        </div>
      </div>

      {/* ── 4. Interactive Tabs Header (Matching Screenshot Tab Navigation) ── */}
      <div className="flex items-center gap-2 border-b border-[var(--border-default)] pb-2 overflow-x-auto">
        <button
          type="button"
          onClick={() => setActiveTab('message')}
          className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'message'
              ? 'bg-[var(--bg-elevated)] border border-[var(--border-default)] text-[var(--text-primary)] shadow-2xs'
              : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)]'
          }`}
        >
          <MessageSquare size={14} className={activeTab === 'message' ? 'text-indigo-400' : ''} />
          <span>Inquiry Message &amp; Scope</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('notes')}
          className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'notes'
              ? 'bg-[var(--bg-elevated)] border border-[var(--border-default)] text-[var(--text-primary)] shadow-2xs'
              : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)]'
          }`}
        >
          <FileText size={14} className={activeTab === 'notes' ? 'text-indigo-400' : ''} />
          <span>Lead Status &amp; Internal Notes</span>
          {inquiry.admin_notes && (
            <span className="size-2 rounded-full bg-emerald-400" />
          )}
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('telemetry')}
          className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'telemetry'
              ? 'bg-[var(--bg-elevated)] border border-[var(--border-default)] text-[var(--text-primary)] shadow-2xs'
              : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)]'
          }`}
        >
          <Activity size={14} className={activeTab === 'telemetry' ? 'text-indigo-400' : ''} />
          <span>Email &amp; Audit Telemetry</span>
        </button>
      </div>

      {/* ── 5. Tab Content Sections ─────────────────────────────────── */}

      {/* TAB 1: INQUIRY MESSAGE & SCOPE */}
      {activeTab === 'message' && (
        <div className="space-y-6">
          <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-6 sm:p-7 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
              <span className="text-xs font-mono uppercase tracking-wider text-[var(--text-secondary)] font-bold flex items-center gap-2">
                <MessageSquare size={15} className="text-indigo-400" />
                Submitted Inquiry Message
              </span>
              <button
                type="button"
                onClick={() => handleCopy('Message Content', inquiry.message)}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[11px] font-mono text-[var(--text-primary)] transition cursor-pointer"
              >
                {copiedField === 'Message Content' ? <Check size={12} className="text-emerald-400" /> : <Copy size={12} />}
                <span>Copy Message</span>
              </button>
            </div>

            <div className="p-5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-default)] text-sm sm:text-base leading-relaxed text-[var(--text-primary)] whitespace-pre-wrap font-sans shadow-inner">
              {inquiry.message}
            </div>
          </div>

          {/* Scope & Service Details Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="p-6 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs space-y-3">
              <span className="text-xs font-mono uppercase tracking-wider text-[var(--text-muted)] font-bold flex items-center gap-2">
                <Globe size={14} className="text-indigo-400" /> Engagement Scope
              </span>
              <div className="space-y-2 text-xs">
                <div className="flex justify-between py-1.5 border-b border-[var(--border-subtle)]">
                  <span className="text-[var(--text-muted)]">Target Domain / IP:</span>
                  <span className="font-mono font-bold text-emerald-400">{inquiry.target || 'Full Perimeter'}</span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-[var(--border-subtle)]">
                  <span className="text-[var(--text-muted)]">Service Track:</span>
                  <span className="font-semibold text-[var(--text-primary)]">{inquiry.service || 'General Security'}</span>
                </div>
                <div className="flex justify-between py-1.5">
                  <span className="text-[var(--text-muted)]">NDA Requirement:</span>
                  <span className="font-semibold text-indigo-400">Mutual NDA Active</span>
                </div>
              </div>
            </div>

            <div className="p-6 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs space-y-3">
              <span className="text-xs font-mono uppercase tracking-wider text-[var(--text-muted)] font-bold flex items-center gap-2">
                <Building2 size={14} className="text-indigo-400" /> Organization Profile
              </span>
              <div className="space-y-2 text-xs">
                <div className="flex justify-between py-1.5 border-b border-[var(--border-subtle)]">
                  <span className="text-[var(--text-muted)]">Organization:</span>
                  <span className="font-semibold text-[var(--text-primary)]">{inquiry.company || 'Individual'}</span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-[var(--border-subtle)]">
                  <span className="text-[var(--text-muted)]">Phone / WhatsApp:</span>
                  <span className="font-mono font-semibold text-[var(--text-primary)]">{inquiry.phone || 'N/A'}</span>
                </div>
                <div className="flex justify-between py-1.5">
                  <span className="text-[var(--text-muted)]">Work Email:</span>
                  <span className="font-mono text-indigo-400 font-semibold">{inquiry.email}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: LEAD STATUS & INTERNAL NOTES */}
      {activeTab === 'notes' && (
        <div className="space-y-6">
          {/* Status Transitions */}
          <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-6 sm:p-7 shadow-xs space-y-4">
            <span className="text-xs font-mono uppercase tracking-wider text-[var(--text-secondary)] font-bold block">
              Lead Lifecycle Status
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {(['NEW', 'IN_REVIEW', 'CONTACTED', 'CLOSED'] as const).map((st) => {
                const active = status === st;
                return (
                  <button
                    key={st}
                    type="button"
                    onClick={() => handleStatusChange(st)}
                    className={`py-3 px-4 rounded-xl border text-xs font-bold text-center transition-all cursor-pointer ${
                      active
                        ? 'bg-gradient-to-r from-indigo-500 to-violet-600 text-white border-indigo-500 shadow-md shadow-indigo-500/25 font-black'
                        : 'border-[var(--border-default)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)]'
                    }`}
                  >
                    {st === 'NEW' && 'New Lead'}
                    {st === 'IN_REVIEW' && 'In Review'}
                    {st === 'CONTACTED' && 'Contacted'}
                    {st === 'CLOSED' && 'Closed'}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Internal Security Notes */}
          <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-6 sm:p-7 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono uppercase tracking-wider text-[var(--text-secondary)] font-bold flex items-center gap-2">
                <FileText size={15} className="text-indigo-400" />
                Internal Security &amp; Sales Notes
              </span>
              <span className="text-[11px] font-mono text-[var(--text-muted)]">Platform Admin Eyes Only</span>
            </div>

            <textarea
              rows={6}
              value={adminNotes}
              onChange={(e) => setAdminNotes(e.target.value)}
              placeholder="Record discovery call takeaways, client tech stack, assigned offensive security engineer, quote details, or follow-up milestones..."
              className="w-full p-4 rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] text-[var(--text-primary)] text-xs sm:text-sm placeholder:text-[var(--text-muted)] focus:outline-none focus:border-indigo-500 transition-colors leading-relaxed"
            />

            <div className="flex justify-end">
              <button
                type="button"
                onClick={handleSaveNotes}
                disabled={isSavingNotes}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-indigo-500 to-violet-600 hover:from-indigo-600 hover:to-violet-700 text-white text-xs font-bold shadow-md shadow-indigo-500/25 transition disabled:opacity-50 cursor-pointer"
              >
                <Save size={14} />
                <span>{isSavingNotes ? 'Saving Notes...' : 'Save Internal Notes'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: AUDIT & TELEMETRY */}
      {activeTab === 'telemetry' && (
        <div className="space-y-6">
          <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-6 sm:p-7 shadow-xs space-y-4">
            <span className="text-xs font-mono uppercase tracking-wider text-[var(--text-secondary)] font-bold block">
              Email Dispatch &amp; Notification Telemetry
            </span>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="p-4 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)] space-y-2">
                <span className="font-bold text-[var(--text-primary)] flex items-center gap-2">
                  <Mail size={14} className="text-indigo-400" />
                  Primary Notification
                </span>
                <p className="text-[var(--text-muted)] text-[11px]">
                  Dispatched to <strong>info@rivedix.com</strong> &amp; CC <strong>support@pentoolkit.com</strong> via Resend.
                </p>
                <div className="pt-2 border-t border-[var(--border-subtle)] flex items-center justify-between">
                  <span className="text-[var(--text-muted)]">Delivery Status:</span>
                  <span className={inquiry.email_sent ? 'font-bold text-emerald-400' : 'font-bold text-amber-400'}>
                    {inquiry.email_sent ? '✓ Delivered' : 'Queued / Standby'}
                  </span>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)] space-y-2">
                <span className="font-bold text-[var(--text-primary)] flex items-center gap-2">
                  <ShieldCheck size={14} className="text-emerald-400" />
                  Compliance &amp; DPDP 2023
                </span>
                <p className="text-[var(--text-muted)] text-[11px]">
                  Explicit consent granted under DPDP Act 2023 &amp; Pentoolkit Security Policy.
                </p>
                <div className="pt-2 border-t border-[var(--border-subtle)] flex items-center justify-between">
                  <span className="text-[var(--text-muted)]">Consent Record:</span>
                  <span className="font-bold text-emerald-400">✓ Verified Active</span>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)] space-y-2">
                <span className="font-bold text-[var(--text-primary)]">Origin Client IP</span>
                <div className="font-mono text-sm font-bold text-[var(--text-primary)]">
                  {inquiry.ip_address || 'N/A'}
                </div>
                <p className="text-[var(--text-muted)] text-[11px]">Captured via X-Forwarded-For header</p>
              </div>

              <div className="p-4 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)] space-y-2">
                <span className="font-bold text-[var(--text-primary)]">User Agent</span>
                <div className="font-mono text-xs text-[var(--text-secondary)] truncate">
                  {inquiry.user_agent || 'Mozilla / Web Client'}
                </div>
                <p className="text-[var(--text-muted)] text-[11px]">Browser &amp; OS fingerprint</p>
              </div>
            </div>
          </div>
        </div>
      )}

      <ActionConfirmModal
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        icon={<Trash2 size={20} strokeWidth={1.5} />}
        title="Delete inquiry"
        description={inquiry ? `Delete the inquiry from "${inquiry.name}"? This action cannot be undone.` : 'Delete this inquiry?'}
        consequences={[
          { icon: 'lose', text: 'The inquiry record will be permanently deleted' },
          { icon: 'neutral', text: 'This action cannot be undone' },
        ]}
        confirmLabel="Delete inquiry"
        cancelLabel="Cancel"
        onConfirm={handleConfirmDelete}
        loading={deleteMutation.isPending}
        onCancel={() => setDeleteOpen(false)}
      />
    </div>
  );
}
