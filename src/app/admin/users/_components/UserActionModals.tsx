// Path: src/app/admin/users/_components/UserActionModals.tsx
// Authoritative Pentoolkit V2 Platform Users Action Confirmation Modal (FE-V2-PLATFORM-ADMIN-USERS)

'use client';

import React from 'react';
import type { PlatformUser } from '@/features/platform-admin/types';
import ConfirmDialog from '@/components/ui/ConfirmDialog';

interface UserActionModalsProps {
  confirmDialog: {
    open: boolean;
    user?: PlatformUser;
    action?: 'suspend' | 'activate' | 'promote' | 'demote';
  };
  onConfirm: () => void;
  onCancel: () => void;
}

export function UserActionModals({
  confirmDialog,
  onConfirm,
  onCancel,
}: UserActionModalsProps) {
  const { open, user, action } = confirmDialog;

  const title =
    action === 'suspend'
      ? 'Suspend User Account'
      : action === 'activate'
      ? 'Reactivate User Account'
      : action === 'promote'
      ? 'Grant Super Administrator Authority'
      : 'Revoke Super Administrator Authority';

  const message =
    action === 'suspend'
      ? `Are you sure you want to suspend "${user?.email}"? All active user sessions and tokens will be immediately terminated.`
      : action === 'activate'
      ? `Reactivate account access for "${user?.email}"? The user will be able to log in and access authorized tenant workspaces.`
      : action === 'promote'
      ? `Elevate "${user?.email}" to Platform Administrator? This grants cluster-wide authority over all tenants, users, billing, and scanner fleets.`
      : `Revoke Super Admin authority from "${user?.email}"? The user will be converted to a standard tenant user.`;

  const confirmLabel =
    action === 'suspend'
      ? 'Suspend User'
      : action === 'activate'
      ? 'Reactivate User'
      : action === 'promote'
      ? 'Grant Super Admin Rights'
      : 'Revoke Admin';

  const isDanger = action === 'suspend' || action === 'demote';

  return (
    <ConfirmDialog
      open={open}
      title={title}
      message={message}
      confirmLabel={confirmLabel}
      danger={isDanger}
      onConfirm={onConfirm}
      onCancel={onCancel}
    />
  );
}
