// Path: src/app/admin/users/[id]/_components/UserDetailConfirmModal.tsx
// Confirmation Modal for User Detail Console Actions

'use client';

import React from 'react';
import ActionConfirmModal, { type ActionConfirmIntent, type ActionConfirmAnimation } from '@/components/ui/ActionConfirmModal';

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

  const description =
    action === 'suspend'
      ? `Suspend account access for ${userEmail}. All active login sessions will be terminated immediately.`
      : action === 'activate'
      ? `Reactivate account for ${userEmail}. The user will be able to log in again.`
      : action === 'promote'
      ? `Elevate ${userEmail} to Platform Administrator. This grants ROOT platform-wide administrative authority.`
      : action === 'demote'
      ? `Revoke Platform Admin authority from ${userEmail}. The user will become a standard tenant user.`
      : action === 'revoke_all_sessions'
      ? `Sign out ${userEmail} from all active devices. They will need to authenticate again to access the platform.`
      : `Terminate the active session. The device will be signed out immediately.`;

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

  const intent: ActionConfirmIntent =
    action === 'suspend'
      ? 'warning'
      : action === 'activate'
      ? 'success'
      : action === 'promote'
      ? 'success'
      : action === 'demote'
      ? 'warning'
      : 'danger';

  const animation: ActionConfirmAnimation | undefined =
    action === 'promote' || action === 'demote' ? 'handoff' : action === 'revoke_session' || action === 'revoke_all_sessions' ? 'shield-break' : undefined;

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
      : action === 'demote'
      ? [
          { icon: 'lose' as const, text: 'Platform Admin authority will be revoked' },
          { icon: 'lose' as const, text: 'User becomes a standard tenant user' },
          { icon: 'lose' as const, text: 'No longer can manage platform-level resources' },
          { icon: 'neutral' as const, text: 'Existing tenant memberships remain active' },
        ]
      : action === 'revoke_all_sessions'
      ? [
          { icon: 'lose' as const, text: 'User will be signed out from all devices' },
          { icon: 'lose' as const, text: 'All active sessions will be terminated' },
          { icon: 'lose' as const, text: 'Authentication will be required to regain access' },
          { icon: 'neutral' as const, text: 'Account data and workspace memberships remain intact' },
        ]
      : [
          { icon: 'lose' as const, text: 'This session will be immediately terminated' },
          { icon: 'lose' as const, text: 'The device will be signed out' },
          { icon: 'neutral' as const, text: 'Other active sessions remain unaffected' },
          { icon: 'neutral' as const, text: 'User can authenticate on the device again' },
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
