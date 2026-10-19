'use client';

import React from 'react';
import { Trash2, FileCode, HardDrive } from 'lucide-react';
import ActionConfirmModal from '@/components/ui/ActionConfirmModal';

interface FirmwareConfirmModalProps {
  open: boolean;
  onClose: () => void;
  onConfirm: () => Promise<void> | void;
  isPending?: boolean;
  title?: string;
  description?: string;
  itemName?: string;
  itemSubtitle?: string;
  architecture?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: 'danger' | 'warning' | 'info';
  consequences?: string[];
  error?: string | null;
}

const DEFAULT_CONSEQUENCES = [
  'Permanent rootfs extraction sandbox purge from NVMe storage',
  'Removes all CVE vulnerability mappings & SBOM package records',
  'Deletes checksec binary exploit mitigation benchmarks (PIE, NX, RELRO, Canaries)',
  'Clears all extracted entropy profiles & secret entropy hashes',
];

export function FirmwareConfirmModal({
  open,
  onClose,
  onConfirm,
  isPending = false,
  title = 'Delete Firmware Binary & Audits',
  description = 'Permanently delete this firmware image from the secure vault. All associated rootfs workspaces, checksec mitigations, CVE SBOM records, and compliance evaluation findings will also be purged.',
  itemName,
  itemSubtitle,
  architecture,
  confirmLabel = 'Delete Permanently',
  cancelLabel = 'Cancel',
  variant = 'danger',
  consequences = DEFAULT_CONSEQUENCES,
  error,
}: FirmwareConfirmModalProps) {
  const isDanger = variant === 'danger';
  const isWarning = variant === 'warning';

  const badge = isDanger ? (
    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#FEE2E2] text-[#DC2626]">
      DESTRUCTIVE ACTION
    </span>
  ) : isWarning ? (
    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#FEF3C7] text-[#D97706]">
      CONFIRMATION REQUIRED
    </span>
  ) : null;

  const infoCard = itemName ? (
    <div className="p-4 rounded-[10px] border border-[#E4E4E7] bg-[#FAFAFA] space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#71717A] flex items-center gap-1.5">
          <FileCode size={12} className="text-[#DC2626]" />
          <span>Target Firmware Image</span>
        </span>
        {architecture && (
          <span className="text-[10px] font-mono font-bold px-2.5 py-0.5 rounded-full bg-[#FCE7F3] text-[#DC2626] border border-[#FBCFE8]">
            {architecture}
          </span>
        )}
      </div>

      <div className="flex items-center gap-3">
        <div className="size-9 rounded-lg bg-[#FCE7F3] border border-[#FBCFE8] text-[#DC2626] flex items-center justify-center shrink-0">
          <HardDrive size={16} strokeWidth={1.5} />
        </div>
        <div className="min-w-0 flex-1">
          <div className="font-mono font-semibold text-sm text-[#09090B] truncate" title={itemName}>
            {itemName}
          </div>
          {itemSubtitle && (
            <div className="text-[11px] font-mono text-[#71717A] truncate">
              {itemSubtitle}
            </div>
          )}
        </div>
      </div>
    </div>
  ) : null;

  return (
    <ActionConfirmModal
      open={open}
      icon={<Trash2 size={20} strokeWidth={1.5} />}
      title={title}
      description={description}
      badge={badge}
      subtitle="Irreversible Cryptographic & Storage Action"
      infoCard={infoCard}
      consequences={consequences.map((text) => ({ icon: 'lose' as const, text }))}
      confirmLabel={confirmLabel}
      cancelLabel={cancelLabel}
      onConfirm={onConfirm}
      onCancel={onClose}
      onOpenChange={(isOpen) => !isOpen && onClose()}
      loading={isPending}
      error={error}
      footnote="Action is recorded in tenant audit logs for compliance tracking."
    />
  );
}
