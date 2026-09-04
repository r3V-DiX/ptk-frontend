'use client';

import React, { useState, useRef } from 'react';
import { X, Upload, CheckCircle2, AlertTriangle, Cpu } from 'lucide-react';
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
  const [error, setError] = useState<string | null>(null);
  const [isDragOver, setIsDragOver] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  if (!open) return null;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
      setError(null);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      setFile(e.dataTransfer.files[0]);
      setError(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) {
      setError('Please select a firmware file to upload.');
      return;
    }

    try {
      setUploading(true);
      setError(null);

      const formData = new FormData();
      formData.append('file', file);
      if (vendor) formData.append('vendor', vendor);
      if (deviceModel) formData.append('device_model', deviceModel);
      if (version) formData.append('version', version);
      if (architecture && architecture !== 'Auto-Detect') formData.append('architecture', architecture);
      formData.append('auto_audit', autoAudit ? 'true' : 'false');

      await firmwareService.uploadFirmware(formData);
      onSuccess();
      onClose();
    } catch (err: any) {
      setError(err?.response?.data?.detail || err?.message || 'Failed to upload firmware');
    } finally {
      setUploading(false);
    }
  };

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="w-full max-w-xl bg-[var(--bg-card)] border border-[var(--border-default)] rounded-2xl shadow-2xl overflow-hidden">
        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-[var(--border-default)]">
          <div className="flex items-center gap-3">
            <div className="size-9 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-md shadow-indigo-500/25 flex items-center justify-center">
              <Cpu size={18} strokeWidth={2.4} />
            </div>
            <div>
              <h2 className="text-base font-bold text-[var(--text-primary)] m-0">Upload Firmware</h2>
              <p className="text-xs text-[var(--text-muted)] m-0">Add a firmware image for automated security analysis</p>
            </div>
          </div>
          <button
            onClick={onClose}
            disabled={uploading}
            className="p-1.5 text-[var(--text-muted)] hover:text-[var(--text-primary)] rounded-lg hover:bg-[var(--bg-elevated)] transition-colors cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        {/* Modal Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-2.5">
              <AlertTriangle size={16} className="shrink-0 text-rose-400" />
              <span>{error}</span>
            </div>
          )}

          {/* Drag & Drop Zone */}
          <div
            onDragOver={(e) => { e.preventDefault(); setIsDragOver(true); }}
            onDragLeave={() => setIsDragOver(false)}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            className={`p-6 rounded-2xl border-2 border-dashed transition-all cursor-pointer text-center ${
              isDragOver
                ? 'border-indigo-500 bg-indigo-500/5'
                : file
                ? 'border-emerald-500/40 bg-emerald-500/5'
                : 'border-[var(--border-default)] hover:border-indigo-500/50 bg-[var(--bg-elevated)]/40'
            }`}
          >
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileChange}
              className="hidden"
              accept=".bin,.img,.hex,.iso,.tar.gz,.tgz,.zip,.qcow2"
            />
            {file ? (
              <div className="flex flex-col items-center">
                <div className="size-11 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-center justify-center mb-2">
                  <CheckCircle2 size={22} />
                </div>
                <span className="text-sm font-semibold text-[var(--text-primary)]">{file.name}</span>
                <span className="text-xs font-mono text-[var(--text-muted)] mt-0.5">{formatFileSize(file.size)}</span>
                <span className="text-xs text-indigo-400 font-medium mt-2">Click to replace file</span>
              </div>
            ) : (
              <div className="flex flex-col items-center">
                <div className="size-11 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 flex items-center justify-center mb-2">
                  <Upload size={20} strokeWidth={2.2} />
                </div>
                <span className="text-sm font-semibold text-[var(--text-primary)]">
                  Drag and drop your firmware binary, or <span className="text-indigo-400 underline">browse</span>
                </span>
                <span className="text-xs text-[var(--text-muted)] mt-1">
                  Supports .bin, .img, .hex, .tar.gz, .zip, .qcow2 (Max 1GB)
                </span>
              </div>
            )}
          </div>

          {/* Form Fields Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                Vendor / OEM
              </label>
              <input
                type="text"
                placeholder="e.g. OpenWrt, TP-Link, Cisco"
                value={vendor}
                onChange={(e) => setVendor(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)] text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                Device Model
              </label>
              <input
                type="text"
                placeholder="e.g. Archer C7, Router-v2"
                value={deviceModel}
                onChange={(e) => setDeviceModel(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)] text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                Firmware Version
              </label>
              <input
                type="text"
                placeholder="e.g. 1.0.0 or 22.03.5"
                value={version}
                onChange={(e) => setVersion(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)] text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                Architecture
              </label>
              <select
                value={architecture}
                onChange={(e) => setArchitecture(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)] text-[var(--text-primary)] focus:outline-none focus:border-indigo-500"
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
          <div className="flex items-center justify-between p-3.5 rounded-xl bg-[var(--bg-elevated)]/60 border border-[var(--border-default)]">
            <div>
              <span className="text-xs font-bold text-[var(--text-primary)]">Start Analysis Immediately</span>
              <p className="text-[11px] text-[var(--text-muted)] m-0">Automatically run extraction, secrets scan, mitigations, and SBOM</p>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={autoAudit}
                onChange={(e) => setAutoAudit(e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-9 h-5 bg-gray-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-indigo-600"></div>
            </label>
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={uploading}
              className="px-4 py-2 text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-default)] rounded-xl transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={uploading || !file}
              className="flex items-center gap-2 px-5 py-2 text-xs font-bold text-white bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 rounded-xl shadow-md shadow-indigo-500/25 disabled:opacity-50 transition-all cursor-pointer"
            >
              {uploading ? (
                <>
                  <div className="size-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  <span>Uploading...</span>
                </>
              ) : (
                <>
                  <Upload size={14} strokeWidth={2.4} />
                  <span>Upload & Analyze</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
