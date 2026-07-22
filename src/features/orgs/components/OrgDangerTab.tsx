'use client';
// src/features/orgs/components/OrgDangerTab.tsx

import { useState, useCallback } from 'react';
import { Crown, Trash2, LogOut, AlertTriangle } from 'lucide-react';
import {
  Button, Input, Alert, FormSection, MonoBadge,
} from '@/components/ui/design-system';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import { orgService, type Org } from '../services/org.service';
import { orgStore } from '@/lib/store/orgStore';
import { useAuth } from '@/features/auth/hooks/use-auth';
import { useToast } from '@/contexts/toast-context';

// ─── Transfer ownership ───────────────────────────────────────────────────────

function TransferSection({ org }: { org: Org }) {
  const { user } = useAuth();
  const toast    = useToast();

  const [newOwnerId,   setNewOwnerId]   = useState('');
  const [confirm,      setConfirm]      = useState(false);
  const [transferring, setTransferring] = useState(false);

  const doTransfer = useCallback(async () => {
    setTransferring(true);
    try {
      await orgService.transferOwnership(org.id, newOwnerId.trim());
      toast.success('Ownership transferred. You are now an admin.');
      window.location.reload();
    } catch (e: unknown) {
      toast.error((e as { detail?: string })?.detail ?? 'Transfer failed');
    } finally {
      setTransferring(false);
      setConfirm(false);
    }
  }, [org.id, newOwnerId, toast]);

  return (
    <>
      <FormSection title="Transfer ownership">
        <div style={{ marginBottom: 16 }}><Alert variant="warning">
          The new owner gains full administrative control. You will be downgraded to admin.
        </Alert></div>

        <Input
          label="New owner's user ID"
          value={newOwnerId}
          onChange={e => setNewOwnerId(e.target.value)}
          placeholder="Enter user ID…"
          mono
          disabled={transferring}
          note={`Your user ID: ${user?.id}`}
        />

        <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 14 }}>
          <Button
            variant="danger"
            icon={<Crown size={13} strokeWidth={1.5} />}
            disabled={!newOwnerId.trim() || newOwnerId.trim() === user?.id}
            onClick={() => setConfirm(true)}
          >
            Transfer ownership
          </Button>
        </div>
      </FormSection>

      <ConfirmDialog
        open={confirm}
        title="Transfer organization ownership"
        message={`Transfer ownership of "${org.name}" to user ${newOwnerId}? This cannot be undone from the UI.`}
        detail="You will become an admin. The new owner will have full control."
        confirmLabel="Transfer"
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
  const [confirm,      setConfirm]      = useState(false);
  const [deleting,     setDeleting]     = useState(false);

  const doDelete = useCallback(async () => {
    setDeleting(true);
    try {
      await orgService.deleteOrg(org.id);
      if (orgStore.getOrgId() === org.id) orgStore.clear();
      toast.success(`"${org.name}" has been deleted`);
      onDeleted();
    } catch (e: unknown) {
      toast.error((e as { detail?: string })?.detail ?? 'Delete failed');
    } finally {
      setDeleting(false);
      setConfirm(false);
    }
  }, [org.id, org.name, onDeleted, toast]);

  const nameMatch = confirmInput === org.name;

  return (
    <>
      <FormSection title="Delete organization">
        <div style={{ marginBottom: 16 }}><Alert variant="error">
          This is irreversible. All scans, findings, targets, reports, and members associated with this organization will be permanently removed.
        </Alert></div>

        <Input
          label={`Type "${org.name}" to enable the delete button`}
          value={confirmInput}
          onChange={e => setConfirmInput(e.target.value)}
          placeholder={org.name}
          disabled={deleting}
        />

        <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 14 }}>
          <Button
            variant="danger"
            icon={<Trash2 size={13} strokeWidth={1.5} />}
            disabled={!nameMatch || deleting}
            loading={deleting}
            onClick={() => setConfirm(true)}
          >
            Delete organization
          </Button>
        </div>
      </FormSection>

      <ConfirmDialog
        open={confirm}
        title={`Delete "${org.name}"`}
        message="All organization data will be permanently deleted. This action cannot be undone."
        confirmLabel="Delete permanently"
        variant="danger"
        loading={deleting}
        onConfirm={doDelete}
        onCancel={() => setConfirm(false)}
      />
    </>
  );
}

// ─── Leave organization (non-owner) ──────────────────────────────────────────

function LeaveSection({ org, onLeft }: { org: Org; onLeft: () => void }) {
  const toast = useToast();
  const [confirm,  setConfirm]  = useState(false);
  const [leaving,  setLeaving]  = useState(false);

  const doLeave = useCallback(async () => {
    setLeaving(true);
    try {
      await orgService.leaveOrg(org.id);
      if (orgStore.getOrgId() === org.id) orgStore.clear();
      toast.success('You have left the organization');
      onLeft();
    } catch (e: unknown) {
      toast.error((e as { detail?: string })?.detail ?? 'Failed to leave');
    } finally {
      setLeaving(false);
      setConfirm(false);
    }
  }, [org.id, org.name, onLeft, toast]);

  return (
    <>
      <FormSection title="Leave organization">
        <div style={{ marginBottom: 16 }}><Alert variant="warning">
          You will immediately lose access to all resources in <strong>{org.name}</strong>. To rejoin you will need a new invitation.
        </Alert></div>
        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <Button
            variant="danger"
            icon={<LogOut size={13} strokeWidth={1.5} />}
            onClick={() => setConfirm(true)}
          >
            Leave organization
          </Button>
        </div>
      </FormSection>

      <ConfirmDialog
        open={confirm}
        title="Leave organization"
        message={`Leave "${org.name}"? You will lose access immediately and need a new invitation to rejoin.`}
        confirmLabel="Leave"
        variant="warning"
        loading={leaving}
        onConfirm={doLeave}
        onCancel={() => setConfirm(false)}
      />
    </>
  );
}

// ─── Export ───────────────────────────────────────────────────────────────────

export function OrgDangerTab({
  org, myRole, onOrgGone,
}: { org: Org; myRole: string; onOrgGone: () => void }) {
  const isOwner = myRole === 'owner';

  if (isOwner) {
    return (
      <>
        <TransferSection org={org} />
        <DeleteSection   org={org} onDeleted={onOrgGone} />
      </>
    );
  }

  return <LeaveSection org={org} onLeft={onOrgGone} />;
}
