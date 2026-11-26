// Path: src/app/admin/users/_components/UserActionModals.tsx
// Authoritative Pentoolkit V2 Platform Users Action Confirmation Modal (FE-V2-PLATFORM-ADMIN-USERS)

'use client';

import React from 'react';
import type { PlatformUser } from '@/features/platform-admin/types';
import ActionConfirmModal, { type ActionConfirmIntent } from '@/components/ui/ActionConfirmModal';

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

  const description =
    action === 'suspend'
      ? `Suspend account access for ${user?.email}. All active sessions and tokens will be terminated immediately.`
      : action === 'activate'
      ? `Restore account access for ${user?.email}. The user will be able to log in and access authorized workspaces.`
      : action === 'promote'
      ? `Elevate ${user?.email} to Platform Administrator. This grants cluster-wide authority over all tenants, users, billing, and scanner fleets.`
      : `Revoke Platform Admin authority from ${user?.email}. The user will be converted to a standard tenant user.`;

  const confirmLabel =
    action === 'suspend'
      ? 'Suspend User'
      : action === 'activate'
      ? 'Reactivate User'
      : action === 'promote'
      ? 'Grant Super Admin Rights'
      : 'Revoke Admin';

  const intent: ActionConfirmIntent =
    action === 'suspend' ? 'warning' : action === 'activate' || action === 'promote' ? 'success' : 'warning';

  const animation = action === 'promote' || action === 'demote' ? 'handoff' : undefined;

  const consequences = (
    action === 'suspend'
      ? [
          { icon: 'lose' as const, text: 'Account access will be immediately suspended' },
          { icon: 'lose' as const, text: 'All active sessions and tokens will be revoked' },
          { icon: 'lose' as const, text: 'User cannot access workspaces or run operations' },
          { icon: 'neutral' as const, text: 'Account can be reactivated at any time' },
          { icon: 'neutral' as const, text: 'All workspace data remains intact' },
        ]
      : action === 'activate'
      ? [
          { icon: 'gain' as const, text: 'Account access will be restored' },
          { icon: 'gain' as const, text: 'User can log in and access authorized workspaces' },
          { icon: 'gain' as const, text: 'All previous workspace memberships remain valid' },
          { icon: 'neutral' as const, text: 'Historical activity logs are preserved' },
        ]
      : action === 'promote'
      ? [
          { icon: 'gain' as const, text: 'User becomes a Platform Administrator' },
          { icon: 'gain' as const, text: 'Access to all tenants, users, billing, and fleet management' },
          { icon: 'gain' as const, text: 'Can manage other platform administrators' },
          { icon: 'neutral' as const, text: 'Changes take effect immediately' },
        ]
      : [
          { icon: 'lose' as const, text: 'Platform Admin authority will be revoked' },
          { icon: 'lose' as const, text: 'User becomes a standard tenant user' },
          { icon: 'lose' as const, text: 'No longer can manage platform-level resources' },
          { icon: 'neutral' as const, text: 'Existing tenant memberships remain active' },
        ]
  );

  return (
    <ActionConfirmModal
      open={open}
      title={title}
      description={description}
      intent={intent}
      animation={animation}
      confirmLabel={confirmLabel}
      cancelLabel="Cancel"
      consequences={consequences}
      onConfirm={onConfirm}
      onCancel={onCancel}
      onOpenChange={(isOpen) => !isOpen && onCancel()}
    />
  );
}
