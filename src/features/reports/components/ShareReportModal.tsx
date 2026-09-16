'use client';
// src/features/reports/components/ShareReportModal.tsx
// Share Report Modal: Generate branded deliverable links with real-time visitor IP & access logging.
// Matches reference design in media_1789042396062.jpg

import React, { useState, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import {
  Share2,
  Copy,
  Check,
  Lock,
  Trash2,
  ShieldCheck,
  AlertCircle,
  Loader2,
  X,
  Globe,
  Clock,
  Laptop,
  Eye,
  RefreshCw,
  Filter,
  Ban,
  Link2,
  ChevronDown,
  ArrowRight,
  Settings,
  Users,
  FileText,
  ExternalLink,
  BarChart2,
  CheckCircle2,
} from 'lucide-react';
import {
  createReportShareLink,
  getScanReportShares,
  revokeReportShareLink,
  getScanShareAccessLogs,
  type ReportShareItem,
  type ReportShareAccessLogItem,
} from '../services/reports.service';
import { logger } from '@/lib/utils/logger';

interface ShareReportModalProps {
  isOpen: boolean;
  scanId: string;
  target?: string;
  onClose: () => void;
}

function parseUserAgent(ua?: string | null): { browser: string; os: string } {
  if (!ua) return { browser: 'Direct / API Client', os: 'Unknown' };
  let browser = 'Unknown Browser';
  let os = 'Unknown OS';

  // OS Detection
  if (/windows/i.test(ua)) os = 'Windows';
  else if (/macintosh|mac os x/i.test(ua)) os = 'macOS';
  else if (/android/i.test(ua)) os = 'Android';
  else if (/iphone|ipad|ipod/i.test(ua)) os = 'iOS';
  else if (/linux/i.test(ua)) os = 'Linux';

  // Browser Detection
  if (/edg/i.test(ua)) browser = 'Edge';
  else if (/chrome|crios/i.test(ua)) browser = 'Chrome';
  else if (/firefox|fxios/i.test(ua)) browser = 'Firefox';
  else if (/safari/i.test(ua) && !/chrome/i.test(ua)) browser = 'Safari';
  else if (/curl/i.test(ua)) browser = 'cURL';
  else if (/python/i.test(ua)) browser = 'Python Requests';
  else if (/postman/i.test(ua)) browser = 'Postman';

  return { browser, os };
}

export function ShareReportModal({ isOpen, scanId, target, onClose }: ShareReportModalProps) {
  const [mounted, setMounted] = useState(false);
  const [activeTab, setActiveTab] = useState<'links' | 'logs'>('links');
  const [format, setFormat] = useState<'html' | 'pdf'>('html');
  const [expiresInDays, setExpiresInDays] = useState<number>(7);
  const [password, setPassword] = useState('');
  const [generating, setGenerating] = useState(false);
  const [loadingShares, setLoadingShares] = useState(false);
  const [shares, setShares] = useState<ReportShareItem[]>([]);
  const [copiedToken, setCopiedToken] = useState<string | null>(null);
  const [newlyCreatedUrl, setNewlyCreatedUrl] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Access Logs State
  const [accessLogs, setAccessLogs] = useState<ReportShareAccessLogItem[]>([]);
  const [loadingLogs, setLoadingLogs] = useState(false);
  const [selectedTokenFilter, setSelectedTokenFilter] = useState<string>('all');
  const [logsError, setLogsError] = useState<string | null>(null);

  // Custom Confirmation Modal State (replaces browser confirm dialog)
  const [confirmDialog, setConfirmDialog] = useState<{
    isOpen: boolean;
    type: 'revoke' | 'delete';
    token: string;
    loading: boolean;
  }>({
    isOpen: false,
    type: 'revoke',
    token: '',
    loading: false,
  });

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (confirmDialog.isOpen && !confirmDialog.loading) {
          setConfirmDialog({ isOpen: false, type: 'revoke', token: '', loading: false });
        } else {
          onClose();
        }
      }
    };

    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = originalOverflow;
    };
  }, [isOpen, onClose, confirmDialog.isOpen, confirmDialog.loading]);

  const loadShares = useCallback(async () => {
    if (!scanId) return;
    setLoadingShares(true);
    setErrorMessage(null);
    try {
      const items = await getScanReportShares(scanId);
      setShares(items);
    } catch (err: unknown) {
      const e = err as { response?: { data?: { detail?: string } }; message?: string };
      logger.error('Failed to load report shares', { scanId, err });
      setErrorMessage(e?.response?.data?.detail || e?.message || 'Failed to load active share links');
    } finally {
      setLoadingShares(false);
    }
  }, [scanId]);

  const loadLogs = useCallback(async (token?: string) => {
    if (!scanId) return;
    setLoadingLogs(true);
    setLogsError(null);
    try {
      const res = await getScanShareAccessLogs(scanId, token === 'all' ? undefined : token);
      setAccessLogs(res.logs || []);
    } catch (err: unknown) {
      const e = err as { response?: { data?: { detail?: string } }; message?: string };
      logger.error('Failed to load scan share access logs', { scanId, err });
      setLogsError(e?.response?.data?.detail || e?.message || 'Failed to load access logs');
    } finally {
      setLoadingLogs(false);
    }
  }, [scanId]);

  useEffect(() => {
    if (isOpen) {
      loadShares();
      if (activeTab === 'logs') {
        loadLogs(selectedTokenFilter);
      }
    }
  }, [isOpen, loadShares, loadLogs, activeTab, selectedTokenFilter]);

  const handleCreate = async () => {
    setGenerating(true);
    setErrorMessage(null);
    setNewlyCreatedUrl(null);
    try {
      const res = await createReportShareLink(scanId, {
        format,
        expiresInDays: expiresInDays === -1 ? undefined : expiresInDays,
        password: password.trim() || undefined,
      });
      setNewlyCreatedUrl(res.short_url);
      setPassword('');
      await loadShares();
    } catch (err: unknown) {
      const e = err as { response?: { data?: { detail?: string } }; message?: string };
      setErrorMessage(e?.response?.data?.detail || e?.message || 'Failed to generate share link');
    } finally {
      setGenerating(false);
    }
  };

  const handleCopy = async (url: string, token: string) => {
    try {
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(url);
      } else {
        const textarea = document.createElement('textarea');
        textarea.value = url;
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
      }
      setCopiedToken(token);
      setTimeout(() => setCopiedToken(null), 2000);
    } catch {
      setErrorMessage('Failed to copy link to clipboard automatically. Please copy the URL manually.');
    }
  };

  const requestRevoke = (token: string) => {
    setConfirmDialog({
      isOpen: true,
      type: 'revoke',
      token,
      loading: false,
    });
  };

  const requestDelete = (token: string) => {
    setConfirmDialog({
      isOpen: true,
      type: 'delete',
      token,
      loading: false,
    });
  };

  const executeConfirmAction = async () => {
    const { type, token } = confirmDialog;
    if (!token) return;

    setConfirmDialog((prev) => ({ ...prev, loading: true }));
    try {
      if (type === 'revoke') {
        await revokeReportShareLink(token, false);
      } else {
        await revokeReportShareLink(token, true);
      }
      setConfirmDialog({ isOpen: false, type: 'revoke', token: '', loading: false });
      await loadShares();
      if (activeTab === 'logs') {
        loadLogs(selectedTokenFilter);
      }
    } catch (err: unknown) {
      const e = err as { response?: { data?: { detail?: string } }; message?: string };
      setConfirmDialog((prev) => ({ ...prev, loading: false }));
      setErrorMessage(
        e?.response?.data?.detail ||
          e?.message ||
          (type === 'revoke' ? 'Failed to disable link' : 'Failed to delete share link')
      );
    }
  };

  const cancelConfirmAction = () => {
    if (confirmDialog.loading) return;
    setConfirmDialog({ isOpen: false, type: 'revoke', token: '', loading: false });
  };

  const viewLogsForToken = (token: string) => {
    setSelectedTokenFilter(token);
    setActiveTab('logs');
    loadLogs(token);
  };

  if (!isOpen || !mounted || typeof document === 'undefined') return null;

  const activeSharesCount = shares.filter((s) => s.is_active).length;
  const totalViewsCount = shares.reduce((acc, s) => acc + (s.views_count || 0), 0);

  const modalContent = (
    <div
      className="fixed inset-0 z-[1000] flex items-center justify-center p-4 sm:p-6 bg-black/60 overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Share Report Link & Access Tracking"
        className="w-full max-w-[980px] rounded-3xl bg-white border border-gray-100 shadow-[0_25px_60px_-15px_rgba(0,0,0,0.25)] overflow-hidden flex flex-col my-auto max-h-[94vh] relative"
      >
        {/* Header with decorative purple glow background and shield */}
        <div className="relative flex items-center justify-between px-7 py-5 border-b border-gray-100 bg-gradient-to-r from-purple-50/40 via-white to-purple-50/50 shrink-0 overflow-hidden">
          {/* Subtle Decorative Shield Graphic on top-right */}
          <div className="absolute right-16 -top-4 pointer-events-none opacity-40 select-none">
            <div className="w-28 h-28 rounded-3xl bg-gradient-to-br from-indigo-200 via-purple-100 to-transparent blur-md transform rotate-12" />
          </div>
          <div className="absolute right-20 top-3 pointer-events-none opacity-60 select-none hidden sm:block">
            <div className="w-14 h-16 rounded-2xl border-2 border-indigo-200/80 bg-white/70 shadow-sm flex items-center justify-center transform rotate-6">
              <Lock size={20} className="text-indigo-400" />
            </div>
          </div>

          <div className="flex items-center gap-4 min-w-0 z-10">
            <div className="size-12 rounded-2xl bg-indigo-50 text-indigo-600 border border-indigo-100 flex items-center justify-center shrink-0 shadow-xs">
              <Share2 size={22} />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2.5 flex-wrap">
                <h3 className="text-lg font-bold text-gray-900 m-0 tracking-tight">
                  Report Sharing &amp; Access Tracking
                </h3>
                {target && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-indigo-50 text-indigo-600 border border-indigo-100 truncate max-w-[240px]">
                    {target}
                    <ExternalLink size={10} className="opacity-70" />
                  </span>
                )}
              </div>
              <p className="text-xs text-gray-500 m-0 mt-0.5">
                Generate branded share links and monitor report access in real time.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="size-8 rounded-full border border-gray-200 bg-white hover:bg-gray-50 text-gray-400 hover:text-gray-700 flex items-center justify-center transition cursor-pointer shadow-2xs z-10"
          >
            <X size={16} />
          </button>
        </div>

        {/* 2-Column Master-Detail Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 overflow-hidden flex-1 min-h-0">
          
          {/* LEFT COLUMN: Share Configuration (5 cols) */}
          <div className="lg:col-span-5 p-6 lg:border-r border-gray-100 bg-white flex flex-col gap-4 overflow-y-auto">
            {/* Section Heading */}
            <div className="flex items-start gap-2.5">
              <div className="size-7 rounded-lg bg-purple-50 text-indigo-600 flex items-center justify-center shrink-0 mt-0.5">
                <Settings size={14} />
              </div>
              <div>
                <h4 className="text-xs font-bold text-gray-900 m-0">Share Configuration</h4>
                <p className="text-[11px] text-gray-500 m-0">Create a secure, trackable link to share this report.</p>
              </div>
            </div>

            {/* 3 Metric Cards */}
            <div className="grid grid-cols-3 gap-2.5">
              <div className="p-2.5 rounded-xl border border-gray-100 bg-gray-50/50 flex items-center gap-2.5">
                <div className="size-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                  <Users size={14} />
                </div>
                <div>
                  <div className="text-sm font-bold text-gray-900 leading-none">{activeSharesCount}</div>
                  <div className="text-[10px] text-gray-500 flex items-center gap-1 mt-1">
                    <span className="size-1.5 rounded-full bg-emerald-500 inline-block" /> Active
                  </div>
                </div>
              </div>

              <div className="p-2.5 rounded-xl border border-gray-100 bg-gray-50/50 flex items-center gap-2.5">
                <div className="size-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                  <FileText size={14} />
                </div>
                <div>
                  <div className="text-sm font-bold text-gray-900 leading-none">{shares.length}</div>
                  <div className="text-[10px] text-gray-500 mt-1">Total</div>
                </div>
              </div>

              <div className="p-2.5 rounded-xl border border-gray-100 bg-gray-50/50 flex items-center gap-2.5">
                <div className="size-8 rounded-lg bg-purple-50 text-purple-600 flex items-center justify-center shrink-0">
                  <Eye size={14} />
                </div>
                <div>
                  <div className="text-sm font-bold text-gray-900 leading-none">{totalViewsCount}</div>
                  <div className="text-[10px] text-gray-500 mt-1">Views</div>
                </div>
              </div>
            </div>

            {/* Error Message */}
            {errorMessage && (
              <div className="flex items-center gap-2 p-3 rounded-xl bg-red-50 border border-red-100 text-red-600 text-xs font-medium">
                <AlertCircle size={15} className="shrink-0" />
                <span className="truncate">{errorMessage}</span>
              </div>
            )}

            {/* Newly Created URL High-Contrast Banner */}
            {newlyCreatedUrl && (
              <div className="p-3.5 rounded-2xl bg-indigo-50/70 border border-indigo-100 flex flex-col gap-2 shadow-2xs">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-indigo-900 flex items-center gap-1.5">
                    <CheckCircle2 size={14} className="text-indigo-600" />
                    <span>Branded Link Generated:</span>
                  </span>
                  <span className="text-[11px] text-indigo-600 font-medium">
                    {expiresInDays === -1 ? 'Never expires' : `${expiresInDays}d Expiry`}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    readOnly
                    value={newlyCreatedUrl}
                    className="flex-1 h-8 px-2.5 text-xs font-mono rounded-lg bg-white border border-indigo-200 text-indigo-900 outline-none select-all shadow-2xs"
                  />
                  <button
                    type="button"
                    onClick={() => handleCopy(newlyCreatedUrl, 'new')}
                    className="inline-flex items-center gap-1 h-8 px-3 rounded-lg text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 transition cursor-pointer shadow-xs shrink-0"
                  >
                    {copiedToken === 'new' ? <Check size={13} /> : <Copy size={13} />}
                    <span>{copiedToken === 'new' ? 'Copied' : 'Copy'}</span>
                  </button>
                </div>
              </div>
            )}

            {/* Creation Configuration Form */}
            <div className="space-y-4">
              {/* Deliverable Format Selector */}
              <div className="space-y-1.5">
                <label className="flex items-center gap-1.5 text-xs font-bold text-gray-700">
                  <FileText size={13} className="text-gray-400" />
                  <span>Deliverable Format</span>
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setFormat('html')}
                    className={`h-9 px-3 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 border cursor-pointer ${
                      format === 'html'
                        ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                        : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'
                    }`}
                  >
                    <FileText size={13} />
                    <span>HTML Web Report</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setFormat('pdf')}
                    className={`h-9 px-3 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 border cursor-pointer ${
                      format === 'pdf'
                        ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                        : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'
                    }`}
                  >
                    <FileText size={13} />
                    <span>PDF Deliverable</span>
                  </button>
                </div>
              </div>

              {/* Expiration Duration Pills */}
              <div className="space-y-1.5">
                <label className="flex items-center gap-1.5 text-xs font-bold text-gray-700">
                  <Clock size={13} className="text-gray-400" />
                  <span>Expiration Duration</span>
                </label>
                <div className="grid grid-cols-4 gap-1.5">
                  {[
                    { label: '24h', val: 1 },
                    { label: '7 Days', val: 7 },
                    { label: '30 Days', val: 30 },
                    { label: 'Never', val: -1 },
                  ].map((dur) => (
                    <button
                      key={dur.val}
                      type="button"
                      onClick={() => setExpiresInDays(dur.val)}
                      className={`h-8 rounded-xl text-xs font-medium transition cursor-pointer border ${
                        expiresInDays === dur.val
                          ? 'bg-indigo-50/80 text-indigo-700 border-indigo-300 font-bold'
                          : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'
                      }`}
                    >
                      {dur.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Optional Password / PIN Protection */}
              <div className="space-y-1.5">
                <label className="flex items-center gap-1.5 text-xs font-bold text-gray-700">
                  <Lock size={13} className="text-gray-400" />
                  <span>Password / PIN Protection (Optional)</span>
                </label>
                <div className="relative">
                  <input
                    type="text"
                    placeholder="e.g. 8492 or leave empty for open access"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full h-9 pl-3 pr-8 rounded-xl bg-white border border-gray-200 text-xs text-gray-800 placeholder:text-gray-400 outline-none focus:border-indigo-500 font-mono transition shadow-2xs"
                  />
                  <div className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none">
                    <Eye size={13} />
                  </div>
                </div>
                <p className="text-[11px] text-gray-400 m-0">Add a password or PIN to restrict access to this report.</p>
              </div>

              {/* Generate Button */}
              <button
                type="button"
                onClick={handleCreate}
                disabled={generating}
                className="w-full h-10 mt-1 rounded-xl text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 active:scale-[0.99] transition cursor-pointer disabled:opacity-50 flex items-center justify-center gap-2 shadow-sm"
              >
                {generating ? (
                  <Loader2 size={15} className="animate-spin" />
                ) : (
                  <Link2 size={15} />
                )}
                <span>{generating ? 'Generating Link…' : 'Generate Secure Short Link'}</span>
                {!generating && <ArrowRight size={14} />}
              </button>

              <div className="flex items-center justify-center gap-1.5 text-[11px] text-gray-400 pt-1">
                <span className="size-1.5 rounded-full bg-emerald-500" />
                <span>Links are encrypted and include real-time access tracking.</span>
              </div>
            </div>
          </div>

          {/* RIGHT COLUMN: Active Share Links & Real-Time Logs (7 cols) */}
          <div className="lg:col-span-7 flex flex-col min-h-0 bg-white">
            {/* Tab Navigation */}
            <div className="flex items-center justify-between px-6 pt-4 border-b border-gray-100 bg-white">
              <div className="flex items-center gap-5">
                <button
                  type="button"
                  onClick={() => setActiveTab('links')}
                  className={`pb-3 text-xs font-bold transition cursor-pointer flex items-center gap-2 border-b-2 ${
                    activeTab === 'links'
                      ? 'border-indigo-600 text-indigo-600'
                      : 'border-transparent text-gray-500 hover:text-gray-800'
                  }`}
                >
                  <Link2 size={14} />
                  <span>Active Share Links ({shares.length})</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('logs');
                    loadLogs(selectedTokenFilter);
                  }}
                  className={`pb-3 text-xs font-bold transition cursor-pointer flex items-center gap-2 border-b-2 ${
                    activeTab === 'logs'
                      ? 'border-indigo-600 text-indigo-600'
                      : 'border-transparent text-gray-500 hover:text-gray-800'
                  }`}
                >
                  <BarChart2 size={14} />
                  <span>Visitor Logs &amp; IP Tracking</span>
                  {accessLogs.length > 0 && (
                    <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-indigo-50 text-indigo-600 font-mono font-bold">
                      {accessLogs.length}
                    </span>
                  )}
                </button>
              </div>

              {activeTab === 'links' ? (
                <div className="flex items-center gap-3 pb-3">
                  <button
                    type="button"
                    onClick={() => loadShares()}
                    disabled={loadingShares}
                    title="Reload links"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-gray-500 hover:text-indigo-600 transition cursor-pointer"
                  >
                    <RefreshCw size={11} className={loadingShares ? 'animate-spin text-indigo-600' : ''} />
                    <span>Reload</span>
                  </button>
                  <div className="flex items-center gap-1 text-[11px] text-gray-400 font-medium">
                    <span>Newest first</span>
                    <ChevronDown size={12} />
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => loadLogs(selectedTokenFilter)}
                  disabled={loadingLogs}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700 transition cursor-pointer pb-3"
                >
                  <RefreshCw size={11} className={loadingLogs ? 'animate-spin' : ''} />
                  <span>Refresh</span>
                </button>
              )}
            </div>

            {/* TAB CONTENT */}
            <div className="p-5 flex-1 overflow-y-auto min-h-[380px] max-h-[560px]">
              {/* TAB 1: Shares List */}
              {activeTab === 'links' && (
                <div>
                  {loadingShares ? (
                    <div className="h-64 flex flex-col items-center justify-center gap-2 text-xs text-gray-400">
                      <Loader2 size={18} className="animate-spin text-indigo-600" />
                      <span>Loading active links…</span>
                    </div>
                  ) : shares.length === 0 ? (
                    <div className="h-64 flex flex-col items-center justify-center p-6 text-center border border-dashed border-gray-200 rounded-2xl bg-gray-50/50">
                      <Link2 size={24} className="text-gray-300 mb-2" />
                      <h4 className="text-xs font-bold text-gray-800 m-0">No share links created yet</h4>
                      <p className="text-[11px] text-gray-400 mt-1 max-w-xs m-0">
                        Use the configuration on the left to create your first protected deliverable link.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      {shares.map((item) => (
                        <div
                          key={item.id}
                          className={`p-3.5 rounded-2xl bg-white border border-gray-100 flex items-center justify-between gap-3 transition hover:border-gray-200 shadow-2xs ${
                            item.is_active ? 'opacity-100' : 'opacity-60'
                          }`}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="size-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                              <Link2 size={16} />
                            </div>

                            <div className="min-w-0 space-y-1">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="font-mono font-bold text-xs text-gray-900">
                                  /r/{item.token}
                                </span>
                                <span className="px-1.5 py-0.5 rounded text-[10px] font-mono font-bold uppercase bg-gray-100 text-gray-600">
                                  {item.format}
                                </span>
                                {item.is_password_protected && (
                                  <span className="inline-flex items-center gap-1 text-[10px] font-medium text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200/60">
                                    <Lock size={10} /> PIN Protected
                                  </span>
                                )}
                                {item.is_active ? (
                                  <span className="text-[10px] font-medium text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200/60">
                                    Active
                                  </span>
                                ) : (
                                  <span className="text-[10px] font-medium text-red-700 bg-red-50 px-2 py-0.5 rounded-full border border-red-200/60">
                                    Revoked
                                  </span>
                                )}
                              </div>

                              <div className="flex items-center gap-2 text-[11px] text-gray-400">
                                <button
                                  type="button"
                                  onClick={() => viewLogsForToken(item.token)}
                                  className="inline-flex items-center gap-1 text-indigo-600 hover:text-indigo-700 font-medium cursor-pointer"
                                >
                                  <Eye size={11} />
                                  <span>{item.views_count} view{item.views_count === 1 ? '' : 's'}</span>
                                </button>
                                <span>&bull;</span>
                                <span>
                                  {item.expires_at
                                    ? `Expires ${new Date(item.expires_at).toLocaleDateString()}`
                                    : 'Never expires'}
                                </span>
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => viewLogsForToken(item.token)}
                              title="View Access Logs & IP Activity"
                              className="size-8 rounded-lg bg-white hover:bg-gray-50 text-gray-500 hover:text-gray-800 border border-gray-200 flex items-center justify-center transition cursor-pointer shadow-2xs"
                            >
                              <BarChart2 size={13} />
                            </button>
                            {item.is_active && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => handleCopy(item.short_url, item.token)}
                                  title="Copy Link to Clipboard"
                                  className="size-8 rounded-lg bg-white hover:bg-gray-50 text-gray-500 hover:text-gray-800 border border-gray-200 flex items-center justify-center transition cursor-pointer shadow-2xs"
                                >
                                  {copiedToken === item.token ? (
                                    <Check size={13} className="text-emerald-600" />
                                  ) : (
                                    <Copy size={13} />
                                  )}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => requestRevoke(item.token)}
                                  title="Disable Link"
                                  className="size-8 rounded-lg bg-amber-50 hover:bg-amber-100/70 text-amber-600 border border-amber-200/60 flex items-center justify-center transition cursor-pointer"
                                >
                                  <Ban size={13} />
                                </button>
                              </>
                            )}
                            <button
                              type="button"
                              onClick={() => requestDelete(item.token)}
                              title="Permanently Delete Share Link"
                              className="size-8 rounded-lg bg-red-50 hover:bg-red-100/70 text-red-600 border border-red-200/60 flex items-center justify-center transition cursor-pointer"
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* TAB 2: Logs List */}
              {activeTab === 'logs' && (
                <div className="space-y-3">
                  {/* Filter Toolbar & Summary */}
                  <div className="flex items-center justify-between gap-3 bg-gray-50/80 p-2.5 rounded-2xl border border-gray-100">
                    <div className="flex items-center gap-2 flex-1 min-w-0">
                      <div className="size-6 rounded-md bg-white border border-gray-200 flex items-center justify-center shrink-0 text-gray-400">
                        <Filter size={12} />
                      </div>
                      <span className="text-xs font-semibold text-gray-700 shrink-0">Filter Link:</span>
                      <select
                        value={selectedTokenFilter}
                        onChange={(e) => setSelectedTokenFilter(e.target.value)}
                        className="h-8 px-3 text-xs rounded-xl bg-white border border-gray-200 text-gray-800 outline-none cursor-pointer font-mono flex-1 min-w-0 shadow-2xs focus:border-indigo-500"
                      >
                        <option value="all">All Shared Links ({shares.length} links &bull; {accessLogs.length} events)</option>
                        {shares.map((s) => (
                          <option key={s.id} value={s.token}>
                            /r/{s.token} ({s.format.toUpperCase()} &bull; {s.views_count} views)
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200/60 text-[11px] font-medium">
                        <span className="size-1.5 rounded-full bg-emerald-500 animate-pulse" />
                        Live Tracking
                      </span>
                    </div>
                  </div>

                  {logsError && (
                    <div className="flex items-center gap-2 p-3 rounded-xl bg-red-50 border border-red-100 text-red-600 text-xs">
                      <AlertCircle size={15} className="shrink-0" />
                      <span>{logsError}</span>
                    </div>
                  )}

                  {/* Logs Listing */}
                  {loadingLogs ? (
                    <div className="h-64 flex flex-col items-center justify-center gap-2 text-xs text-gray-400">
                      <Loader2 size={20} className="animate-spin text-indigo-600" />
                      <span>Loading visitor access logs…</span>
                    </div>
                  ) : accessLogs.length === 0 ? (
                    <div className="h-64 flex flex-col items-center justify-center p-6 text-center border border-dashed border-gray-200 rounded-2xl bg-gray-50/50">
                      <div className="size-12 rounded-2xl bg-gray-100 flex items-center justify-center text-gray-400 mb-2.5">
                        <Globe size={22} />
                      </div>
                      <h4 className="text-xs font-bold text-gray-800 m-0">No visits recorded yet</h4>
                      <p className="text-[11px] text-gray-400 mt-1 max-w-xs m-0">
                        When someone opens any shared link, their IP address, browser, OS, referer, and access state appear here in real time.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-2.5 max-h-[460px] overflow-y-auto pr-1">
                      {accessLogs.map((log) => {
                        const parsed = parseUserAgent(log.user_agent);
                        const isSuccess = log.status_code === 200 || log.status_text?.toLowerCase().includes('unlocked');
                        const isBlocked = log.status_code === 403 || log.status_text?.toLowerCase().includes('revoked') || log.status_text?.toLowerCase().includes('failed');
                        const isPinReq = log.status_text?.toLowerCase().includes('pin_required');

                        return (
                          <div
                            key={log.id}
                            className="p-3.5 rounded-2xl bg-white border border-gray-100 hover:border-gray-200 shadow-2xs transition flex flex-col gap-2.5"
                          >
                            {/* Top row: IP Badge + Token Link + Status Tag + Timestamp */}
                            <div className="flex items-center justify-between gap-2 flex-wrap">
                              <div className="flex items-center gap-2 flex-wrap">
                                {/* IP Pill */}
                                <span className="font-mono font-bold text-xs text-gray-900 px-2.5 py-1 rounded-lg bg-gray-50 border border-gray-200 flex items-center gap-1.5 shadow-2xs">
                                  <Globe size={13} className="text-indigo-600 shrink-0" />
                                  <span className="text-gray-400 text-[10px] font-sans font-semibold uppercase">IP</span>
                                  <span className="text-indigo-700 tracking-tight">
                                    {log.ip_address === '::1' ? '127.0.0.1 (Localhost / ::1)' : log.ip_address}
                                  </span>
                                </span>

                                {/* Target Token Pill */}
                                <span className="font-mono text-xs font-semibold text-gray-700 px-2 py-0.5 rounded-md bg-gray-100 border border-gray-200/60">
                                  /r/{log.token}
                                </span>

                                {/* Access Status Badge */}
                                <span
                                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold tracking-tight uppercase border ${
                                    isSuccess
                                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200/70'
                                      : isBlocked
                                      ? 'bg-red-50 text-red-700 border-red-200/70'
                                      : isPinReq
                                      ? 'bg-amber-50 text-amber-700 border-amber-200/70'
                                      : 'bg-indigo-50 text-indigo-700 border-indigo-200/70'
                                  }`}
                                >
                                  {log.status_text || `${log.status_code}`}
                                </span>
                              </div>

                              {/* Timestamp */}
                              <div className="flex items-center gap-1.5 text-[11px] text-gray-400 font-mono shrink-0">
                                <Clock size={12} className="text-gray-400" />
                                <span>
                                  {log.created_at
                                    ? new Date(log.created_at).toLocaleString(undefined, {
                                        month: 'short',
                                        day: 'numeric',
                                        hour: '2-digit',
                                        minute: '2-digit',
                                        second: '2-digit',
                                      })
                                    : 'Unknown time'}
                                </span>
                              </div>
                            </div>

                            {/* Bottom row: Device / OS / Browser + Referer */}
                            <div className="flex items-center justify-between gap-3 text-xs text-gray-500 pt-0.5 border-t border-gray-50 flex-wrap">
                              <div className="flex items-center gap-2">
                                <div className="size-5 rounded bg-gray-100 flex items-center justify-center text-gray-500 shrink-0">
                                  <Laptop size={12} />
                                </div>
                                <span className="font-medium text-gray-700">
                                  {parsed.browser}
                                </span>
                                <span className="text-gray-300">&bull;</span>
                                <span className="text-gray-500 font-medium">
                                  {parsed.os}
                                </span>
                              </div>

                              {log.referer ? (
                                <span className="text-[11px] text-gray-400 truncate max-w-sm font-mono flex items-center gap-1">
                                  <span className="text-gray-300">via</span>
                                  <span className="text-gray-600 truncate">{log.referer}</span>
                                </span>
                              ) : (
                                <span className="text-[11px] text-gray-400 font-mono">
                                  Direct Navigation
                                </span>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Modal Bottom Footer */}
        <div className="px-6 py-3.5 border-t border-gray-100 bg-gray-50/60 flex items-center justify-between text-xs text-gray-500">
          <div className="flex items-center gap-2">
            <ShieldCheck size={16} className="text-emerald-600 shrink-0" />
            <div>
              <span className="font-bold text-gray-800">Enterprise-grade security</span>
              <span className="hidden sm:inline text-gray-500 ml-1.5">
                All links are encrypted, trackable, and can be revoked at any time.
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1 text-indigo-600 hover:text-indigo-700 font-semibold cursor-pointer">
            <span className="text-gray-400 font-normal">Need help?</span>
            <span className="hover:underline flex items-center gap-1">View documentation <ExternalLink size={11} /></span>
          </div>
        </div>

        {/* Confirmation Modal Overlay (Pure White Theme as requested) */}
        {confirmDialog.isOpen && (
          <div
            className="fixed inset-0 z-[1050] flex items-center justify-center p-4 bg-black/55 animate-fadeIn"
            onClick={(e) => {
              if (e.target === e.currentTarget && !confirmDialog.loading) cancelConfirmAction();
            }}
          >
            <div
              role="alertdialog"
              aria-modal="true"
              className="w-full max-w-[440px] rounded-2xl bg-white border border-gray-200 shadow-2xl p-6 space-y-4 animate-scaleUp text-left"
            >
              {/* Header: Icon + Title/Description + Close 'X' Button */}
              <div className="flex items-start gap-3.5">
                <div
                  className={`size-11 rounded-2xl flex items-center justify-center shrink-0 border ${
                    confirmDialog.type === 'delete'
                      ? 'bg-red-50 text-red-500 border-red-100'
                      : 'bg-amber-50 text-amber-500 border-amber-100'
                  }`}
                >
                  {confirmDialog.type === 'delete' ? <Trash2 size={20} /> : <Ban size={20} />}
                </div>

                <div className="space-y-1 flex-1 min-w-0 pr-1">
                  <h4 className="text-base font-bold text-gray-900 m-0 tracking-tight">
                    {confirmDialog.type === 'delete' ? 'Delete Share Link?' : 'Disable Share Link?'}
                  </h4>
                  <p className="text-xs text-gray-500 m-0 leading-relaxed">
                    {confirmDialog.type === 'delete'
                      ? 'This will permanently delete the share link. This action cannot be undone.'
                      : 'This will temporarily deactivate the share link. Visitors will be unable to view it.'}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={cancelConfirmAction}
                  disabled={confirmDialog.loading}
                  aria-label="Close"
                  className="text-gray-400 hover:text-gray-600 p-1 rounded-lg hover:bg-gray-100 transition cursor-pointer shrink-0 -mt-1 -mr-1"
                >
                  <X size={18} />
                </button>
              </div>

              {/* Token Row Container */}
              <div className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-gray-50 border border-gray-100">
                <Link2 size={15} className="text-gray-400 shrink-0" />
                <span className="font-mono font-bold text-xs text-gray-800 tracking-tight">
                  /r/{confirmDialog.token}
                </span>
              </div>

              {/* Warning Strip */}
              <div className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-red-50/85 border border-red-100 text-red-600 text-xs">
                <AlertCircle size={15} className="shrink-0 text-red-500" />
                <span className="leading-snug">
                  {confirmDialog.type === 'delete'
                    ? 'Any existing access to this link will stop working immediately.'
                    : 'Visitors attempting to access this link will receive a 404.'}
                </span>
              </div>

              {/* Actions Footer */}
              <div className="flex items-center justify-end gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={cancelConfirmAction}
                  disabled={confirmDialog.loading}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-gray-700 hover:text-gray-900 bg-white hover:bg-gray-100 border border-gray-200 transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={executeConfirmAction}
                  disabled={confirmDialog.loading}
                  className={`px-5 py-2 rounded-xl text-xs font-bold text-white transition flex items-center gap-1.5 cursor-pointer shadow-sm ${
                    confirmDialog.type === 'delete'
                      ? 'bg-[#dc2626] hover:bg-[#b91c1c] active:bg-[#991b1b]'
                      : 'bg-amber-600 hover:bg-amber-700 active:bg-amber-800'
                  }`}
                >
                  {confirmDialog.loading && <Loader2 size={13} className="animate-spin" />}
                  <span>
                    {confirmDialog.loading
                      ? 'Processing…'
                      : confirmDialog.type === 'delete'
                      ? 'Delete'
                      : 'Disable'}
                  </span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );

  return createPortal(modalContent, document.body);
}