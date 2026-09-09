'use client';

import React from 'react';
import {
  Upload,
  FileCode,
  Loader2,
  ShieldCheck,
  X,
} from 'lucide-react';
import { ALLOWED_FIRMWARE_EXTENSIONS, HeaderSniffResult } from '../../utils';
import { formatFileSize } from './uploadUtils';

interface UploadDropZoneProps {
  file: File | null;
  isDragOver: boolean;
  isSniffing: boolean;
  sniffResult: HeaderSniffResult | null;
  uploading: boolean;
  fileInputRef: React.RefObject<HTMLInputElement | null>;
  onDragOver: (e: React.DragEvent) => void;
  onDragLeave: () => void;
  onDrop: (e: React.DragEvent) => void;
  onFileChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onRemoveFile: (e: React.MouseEvent) => void;
}

export function UploadDropZone({
  file,
  isDragOver,
  isSniffing,
  sniffResult,
  uploading,
  fileInputRef,
  onDragOver,
  onDragLeave,
  onDrop,
  onFileChange,
  onRemoveFile,
}: UploadDropZoneProps) {
  return (
    <div
      onDragOver={onDragOver}
      onDragLeave={onDragLeave}
      onDrop={onDrop}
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
        onChange={onFileChange}
        className="hidden"
        accept={ALLOWED_FIRMWARE_EXTENSIONS.join(',')}
      />

      {file ? (
        <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-[var(--bg-card)] border border-[var(--border-default)] shadow-xs">
          <div className="flex items-center gap-3 min-w-0">
            <div className="size-10 rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0 border border-emerald-500/25 shadow-xs">
              <FileCode size={20} strokeWidth={2.2} />
            </div>
            <div className="text-left min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-[var(--text-primary)] block truncate font-mono">
                  {file.name}
                </span>
                <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-[var(--bg-elevated)] text-[var(--text-muted)] border border-[var(--border-subtle)] shrink-0">
                  {formatFileSize(file.size)}
                </span>
              </div>

              {/* Dynamic Binary Header Magic Sniffer Indicator */}
              {isSniffing ? (
                <div className="flex items-center gap-1.5 mt-1 text-[10px] text-indigo-600 dark:text-indigo-400 font-mono">
                  <Loader2 size={11} className="animate-spin" />
                  <span>Inspecting magic headers...</span>
                </div>
              ) : sniffResult ? (
                <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-mono font-bold bg-indigo-50 text-indigo-700 border border-indigo-200 dark:bg-indigo-500/15 dark:text-indigo-300 dark:border-indigo-500/30">
                    <ShieldCheck size={11} className="text-indigo-600 dark:text-indigo-400" />
                    {sniffResult.formatName}
                  </span>
                  {sniffResult.details && (
                    <span className="text-[10px] text-[var(--text-secondary)] font-mono">
                      • {sniffResult.details}
                    </span>
                  )}
                </div>
              ) : null}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading}
              className="px-2.5 py-1 text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:text-indigo-800 dark:hover:text-indigo-300 hover:bg-indigo-50 dark:hover:bg-indigo-500/10 rounded-lg transition-colors cursor-pointer"
            >
              Change
            </button>
            <button
              type="button"
              onClick={onRemoveFile}
              disabled={uploading}
              className="p-1 text-[var(--text-muted)] hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10 rounded-lg transition-colors cursor-pointer"
              title="Remove file"
            >
              <X size={14} />
            </button>
          </div>
        </div>
      ) : (
        <div className="flex flex-col items-center py-2">
          <div className="size-11 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-600 dark:text-indigo-400 flex items-center justify-center mb-2 shadow-xs">
            <Upload size={20} strokeWidth={2.2} />
          </div>
          <span className="text-xs font-bold text-[var(--text-primary)]">
            Drop firmware binary here, or{' '}
            <span className="text-indigo-600 dark:text-indigo-400 underline underline-offset-2">browse files</span>
          </span>
          <p className="text-[10px] text-[var(--text-muted)] mt-1 m-0 font-mono">
            Supports .bin, .img, .hex, .tar.gz, .zip, .qcow2, .fw, .trx, .chk (Max 4 GB)
          </p>
        </div>
      )}
    </div>
  );
}
