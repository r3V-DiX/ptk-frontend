'use client';

import React from 'react';
import { formatFileSize, formatSpeed, calculateEta } from './uploadUtils';

interface UploadProgressBarProps {
  uploadStage: 'init' | 'uploading' | 'finalizing' | 'complete';
  uploadProgress: number;
  uploadedBytes: number;
  totalBytes: number;
  uploadSpeed: number;
  chunkStatus: { current: number; total: number };
}

export function UploadProgressBar({
  uploadStage,
  uploadProgress,
  uploadedBytes,
  totalBytes,
  uploadSpeed,
  chunkStatus,
}: UploadProgressBarProps) {
  const eta = calculateEta(uploadSpeed, uploadedBytes, totalBytes);

  return (
    <div className="p-4 rounded-2xl border border-indigo-200 dark:border-indigo-500/30 bg-indigo-50/50 dark:bg-indigo-500/5 space-y-3 animate-in fade-in shadow-2xs">
      <div className="flex items-center justify-between text-xs font-mono">
        <div className="flex items-center gap-2 min-w-0">
          <span className="size-2 rounded-full bg-indigo-600 dark:bg-indigo-500 animate-ping shrink-0" />
          <span className="text-indigo-700 dark:text-indigo-300 font-bold truncate">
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
          {eta ? ` • ~${eta}` : ''}
        </span>
      </div>
    </div>
  );
}
