'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { useRouter } from 'next/navigation';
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
  const router = useRouter();
  const [file, setFile] = useState<File | null>(null);
  const [vendor, setVendor] = useState('');
  const [deviceModel, setDeviceModel] = useState('');
  const [version, setVersion] = useState('1.0.0');
  const [architecture, setArchitecture] = useState('Auto-Detect');
  const [autoAudit, setAutoAudit] = useState(true);

  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadedBytes, setUploadedBytes] = useState(0);
  const [totalBytes, setTotalBytes] = useState(0);
  const [uploadSpeed, setUploadSpeed] = useState(0);
  const [chunkStatus, setChunkStatus] = useState<{ current: number; total: number }>({ current: 0, total: 0 });
  const [uploadStage, setUploadStage] = useState<'init' | 'uploading' | 'finalizing' | 'complete'>('init');
  const [error, setError] = useState<string | null>(null);
  const [isDragOver, setIsDragOver] = useState(false);
  const [mounted, setMounted] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const modalRef = useRef<HTMLDivElement | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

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
      setUploadedBytes(0);
      setTotalBytes(0);
      setUploadSpeed(0);
      setChunkStatus({ current: 0, total: 0 });
      setUploadStage('init');
      abortControllerRef.current = null;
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

  const handleCancelUpload = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    setUploading(false);
    setUploadProgress(0);
    setError('Upload cancelled.');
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
      setUploadProgress(0);
      setUploadedBytes(0);
      setTotalBytes(file.size);
      setUploadStage('init');

      const controller = new AbortController();
      abortControllerRef.current = controller;

      const asset = await firmwareService.uploadFirmwareChunked({
        file,
        vendor: vendor.trim() || undefined,
        deviceModel: deviceModel.trim() || undefined,
        version: version.trim() || undefined,
        architecture: architecture && architecture !== 'Auto-Detect' ? architecture : undefined,
        autoAudit,
        onProgress: (info) => {
          setUploadProgress(info.percent);
          setUploadedBytes(info.bytesUploaded);
          setTotalBytes(info.totalBytes);
          setUploadSpeed(info.speedBytesPerSec);
          setChunkStatus({ current: info.chunkIndex, total: info.totalChunks });
          setUploadStage(info.stage);
        },
        signal: controller.signal,
      });

      setUploadProgress(100);
      setUploadStage('complete');

      setTimeout(() => {
        onSuccess();
        onClose();
        if (asset?.last_audit_id) {
          router.push(`/firmware/audits/${asset.last_audit_id}`);
        }
      }, 400);
    } catch (err: any) {
      if (err.message === 'Upload cancelled by user' || err.name === 'CanceledError') {
        setError('Upload cancelled.');
      } else {
        setError(err?.response?.data?.detail || err?.message || 'Failed to upload firmware binary');
      }
      setUploading(false);
      setUploadProgress(0);
    }
  };

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
    return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
  };

  const formatSpeed = (bytesPerSec: number) => {
    if (!bytesPerSec || bytesPerSec <= 0) return '';
    if (bytesPerSec < 1024 * 1024) return `${(bytesPerSec / 1024).toFixed(0)} KB/s`;
    return `${(bytesPerSec / (1024 * 1024)).toFixed(1)} MB/s`;
  };

  const calculateEta = () => {
    if (!uploadSpeed || uploadSpeed <= 0 || !totalBytes || uploadedBytes >= totalBytes) return null;
    const remainingBytes = totalBytes - uploadedBytes;
    const remainingSeconds = Math.ceil(remainingBytes / uploadSpeed);
    if (remainingSeconds < 60) return `${remainingSeconds}s remaining`;
    const minutes = Math.floor(remainingSeconds / 60);
    const secs = remainingSeconds % 60;
    return `${minutes}m ${secs}s remaining`;
  };

  if (!open || !mounted) return null;

  const modalContent = (
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150"
      onClick={(e) => {
        if (e.target === e.currentTarget && !uploading) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="upload-modal-title"
    >
      <div
        ref={modalRef}
        className="w-full max-w-[490px] flex flex-col bg-[var(--bg-card)] border border-[var(--border-default)] rounded-2xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-150"
        style={{
          backgroundColor: 'var(--bg-card)',
          borderColor: 'var(--border-default)',
          color: 'var(--text-primary)',
        }}
      >
        {/* Modal Header */}
        <div
          className="flex items-center justify-between px-5 py-3.5 border-b border-[var(--border-default)] shrink-0"
          style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-default)' }}
        >
          <div className="flex items-center gap-2.5">
            <div className="size-8 rounded-lg bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-xs flex items-center justify-center shrink-0">
              <Cpu size={16} strokeWidth={2.4} />
            </div>
            <div>
              <h2
                id="upload-modal-title"
                className="text-sm font-bold text-[var(--text-primary)] m-0 leading-tight"
                style={{ color: 'var(--text-primary)' }}
              >
                Upload Firmware
              </h2>
              <p
                className="text-[11px] text-[var(--text-muted)] m-0 leading-tight"
                style={{ color: 'var(--text-muted)' }}
              >
                Select an image for automated analysis
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={uploading}
            className="p-1.5 text-[var(--text-muted)] hover:text-[var(--text-primary)] rounded-lg hover:bg-[var(--bg-elevated)] transition-colors cursor-pointer disabled:opacity-50"
            aria-label="Close modal"
          >
            <X size={16} />
          </button>
        </div>

        {/* Modal Body */}
        <form onSubmit={handleSubmit} className="p-4 sm:p-5 space-y-3.5">
          {error && (
            <div className="p-2.5 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-500 text-xs flex items-center gap-2 animate-in fade-in">
              <AlertTriangle size={14} className="shrink-0 text-rose-500" />
              <span className="flex-1 font-medium text-[11px]">{error}</span>
              <button
                type="button"
                onClick={() => setError(null)}
                className="text-rose-500 hover:text-rose-400 p-0.5"
              >
                <X size={12} />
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
            className={`p-3.5 sm:p-4 rounded-xl border-2 border-dashed transition-all text-center ${
              isDragOver
                ? 'border-indigo-500 bg-indigo-500/10 ring-2 ring-indigo-500/20 cursor-copy'
                : file
                ? 'border-emerald-500/50 bg-emerald-500/5'
                : 'border-[var(--border-default)] hover:border-indigo-500/50 bg-[var(--bg-elevated)]/40 hover:bg-[var(--bg-elevated)] cursor-pointer'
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
                className="flex items-center justify-between gap-2.5 p-2 rounded-lg border border-[var(--border-default)]"
                style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-default)' }}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="size-8 rounded-lg bg-emerald-500/15 text-emerald-500 flex items-center justify-center shrink-0">
                    <FileCode size={16} strokeWidth={2.2} />
                  </div>
                  <div className="text-left min-w-0">
                    <span
                      className="text-xs font-bold text-[var(--text-primary)] block truncate"
                      style={{ color: 'var(--text-primary)' }}
                    >
                      {file.name}
                    </span>
                    <span
                      className="text-[10px] font-mono text-[var(--text-muted)]"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      {formatFileSize(file.size)}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={uploading}
                    className="px-2 py-0.5 text-[11px] font-semibold text-indigo-500 hover:text-indigo-400 hover:bg-indigo-500/10 rounded transition-colors cursor-pointer"
                  >
                    Replace
                  </button>
                  <button
                    type="button"
                    onClick={handleRemoveFile}
                    disabled={uploading}
                    className="p-1 text-[var(--text-muted)] hover:text-rose-500 hover:bg-rose-500/10 rounded transition-colors cursor-pointer"
                    title="Remove file"
                  >
                    <X size={13} />
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center py-1">
                <div className="size-9 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-500 flex items-center justify-center mb-1.5">
                  <Upload size={17} strokeWidth={2.2} />
                </div>
                <span
                  className="text-xs font-semibold text-[var(--text-primary)]"
                  style={{ color: 'var(--text-primary)' }}
                >
                  Drop firmware binary, or{' '}
                  <span className="text-indigo-500 underline">browse</span>
                </span>
                <p
                  className="text-[10px] text-[var(--text-muted)] mt-0.5 m-0"
                  style={{ color: 'var(--text-muted)' }}
                >
                  .bin, .img, .hex, .tar.gz, .zip, .qcow2 (Up to 4 GB+ Chunked)
                </p>
              </div>
            )}
          </div>

          {/* Form Fields Grid */}
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label
                className="block text-[11px] font-semibold text-[var(--text-secondary)] mb-1"
                style={{ color: 'var(--text-secondary)' }}
              >
                Vendor <span className="text-[9px] font-normal text-[var(--text-muted)]">(Optional)</span>
              </label>
              <input
                type="text"
                placeholder="e.g. TP-Link, Cisco"
                value={vendor}
                onChange={(e) => setVendor(e.target.value)}
                disabled={uploading}
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[var(--border-default)] placeholder-[var(--text-muted)] focus:outline-none focus:border-indigo-500 transition-all"
                style={{
                  backgroundColor: 'var(--bg-elevated)',
                  borderColor: 'var(--border-default)',
                  color: 'var(--text-primary)',
                }}
              />
            </div>

            <div>
              <label
                className="block text-[11px] font-semibold text-[var(--text-secondary)] mb-1"
                style={{ color: 'var(--text-secondary)' }}
              >
                Model <span className="text-[9px] font-normal text-[var(--text-muted)]">(Optional)</span>
              </label>
              <input
                type="text"
                placeholder="e.g. Archer C7"
                value={deviceModel}
                onChange={(e) => setDeviceModel(e.target.value)}
                disabled={uploading}
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[var(--border-default)] placeholder-[var(--text-muted)] focus:outline-none focus:border-indigo-500 transition-all"
                style={{
                  backgroundColor: 'var(--bg-elevated)',
                  borderColor: 'var(--border-default)',
                  color: 'var(--text-primary)',
                }}
              />
            </div>

            <div>
              <label
                className="block text-[11px] font-semibold text-[var(--text-secondary)] mb-1"
                style={{ color: 'var(--text-secondary)' }}
              >
                Version
              </label>
              <input
                type="text"
                placeholder="1.0.0"
                value={version}
                onChange={(e) => setVersion(e.target.value)}
                disabled={uploading}
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[var(--border-default)] placeholder-[var(--text-muted)] focus:outline-none focus:border-indigo-500 transition-all font-mono"
                style={{
                  backgroundColor: 'var(--bg-elevated)',
                  borderColor: 'var(--border-default)',
                  color: 'var(--text-primary)',
                }}
              />
            </div>

            <div>
              <label
                className="block text-[11px] font-semibold text-[var(--text-secondary)] mb-1"
                style={{ color: 'var(--text-secondary)' }}
              >
                Architecture
              </label>
              <select
                value={architecture}
                onChange={(e) => setArchitecture(e.target.value)}
                disabled={uploading}
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[var(--border-default)] focus:outline-none focus:border-indigo-500 transition-all font-mono"
                style={{
                  backgroundColor: 'var(--bg-elevated)',
                  borderColor: 'var(--border-default)',
                  color: 'var(--text-primary)',
                }}
              >
                <option value="Auto-Detect">Auto-Detect</option>
                <option value="ARM (32-bit / AArch64)">ARM</option>
                <option value="MIPS / MIPS64">MIPS</option>
                <option value="x86 / x86_64">x86 / x86_64</option>
                <option value="RISC-V">RISC-V</option>
                <option value="PowerPC">PowerPC</option>
              </select>
            </div>
          </div>

          {/* Auto-Audit Toggle Strip */}
          <div
            className="flex items-center justify-between px-3 py-2 rounded-lg border border-[var(--border-default)]"
            style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border-default)' }}
          >
            <div className="flex items-center gap-1.5">
              <Sparkles size={13} className="text-indigo-500 shrink-0" />
              <span
                className="text-[11px] font-semibold text-[var(--text-primary)]"
                style={{ color: 'var(--text-primary)' }}
              >
                Start analysis immediately
              </span>
            </div>
            <label className="relative inline-flex items-center cursor-pointer shrink-0">
              <input
                type="checkbox"
                checked={autoAudit}
                onChange={(e) => setAutoAudit(e.target.checked)}
                disabled={uploading}
                className="sr-only peer"
              />
              <div className="w-8 h-4 bg-gray-400 dark:bg-gray-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-3 after:w-3 after:transition-all peer-checked:bg-indigo-600"></div>
            </label>
          </div>

          {/* Real-time Chunked Upload Progress Card */}
          {uploading && (
            <div
              className="p-3.5 rounded-xl border border-indigo-500/30 bg-indigo-500/5 space-y-2.5 animate-in fade-in"
              style={{ borderColor: 'rgba(99, 102, 241, 0.3)' }}
            >
              <div className="flex items-center justify-between text-[11px] font-mono">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="size-2 rounded-full bg-indigo-500 animate-ping shrink-0" />
                  <span className="text-indigo-500 font-semibold truncate">
                    {uploadStage === 'init' && 'Initializing chunked session...'}
                    {uploadStage === 'uploading' &&
                      `Streaming chunk ${chunkStatus.current} of ${chunkStatus.total}...`}
                    {uploadStage === 'finalizing' && 'Verifying SHA-256 integrity & finalizing...'}
                    {uploadStage === 'complete' && 'Firmware registered successfully!'}
                  </span>
                </div>
                <span className="text-[var(--text-primary)] font-bold shrink-0">{uploadProgress}%</span>
              </div>

              {/* Progress Bar */}
              <div className="h-2 w-full rounded-full bg-[var(--bg-elevated)] overflow-hidden border border-[var(--border-subtle)]">
                <div
                  className="h-full bg-gradient-to-r from-indigo-500 via-violet-500 to-indigo-600 transition-all duration-200"
                  style={{ width: `${uploadProgress}%` }}
                />
              </div>

              {/* Byte Counts & Speed / ETA Footer */}
              <div className="flex items-center justify-between text-[10px] font-mono text-[var(--text-muted)] pt-0.5">
                <span>
                  {formatFileSize(uploadedBytes)} / {formatFileSize(totalBytes)}
                </span>
                <span>
                  {formatSpeed(uploadSpeed)}
                  {calculateEta() ? ` • ~${calculateEta()}` : ''}
                </span>
              </div>
            </div>
          )}

          {/* Actions */}
          <div
            className="flex items-center justify-end gap-2 pt-2.5 border-t border-[var(--border-subtle)]"
            style={{ borderColor: 'var(--border-subtle)' }}
          >
            {uploading ? (
              <button
                type="button"
                onClick={handleCancelUpload}
                className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-rose-500/30 text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer"
              >
                Cancel Upload
              </button>
            ) : (
              <button
                type="button"
                onClick={onClose}
                className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-[var(--border-default)] transition-colors cursor-pointer"
                style={{
                  backgroundColor: 'var(--bg-elevated)',
                  borderColor: 'var(--border-default)',
                  color: 'var(--text-secondary)',
                }}
              >
                Cancel
              </button>
            )}

            <button
              type="submit"
              disabled={uploading || !file}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-1.5 text-xs font-bold text-white bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 rounded-lg shadow-sm shadow-indigo-500/25 disabled:opacity-50 transition-all cursor-pointer"
            >
              {uploading ? (
                <>
                  <div className="size-3 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  <span>
                    {uploadStage === 'finalizing' ? 'Assembling Binary...' : 'Uploading...'}
                  </span>
                </>
              ) : (
                <>
                  <Upload size={13} strokeWidth={2.4} />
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
