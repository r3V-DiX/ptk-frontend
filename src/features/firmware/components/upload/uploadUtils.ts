export function formatFileSize(bytes: number) {
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

export function formatSpeed(bytesPerSec: number) {
  if (!bytesPerSec || bytesPerSec <= 0) return '';
  if (bytesPerSec < 1024 * 1024) return `${(bytesPerSec / 1024).toFixed(0)} KB/s`;
  return `${(bytesPerSec / (1024 * 1024)).toFixed(1)} MB/s`;
}

export function calculateEta(uploadSpeed: number, uploadedBytes: number, totalBytes: number) {
  if (!uploadSpeed || uploadSpeed <= 0 || !totalBytes || uploadedBytes >= totalBytes) return null;
  const remainingBytes = totalBytes - uploadedBytes;
  const remainingSeconds = Math.ceil(remainingBytes / uploadSpeed);
  if (remainingSeconds < 60) return `${remainingSeconds}s remaining`;
  const minutes = Math.floor(remainingSeconds / 60);
  const secs = remainingSeconds % 60;
  return `${minutes}m ${secs}s remaining`;
}
