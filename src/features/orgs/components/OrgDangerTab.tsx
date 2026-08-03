'use client';

import { useState, useEffect, useCallback } from 'react';
import { Crown, Trash2, LogOut, AlertTriangle, ChevronDown, CheckCircle2, XCircle } from 'lucide-react';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import { orgService, type Org, type OrgMember } from '../services/org.service';
import { orgStore } from '@/lib/store/orgStore';
import { useAuth } from '@/features/auth/hooks/use-auth';
import { useToast } from '@/contexts/toast-context';

// ─── Shared primitives ────────────────────────────────────────────────────────

function ActionCard({ children, variant = 'danger' }: { children: React.ReactNode; variant?: 'danger' | 'warning' | 'neutral' }) {
  const borderColor = variant === 'danger'
    ? 'var(--sev-high-border)'
    : variant === 'warning'
    ? 'var(--sev-medium-border)'
    : 'var(--border-default)';
  return (
    <div style={{
      background: 'var(--bg-card)', border: `1px solid ${borderColor}`,
      borderRadius: 'var(--radius-lg)', overflow: 'hidden', marginBottom: 20,
      boxShadow: 'var(--shadow-xs)',
    }}>
      {children}
    </div>
  );
}

function ActionCardHeader({
  icon, title, description, variant = 'danger',
}: { icon: React.ReactNode; title: string; description: string; variant?: 'danger' | 'warning' | 'neutral' }) {
  const color = variant === 'danger'
    ? 'var(--sev-high-text)'
    : variant === 'warning'
    ? 'var(--sev-medium-text)'
    : 'var(--text-primary)';
  const bg = variant === 'danger'
    ? 'rgba(234,88,12,0.05)'
    : variant === 'warning'
    ? 'rgba(217,119,6,0.05)'
    : 'var(--bg-elevated)';
  const border = variant === 'danger'
    ? 'var(--sev-high-border)'
    : variant === 'warning'
    ? 'var(--sev-medium-border)'
    : 'var(--border-default)';

  return (
    <div style={{
      padding: '16px 20px', display: 'flex', alignItems: 'flex-start', gap: 12,
      background: bg, borderBottom: `1px solid ${border}`,
    }}>
      <div style={{ marginTop: 1, color, flexShrink: 0 }}>{icon}</div>
      <div>
        <p style={{ margin: 0, fontSize: 13, fontWeight: 700, color, letterSpacing: '-0.01em' }}>{title}</p>
        <p style={{ margin: '4px 0 0', fontSize: 12, color: 'var(--text-muted)', lineHeight: 1.6 }}>{description}</p>
      </div>
    </div>
  );
}

function CardBody({ children }: { children: React.ReactNode }) {
  return <div style={{ padding: '18px 20px' }}>{children}</div>;
}

function FieldLabel({ children }: { children: React.ReactNode }) {
  return (
    <label style={{ display: 'block', fontSize: 11, fontWeight: 600, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 6 }}>
      {children}
    </label>
  );
}

function TextInput({ value, onChange, placeholder, disabled }: {
  value: string; onChange: (v: string) => void; placeholder?: string; disabled?: boolean;
}) {
  return (
    <input
      type="text" value={value} disabled={disabled}
      onChange={e => onChange(e.target.value)}
      placeholder={placeholder}
      style={{
        width: '100%', boxSizing: 'border-box', padding: '8px 11px',
        borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-default)',
        background: disabled ? 'var(--bg-elevated)' : 'var(--bg-card)',
        color: disabled ? 'var(--text-muted)' : 'var(--text-primary)',
        fontSize: 13, fontFamily: 'var(--font-sans)', outline: 'none',
        transition: 'border-color 0.12s',
      }}
      onFocus={e => { (e.target as HTMLInputElement).style.borderColor = 'var(--sev-high-border)'; }}
      onBlur={e  => { (e.target as HTMLInputElement).style.borderColor = 'var(--border-default)'; }}
    />
  );
}

