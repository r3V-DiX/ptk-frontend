'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { firmwareService } from '../../services/firmware.service';
import { extractApiError } from '@/lib/utils/api-error';
import {
  validateFirmwareFile,
  sniffFirmwareHeader,
  parseFirmwareFilename,
  HeaderSniffResult,
} from '../../utils';

interface UseFirmwareUploadFlowProps {
  open: boolean;
  onSuccess: () => void;
  onClose: () => void;
}

export function useFirmwareUploadFlow({ open, onSuccess, onClose }: UseFirmwareUploadFlowProps) {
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
  const [chunkStatus, setChunkStatus] = useState<{ current: number; total: number }>({
    current: 0,
    total: 0,
  });
  const [uploadStage, setUploadStage] = useState<'init' | 'uploading' | 'finalizing' | 'complete'>(
    'init'
  );
  const [error, setError] = useState<string | null>(null);
  const [warning, setWarning] = useState<string | null>(null);
  const [sniffResult, setSniffResult] = useState<HeaderSniffResult | null>(null);
  const [isSniffing, setIsSniffing] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    if (open) {
      setFile(null);
      setError(null);
      setWarning(null);
      setSniffResult(null);
      setIsSniffing(false);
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

  const processSelectedFile = useCallback(
    async (selectedFile: File) => {
      setError(null);
      setWarning(null);

      const validation = validateFirmwareFile(selectedFile);
      if (!validation.valid) {
        setFile(null);
        setSniffResult(null);
        setError(validation.error || 'Invalid firmware file.');
        if (fileInputRef.current) fileInputRef.current.value = '';
        return;
      }

      if (validation.warning) {
        setWarning(validation.warning);
      }

      setFile(selectedFile);

      const meta = parseFirmwareFilename(selectedFile.name);
      if (meta.vendor && !vendor) {
        setVendor(meta.vendor);
      }
      if (meta.deviceModel && !deviceModel) {
        setDeviceModel(meta.deviceModel);
      }
      if (meta.version && (!version || version === '1.0.0')) {
        setVersion(meta.version);
      }

      setIsSniffing(true);
      try {
        const sniff = await sniffFirmwareHeader(selectedFile);
        setSniffResult(sniff);
        if (sniff.suggestedArch && (!architecture || architecture === 'Auto-Detect')) {
          setArchitecture(sniff.suggestedArch);
        }
      } catch {
        setSniffResult(null);
      } finally {
        setIsSniffing(false);
      }
    },
    [vendor, deviceModel, version, architecture]
  );

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      processSelectedFile(e.target.files[0]);
    }
  };

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragOver(false);
      if (e.dataTransfer.files && e.dataTransfer.files[0]) {
        processSelectedFile(e.dataTransfer.files[0]);
      }
    },
    [processSelectedFile]
  );

  const handleRemoveFile = (e: React.MouseEvent) => {
    e.stopPropagation();
    setFile(null);
    setSniffResult(null);
    setWarning(null);
    setError(null);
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
    } catch (err: unknown) {
      const e = err as { message?: string; name?: string } | null;
      if (e?.message === 'Upload cancelled by user' || e?.name === 'CanceledError') {
        setError('Upload cancelled.');
      } else {
        setError(extractApiError(err, 'Failed to upload firmware binary'));
      }
      setUploading(false);
      setUploadProgress(0);
    }
  };

  return {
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
  };
}
