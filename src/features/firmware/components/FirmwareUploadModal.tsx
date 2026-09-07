'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import {
  Upload,
  Cpu,
  FileCode,
  Sparkles,
  AlertTriangle,
  X,
  Loader2,
  HardDrive,
  ShieldCheck,
  CheckCircle2,
} from 'lucide-react';
import { firmwareService } from '../services/firmware.service';
import { FirmwareModalWrapper } from './FirmwareModalWrapper';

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

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  // Reset state when modal opens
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
    setError('Upload cancelled by user.');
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

  return (
    <FirmwareModalWrapper
      open={open}
      onClose={onClose}
      title="Upload Firmware Image"
      subtitle="Chunked multi-part ingestion with real-time SHA-256 validation"
      badgeLabel="INGESTION ENGINE"
      badgeVariant="primary"
      icon={<Cpu size={22} strokeWidth={2} />}
      isPending={uploading}
      maxWidth="lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Error Notification Alert */}
        {error && (
          <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs flex items-center gap-2.5 animate-in fade-in">
            <AlertTriangle size={15} className="shrink-0 text-rose-400" />
            <span className="flex-1 font-medium text-xs">{error}</span>
            <button
              type="button"
              onClick={() => setError(null)}
              className="text-rose-400 hover:text-rose-300 p-1 rounded hover:bg-rose-500/20 transition-colors"
            >
              <X size={13} />
            </button>
          </div>
        )}

        {/* ── 1. Drag & Drop Upload Zone ──────────────────────────── */}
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
          className={`p-4 sm:p-5 rounded-2xl border-2 border-dashed transition-all text-center ${
            isDragOver
              ? 'border-indigo-500 bg-indigo-500/10 ring-2 ring-indigo-500/20 cursor-copy'
              : file
              ? 'border-emerald-500/50 bg-emerald-500/5'
              : 'border-[var(--border-default)] hover:border-indigo-500/50 bg-[var(--bg-elevated)]/50 hover:bg-[var(--bg-elevated)] cursor-pointer'
          }`}
        >
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileChange}
            className="hidden"
            accept=".bin,.img,.hex,.iso,.tar.gz,.tgz,.zip,.qcow2,.fw"
          />

          {file ? (
            <div className="flex items-center justify-between gap-3 p-2.5 rounded-xl bg-[var(--bg-card)] border border-[var(--border-default)]">
              <div className="flex items-center gap-3 min-w-0">
                <div className="size-9 rounded-xl bg-emerald-500/15 text-emerald-400 flex items-center justify-center shrink-0 border border-emerald-500/20">
                  <FileCode size={18} strokeWidth={2.2} />
                </div>
                <div className="text-left min-w-0">
                  <span className="text-xs font-bold text-[var(--text-primary)] block truncate font-mono">
                    {file.name}
                  </span>
                  <span className="text-[10px] font-mono text-[var(--text-muted)]">
                    {formatFileSize(file.size)}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploading}
                  className="px-2.5 py-1 text-xs font-semibold text-indigo-400 hover:text-indigo-300 hover:bg-indigo-500/10 rounded-lg transition-colors cursor-pointer"
                >
                  Change
                </button>
                <button
                  type="button"
                  onClick={handleRemoveFile}
                  disabled={uploading}
                  className="p-1 text-[var(--text-muted)] hover:text-rose-400 hover:bg-rose-500/10 rounded-lg transition-colors cursor-pointer"
                  title="Remove file"
                >
                  <X size={14} />
                </button>
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center py-2">
              <div className="size-11 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 flex items-center justify-center mb-2 shadow-xs">
                <Upload size={20} strokeWidth={2.2} />
              </div>
              <span className="text-xs font-semibold text-[var(--text-primary)]">
                Drop firmware binary here, or{' '}
                <span className="text-indigo-400 underline underline-offset-2">browse files</span>
              </span>
              <p className="text-[10px] text-[var(--text-muted)] mt-1 m-0 font-mono">
                Supports .bin, .img, .hex, .tar.gz, .zip, .qcow2 (Up to 4 GB+ Chunked)
              </p>
            </div>
          )}
        </div>

        {/* ── 2. Device & Binary Metadata Grid ────────────────────── */}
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

        {/* ── 3. Auto-Audit Toggle Strip ──────────────────────────── */}
        <div className="flex items-center justify-between px-3.5 py-2.5 rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)]/60">
          <div className="flex items-center gap-2.5">
            <div className="size-6 rounded-lg bg-indigo-500/15 text-indigo-400 flex items-center justify-center">
              <Sparkles size={14} />
            </div>
            <div>
              <span className="text-xs font-semibold text-[var(--text-primary)] block">
                Trigger Deep Security Audit Immediately
              </span>
              <span className="text-[10px] text-[var(--text-muted)] font-mono">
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
            <div className="w-9 h-5 bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-indigo-600"></div>
          </label>
        </div>

        {/* ── 4. Live Chunked Upload Progress HUD ──────────────────── */}
        {uploading && (
          <div className="p-4 rounded-2xl border border-indigo-500/30 bg-indigo-500/5 space-y-3 animate-in fade-in">
            <div className="flex items-center justify-between text-xs font-mono">
              <div className="flex items-center gap-2 min-w-0">
                <span className="size-2 rounded-full bg-indigo-500 animate-ping shrink-0" />
                <span className="text-indigo-400 font-semibold truncate">
                  {uploadStage === 'init' && 'Initializing chunked session...'}
                  {uploadStage === 'uploading' &&
                    `Streaming chunk ${chunkStatus.current} of ${chunkStatus.total}...`}
                  {uploadStage === 'finalizing' && 'Verifying SHA-256 integrity & finalizing...'}
                  {uploadStage === 'complete' && 'Firmware registered successfully!'}
                </span>
              </div>
              <span className="text-[var(--text-primary)] font-bold shrink-0">{uploadProgress}%</span>
            </div>

            {/* Gradient Progress Bar */}
            <div className="h-2.5 w-full rounded-full bg-[var(--bg-elevated)] overflow-hidden border border-[var(--border-subtle)]">
              <div
                className="h-full bg-gradient-to-r from-indigo-500 via-violet-500 to-indigo-600 transition-all duration-200"
                style={{ width: `${uploadProgress}%` }}
              />
            </div>

            {/* Byte Counts & Speed / ETA Footer */}
            <div className="flex items-center justify-between text-[11px] font-mono text-[var(--text-muted)] pt-0.5">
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

        {/* ── 5. Action Buttons ───────────────────────────────────── */}
        <div className="flex items-center justify-end gap-3 pt-2">
          {uploading ? (
            <button
              type="button"
              onClick={handleCancelUpload}
              className="px-4 py-2.5 text-xs font-semibold rounded-xl border border-rose-500/30 text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer"
            >
              Cancel Upload
            </button>
          ) : (
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 text-xs font-bold rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-all cursor-pointer"
            >
              Cancel
            </button>
          )}

          <button
            type="submit"
            disabled={uploading || !file}
            className="inline-flex items-center justify-center gap-2 px-6 py-2.5 text-xs font-bold text-white bg-gradient-to-r from-indigo-600 via-indigo-500 to-violet-600 hover:from-indigo-500 hover:to-violet-500 rounded-xl shadow-md shadow-indigo-600/30 disabled:opacity-50 transition-all cursor-pointer"
          >
            {uploading ? (
              <>
                <Loader2 size={15} className="animate-spin" />
                <span>
                  {uploadStage === 'finalizing' ? 'Assembling Binary...' : 'Uploading Image...'}
                </span>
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
    </FirmwareModalWrapper>
  );
}
