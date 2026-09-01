// Path: src/app/admin/inquiries/_components/InquiryDetailDrawer.tsx
// Authoritative Pentoolkit V2 Contact Inquiry Detail Drawer (Aligned with Admin Health & System Telemetry standards)

'use client';

import React, { useState, useEffect } from 'react';
import {
  X,
  Mail,
  Phone,
  Building,
  Calendar,
  Globe,
  CheckCircle2,
  Clock,
  Trash2,
  Send,
  Save,
  ShieldCheck,
  Radio,
  FileText,
  Copy,
  Check,
  User,
  Sparkles,
} from 'lucide-react';
import type { PlatformContactInquiry, InquiryStatus } from '@/features/platform-admin/types';
import { useToast } from '@/contexts/toast-context';

interface InquiryDetailDrawerProps {
  inquiry: PlatformContactInquiry | null;
  onClose: () => void;
  onStatusChange: (inquiryId: string, newStatus: InquiryStatus) => Promise<void>;
  onSaveNotes: (inquiryId: string, notes: string) => Promise<void>;
  onDelete: (inquiryId: string) => Promise<void>;
}

export function InquiryDetailDrawer({
  inquiry,
  onClose,
  onStatusChange,
  onSaveNotes,
  onDelete,
}: InquiryDetailDrawerProps) {
  const toast = useToast();
  const [notes, setNotes] = useState('');
  const [isSavingNotes, setIsSavingNotes] = useState(false);
  const [copiedEmail, setCopiedEmail] = useState(false);

  useEffect(() => {
    if (inquiry) {
      setNotes(inquiry.admin_notes || '');
    }
  }, [inquiry]);

  if (!inquiry) return null;

  const handleCopyEmail = () => {
    navigator.clipboard.writeText(inquiry.email);
    setCopiedEmail(true);
    toast.success('Email copied to clipboard');
    setTimeout(() => setCopiedEmail(false), 2000);
  };

  const handleSaveNotesClick = async () => {
    setIsSavingNotes(true);
    try {
      await onSaveNotes(inquiry.id, notes);
    } finally {
      setIsSavingNotes(false);
    }
  };

  const status = inquiry.status || 'NEW';

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-black/60 backdrop-blur-xs animate-fadeIn">
      <div className="absolute inset-y-0 right-0 max-w-full flex pl-6 sm:pl-10">
        <div className="w-screen max-w-2xl bg-[var(--bg-card)] border-l border-[var(--border-strong)] p-6 sm:p-7 shadow-2xl flex flex-col space-y-6 overflow-y-auto">
          {/* ── 1. Drawer Header ────────────────────────────────────────── */}
          <div className="flex items-center justify-between border-b border-[var(--border-default)] pb-4">
            <div className="space-y-0.5">
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-[var(--accent-primary)]">
                  Enterprise Lead Telemetry
                </span>
                <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--text-muted)]">
                  ID: {inquiry.id.slice(0, 8)}
                </span>
              </div>
              <h2 className="text-xl font-bold tracking-tight text-[var(--text-primary)] truncate max-w-md">
                {inquiry.name}
              </h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="text-[var(--text-muted)] hover:text-[var(--text-primary)] p-2 rounded-xl hover:bg-[var(--bg-hover)] border border-transparent hover:border-[var(--border-default)] transition-colors cursor-pointer"
            >
              <X size={18} />
            </button>
          </div>

          {/* ── 2. Top Metric Row ───────────────────────────────────────── */}
          <div className="grid grid-cols-3 gap-3">
            <div className="p-3.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)] text-center shadow-2xs">
              <span className="text-[10px] font-mono font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                Status
              </span>
              <div className="mt-1 flex items-center justify-center">
                {status === 'NEW' && (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-500/10 text-indigo-400 border border-indigo-500/30">
                    <Sparkles size={11} /> New Lead
                  </span>
                )}
                {status === 'IN_REVIEW' && (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-500/10 text-amber-400 border border-amber-500/30">
                    <Clock size={11} /> In Review
                  </span>
                )}
                {status === 'CONTACTED' && (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
                    <CheckCircle2 size={11} /> Contacted
                  </span>
                )}
                {status === 'CLOSED' && (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-500/10 text-slate-400 border border-slate-500/30">
                    <Check size={11} /> Closed
                  </span>
                )}
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)] text-center shadow-2xs">
              <span className="text-[10px] font-mono font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                Service Area
              </span>
              <p className="text-xs font-bold text-[var(--text-primary)] mt-1 truncate">
                {inquiry.service || 'General Security'}
              </p>
            </div>

            <div className="p-3.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)] text-center shadow-2xs">
              <span className="text-[10px] font-mono font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                Response SLA
              </span>
              <p className="text-xs font-bold text-emerald-400 mt-1 flex items-center justify-center gap-1">
                <Radio size={10} className="animate-pulse" /> &le; 4 Business Hrs
              </p>
            </div>
          </div>

          {/* ── 3. Prospect Profile Information Card ────────────────────── */}
          <div className="p-4 sm:p-5 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-default)] space-y-3.5 shadow-2xs">
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-2.5">
              <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-[var(--text-secondary)] flex items-center gap-1.5">
                <User size={13} className="text-indigo-400" /> Prospect Profile
              </span>
              <span className="text-[10px] font-mono text-[var(--text-muted)]">
                {inquiry.company ? inquiry.company : 'Individual Practitioner'}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
              <div>
                <span className="text-[var(--text-muted)] block text-[11px]">Full Name</span>
                <span className="font-bold text-[var(--text-primary)] text-sm">{inquiry.name}</span>
              </div>

              <div>
                <span className="text-[var(--text-muted)] block text-[11px]">Organization / Company</span>
                <span className="font-semibold text-[var(--text-primary)] flex items-center gap-1.5 mt-0.5">
                  <Building size={13} className="text-slate-400" />
                  {inquiry.company || 'Not Specified'}
                </span>
              </div>

              <div>
                <span className="text-[var(--text-muted)] block text-[11px]">Work Email</span>
                <div className="flex items-center gap-2 mt-0.5">
                  <a
                    href={`mailto:${inquiry.email}`}
                    className="font-mono text-indigo-400 hover:underline font-semibold flex items-center gap-1.5"
                  >
                    <Mail size={13} />
                    {inquiry.email}
                  </a>
                  <button
                    type="button"
                    onClick={handleCopyEmail}
                    className="p-1 rounded hover:bg-[var(--bg-hover)] text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
                    title="Copy Email"
                  >
                    {copiedEmail ? <Check size={12} className="text-emerald-400" /> : <Copy size={12} />}
                  </button>
                </div>
              </div>

              <div>
                <span className="text-[var(--text-muted)] block text-[11px]">Contact Phone / WhatsApp</span>
                {inquiry.phone ? (
                  <a
                    href={`tel:${inquiry.phone}`}
                    className="font-mono font-semibold text-[var(--text-primary)] hover:underline flex items-center gap-1.5 mt-0.5"
                  >
                    <Phone size={13} className="text-slate-400" />
                    {inquiry.phone}
                  </a>
                ) : (
                  <span className="text-[var(--text-muted)] font-mono text-xs">Not provided</span>
                )}
              </div>

              <div className="sm:col-span-2 pt-1 border-t border-[var(--border-subtle)]">
                <span className="text-[var(--text-muted)] block text-[11px]">Target Scope / Domain</span>
                <span className="font-mono font-semibold text-emerald-400 flex items-center gap-1.5 mt-0.5">
                  <Globe size={13} />
                  {inquiry.target || 'Not specified'}
                </span>
              </div>
            </div>
          </div>

          {/* ── 4. Inquiry Message Box ──────────────────────────────────── */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-[var(--text-secondary)] flex items-center gap-1.5">
                <FileText size={13} className="text-indigo-400" /> Submitted Inquiry Message
              </span>
              <span className="text-[10px] font-mono text-[var(--text-muted)]">
                {inquiry.message ? `${inquiry.message.length} chars` : ''}
              </span>
            </div>
            <div className="p-4 sm:p-5 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-default)] text-[var(--text-primary)] text-xs sm:text-[13px] leading-relaxed whitespace-pre-wrap font-sans shadow-inner">
              {inquiry.message}
            </div>
          </div>

          {/* ── 5. Lead Lifecycle Status Transition ─────────────────────── */}
          <div className="space-y-2.5">
            <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-[var(--text-secondary)]">
              Update Lead Status
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {(['NEW', 'IN_REVIEW', 'CONTACTED', 'CLOSED'] as const).map((st) => {
                const active = status === st;
                return (
                  <button
                    key={st}
                    type="button"
                    onClick={() => onStatusChange(inquiry.id, st)}
                    className={`py-2.5 px-3 rounded-xl border text-xs font-bold text-center transition-all cursor-pointer ${
                      active
                        ? 'bg-gradient-to-r from-indigo-500 to-violet-600 text-white border-indigo-500 shadow-md shadow-indigo-500/25'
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

          {/* ── 6. Internal Security Notes ─────────────────────────────── */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                Internal Security Notes
              </span>
              <span className="text-[10px] font-mono text-[var(--text-muted)]">Platform Admin Eyes Only</span>
            </div>
            <textarea
              rows={4}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Add scoping notes, discovery meeting takeaways, or assigned engineer..."
              className="w-full p-3.5 rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] text-[var(--text-primary)] text-xs placeholder:text-[var(--text-muted)] focus:outline-none focus:border-indigo-500 transition-colors"
            />
            <div className="flex justify-end">
              <button
                type="button"
                onClick={handleSaveNotesClick}
                disabled={isSavingNotes}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-sm transition-colors disabled:opacity-50 cursor-pointer"
              >
                <Save size={13} />
                {isSavingNotes ? 'Saving...' : 'Save Notes'}
              </button>
            </div>
          </div>

          {/* ── 7. Telemetry & Dispatch Diagnostics ─────────────────────── */}
          <div className="p-4 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)] space-y-2 text-xs">
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-2 text-[10px] font-mono uppercase tracking-wider text-[var(--text-muted)] font-bold">
              <span>Security &amp; Audit Context</span>
              <span className="text-emerald-400 flex items-center gap-1">
                <ShieldCheck size={12} /> DPDP Verified
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2 text-[11px] pt-1">
              <div>
                <span className="text-[var(--text-muted)]">Origin IP:</span>{' '}
                <span className="font-mono text-[var(--text-primary)]">{inquiry.ip_address || 'N/A'}</span>
              </div>
              <div>
                <span className="text-[var(--text-muted)]">Resend Email:</span>{' '}
                <span className={inquiry.email_sent ? 'text-emerald-400 font-semibold' : 'text-amber-400 font-semibold'}>
                  {inquiry.email_sent ? 'Delivered (info@rivedix.com)' : 'Queued / Standby'}
                </span>
              </div>
              <div className="col-span-2">
                <span className="text-[var(--text-muted)]">Logged Timestamp:</span>{' '}
                <span className="font-mono text-[var(--text-primary)]">
                  {inquiry.created_at ? new Date(inquiry.created_at).toLocaleString() : 'N/A'}
                </span>
              </div>
            </div>
          </div>

          {/* ── 8. Drawer Bottom Action Buttons ─────────────────────────── */}
          <div className="pt-2 border-t border-[var(--border-default)] flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => onDelete(inquiry.id)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold text-rose-400 hover:bg-rose-500/10 border border-transparent hover:border-rose-500/20 transition-colors cursor-pointer"
            >
              <Trash2 size={14} />
              Delete Record
            </button>

            <a
              href={`mailto:${inquiry.email}?subject=Re:%20Pentoolkit%20Inquiry%20-%20Rivedix%20Security`}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-indigo-500 to-violet-600 hover:from-indigo-600 hover:to-violet-700 text-white text-xs font-bold shadow-md shadow-indigo-500/25 transition-all cursor-pointer"
            >
              <Send size={14} />
              Reply to {inquiry.name.split(' ')[0]}
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