function ActionButton({
  children, onClick, disabled, loading, icon, variant = 'danger',
}: {
  children: React.ReactNode; onClick: () => void;
  disabled?: boolean; loading?: boolean; icon?: React.ReactNode;
  variant?: 'danger' | 'warning';
}) {
  const borderColor = variant === 'danger' ? 'var(--sev-high-border)' : 'var(--sev-medium-border)';
  const textColor   = variant === 'danger' ? 'var(--sev-high-text)'   : 'var(--sev-medium-text)';
  const bgColor     = variant === 'danger' ? 'var(--sev-high-bg)'     : 'var(--sev-medium-bg)';
  const spinBorder  = variant === 'danger' ? 'rgba(234,88,12,0.3)'    : 'rgba(217,119,6,0.3)';

  return (
    <button
      onClick={onClick}
      disabled={disabled || loading}
      style={{
        display: 'flex', alignItems: 'center', gap: 7,
        padding: '9px 20px', borderRadius: 'var(--radius-sm)',
        border: `1px solid ${borderColor}`,
        background: disabled || loading ? 'var(--bg-elevated)' : bgColor,
        color: disabled || loading ? 'var(--text-muted)' : textColor,
        fontSize: 13, fontWeight: 600,
        cursor: disabled || loading ? 'not-allowed' : 'pointer',
        fontFamily: 'var(--font-sans)', transition: 'opacity 0.12s',
        opacity: disabled || loading ? 0.55 : 1,
      }}
      onMouseEnter={e => { if (!disabled && !loading) (e.currentTarget as HTMLElement).style.opacity = '0.75'; }}
      onMouseLeave={e => { if (!disabled && !loading) (e.currentTarget as HTMLElement).style.opacity = '1'; }}
    >
      {loading
        ? <span style={{ width: 11, height: 11, borderRadius: '50%', border: `2px solid ${spinBorder}`, borderTopColor: textColor, animation: 'ptk-spin 0.7s linear infinite', display: 'inline-block' }} />
        : icon
      }
      {children}
    </button>
  );
}

// ─── Transfer ownership ───────────────────────────────────────────────────────

