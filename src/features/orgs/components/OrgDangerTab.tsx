'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  Crown,
  Trash2,
  LogOut,
  ChevronDown,
  CheckCircle2,
  XCircle,
  AlertOctagon,
  ShieldAlert,
  Info,
  Archive,
  RotateCcw,
  AlertTriangle,
} from 'lucide-react';
import ActionConfirmModal from '@/components/ui/ActionConfirmModal';
import { orgService, type Org, type OrgMember } from '../services/org.service';
import { orgStore } from '@/lib/store/orgStore';
import { sessionStore } from '@/lib/store/sessionStore';
import { useAuth } from '@/features/auth/hooks/use-auth';
import { useToast } from '@/contexts/toast-context';
import { useQueryClient } from '@tanstack/react-query';
import { orgMemberQueryKeys } from '../hooks/use-org-members';

// ─── Danger Header ───────────────────────────────────────────────────────────

function DangerHeader() {
  return (
    <div className="pb-1">
      <h3 className="text-sm font-bold text-[var(--sev-critical-text)] m-0 flex items-center gap-2">
        <ShieldAlert size={16} /> Danger Zone &amp; Destructive Operations
      </h3>
      <p className="text-xs text-[var(--text-muted)] mt-1">
        Root administrative actions and authoritative tenant lifecycle procedures.
      </p>
    </div>
  );
}

// ─── Deleted Banner ──────────────────────────────────────────────────────────

function DeletedBanner({ org }: { org: Org }) {
  return (
    <div className="p-5 rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] text-xs text-[var(--text-secondary)] flex items-start gap-3 shadow-xs">
      <AlertOctagon size={18} className="text-[var(--sev-critical-text)] flex-shrink-0 mt-0.5" />
      <div className="space-y-1">
        <span className="font-bold text-[var(--text-primary)] block">Workspace Deleted</span>
        <p className="text-xs text-[var(--text-muted)] m-0 leading-relaxed">
          This organization workspace was deleted{org.deleted_at ? ` on ${new Date(org.deleted_at).toLocaleDateString()}` : ''}. All lifecycle mutations and scanning routines are permanently disabled.
        </p>
      </div>
    </div>
  );
}

// ─── Transfer ownership ───────────────────────────────────────────────────────

