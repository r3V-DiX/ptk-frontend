'use client';

import React from 'react';
import type { FirmwareAudit, FirmwareAsset } from '../types';
import { formatAuditOptionLabel } from '../utils/formatters';

interface AuditSelectorProps {
  audits: FirmwareAudit[];
  selectedAuditId: string;
  onSelectAuditId: (auditId: string) => void;
  assets?: FirmwareAsset[] | Map<string, FirmwareAsset>;
  label?: string;
  disabled?: boolean;
  className?: string;
}

export function AuditSelector({
  audits,
  selectedAuditId,
  onSelectAuditId,
  assets,
  label = 'Audit:',
  disabled = false,
  className = '',
}: AuditSelectorProps) {
  if (!audits || audits.length === 0) return null;

  return (
    <div className={`flex items-center gap-2 ${className}`}>
      {label && (
        <span className="text-xs font-medium text-[var(--text-secondary)] shrink-0">
          {label}
        </span>
      )}
      <select
        value={selectedAuditId}
        onChange={(e) => onSelectAuditId(e.target.value)}
        disabled={disabled}
        className="px-3 py-2 text-xs rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)] text-[var(--text-primary)] focus:outline-none focus:border-indigo-500 shadow-2xs font-mono max-w-full sm:max-w-md truncate cursor-pointer transition-colors"
      >
        {audits.map((a) => (
          <option key={a.id} value={a.id}>
            {formatAuditOptionLabel(a, assets)}
          </option>
        ))}
      </select>
    </div>
  );
}