function TransferSection({ org }: { org: Org }) {
  const { user } = useAuth();
  const toast    = useToast();

  const [members,      setMembers]      = useState<OrgMember[]>([]);
  const [loadingM,     setLoadingM]     = useState(true);
  const [newOwnerId,   setNewOwnerId]   = useState('');
  const [confirm,      setConfirm]      = useState(false);
  const [transferring, setTransferring] = useState(false);

  useEffect(() => {
    orgService.listMembers(org.id)
      .then(ms => setMembers(ms.filter(m => m.user_id !== user?.id && m.role !== 'owner')))
      .catch(() => setMembers([]))
      .finally(() => setLoadingM(false));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [org.id]);

  const selected = members.find(m => m.user_id === newOwnerId);

  const doTransfer = useCallback(async () => {
    setTransferring(true);
    try {
      await orgService.transferOwnership(org.id, newOwnerId.trim());
      toast.success('Ownership transferred. You are now an admin.');
      window.location.reload();
    } catch (e: unknown) {
      const ee = e as { error?: { detail?: string }; message?: string };
      toast.error(ee?.error?.detail ?? ee?.message ?? 'Transfer failed');
    } finally { setTransferring(false); setConfirm(false); }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [org.id, newOwnerId]);

  return (
    <>
      <ActionCard variant="warning">
        <ActionCardHeader
          icon={<Crown size={15} strokeWidth={1.5} />}
          title="Transfer ownership"
          description="The new owner receives full administrative control. You will be downgraded to admin and cannot undo this from the UI."
          variant="warning"
        />
        <CardBody>
          {loadingM ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'var(--text-muted)', fontSize: 12, marginBottom: 14 }}>
              <span style={{ width: 12, height: 12, borderRadius: '50%', border: '2px solid var(--border-default)', borderTopColor: 'var(--accent-primary)', animation: 'ptk-spin 0.7s linear infinite', display: 'inline-block' }} />
              Loading members…
            </div>
          ) : members.length === 0 ? (
            <div style={{ marginBottom: 14, padding: '10px 14px', borderRadius: 'var(--radius-sm)', background: 'var(--bg-elevated)', border: '1px solid var(--border-default)', fontSize: 12, color: 'var(--text-muted)' }}>
              No eligible members. Invite a member first before transferring ownership.
            </div>
          ) : (
            <div style={{ marginBottom: 14 }}>
              <FieldLabel>Transfer to</FieldLabel>
              <div style={{ position: 'relative' }}>
                <select
                  value={newOwnerId} disabled={transferring}
                  onChange={e => setNewOwnerId(e.target.value)}
                  style={{
                    width: '100%', padding: '8px 36px 8px 11px',
                    borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-default)',
                    background: 'var(--bg-card)', color: newOwnerId ? 'var(--text-primary)' : 'var(--text-muted)',
                    fontSize: 13, fontFamily: 'var(--font-sans)', outline: 'none',
                    cursor: transferring ? 'not-allowed' : 'pointer',
                    appearance: 'none', WebkitAppearance: 'none',
                  }}
                >
                  <option value="">Select a member…</option>
                  {members.map(m => (
                    <option key={m.user_id} value={m.user_id}>
                      {m.user_name ? `${m.user_name} (${m.user_email})` : m.user_email} · {m.role}
                    </option>
                  ))}
                </select>
                <ChevronDown size={13} strokeWidth={1.5} style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none', color: 'var(--text-muted)' }} />
              </div>
            </div>
          )}
          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <ActionButton
              variant="warning"
              icon={<Crown size={13} strokeWidth={1.5} />}
              disabled={!newOwnerId.trim() || loadingM}
              loading={transferring}
              onClick={() => setConfirm(true)}
            >
              Transfer ownership
            </ActionButton>
          </div>
        </CardBody>
      </ActionCard>

      <ConfirmDialog
        open={confirm}
        title="Transfer organization ownership"
        message={`Transfer ownership of "${org.name}" to ${selected?.user_name || selected?.user_email || newOwnerId}?`}
        detail="You will become an admin. The new owner will have full control. This cannot be undone from the UI."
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
      const ee = e as { error?: { detail?: string }; message?: string };
      toast.error(ee?.error?.detail ?? ee?.message ?? 'Delete failed');
    } finally { setDeleting(false); setConfirm(false); }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [org.id, org.name, onDeleted]);

  return (
    <>
      <ActionCard variant="danger">
        <ActionCardHeader
          icon={<Trash2 size={15} strokeWidth={1.5} />}
          title="Delete organization"
          description="Permanently removes all members, scans, findings, targets, and reports. This action cannot be undone."
          variant="danger"
        />
        <CardBody>
          <div style={{ marginBottom: 16 }}>
            <FieldLabel>
              Type{' '}
              <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 700, color: 'var(--text-primary)', fontSize: 11, letterSpacing: 0 }}>
                {org.name}
              </span>
              {' '}to confirm
            </FieldLabel>
            <TextInput value={confirmInput} onChange={setConfirmInput} placeholder={org.name} disabled={deleting} />
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <ActionButton
              icon={<Trash2 size={13} strokeWidth={1.5} />}
              disabled={confirmInput !== org.name}
              loading={deleting}
              onClick={() => setConfirm(true)}
            >
              Delete organization
            </ActionButton>
          </div>
        </CardBody>
      </ActionCard>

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
      toast.error(ee?.error?.detail ?? ee?.message ?? 'Failed to leave');
    } finally { setLeaving(false); setConfirm(false); }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [org.id, onLeft]);

  return (
    <>
      <ActionCard variant="neutral">
        <ActionCardHeader
          icon={<LogOut size={15} strokeWidth={1.5} />}
          title={`Leave ${org.name}`}
          description="You can leave this organization at any time. Your personal account is not affected."
          variant="neutral"
        />
        <CardBody>
          {/* What happens list */}
          <div style={{ marginBottom: 18 }}>
            <p style={{ margin: '0 0 10px', fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--text-secondary)' }}>
              What happens when you leave
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
              {[
                { ok: false, text: 'Lose access to all scans, findings, targets, and reports in this organization' },
                { ok: false, text: 'Lose access immediately — no grace period' },
                { ok: true,  text: 'Your personal workspace and data remain untouched' },
                { ok: true,  text: 'You can request a new invitation to rejoin later' },
              ].map((item, i) => (
                <div key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: 8 }}>
                  {item.ok
                    ? <CheckCircle2 size={14} strokeWidth={2} style={{ color: 'var(--status-success)', flexShrink: 0, marginTop: 1 }} />
                    : <XCircle      size={14} strokeWidth={2} style={{ color: 'var(--text-muted)',     flexShrink: 0, marginTop: 1 }} />
                  }
                  <span style={{ fontSize: 12, color: item.ok ? 'var(--text-secondary)' : 'var(--text-muted)', lineHeight: 1.55 }}>
                    {item.text}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <ActionButton
              variant="danger"
              icon={<LogOut size={13} strokeWidth={1.5} />}
              onClick={() => setConfirm(true)}
            >
              Leave organization
            </ActionButton>
          </div>
        </CardBody>
      </ActionCard>

      <ConfirmDialog
        open={confirm}
        title={`Leave "${org.name}"?`}
        message="You will immediately lose access to all organization resources. You can rejoin only if an admin invites you again."
        confirmLabel="Leave organization"
        variant="warning"
        loading={leaving}
        onConfirm={doLeave}
        onCancel={() => setConfirm(false)}
      />
    </>
  );
}

// ─── Export ───────────────────────────────────────────────────────────────────

export function OrgDangerTab({ org, myRole, onOrgGone }: {
  org: Org; myRole: string; onOrgGone: () => void;
}) {
  if (myRole === 'owner') {
    return (
      <>
        <TransferSection org={org} />
        <DeleteSection   org={org} onDeleted={onOrgGone} />
      </>
    );
  }

  // admin: can leave (admins don't own, they can exit)
  // analyst / viewer: can leave
  return <LeaveSection org={org} onLeft={onOrgGone} />;
}
