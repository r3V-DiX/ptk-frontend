'use client';

import React, { useState, useRef } from 'react';
import { X, UploadSimple, FileCode, CheckCircle, WarningCircle, Cpu } from '@phosphor-icons/react';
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
      setError('Please select a firmware binary file to upload.');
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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="w-full max-w-xl bg-[var(--surface-base)] border border-[var(--border-subtle)] rounded-2xl shadow-2xl overflow-hidden">
        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--border-subtle)]">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-purple-500/10 text-purple-400">
              <Cpu size={20} weight="duotone" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-[var(--text-primary)]">Upload Firmware Image</h2>
              <p className="text-xs text-[var(--text-secondary)]">Ingest firmware binary for entropy, extraction & audit</p>
            </div>
          </div>
          <button
            onClick={onClose}
            disabled={uploading}
            className="p-1.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)] rounded-lg hover:bg-[var(--surface-hover)] transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        {/* Modal Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs flex items-center gap-2">
              <WarningCircle size={16} className="shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Drag & Drop Zone */}
          <div
            onDragOver={(e) => { e.preventDefault(); setIsDragOver(true); }}
            onDragLeave={() => setIsDragOver(false)}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            className={`p-6 rounded-xl border-2 border-dashed transition-all cursor-pointer text-center ${
              isDragOver
                ? 'border-purple-500 bg-purple-500/5'
                : file
                ? 'border-emerald-500/40 bg-emerald-500/5'
                : 'border-[var(--border-subtle)] hover:border-[var(--border-strong)] bg-[var(--surface-subtle)]'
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
                <div className="w-12 h-12 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-center justify-center mb-2">
                  <CheckCircle size={24} weight="fill" />
                </div>
                <span className="text-sm font-medium text-[var(--text-primary)]">{file.name}</span>
                <span className="text-xs text-[var(--text-secondary)] mt-0.5">{formatFileSize(file.size)}</span>
                <span className="text-[11px] text-purple-400 mt-2">Click to replace file</span>
              </div>
            ) : (
              <div className="flex flex-col items-center">
                <div className="w-12 h-12 rounded-xl bg-purple-500/10 border border-purple-500/20 text-purple-400 flex items-center justify-center mb-2">
                  <UploadSimple size={24} weight="duotone" />
                </div>
                <span className="text-sm font-medium text-[var(--text-primary)]">
                  Drag and drop your firmware binary, or <span className="text-purple-400 underline">browse</span>
                </span>
                <span className="text-xs text-[var(--text-tertiary)] mt-1">
                  Supports .bin, .img, .hex, .tar.gz, .zip, .qcow2 (Max 1GB)
                </span>
              </div>
            )}
          </div>

          {/* Form Fields Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                Vendor / OEM
              </label>
              <input
                type="text"
                placeholder="e.g. OpenWrt, Cisco, Ubiquiti"
                value={vendor}
                onChange={(e) => setVendor(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-lg bg-[var(--surface-subtle)] border border-[var(--border-subtle)] text-[var(--text-primary)] placeholder-[var(--text-tertiary)] focus:outline-none focus:border-purple-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                Device Model
              </label>
              <input
                type="text"
                placeholder="e.g. Archer C7, Gateway-v2"
                value={deviceModel}
                onChange={(e) => setDeviceModel(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-lg bg-[var(--surface-subtle)] border border-[var(--border-subtle)] text-[var(--text-primary)] placeholder-[var(--text-tertiary)] focus:outline-none focus:border-purple-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                Firmware Version
              </label>
              <input
                type="text"
                placeholder="e.g. 1.0.0 or 22.03.5"
                value={version}
                onChange={(e) => setVersion(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-lg bg-[var(--surface-subtle)] border border-[var(--border-subtle)] text-[var(--text-primary)] placeholder-[var(--text-tertiary)] focus:outline-none focus:border-purple-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                Target Architecture
              </label>
              <select
                value={architecture}
                onChange={(e) => setArchitecture(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-lg bg-[var(--surface-subtle)] border border-[var(--border-subtle)] text-[var(--text-primary)] focus:outline-none focus:border-purple-500"
              >
                <option value="Auto-Detect">Auto-Detect from ELF/Headers</option>
                <option value="ARM (32-bit / AArch64)">ARM (32-bit / AArch64)</option>
                <option value="MIPS / MIPS64 (Big/Little Endian)">MIPS / MIPS64</option>
                <option value="x86 / x86_64">x86 / x86_64</option>
                <option value="RISC-V">RISC-V</option>
                <option value="PowerPC">PowerPC</option>
              </select>
            </div>
          </div>

          {/* Auto-Audit Toggle */}
          <div className="flex items-center justify-between p-3 rounded-lg bg-[var(--surface-subtle)] border border-[var(--border-subtle)]">
            <div>
              <span className="text-xs font-medium text-[var(--text-primary)]">Launch Audit Immediately</span>
              <p className="text-[11px] text-[var(--text-secondary)]">Automatically runs extraction, secrets, and SBOM scan</p>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={autoAudit}
                onChange={(e) => setAutoAudit(e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-9 h-5 bg-gray-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-purple-600"></div>
            </label>
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={uploading}
              className="px-4 py-2 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] bg-[var(--surface-subtle)] hover:bg-[var(--surface-hover)] border border-[var(--border-subtle)] rounded-lg transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={uploading || !file}
              className="flex items-center gap-2 px-5 py-2 text-xs font-medium text-white bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 rounded-lg shadow disabled:opacity-50 transition-all"
            >
              {uploading ? (
                <>
                  <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  <span>Streaming Ingestion...</span>
                </>
              ) : (
                <>
                  <UploadSimple size={16} weight="bold" />
                  <span>Ingest & Save</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
