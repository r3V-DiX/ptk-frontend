'use client';

import { useState, useEffect, useCallback } from 'react';
import { Crown, Trash2, LogOut, ChevronDown, CheckCircle2, XCircle, AlertOctagon, ShieldAlert, Info } from 'lucide-react';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import { orgService, type Org, type OrgMember } from '../services/org.service';
import { orgStore } from '@/lib/store/orgStore';
import { useAuth } from '@/features/auth/hooks/use-auth';
import { useToast } from '@/contexts/toast-context';

// ─── Transfer ownership ───────────────────────────────────────────────────────

function TransferSection({ org }: { org: Org }) {
  const { user } = useAuth();
  const toast = useToast();

  const [members, setMembers] = useState<OrgMember[]>([]);
  const [loadingM, setLoadingM] = useState(true);
  const [newOwnerId, setNewOwnerId] = useState('');
  const [confirm, setConfirm] = useState(false);
  const [transferring, setTransferring] = useState(false);

  useEffect(() => {
    orgService
      .listMembers(org.id)
      .then((ms) => setMembers(ms.filter((m) => m.user_id !== user?.id && m.role !== 'owner')))
      .catch(() => setMembers([]))
      .finally(() => setLoadingM(false));
  }, [org.id, user?.id]);

  const selected = members.find((m) => m.user_id === newOwnerId);

  const doTransfer = useCallback(async () => {
    setTransferring(true);
    try {
      await orgService.transferOwnership(org.id, newOwnerId.trim());
      toast.success('Ownership transferred. You are now an admin.');
      window.location.reload();
    } catch (e: unknown) {
      const ee = e as { error?: { detail?: string }; message?: string };
      toast.error(ee?.error?.detail ?? ee?.message ?? 'Transfer failed');
    } finally {
      setTransferring(false);
      setConfirm(false);
    }
  }, [org.id, newOwnerId, toast]);

  return (
    <>
      <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs overflow-hidden">
        <div className="p-5 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)] flex items-start gap-3.5">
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
                  You are currently the sole team member in this organization. To transfer ownership, first add a colleague in the <span className="font-semibold text-[var(--text-primary)]">Members</span> tab.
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
                  className="absolute right-3 top-3.5 text-[var(--text-muted)] pointer-events-none"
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

      <ConfirmDialog
        open={confirm}
        title="Transfer Organization Ownership"
        message={`Transfer primary ownership of "${org.name}" to ${selected?.user_name || selected?.user_email || newOwnerId}?`}
        detail="Your role will be converted to Administrator. The new owner will have full authority over billing, quotas, and workspace deletion."
        confirmLabel="Transfer Ownership"
        variant="warning"
        loading={transferring}
        onConfirm={doTransfer}
        onCancel={() => setConfirm(false)}
      />
    </>
  );
}

// ─── Delete organization ──────────────────────────────────────────────────────

function DeleteSection({ org, onDeleted }: { org: Org; onDeleted: () => void }) {
  const toast = useToast();
  const [confirmInput, setConfirmInput] = useState('');
  const [confirm, setConfirm] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const isMatched = confirmInput.trim().toLowerCase() === org.name.trim().toLowerCase();

  const doDelete = useCallback(async () => {
    setDeleting(true);
    try {
      await orgService.deleteOrg(org.id);
      if (orgStore.getOrgId() === org.id) orgStore.clear();
      toast.success(`"${org.name}" has been permanently deleted`);
      onDeleted();
    } catch (e: unknown) {
      const ee = e as { error?: { detail?: string }; message?: string };
      toast.error(ee?.error?.detail ?? ee?.message ?? 'Delete operation failed');
    } finally {
      setDeleting(false);
      setConfirm(false);
    }
  }, [org.id, org.name, onDeleted, toast]);

  return (
    <>
      <div className="rounded-xl border border-[var(--sev-critical-border)] bg-[var(--bg-card)] shadow-xs overflow-hidden">
        <div className="p-5 border-b border-[var(--border-subtle)] bg-[var(--sev-critical-bg)] flex items-start gap-3.5">
          <div className="p-2.5 rounded-lg bg-[var(--bg-card)] border border-[var(--sev-critical-border)] text-[var(--sev-critical-text)] flex-shrink-0 mt-0.5 shadow-2xs">
            <AlertOctagon size={18} />
          </div>
          <div>
            <h4 className="text-sm font-bold text-[var(--text-primary)] m-0">
              Delete Organization Workspace
            </h4>
            <p className="text-xs text-[var(--text-secondary)] mt-1 leading-relaxed">
              Permanently purge this organization along with all monitored targets, vulnerability scans, findings repositories, team memberships, and generated reports. This action is irreversible.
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
              className="w-full px-3.5 py-2.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-default)] focus:border-[var(--sev-critical-border)] text-xs text-[var(--text-primary)] font-mono outline-none transition-colors"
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
                  <span>Purging...</span>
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

      <ConfirmDialog
        open={confirm}
        title={`Permanently delete "${org.name}"?`}
        message="All targets, scans, reports, and findings associated with this tenant will be permanently wiped. This operation cannot be reversed."
        confirmLabel="Permanently Delete"
        variant="danger"
        loading={deleting}
        onConfirm={doDelete}
        onCancel={() => setConfirm(false)}
      />
    </>
  );
}

// ─── Leave organization ───────────────────────────────────────────────────────

function LeaveSection({ org, onLeft }: { org: Org; onLeft: () => void }) {
  const toast = useToast();
  const [confirm, setConfirm] = useState(false);
  const [leaving, setLeaving] = useState(false);

  const doLeave = useCallback(async () => {
    setLeaving(true);
    try {
      await orgService.leaveOrg(org.id);
      if (orgStore.getOrgId() === org.id) orgStore.clear();
      toast.success('You have left the organization');
      onLeft();
    } catch (e: unknown) {
      const ee = e as { error?: { detail?: string }; message?: string };
      toast.error(ee?.error?.detail ?? ee?.message ?? 'Failed to leave organization');
    } finally {
      setLeaving(false);
      setConfirm(false);
    }
  }, [org.id, onLeft, toast]);

  return (
    <>
      <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs overflow-hidden">
        <div className="p-5 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)] flex items-start gap-3.5">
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
              <LogOut size={14} />
              <span>Leave Organization</span>
            </button>
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={confirm}
        title={`Leave "${org.name}"?`}
        message="You will lose access to all scans and reports within this tenant. You will need a new administrator invitation to rejoin."
        confirmLabel="Confirm Leave"
        variant="warning"
        loading={leaving}
        onConfirm={doLeave}
        onCancel={() => setConfirm(false)}
      />
    </>
  );
}

// ─── Main Danger Tab ──────────────────────────────────────────────────────────

export function OrgDangerTab({
  org,
  myRole,
  onOrgGone,
}: {
  org: Org;
  myRole: string;
  onOrgGone: () => void;
}) {
  return (
    <div className="space-y-6">
      <div className="pb-1">
        <h3 className="text-sm font-bold text-[var(--sev-critical-text)] m-0 flex items-center gap-2">
          <ShieldAlert size={16} /> Danger Zone &amp; Destructive Operations
        </h3>
        <p className="text-xs text-[var(--text-muted)] mt-1">
          Root administrative actions and irreversible tenant lifecycle procedures.
        </p>
      </div>

      {myRole === 'owner' ? (
        <div className="space-y-6">
          <TransferSection org={org} />
          <DeleteSection org={org} onDeleted={onOrgGone} />
        </div>
      ) : (
        <LeaveSection org={org} onLeft={onOrgGone} />
      )}
    </div>
  );
}

export default OrgDangerTab;
