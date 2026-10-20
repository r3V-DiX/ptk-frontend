'use client';
// src/app/dashboard/profile/profile-session-management.tsx
// Authoritative Pentoolkit V2 Account Security & Session Management

import React, { useState } from 'react';
import { LogOut, UserX, Trash2, AlertTriangle, Loader2 } from 'lucide-react';
import { ptkClient } from '@/lib/api/client';
import { useAuth } from '@/contexts/auth-context';
import { useToast } from '@/contexts/toast-context';
import { API } from '@/config/api.config';
import { DeleteConfirmModal } from './_components';
import { LogoutConfirmModal } from '@/components/ui/GlobalModals';
import { extractApiError } from '@/lib/utils/api-error';
import { logger } from '@/lib/utils/logger';

interface ProfileSessionManagementProps {
  deletePending: boolean;
  onDeletionRequested: () => Promise<void>;
}

export function ProfileSessionManagement({
  deletePending,
  onDeletionRequested,
}: ProfileSessionManagementProps) {
  const { logoutFromAllDevices, completeLogout } = useAuth();
  const { success, error: toastError } = useToast();

  const [loggingOutAll, setLoggingOutAll] = useState(false);
  const [logoutAllOpen, setLogoutAllOpen] = useState(false);
  const [showDeactivateModal, setShowDeactivateModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deactivating, setDeactivating] = useState(false);
  const [submittingDelete, setSubmittingDelete] = useState(false);

  const handleLogoutAll = async () => {
    setLoggingOutAll(true);
    try {
      await logoutFromAllDevices({ redirect: false });
      setLogoutAllOpen(false);
    } catch (err) {
      const parsed = extractApiError(err, 'Failed to logout from all devices');
      logger.error('[ProfileSession] Failed to logout from all devices', { error: parsed });
      toastError(parsed);
      setLoggingOutAll(false);
    }
  };

  const handleDeactivate = async () => {
    setDeactivating(true);
    try {
      await ptkClient.post(API.PRIVACY_V2.REQUESTS.DEACTIVATE, {});
      success('Account deactivated. You will now be signed out.');
      await logoutFromAllDevices();
    } catch (err: unknown) {
      const parsed = extractApiError(err, 'Failed to deactivate account.');
      logger.error('[ProfileSession] Failed to deactivate account', { error: parsed });
      toastError(parsed);
      setDeactivating(false);
    }
  };

  const handleDelete = async () => {
    setSubmittingDelete(true);
    try {
      await ptkClient.post(API.PRIVACY_V2.REQUESTS.CREATE, {
        request_type: 'delete',
        notes: '',
      });
      success(
        'Account deletion scheduled. Your data will be permanently erased after a 45-day grace period.'
      );
      await onDeletionRequested();
      setShowDeleteModal(false);
    } catch (err: unknown) {
      const parsed = extractApiError(err, 'Failed to schedule deletion.');
      logger.error('[ProfileSession] Failed to schedule deletion request', { error: parsed });
      toastError(parsed);
    } finally {
      setSubmittingDelete(false);
    }
  };

  return (
    <div className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] p-6 sm:p-7 shadow-xs space-y-5">
      <div className="border-b border-[var(--border-subtle)] pb-4">
        <h2 className="text-base font-bold text-[var(--text-primary)] m-0 flex items-center gap-2">
          <AlertTriangle size={16} className="text-rose-400" />
          <span>Session Control &amp; Danger Zone</span>
        </h2>
        <p className="text-xs text-[var(--text-muted)] mt-1 m-0">
          Manage your active security sessions and irreversible account lifecycle actions
        </p>
      </div>

      <div className="space-y-4">
        {/* Logout All Devices */}
        <div className="p-4 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-0.5">
            <h4 className="text-xs sm:text-sm font-bold text-[var(--text-primary)] m-0 flex items-center gap-2">
              <LogOut size={14} className="text-indigo-400" />
              <span>Terminate All Active Sessions</span>
            </h4>
            <p className="text-xs text-[var(--text-muted)] m-0">
              Immediately invalidates every authenticated session token across all browsers and devices.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setLogoutAllOpen(true)}
            disabled={loggingOutAll}
            className="px-4 py-2 rounded-xl text-xs font-bold bg-[var(--bg-card)] hover:bg-[var(--bg-hover)] text-[var(--text-primary)] border border-[var(--border-default)] transition-colors cursor-pointer shrink-0 shadow-2xs"
          >
            {loggingOutAll ? 'Signing Out…' : 'Sign Out Everywhere'}
          </button>
        </div>

        {/* Deactivate Account */}
        <div className="p-4 rounded-xl bg-rose-500/5 border border-rose-500/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-0.5">
            <h4 className="text-xs sm:text-sm font-bold text-rose-400 m-0 flex items-center gap-2">
              <UserX size={14} />
              <span>Deactivate Account</span>
            </h4>
            <p className="text-xs text-[var(--text-muted)] m-0">
              Temporarily suspends your account and signs out all devices. Data is safely preserved.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowDeactivateModal(true)}
            disabled={deactivating}
            className="px-4 py-2 rounded-xl text-xs font-bold bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/20 transition-colors cursor-pointer shrink-0"
          >
            {deactivating ? 'Deactivating…' : 'Deactivate'}
          </button>
        </div>

        {/* Delete Account */}
        <div className="p-4 rounded-xl bg-rose-500/5 border border-rose-500/20 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-0.5">
            <h4 className="text-xs sm:text-sm font-bold text-rose-400 m-0 flex items-center gap-2">
              <Trash2 size={14} />
              <span>Delete Account (45-day review)</span>
            </h4>
            <p className="text-xs text-[var(--text-muted)] m-0">
              Permanently and irreversibly removes all targets, scans, reports, and personal records.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowDeleteModal(true)}
            disabled={deletePending}
            className="px-4 py-2 rounded-xl text-xs font-bold bg-rose-600 hover:bg-rose-500 text-white transition-colors cursor-pointer shrink-0 shadow-sm disabled:opacity-50"
          >
            {deletePending ? 'Deletion Scheduled' : 'Delete Account'}
          </button>
        </div>
      </div>

      {/* Logout Modal */}
      <LogoutConfirmModal
        open={logoutAllOpen}
        onCancel={() => setLogoutAllOpen(false)}
        onLogout={handleLogoutAll}
        onAfterClose={() => completeLogout()}
      />

      {/* Delete Modal */}
      {showDeleteModal && (
        <DeleteConfirmModal
          loading={submittingDelete}
          onCancel={() => setShowDeleteModal(false)}
          onConfirm={handleDelete}
        />
      )}

      {/* Deactivate Modal */}
      {showDeactivateModal && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div className="bg-[var(--bg-card)] border border-rose-500/30 rounded-2xl p-6 max-w-md w-full shadow-2xl space-y-4 animate-fadeUp">
            <h3 className="text-base font-bold text-rose-400 m-0 flex items-center gap-2">
              <AlertTriangle size={18} />
              <span>Deactivate Account</span>
            </h3>
            <p className="text-xs sm:text-sm text-[var(--text-secondary)] m-0 leading-relaxed">
              Your active credentials will be suspended and you will be signed out of all devices immediately. Your security scan telemetry is preserved.
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowDeactivateModal(false)}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-secondary)] border border-[var(--border-default)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDeactivate}
                disabled={deactivating}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-rose-600 hover:bg-rose-500 text-white cursor-pointer"
              >
                {deactivating ? 'Deactivating…' : 'Confirm Deactivation'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
