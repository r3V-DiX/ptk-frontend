'use client';

import React from 'react';
import { Upload, Cpu, Loader2 } from 'lucide-react';
import { FirmwareModalWrapper } from '../FirmwareModalWrapper';
import { UploadHeaderAlerts } from './UploadHeaderAlerts';
import { UploadDropZone } from './UploadDropZone';
import { UploadMetadataFields } from './UploadMetadataFields';
import { UploadProgressBar } from './UploadProgressBar';
import { useFirmwareUploadFlow } from './useFirmwareUploadFlow';

export interface FirmwareUploadModalProps {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export function FirmwareUploadModal({ open, onClose, onSuccess }: FirmwareUploadModalProps) {
  const {
    file,
    vendor,
    setVendor,
    deviceModel,
    setDeviceModel,
    version,
    setVersion,
    architecture,
    setArchitecture,
    autoAudit,
    setAutoAudit,
    uploading,
    uploadProgress,
    uploadedBytes,
    totalBytes,
    uploadSpeed,
    chunkStatus,
    uploadStage,
    error,
    setError,
    warning,
    setWarning,
    sniffResult,
    isSniffing,
    isDragOver,
    setIsDragOver,
    fileInputRef,
    handleFileChange,
    handleDrop,
    handleRemoveFile,
    handleCancelUpload,
    handleSubmit,
  } = useFirmwareUploadFlow({ open, onSuccess, onClose });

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
        {/* Error & Warning Alerts */}
        <UploadHeaderAlerts
          error={error}
          warning={warning}
          onClearError={() => setError(null)}
          onClearWarning={() => setWarning(null)}
        />

        {/* 1. Drag & Drop Upload Zone */}
        <UploadDropZone
          file={file}
          isDragOver={isDragOver}
          isSniffing={isSniffing}
          sniffResult={sniffResult}
          uploading={uploading}
          fileInputRef={fileInputRef}
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragOver(true);
          }}
          onDragLeave={() => setIsDragOver(false)}
          onDrop={handleDrop}
          onFileChange={handleFileChange}
          onRemoveFile={handleRemoveFile}
        />

        {/* 2. Device & Binary Metadata Grid + Auto-Audit Toggle */}
        <UploadMetadataFields
          vendor={vendor}
          setVendor={setVendor}
          deviceModel={deviceModel}
          setDeviceModel={setDeviceModel}
          version={version}
          setVersion={setVersion}
          architecture={architecture}
          setArchitecture={setArchitecture}
          autoAudit={autoAudit}
          setAutoAudit={setAutoAudit}
          uploading={uploading}
        />

        {/* 3. Live Chunked Upload Progress HUD */}
        {uploading && (
          <UploadProgressBar
            uploadStage={uploadStage}
            uploadProgress={uploadProgress}
            uploadedBytes={uploadedBytes}
            totalBytes={totalBytes}
            uploadSpeed={uploadSpeed}
            chunkStatus={chunkStatus}
          />
        )}

        {/* 4. Action Buttons */}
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

export default FirmwareUploadModal;
