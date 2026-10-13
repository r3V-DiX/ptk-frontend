// Path: src/app/admin/users/[id]/_components/UserDetailConfirmModal.tsx
// Confirmation Modal for User Detail Console Actions

'use client';

import React from 'react';
import ConfirmDialog from '@/components/ui/ConfirmDialog';

export type UserDetailAction =
  | 'suspend'
  | 'activate'
  | 'promote'
  | 'demote'
  | 'revoke_session'
  | 'revoke_all_sessions';

interface UserDetailConfirmModalProps {
  confirmDialog: {
    open: boolean;
    action?: UserDetailAction;
    sessionId?: string;
  };
  userEmail: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export function UserDetailConfirmModal({
  confirmDialog,
  userEmail,
  onConfirm,
  onCancel,
}: UserDetailConfirmModalProps) {
  const { open, action } = confirmDialog;

  const title =
    action === 'suspend'
      ? 'Suspend User Account'
      : action === 'activate'
      ? 'Reactivate User Account'
      : action === 'promote'
      ? 'Grant Platform Admin Authority'
      : action === 'demote'
      ? 'Revoke Platform Admin Authority'
      : action === 'revoke_all_sessions'
      ? 'Sign Out All Active Sessions'
      : 'Revoke Active Session';

  const message =
    action === 'suspend'
      ? `Are you sure you want to suspend "${userEmail}"? All active login sessions will be terminated immediately.`
      : action === 'activate'
      ? `Reactivate account for "${userEmail}"? The user will be required to log in again.`
      : action === 'promote'
      ? `Elevate "${userEmail}" to Platform Administrator? This grants ROOT platform-wide administrative authority.`
      : action === 'demote'
      ? `Revoke Platform Admin authority from "${userEmail}"? The platform protects against removing the last active administrator.`
      : action === 'revoke_all_sessions'
      ? 'This will immediately sign the user out from all active devices. They must authenticate again.'
      : 'Are you sure you want to terminate this session? The device will be signed out immediately.';

  const confirmLabel =
    action === 'suspend'
      ? 'Suspend User'
      : action === 'activate'
      ? 'Reactivate User'
      : action === 'promote'
      ? 'Grant Admin Rights'
      : action === 'demote'
      ? 'Revoke Admin'
      : action === 'revoke_all_sessions'
      ? 'Sign Out All Devices'
      : 'Revoke Session';

  const isDanger =
    action === 'suspend' ||
    action === 'demote' ||
    action === 'revoke_all_sessions' ||
    action === 'revoke_session';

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
