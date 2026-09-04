'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import {
  X,
  Upload,
  CheckCircle2,
  AlertTriangle,
  Cpu,
  FileCode,
  Sparkles,
} from 'lucide-react';
import { firmwareService } from '../services/firmware.service';

interface FirmwareUploadModalProps {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export function FirmwareUploadModal({ open, onClose, onSuccess }: FirmwareUploadModalProps) {
  const [file, setFile] = useState<File | null>(null);
  const [vendor, setVendor] = useState('');
  const [deviceModel, setDeviceModel] = useState('');
  const [version, setVersion] = useState('1.0.0');
  const [architecture, setArchitecture] = useState('Auto-Detect');
  const [autoAudit, setAutoAudit] = useState(true);

  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [isDragOver, setIsDragOver] = useState(false);
  const [mounted, setMounted] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const modalRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Close on Escape key & lock background scroll
  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !uploading) {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = originalOverflow;
    };
  }, [open, uploading, onClose]);

  // Reset form when modal opens
  useEffect(() => {
    if (open) {
      setFile(null);
      setError(null);
      setUploading(false);
      setUploadProgress(0);
    }
  }, [open]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
      setError(null);
    }
  };

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      setFile(e.dataTransfer.files[0]);
      setError(null);
    }
  }, []);

  const handleRemoveFile = (e: React.MouseEvent) => {
    e.stopPropagation();
    setFile(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) {
      setError('Please select a firmware binary file to upload.');
      return;
    }

    try {
      setUploading(true);
      setError(null);
      setUploadProgress(20);

      const progressInterval = setInterval(() => {
        setUploadProgress((prev) => (prev < 85 ? prev + 15 : prev));
      }, 300);

      const formData = new FormData();
      formData.append('file', file);
      if (vendor.trim()) formData.append('vendor', vendor.trim());
      if (deviceModel.trim()) formData.append('device_model', deviceModel.trim());
      if (version.trim()) formData.append('version', version.trim());
      if (architecture && architecture !== 'Auto-Detect') formData.append('architecture', architecture);
      formData.append('auto_audit', autoAudit ? 'true' : 'false');

      await firmwareService.uploadFirmware(formData);

      clearInterval(progressInterval);
      setUploadProgress(100);

      setTimeout(() => {
        onSuccess();
        onClose();
      }, 400);
    } catch (err: any) {
      setError(err?.response?.data?.detail || err?.message || 'Failed to upload firmware binary');
      setUploading(false);
      setUploadProgress(0);
    }
  };

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  if (!open || !mounted) return null;

  const modalContent = (
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center p-3 sm:p-5 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150"
      onClick={(e) => {
        if (e.target === e.currentTarget && !uploading) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="upload-modal-title"
    >
      <div
        ref={modalRef}
        className="w-full max-w-lg sm:max-w-xl max-h-[90vh] flex flex-col bg-[var(--bg-card)] border border-[var(--border-default)] rounded-2xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-150"
        style={{
          backgroundColor: 'var(--bg-card)',
          borderColor: 'var(--border-default)',
          color: 'var(--text-primary)',
        }}
      >
        {/* Modal Header */}
        <div
          className="flex items-center justify-between px-5 sm:px-6 py-4 sm:py-5 border-b border-[var(--border-default)] shrink-0"
          style={{ backgroundColor: 'var(--bg-card)' }}
        >
          <div className="flex items-center gap-3">
            <div className="size-10 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-md shadow-indigo-500/25 flex items-center justify-center shrink-0">
              <Cpu size={20} strokeWidth={2.4} />
            </div>
            <div>
              <h2
                id="upload-modal-title"
                className="text-base sm:text-lg font-bold text-[var(--text-primary)] m-0"
                style={{ color: 'var(--text-primary)' }}
              >
                Upload Firmware
              </h2>
              <p
                className="text-xs text-[var(--text-muted)] m-0"
                style={{ color: 'var(--text-muted)' }}
              >
                Add a firmware image for automated extraction and security audit
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={uploading}
            className="p-2 text-[var(--text-muted)] hover:text-[var(--text-primary)] rounded-xl hover:bg-[var(--bg-elevated)] transition-colors cursor-pointer disabled:opacity-50"
            aria-label="Close modal"
          >
            <X size={18} />
          </button>
        </div>

        {/* Modal Scrollable Body */}
        <form onSubmit={handleSubmit} className="p-5 sm:p-6 space-y-4 overflow-y-auto flex-1">
          {error && (
            <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs flex items-center gap-2.5 animate-in fade-in">
              <AlertTriangle size={16} className="shrink-0 text-rose-500" />
              <span className="flex-1 font-medium">{error}</span>
              <button
                type="button"
                onClick={() => setError(null)}
                className="text-rose-400 hover:text-rose-300 p-1 rounded"
              >
                <X size={13} />
              </button>
            </div>
          )}

          {/* Drag & Drop Zone */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragOver(true);
            }}
            onDragLeave={() => setIsDragOver(false)}
            onDrop={handleDrop}
            onClick={() => {
              if (!file && fileInputRef.current) fileInputRef.current.click();
            }}
            className={`p-5 sm:p-6 rounded-2xl border-2 border-dashed transition-all text-center ${
              isDragOver
                ? 'border-indigo-500 bg-indigo-500/10 ring-4 ring-indigo-500/10 cursor-copy'
                : file
                ? 'border-emerald-500/50 bg-emerald-500/5'
                : 'border-[var(--border-default)] hover:border-indigo-500/60 bg-[var(--bg-elevated)]/40 hover:bg-[var(--bg-elevated)] cursor-pointer'
            }`}
            style={{
              borderColor: isDragOver
                ? 'var(--accent-primary)'
                : file
                ? 'var(--status-success)'
                : 'var(--border-default)',
            }}
          >
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileChange}
              className="hidden"
              accept=".bin,.img,.hex,.iso,.tar.gz,.tgz,.zip,.qcow2,.fw"
            />

            {file ? (
              <div
                className="flex flex-col sm:flex-row items-center justify-between gap-3 p-3 rounded-xl border border-[var(--border-default)]"
                style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-default)' }}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="size-10 rounded-xl bg-emerald-500/15 text-emerald-500 flex items-center justify-center shrink-0">
                    <FileCode size={20} strokeWidth={2.2} />
                  </div>
                  <div className="text-left min-w-0">
                    <span
                      className="text-xs sm:text-sm font-bold text-[var(--text-primary)] block truncate"
                      style={{ color: 'var(--text-primary)' }}
                    >
                      {file.name}
                    </span>
                    <span
                      className="text-[11px] font-mono text-[var(--text-muted)]"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      {formatFileSize(file.size)}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={uploading}
                    className="px-2.5 py-1 text-xs font-semibold text-indigo-500 hover:text-indigo-400 hover:bg-indigo-500/10 rounded-lg transition-colors cursor-pointer"
                  >
                    Replace
                  </button>
                  <button
                    type="button"
                    onClick={handleRemoveFile}
                    disabled={uploading}
                    className="p-1.5 text-[var(--text-muted)] hover:text-rose-500 hover:bg-rose-500/10 rounded-lg transition-colors cursor-pointer"
                    title="Remove file"
                  >
                    <X size={15} />
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center">
                <div className="size-12 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-500 flex items-center justify-center mb-2.5 shadow-xs">
                  <Upload size={22} strokeWidth={2.2} />
                </div>
                <span
                  className="text-xs sm:text-sm font-bold text-[var(--text-primary)]"
                  style={{ color: 'var(--text-primary)' }}
                >
                  Drag and drop your firmware binary, or{' '}
                  <span className="text-indigo-500 underline font-semibold">browse files</span>
                </span>
                <p
                  className="text-[11px] text-[var(--text-muted)] mt-1 max-w-sm m-0"
                  style={{ color: 'var(--text-muted)' }}
                >
                  Supports <strong className="text-[var(--text-secondary)]">.bin, .img, .hex, .tar.gz, .zip, .qcow2</strong> (up to 1 GB)
                </p>
              </div>
            )}
          </div>

          {/* Form Fields Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label
                className="block text-xs font-semibold text-[var(--text-secondary)] mb-1"
                style={{ color: 'var(--text-secondary)' }}
              >
                Vendor / OEM <span className="text-[10px] font-normal text-[var(--text-muted)]">(Optional)</span>
              </label>
              <input
                type="text"
                placeholder="e.g. TP-Link, OpenWrt, Cisco"
                value={vendor}
                onChange={(e) => setVendor(e.target.value)}
                disabled={uploading}
                className="w-full px-3.5 py-2 text-xs rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)] text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/15 transition-all"
                style={{
                  backgroundColor: 'var(--bg-elevated)',
                  borderColor: 'var(--border-default)',
                  color: 'var(--text-primary)',
                }}
              />
            </div>

            <div>
              <label
                className="block text-xs font-semibold text-[var(--text-secondary)] mb-1"
                style={{ color: 'var(--text-secondary)' }}
              >
                Device Model <span className="text-[10px] font-normal text-[var(--text-muted)]">(Optional)</span>
              </label>
              <input
                type="text"
                placeholder="e.g. Archer C7, Router-v2"
                value={deviceModel}
                onChange={(e) => setDeviceModel(e.target.value)}
                disabled={uploading}
                className="w-full px-3.5 py-2 text-xs rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)] text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/15 transition-all"
                style={{
                  backgroundColor: 'var(--bg-elevated)',
                  borderColor: 'var(--border-default)',
                  color: 'var(--text-primary)',
                }}
              />
            </div>

            <div>
              <label
                className="block text-xs font-semibold text-[var(--text-secondary)] mb-1"
                style={{ color: 'var(--text-secondary)' }}
              >
                Firmware Version
              </label>
              <input
                type="text"
                placeholder="e.g. 1.0.0 or 22.03.5"
                value={version}
                onChange={(e) => setVersion(e.target.value)}
                disabled={uploading}
                className="w-full px-3.5 py-2 text-xs rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)] text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/15 transition-all font-mono"
                style={{
                  backgroundColor: 'var(--bg-elevated)',
                  borderColor: 'var(--border-default)',
                  color: 'var(--text-primary)',
                }}
              />
            </div>

            <div>
              <label
                className="block text-xs font-semibold text-[var(--text-secondary)] mb-1"
                style={{ color: 'var(--text-secondary)' }}
              >
                Architecture
              </label>
              <select
                value={architecture}
                onChange={(e) => setArchitecture(e.target.value)}
                disabled={uploading}
                className="w-full px-3.5 py-2 text-xs rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)] text-[var(--text-primary)] focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/15 transition-all font-mono"
                style={{
                  backgroundColor: 'var(--bg-elevated)',
                  borderColor: 'var(--border-default)',
                  color: 'var(--text-primary)',
                }}
              >
                <option value="Auto-Detect">Auto-Detect</option>
                <option value="ARM (32-bit / AArch64)">ARM (32-bit / AArch64)</option>
                <option value="MIPS / MIPS64">MIPS / MIPS64</option>
                <option value="x86 / x86_64">x86 / x86_64</option>
                <option value="RISC-V">RISC-V</option>
                <option value="PowerPC">PowerPC</option>
              </select>
            </div>
          </div>

          {/* Auto-Audit Toggle */}
          <div
            className="flex items-center justify-between p-3.5 rounded-xl border border-[var(--border-default)]"
            style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border-default)' }}
          >
            <div className="space-y-0.5 pr-3">
              <span
                className="text-xs font-bold text-[var(--text-primary)] flex items-center gap-1.5"
                style={{ color: 'var(--text-primary)' }}
              >
                <Sparkles size={14} className="text-indigo-500" />
                Start Analysis Immediately
              </span>
              <p
                className="text-[11px] text-[var(--text-muted)] m-0"
                style={{ color: 'var(--text-muted)' }}
              >
                Automatically extracts partitions, checks mitigations, finds secrets, and builds SBOM
              </p>
            </div>
            <label className="relative inline-flex items-center cursor-pointer shrink-0">
              <input
                type="checkbox"
                checked={autoAudit}
                onChange={(e) => setAutoAudit(e.target.checked)}
                disabled={uploading}
                className="sr-only peer"
              />
              <div className="w-9 h-5 bg-gray-400 dark:bg-gray-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-indigo-600"></div>
            </label>
          </div>

          {/* Upload Progress Bar */}
          {uploading && (
            <div className="space-y-1.5 pt-1 animate-in fade-in">
              <div className="flex items-center justify-between text-xs font-mono">
                <span className="text-indigo-500 font-semibold flex items-center gap-1.5">
                  <span className="size-2 rounded-full bg-indigo-500 animate-ping" />
                  Uploading &amp; preparing workspace...
                </span>
                <span className="text-[var(--text-secondary)] font-bold">{uploadProgress}%</span>
              </div>
              <div className="h-2 w-full rounded-full bg-[var(--bg-elevated)] overflow-hidden border border-[var(--border-subtle)]">
                <div
                  className="h-full bg-gradient-to-r from-indigo-500 to-violet-500 transition-all duration-300 shadow-xs shadow-indigo-500/50"
                  style={{ width: `${uploadProgress}%` }}
                />
              </div>
            </div>
          )}

          {/* Actions */}
          <div
            className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2.5 pt-3 border-t border-[var(--border-subtle)]"
            style={{ borderColor: 'var(--border-subtle)' }}
          >
            <button
              type="button"
              onClick={onClose}
              disabled={uploading}
              className="w-full sm:w-auto px-4 py-2.5 text-xs font-semibold rounded-xl border border-[var(--border-default)] transition-colors cursor-pointer disabled:opacity-50"
              style={{
                backgroundColor: 'var(--bg-elevated)',
                borderColor: 'var(--border-default)',
                color: 'var(--text-secondary)',
              }}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={uploading || !file}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-2.5 text-xs font-bold text-white bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 rounded-xl shadow-md shadow-indigo-500/25 disabled:opacity-50 transition-all cursor-pointer"
            >
              {uploading ? (
                <>
                  <div className="size-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  <span>Processing...</span>
                </>
              ) : (
                <>
                  <Upload size={14} strokeWidth={2.4} />
                  <span>Upload &amp; Analyze</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(modalContent, document.body) : null;
}