function TransferSection({ org, onUpdated }: { org: Org; onUpdated?: (org: Org) => void }) {
  const { user } = useAuth();
  const toast = useToast();
  const queryClient = useQueryClient();

  const [members, setMembers] = useState<OrgMember[]>([]);
  const [loadingM, setLoadingM] = useState(true);
  const [newOwnerId, setNewOwnerId] = useState('');
  const [confirm, setConfirm] = useState(false);
  const [transferring, setTransferring] = useState(false);

  useEffect(() => {
    orgService
      .listMembers(org.id)
      .then((ms) => setMembers(ms.filter((m) => m.user_id !== user?.id && m.role !== 'owner' && m.is_active)))
      .catch(() => setMembers([]))
      .finally(() => setLoadingM(false));
  }, [org.id, user?.id]);

  const selected = members.find((m) => m.user_id === newOwnerId);

  const doTransfer = useCallback(async () => {
    setTransferring(true);
    try {
      const updated = await orgService.transferOwnership(org.id, newOwnerId.trim(), org.version);
      void queryClient.invalidateQueries({ queryKey: ['organizations'] });
      void queryClient.invalidateQueries({ queryKey: ['v2-organizations'] });
      void queryClient.invalidateQueries({ queryKey: ['v2-capabilities'] });
      void queryClient.invalidateQueries({ queryKey: ['org', org.id] });
      void queryClient.invalidateQueries({ queryKey: orgMemberQueryKeys.list(org.id) });
      toast.success('Ownership transferred. You are now an administrator.');
      setConfirm(false);
      if (onUpdated && updated) {
        onUpdated(updated);
      } else {
        window.location.reload();
      }
    } catch (e: unknown) {
      const ee = e as { response?: { data?: { error?: { detail?: string } } }; error?: { detail?: string }; message?: string };
      toast.error(ee?.response?.data?.error?.detail ?? ee?.error?.detail ?? ee?.message ?? 'Ownership transfer failed');
      throw e; // let the shared modal know this confirm failed — no success animation, stays open
    } finally {
      setTransferring(false);
    }
  }, [org.id, org.version, newOwnerId, onUpdated, toast, queryClient]);

  return (
    <>
      <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs overflow-hidden">
        <div className="p-5 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)] flex items-start gap-3">
          <div className="p-2.5 rounded-lg bg-[var(--bg-card)] border border-[var(--border-default)] text-[var(--status-warning)] flex-shrink-0 mt-0.5 shadow-2xs">
            <Crown size={18} />
          </div>
          <div>
            <h4 className="text-sm font-bold text-[var(--text-primary)] m-0">
              Transfer Organization Ownership
            </h4>
            <p className="text-xs text-[var(--text-muted)] mt-1 leading-relaxed">
              Designate another active team member as the primary workspace owner. You will retain administrator privileges.
            </p>
          </div>
        </div>

        <div className="p-5 space-y-4">
          {loadingM ? (
            <div className="p-6 flex items-center justify-center gap-2 text-xs text-[var(--text-muted)] animate-pulse">
              <span className="w-3.5 h-3.5 rounded-full border-2 border-transparent border-t-[var(--accent-primary)] animate-spin" />
              <span>Checking workspace member roster...</span>
            </div>
          ) : members.length === 0 ? (
            <div className="p-4 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)] flex items-start gap-3 text-xs text-[var(--text-secondary)]">
              <Info size={16} className="text-[var(--accent-primary-text)] flex-shrink-0 mt-0.5" />
              <div className="space-y-1">
                <span className="font-bold text-[var(--text-primary)] block">No eligible transfer candidates</span>
                <p className="text-xs text-[var(--text-muted)] m-0">
                  You are currently the sole active team member in this organization. To transfer ownership, first invite a colleague in the <span className="font-semibold text-[var(--text-primary)]">Members</span> tab.
                </p>
              </div>
            </div>
          ) : (
            <div className="space-y-2 max-w-xl">
              <label className="text-xs font-semibold text-[var(--text-secondary)] uppercase tracking-wider block">
                Select Successor Member
              </label>
              <div className="relative">
                <select
                  value={newOwnerId}
                  disabled={transferring}
                  onChange={(e) => setNewOwnerId(e.target.value)}
                  className="w-full pl-3.5 pr-9 py-2.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-default)] focus:border-[var(--accent-primary)] text-xs text-[var(--text-primary)] font-medium outline-none cursor-pointer appearance-none transition-colors"
                >
                  <option value="">Choose an eligible member...</option>
                  {members.map((m) => (
                    <option key={m.user_id} value={m.user_id}>
                      {m.user_name ? `${m.user_name} (${m.user_email})` : m.user_email} · {m.role}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  size={14}
                  className="absolute right-3 top-3 text-[var(--text-muted)] pointer-events-none"
                />
              </div>
            </div>
          )}

          <div className="pt-3 flex justify-end border-t border-[var(--border-subtle)]">
            <button
              type="button"
              disabled={!newOwnerId.trim() || loadingM || transferring}
              onClick={() => setConfirm(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-primary)] border border-[var(--border-default)] transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed shadow-xs"
            >
              <Crown size={14} className="text-[var(--status-warning)]" />
              <span>Transfer Ownership</span>
            </button>
          </div>
        </div>
      </div>

      <ActionConfirmModal
        open={confirm}
        intent="warning"
        animation="handoff"
        title="Transfer Organization Ownership"
        description={`Transfer primary ownership of "${org.name}" to ${selected?.user_name || selected?.user_email || newOwnerId}. Your role will be converted to Administrator.`}
        consequences={[
          { icon: 'gain' as const, text: 'Selected member becomes primary organization owner' },
          { icon: 'lose' as const, text: 'You will be demoted from owner to administrator role' },
          { icon: 'neutral' as const, text: 'New owner has full authority over billing and quotas' },
          { icon: 'neutral' as const, text: 'You retain admin-level permissions and access' },
        ]}
        confirmLabel="Transfer Ownership"
        cancelLabel="Cancel"
        loading={transferring}
        onConfirm={doTransfer}
        onCancel={() => setConfirm(false)}
        onOpenChange={(open) => !open && setConfirm(false)}
      />
    </>
  );
}

// ─── Archive organization ────────────────────────────────────────────────────

function ArchiveSection({ org, onUpdated }: { org: Org; onUpdated?: (org: Org) => void }) {
  const toast = useToast();
  const queryClient = useQueryClient();
  const [confirm, setConfirm] = useState(false);
  const [archiving, setArchiving] = useState(false);

  const doArchive = useCallback(async () => {
    setArchiving(true);
    try {
      const updated = await orgService.archiveOrg(org.id, org.version);
      void queryClient.invalidateQueries({ queryKey: ['organizations'] });
      void queryClient.invalidateQueries({ queryKey: ['v2-organizations'] });
      void queryClient.invalidateQueries({ queryKey: ['org', org.id] });
      void queryClient.invalidateQueries({ queryKey: ['organization-policy', org.id] });
      toast.success(`"${org.name}" has been archived`);
      setConfirm(false);
      if (onUpdated && updated) {
        onUpdated(updated);
      } else {
        window.location.reload();
      }
    } catch (e: unknown) {
      const ee = e as { response?: { data?: { error?: { detail?: string } } }; error?: { detail?: string }; message?: string };
      toast.error(ee?.response?.data?.error?.detail ?? ee?.error?.detail ?? ee?.message ?? 'Archival failed');
      throw e;
    } finally {
      setArchiving(false);
    }
  }, [org.id, org.name, org.version, onUpdated, toast, queryClient]);

  return (
    <>
      <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs overflow-hidden">
        <div className="p-5 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)] flex items-start gap-3">
          <div className="p-2.5 rounded-lg bg-[var(--bg-card)] border border-[var(--border-default)] text-[var(--status-warning)] flex-shrink-0 mt-0.5 shadow-2xs">
            <Archive size={18} />
          </div>
          <div>
            <h4 className="text-sm font-bold text-[var(--text-primary)] m-0">
              Archive Organization Workspace
            </h4>
            <p className="text-xs text-[var(--text-muted)] mt-1 leading-relaxed">
              Place this tenant into read-only archive mode. Historical reports, scans, and targets are preserved, but all active scanning routines and configuration mutations will pause.
            </p>
          </div>
        </div>

        <div className="p-5 space-y-4">
          <div className="p-4 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)] text-xs text-[var(--text-secondary)] space-y-1">
            <span className="font-semibold text-[var(--text-primary)] block">Archive Invariants:</span>
            <ul className="list-disc pl-4 text-xs text-[var(--text-muted)] space-y-0.5 m-0">
              <li>All historical vulnerability findings and scans remain readable for compliance.</li>
              <li>Background scheduled scans will be paused immediately.</li>
              <li>An organization owner or administrator can restore this workspace at any time.</li>
            </ul>
          </div>

          <div className="pt-3 flex justify-end border-t border-[var(--border-subtle)]">
            <button
              type="button"
              disabled={archiving}
              onClick={() => setConfirm(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-primary)] border border-[var(--border-default)] transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed shadow-xs"
            >
              {archiving ? (
                <>
                  <span className="w-3 h-3 rounded-full border-2 border-transparent border-t-white animate-spin" />
                  <span>Archiving...</span>
                </>
              ) : (
                <>
                  <Archive size={14} className="text-[var(--status-warning)]" />
                  <span>Archive Organization</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      <ActionConfirmModal
        open={confirm}
        intent="warning"
        animation="archive-box"
        title={`Archive "${org.name}"?`}
        description="This workspace will transition to read-only mode. Historical reports and scans remain accessible, but active scanning and configuration changes will pause."
        consequences={[
          { icon: 'lose' as const, text: 'Background scheduled scans will be immediately paused' },
          { icon: 'lose' as const, text: 'Workspace enters read-only mode' },
          { icon: 'neutral' as const, text: 'All historical vulnerability findings remain accessible' },
          { icon: 'neutral' as const, text: 'Workspace can be restored to active status anytime' },
        ]}
        confirmLabel="Archive Workspace"
        cancelLabel="Cancel"
        loading={archiving}
        onConfirm={doArchive}
        onCancel={() => setConfirm(false)}
        onOpenChange={(open) => !open && setConfirm(false)}
      />
    </>
  );
}

// ─── Reactivate / Restore organization ───────────────────────────────────────

function ReactivateSection({
  org,
  mode,
  onUpdated,
}: {
  org: Org;
  mode: 'restore' | 'reactivate';
  onUpdated?: (org: Org) => void;
}) {
  const toast = useToast();
  const queryClient = useQueryClient();
  const [confirm, setConfirm] = useState(false);
  const [reactivating, setReactivating] = useState(false);

  const isRestore = mode === 'restore';

  const doReactivate = useCallback(async () => {
    setReactivating(true);
    try {
      const updated = await orgService.reactivateOrg(org.id, org.version);
      void queryClient.invalidateQueries({ queryKey: ['organizations'] });
      void queryClient.invalidateQueries({ queryKey: ['v2-organizations'] });
      void queryClient.invalidateQueries({ queryKey: ['org', org.id] });
      void queryClient.invalidateQueries({ queryKey: ['organization-policy', org.id] });
      toast.success(isRestore ? `"${org.name}" has been restored to active status` : `"${org.name}" has been reactivated`);
      setConfirm(false);
      if (onUpdated && updated) {
        onUpdated(updated);
      } else {
        window.location.reload();
      }
    } catch (e: unknown) {
      const ee = e as { response?: { data?: { error?: { detail?: string } } }; error?: { detail?: string }; message?: string };
      toast.error(ee?.response?.data?.error?.detail ?? ee?.error?.detail ?? ee?.message ?? 'Reactivation failed');
      throw e;
    } finally {
      setReactivating(false);
    }
  }, [org.id, org.name, org.version, isRestore, onUpdated, toast, queryClient]);

  return (
    <>
      <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs overflow-hidden">
        <div className="p-5 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)] flex items-start gap-3">
          <div className="p-2.5 rounded-lg bg-[var(--bg-card)] border border-[var(--border-default)] text-[var(--status-success)] flex-shrink-0 mt-0.5 shadow-2xs">
            <RotateCcw size={18} />
          </div>
          <div>
            <h4 className="text-sm font-bold text-[var(--text-primary)] m-0">
              {isRestore ? 'Restore Organization Workspace' : 'Reactivate Organization Workspace'}
            </h4>
            <p className="text-xs text-[var(--text-muted)] mt-1 leading-relaxed">
              {isRestore
                ? 'Restore this archived organization to active operational status and enable scanning and management.'
                : 'Reactivate this suspended organization to restore member access and scanning capabilities.'}
            </p>
          </div>
        </div>

        <div className="p-5 space-y-4">
          <p className="text-xs text-[var(--text-secondary)] m-0">
            Reactivation will immediately re-enable full write access for workspace members and allow scheduled and on-demand security scans.
          </p>

          <div className="pt-3 flex justify-end border-t border-[var(--border-subtle)]">
            <button
              type="button"
              disabled={reactivating}
              onClick={() => setConfirm(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold bg-[var(--status-success-bg,rgba(34,197,94,0.1))] hover:bg-[var(--status-success-border,rgba(34,197,94,0.3))] text-[var(--status-success)] border border-[var(--status-success-border,rgba(34,197,94,0.3))] transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed shadow-xs"
            >
              {reactivating ? (
                <>
                  <span className="w-3 h-3 rounded-full border-2 border-transparent border-t-white animate-spin" />
                  <span>Reactivating...</span>
                </>
              ) : (
                <>
                  <RotateCcw size={14} />
                  <span>{isRestore ? 'Restore Workspace' : 'Reactivate Workspace'}</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      <ActionConfirmModal
        open={confirm}
        intent="success"
        animation="power"
        title={isRestore ? `Restore "${org.name}"?` : `Reactivate "${org.name}"?`}
        description={isRestore
          ? `Restore this archived organization to active operational status. Members will regain full read/write access and scanning capabilities.`
          : `Reactivate this suspended organization to restore member access and enable scanning operations.`
        }
        consequences={
          isRestore
            ? [
                { icon: 'gain' as const, text: 'Organization will return to active operational status' },
                { icon: 'gain' as const, text: 'Full read/write access will be restored for members' },
                { icon: 'gain' as const, text: 'Scheduled scans will resume execution' },
                { icon: 'neutral' as const, text: 'All historical data and findings are preserved' },
              ]
            : [
                { icon: 'gain' as const, text: 'Organization access will be restored' },
                { icon: 'gain' as const, text: 'Members regain full workspace privileges' },
                { icon: 'gain' as const, text: 'Scanning and scheduled operations resume' },
                { icon: 'neutral' as const, text: 'All workspace data remains intact' },
              ]
        }
        confirmLabel={isRestore ? 'Restore Workspace' : 'Reactivate Workspace'}
        cancelLabel="Cancel"
        loading={reactivating}
        onConfirm={doReactivate}
        onCancel={() => setConfirm(false)}
        onOpenChange={(open) => !open && setConfirm(false)}
      />
    </>
  );
}

// ─── Delete organization ──────────────────────────────────────────────────────

function DeleteSection({ org, onDeleted }: { org: Org; onDeleted: () => void }) {
  const toast = useToast();
  const queryClient = useQueryClient();
  const [confirmInput, setConfirmInput] = useState('');
  const [confirm, setConfirm] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const isMatched = confirmInput.trim().toLowerCase() === org.name.trim().toLowerCase();

  const doDelete = useCallback(async () => {
    setDeleting(true);
    try {
      await orgService.deleteOrg(org.id, org.version);
      if (orgStore.getOrgId() === org.id) orgStore.clear();
      if (sessionStore.getActiveOrgId() === org.id) {
        sessionStore.applyContext({ active_org_id: null, active_workspace_id: null });
      }
      void queryClient.invalidateQueries({ queryKey: ['organizations'] });
      void queryClient.invalidateQueries({ queryKey: ['v2-organizations'] });
      void queryClient.invalidateQueries({ queryKey: ['v2-capabilities'] });
      void queryClient.invalidateQueries({ queryKey: ['auth', 'me'] });
      void queryClient.invalidateQueries({ queryKey: ['organization-policy'] });
      void queryClient.invalidateQueries({ queryKey: ['organization-entitlements'] });
      toast.success(`"${org.name}" has been deleted`);
      setConfirm(false);
      // onDeleted() navigates away — deferred to onAfterClose so the modal's
      // close animation isn't cut short by the page unmounting underneath it.
    } catch (e: unknown) {
      const ee = e as { response?: { data?: { error?: { detail?: string } } }; error?: { detail?: string }; message?: string };
      toast.error(ee?.response?.data?.error?.detail ?? ee?.error?.detail ?? ee?.message ?? 'Delete operation failed');
      throw e;
    } finally {
      setDeleting(false);
    }
  }, [org.id, org.name, org.version, toast, queryClient]);

  return (
    <>
      <div className="rounded-xl border border-[var(--sev-critical-border)] bg-[var(--bg-card)] shadow-xs overflow-hidden">
        <div className="p-5 border-b border-[var(--border-subtle)] bg-[var(--sev-critical-bg)] flex items-start gap-3">
          <div className="p-2.5 rounded-lg bg-[var(--bg-card)] border border-[var(--sev-critical-border)] text-[var(--sev-critical-text)] flex-shrink-0 mt-0.5 shadow-2xs">
            <AlertOctagon size={18} />
          </div>
          <div>
            <h4 className="text-sm font-bold text-[var(--text-primary)] m-0">
              Delete Organization Workspace
            </h4>
            <p className="text-xs text-[var(--text-secondary)] mt-1 leading-relaxed">
              Deactivate this organization workspace. All monitored targets, vulnerability scans, scheduled routines, team memberships, and generated reports will be soft-deleted.
            </p>
          </div>
        </div>

        <div className="p-5 space-y-4">
          <div className="space-y-2 max-w-xl">
            <label className="text-xs font-semibold text-[var(--text-secondary)] uppercase tracking-wider block">
              To verify deletion, type <span className="font-mono text-[var(--sev-critical-text)] font-bold">{org.name}</span> below:
            </label>
            <input
              type="text"
              value={confirmInput}
              onChange={(e) => setConfirmInput(e.target.value)}
              placeholder={`Type "${org.name}" to unlock`}
              disabled={deleting}
              className="w-full px-3 py-2.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-default)] focus:border-[var(--sev-critical-border)] text-xs text-[var(--text-primary)] font-mono outline-none transition-colors"
            />
          </div>

          <div className="pt-3 flex justify-end border-t border-[var(--border-subtle)]">
            <button
              type="button"
              disabled={!isMatched || deleting}
              onClick={() => setConfirm(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold bg-[var(--sev-critical-bg)] hover:bg-[var(--sev-critical-border)] text-[var(--sev-critical-text)] border border-[var(--sev-critical-border)] transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed shadow-xs"
            >
              {deleting ? (
                <>
                  <span className="w-3 h-3 rounded-full border-2 border-transparent border-t-white animate-spin" />
                  <span>Deleting...</span>
                </>
              ) : (
                <>
                  <Trash2 size={14} />
                  <span>Delete Organization Workspace</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      <ActionConfirmModal
        open={confirm}
        intent="danger"
        title={`Delete "${org.name}"?`}
        description="All monitored targets, vulnerability scans, scheduled routines, team memberships, and generated reports will be soft-deleted. This action cannot be easily reversed."
        consequences={[
          { icon: 'lose' as const, text: 'All monitored targets will be deactivated' },
          { icon: 'lose' as const, text: 'All vulnerability scans and findings will be removed' },
          { icon: 'lose' as const, text: 'Scheduled scan routines will be terminated' },
          { icon: 'lose' as const, text: 'Team memberships will be revoked' },
          { icon: 'neutral' as const, text: 'This operation is soft-delete; recovery may be possible' },
        ]}
        confirmLabel="Delete Organization"
        cancelLabel="Cancel"
        loading={deleting}
        onConfirm={doDelete}
        onAfterClose={onDeleted}
        onCancel={() => setConfirm(false)}
        onOpenChange={(open) => !open && setConfirm(false)}
      />
    </>
  );
}

// ─── Leave organization ───────────────────────────────────────────────────────

function LeaveSection({ org, onLeft }: { org: Org; onLeft: () => void }) {
  const toast = useToast();
  const queryClient = useQueryClient();
  const [confirm, setConfirm] = useState(false);
  const [leaving, setLeaving] = useState(false);

  const doLeave = useCallback(async () => {
    setLeaving(true);
    try {
      await orgService.leaveOrg(org.id);
      if (orgStore.getOrgId() === org.id) orgStore.clear();
      void queryClient.invalidateQueries({ queryKey: ['organizations'] });
      void queryClient.invalidateQueries({ queryKey: ['v2-organizations'] });
      void queryClient.invalidateQueries({ queryKey: ['v2-capabilities'] });
      void queryClient.invalidateQueries({ queryKey: ['auth', 'me'] });
      toast.success(`You have left "${org.name}"`);
      setConfirm(false);
      // onLeft() navigates away — deferred to onAfterClose (see DeleteSection above).
    } catch (e: unknown) {
      const ee = e as { response?: { data?: { error?: { detail?: string } } }; error?: { detail?: string }; message?: string };
      toast.error(ee?.response?.data?.error?.detail ?? ee?.error?.detail ?? ee?.message ?? 'Failed to leave organization');
      throw e;
    } finally {
      setLeaving(false);
    }
  }, [org.id, org.name, toast, queryClient]);

  return (
    <>
      <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs overflow-hidden">
        <div className="p-5 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)] flex items-start gap-3">
          <div className="p-2.5 rounded-lg bg-[var(--bg-card)] border border-[var(--border-default)] text-[var(--text-secondary)] flex-shrink-0 mt-0.5 shadow-2xs">
            <LogOut size={18} />
          </div>
          <div>
            <h4 className="text-sm font-bold text-[var(--text-primary)] m-0">
              Leave {org.name} Workspace
            </h4>
            <p className="text-xs text-[var(--text-muted)] mt-1 leading-relaxed">
              Relinquish your member access to this workspace. Your personal profile and other organization memberships remain intact.
            </p>
          </div>
        </div>

        <div className="p-5 space-y-4">
          <div className="space-y-2">
            <span className="text-xs font-semibold text-[var(--text-secondary)] uppercase tracking-wider block">
              Workspace Access Policy
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-default)] flex items-center gap-2.5 text-[var(--text-secondary)]">
                <XCircle size={15} className="text-[var(--sev-critical-text)] flex-shrink-0" />
                <span>Immediate revocation of scans &amp; findings access</span>
              </div>
              <div className="p-3 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-default)] flex items-center gap-2.5 text-[var(--text-secondary)]">
                <CheckCircle2 size={15} className="text-[var(--status-success)] flex-shrink-0" />
                <span>Personal scans and workspaces remain intact</span>
              </div>
            </div>
          </div>

          <div className="pt-3 flex justify-end border-t border-[var(--border-subtle)]">
            <button
              type="button"
              disabled={leaving}
              onClick={() => setConfirm(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-primary)] border border-[var(--border-default)] transition-all cursor-pointer shadow-xs"
            >
              {leaving ? (
                <>
                  <span className="w-3 h-3 rounded-full border-2 border-transparent border-t-white animate-spin" />
                  <span>Leaving...</span>
                </>
              ) : (
                <>
                  <LogOut size={14} />
                  <span>Leave Organization</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      <ActionConfirmModal
        open={confirm}
        intent="warning"
        animation="door"
        title={`Leave "${org.name}"?`}
        description="You will relinquish your member access to this workspace. You will need a new administrator invitation to rejoin, but your personal profile and other organization memberships remain intact."
        consequences={[
          { icon: 'lose' as const, text: 'You will lose access to all scans and reports in this workspace' },
          { icon: 'lose' as const, text: 'Workspace findings and data will no longer be accessible' },
          { icon: 'lose' as const, text: 'You will need a new invitation to rejoin' },
          { icon: 'neutral' as const, text: 'Personal profile and other organization memberships remain intact' },
        ]}
        confirmLabel="Confirm Leave"
        cancelLabel="Cancel"
        loading={leaving}
        onConfirm={doLeave}
        onAfterClose={onLeft}
        onCancel={() => setConfirm(false)}
        onOpenChange={(open) => !open && setConfirm(false)}
      />
    </>
  );
}

// ─── Main Danger Tab ──────────────────────────────────────────────────────────

export function OrgDangerTab({
  org,
  myRole,
  onOrgGone,
  onOrgUpdated,
}: {
  org: Org;
  myRole: string;
  onOrgGone: () => void;
  onOrgUpdated?: (updatedOrg: Org) => void;
}) {
  const { user } = useAuth();
  const normalizedRole = myRole.replace('role_', '').toLowerCase();
  const isOwner = normalizedRole === 'owner' || (Boolean(user?.id) && Boolean(org.owner_id) && user?.id === org.owner_id);
  const canManage = isOwner || normalizedRole === 'admin';

  const isDeleted = Boolean(org.deleted_at);
  const isArchived = Boolean(org.is_archived) && !isDeleted;
  const isSuspended = !org.is_active && !isArchived && !isDeleted;
  const isActive = org.is_active && !isArchived && !isDeleted;

  if (isDeleted) {
    return (
      <div className="space-y-6">
        <DangerHeader />
        <DeletedBanner org={org} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <DangerHeader />

      {/* State banner when archived or suspended */}
      {isArchived && (
        <div className="p-4 rounded-xl bg-[var(--bg-elevated)] border border-[var(--status-warning)] flex items-start gap-3 text-xs text-[var(--text-primary)]">
          <Archive size={16} className="text-[var(--status-warning)] flex-shrink-0 mt-0.5" />
          <div>
            <span className="font-bold block">Organization is Archived (Read-Only)</span>
            <p className="text-xs text-[var(--text-secondary)] mt-0.5 m-0">
              This workspace is currently archived. Monitored targets and findings are in read-only mode, and background scheduled scans are paused.
            </p>
          </div>
        </div>
      )}

      {isSuspended && (
        <div className="p-4 rounded-xl bg-[var(--bg-elevated)] border border-[var(--sev-high-border)] flex items-start gap-3 text-xs text-[var(--text-primary)]">
          <AlertTriangle size={16} className="text-[var(--sev-high-text)] flex-shrink-0 mt-0.5" />
          <div>
            <span className="font-bold block">Organization is Suspended</span>
            <p className="text-xs text-[var(--text-secondary)] mt-0.5 m-0">
              Workspace access and background scanning have been suspended. Reactivate the organization to restore operations.
            </p>
          </div>
        </div>
      )}

      {/* Lifecycle controls according to active state */}
      {isActive && (
        <>
          {isOwner && <TransferSection org={org} onUpdated={onOrgUpdated} />}
          {!isOwner && <LeaveSection org={org} onLeft={onOrgGone} />}
          {canManage && <ArchiveSection org={org} onUpdated={onOrgUpdated} />}
          {isOwner && <DeleteSection org={org} onDeleted={onOrgGone} />}
        </>
      )}

      {/* Lifecycle controls according to archived state */}
      {isArchived && (
        <>
          {canManage && <ReactivateSection org={org} mode="restore" onUpdated={onOrgUpdated} />}
          {isOwner && <DeleteSection org={org} onDeleted={onOrgGone} />}
        </>
      )}

      {/* Lifecycle controls according to suspended state */}
      {isSuspended && (
        <>
          {canManage && <ReactivateSection org={org} mode="reactivate" onUpdated={onOrgUpdated} />}
          {isOwner && <DeleteSection org={org} onDeleted={onOrgGone} />}
        </>
      )}
    </div>
  );
}

export default OrgDangerTab;
