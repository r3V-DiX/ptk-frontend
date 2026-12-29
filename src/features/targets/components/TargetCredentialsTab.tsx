'use client';
// src/features/targets/components/TargetCredentialsTab.tsx

import React, { useState, useEffect, useCallback } from 'react';
import {
    Key,
    Shield,
    Plus,
    Trash2,
    Play,
    Loader2,
    RefreshCw,
    Copy,
    Check,
    Layers,
    User,
    Lock,
    Pencil,
} from 'lucide-react';
import './credentials-vault.css';
import { ptkClient } from '@/lib/api/client';
import { extractApiError } from '@/lib/utils/api-error';
import ActionConfirmModal from '@/components/ui/ActionConfirmModal';
import { ErrorRetryBanner } from '@/components/ui/ErrorRetryBanner';
import { useToast } from '@/contexts/toast-context';
import { AddCredentialModal, type AddCredentialPayload } from './AddCredentialModal';
import { privilegeBadgeText, isPrivilegeLevel, PRIVILEGE_LEVEL_OPTIONS, type PrivilegeLevel, type PrivilegeSource } from '../lib/role-privilege';
import { EditCredentialModal } from './EditCredentialModal';

const card = (extra?: React.CSSProperties): React.CSSProperties => ({
    backgroundColor: 'var(--bg-card)',
    border: '1px solid var(--border-default)',
    borderRadius: 'var(--radius-md)',
    ...extra,
});

export interface TargetCredential {
    id: string;
    target_id: string;
    org_id: string;
    role_name: string;
    auth_type: string;
    is_baseline_role: boolean;
    is_active: boolean;
    /** Expected access level. Absent on responses from older backends. */
    privilege_level?: PrivilegeLevel;
    privilege_source?: PrivilegeSource;
    /** True when a static OTP is stored. The value is never returned. */
    has_otp?: boolean;
    last_validated_at: string | null;
    validation_status: 'valid' | 'expired' | 'failed' | 'untested' | 'inconclusive' | 'unreachable';
    validation_error: string | null;
    created_at: string | null;
    credentials: Record<string, unknown>;
}

/** Elevated by trusted level; legacy credentials keep the previous name-based styling. */
function isElevatedCredential(c: Pick<TargetCredential, 'role_name' | 'privilege_level' | 'privilege_source'>): boolean {
    if (c.privilege_source && c.privilege_source !== 'legacy' && isPrivilegeLevel(c.privilege_level)) {
        return c.privilege_level === 'elevated';
    }
    return c.role_name === 'admin';
}

type Tone = 'ok' | 'warn' | 'bad' | 'idle';
function statusMeta(status: TargetCredential['validation_status']): { label: string; tone: Tone; hint?: string } {
    switch (status) {
        case 'valid': return { label: 'Confirmed Valid', tone: 'ok' };
        case 'inconclusive': return { label: 'Inconclusive', tone: 'warn', hint: 'Endpoint is public; does not enforce authentication' };
        case 'expired': return { label: 'Expired Token', tone: 'bad', hint: 'Token expired' };
        case 'unreachable': return { label: 'Unreachable', tone: 'bad', hint: 'Host unreachable' };
        case 'failed': return { label: 'Rejected / Failed', tone: 'bad' };
        default: return { label: 'Untested', tone: 'idle' };
    }
}

function formatWhen(iso: string | null): string | null {
    if (!iso) return null;
    const d = new Date(iso);
    return Number.isNaN(d.getTime())
        ? null
        : d.toLocaleString(undefined, { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

/** Level pill: tone + tooltip. Text must stay equal to privilegeBadgeText(). */
function levelMeta(c: Pick<TargetCredential, 'privilege_level' | 'privilege_source'>): { tone: 'elevated' | 'low' | 'read_only' | 'unset'; hint: string } {
    if (c.privilege_source === 'legacy' || !isPrivilegeLevel(c.privilege_level)) {
        return { tone: 'unset', hint: 'Level not set. Scans still infer privilege from the role name until you set one.' };
    }
    const desc = PRIVILEGE_LEVEL_OPTIONS.find(o => o.id === c.privilege_level)?.description ?? '';
    const origin = c.privilege_source === 'builtin' ? 'Built-in role' : 'Declared by you';
    return { tone: c.privilege_level === 'elevated' ? 'elevated' : c.privilege_level === 'read_only' ? 'read_only' : 'low', hint: `${desc} (${origin})` };
}

/** probe_path is endpoint config, not a secret; show it in its own column. */
function splitCredentialEntries(creds: Record<string, unknown> | null | undefined): { secrets: [string, unknown][]; probePath: string | null } {
    const all = Object.entries(creds ?? {});
    const probe = all.find(([k]) => k === 'probe_path');
    return {
        secrets: all.filter(([k]) => k !== 'probe_path'),
        probePath: probe && typeof probe[1] === 'string' && probe[1] ? probe[1] : null,
    };
}

const COLUMNS = ['Role', 'Access level', 'Auth type', 'Credentials (masked)', 'Probe path', 'Health status', 'Last checked', 'Actions'] as const;

export interface TargetCredentialsTabProps {
    targetId: string;
    targetHost: string;
    onCountChange?: (count: number) => void;
}

export function TargetCredentialsTab({ targetId, targetHost, onCountChange }: TargetCredentialsTabProps) {
    const { error: showError, success: showSuccess } = useToast();
    const [credentials, setCredentials] = useState<TargetCredential[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    // Modal state
    const [isAddModalOpen, setIsAddModalOpen] = useState(false);

    // Testing state per credential
    const [testingId, setTestingId] = useState<string | null>(null);
    const [testResults, setTestResults] = useState<Record<string, {
        success: boolean;
        status_code?: number | null;
        message: string;
        latency_ms?: number | null;
        validation_state?: string;
        probe_path?: string;
        is_protected_route?: boolean;
    }>>({});
    const [copiedId, setCopiedId] = useState<string | null>(null);

    // Delete modal state
    const [deleteOpen, setDeleteOpen] = useState(false);
    const [deleting, setDeleting] = useState(false);
    const [credentialToDelete, setCredentialToDelete] = useState<{ id: string; roleName: string } | null>(null);

    // Edit modal state
    const [editingCredential, setEditingCredential] = useState<TargetCredential | null>(null);

    const fetchCredentials = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            const res = await ptkClient.get(`/api/v2/targets/${targetId}/credentials`);
            const items = res.data?.items ?? [];
            setCredentials(items);
            onCountChange?.(items.length);
        } catch (err) {
            setError(extractApiError(err, 'Failed to load target credentials.'));
        } finally {
            setLoading(false);
        }
    }, [targetId, onCountChange]);

    useEffect(() => {
        fetchCredentials();
    }, [fetchCredentials]);

    const handleCreate = async (data: AddCredentialPayload) => {
        await ptkClient.post(`/api/v2/targets/${targetId}/credentials`, {
            role_name:        data.role_name,
            auth_type:        data.auth_type,
            payload:          data.payload,
            probe_path:       data.probe_path,
            is_baseline_role: data.is_baseline_role,
            ...(data.privilege_level ? { privilege_level: data.privilege_level } : {}),
        });
        setIsAddModalOpen(false);
        await fetchCredentials();
    };

    const handleDeleteClick = (id: string, roleName: string) => {
        setCredentialToDelete({ id, roleName });
        setDeleteOpen(true);
    };

    const handleDelete = async () => {
        if (!credentialToDelete) return;
        setDeleting(true);
        try {
            await ptkClient.delete(`/api/v2/targets/${targetId}/credentials/${credentialToDelete.id}`);
            setDeleteOpen(false);
            setCredentialToDelete(null);
            showSuccess('Credential removed');
            await fetchCredentials();
        } catch (err) {
            const errorMsg = extractApiError(err, 'Failed to delete credential.');
            showError(errorMsg);
        } finally {
            setDeleting(false);
        }
    };

    const handleTest = async (id: string) => {
        setTestingId(id);
        try {
            const res = await ptkClient.post(`/api/v2/targets/${targetId}/credentials/${id}/test`);
            setTestResults(prev => ({
                ...prev,
                [id]: res.data,
            }));
            await fetchCredentials();
        } catch (err) {
            setTestResults(prev => ({
                ...prev,
                [id]: {
                    success: false,
                    message: extractApiError(err, 'Probe failed'),
                },
            }));
        } finally {
            setTestingId(null);
        }
    };

    const handleCopy = (id: string, text: string) => {
        navigator.clipboard.writeText(text);
        setCopiedId(id);
        setTimeout(() => setCopiedId(null), 2000);
    };

    const attention = credentials.filter(c => ['failed', 'expired', 'unreachable', 'inconclusive'].includes(c.validation_status)).length;

    return (
        <div className="cv-root" style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            {/* Header / Actions Bar */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
                <div>
                    <h3 style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-primary)', margin: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
                        <Shield style={{ width: 16, height: 16, color: 'var(--accent-primary)' }} />
                        Target Authentication & Role Vault
                    </h3>
                    <p style={{ fontSize: 12, color: 'var(--text-muted)', margin: '4px 0 0 0' }}>
                        Configure user and administrative roles to enable autonomous authenticated scans and BOLA / IDOR detection.
                    </p>
                </div>

                <div style={{ display: 'flex', gap: 10 }}>
                    <button
                        onClick={fetchCredentials}
                        title="Refresh credentials"
                        style={{
                            background: 'var(--bg-elevated)',
                            border: '1px solid var(--border-default)',
                            borderRadius: 'var(--radius-sm)',
                            color: 'var(--text-secondary)',
                            padding: '7px 12px',
                            fontSize: 12,
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            gap: 6,
                        }}
                    >
                        <RefreshCw style={{ width: 13, height: 13 }} />
                        Refresh
                    </button>
                    <button
                        onClick={() => setIsAddModalOpen(true)}
                        style={{
                            backgroundColor: 'var(--accent-primary)',
                            color: '#fff',
                            border: 'none',
                            borderRadius: 'var(--radius-sm)',
                            padding: '7px 14px',
                            fontSize: 12,
                            fontWeight: 600,
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            gap: 6,
                        }}
                    >
                        <Plus style={{ width: 14, height: 14 }} />
                        Add Role Credential
                    </button>
                </div>
            </div>

            {/* Error banner */}
            {error && <ErrorRetryBanner error={error} compact showRequestId={false} onRetry={fetchCredentials} />}

            {/* Loading state */}
            {loading && credentials.length === 0 ? (
                <div style={card({ padding: 48, textAlign: 'center' })}>
                    <Loader2 style={{ width: 24, height: 24, color: 'var(--accent-primary)', animation: 'spin 1s linear infinite', margin: '0 auto 12px' }} />
                    <p style={{ fontSize: 12, color: 'var(--text-muted)', margin: 0 }}>Loading target authentication roles…</p>
                </div>
            ) : credentials.length === 0 ? (
                /* Zero State */
                <div style={card({ padding: 40, textAlign: 'center' })}>
                    <Key style={{ width: 36, height: 36, color: 'var(--text-faint)', margin: '0 auto 12px', opacity: 0.6 }} />
                    <h4 style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)', margin: '0 0 6px 0' }}>
                        No Credentials Configured
                    </h4>
                    <p style={{ fontSize: 12, color: 'var(--text-muted)', maxWidth: 440, margin: '0 auto 16px', lineHeight: 1.5 }}>
                        This target operates in perimeter-only (unauthenticated) mode. Add a standard <code>user</code> or <code>admin</code> session to unlock deep API exploration and authorization vulnerability testing.
                    </p>
                    <button
                        onClick={() => setIsAddModalOpen(true)}
                        style={{
                            backgroundColor: 'var(--bg-elevated)',
                            color: 'var(--text-primary)',
                            border: '1px solid var(--border-default)',
                            borderRadius: 'var(--radius-sm)',
                            padding: '8px 16px',
                            fontSize: 12,
                            fontWeight: 500,
                            cursor: 'pointer',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 6,
                        }}
                    >
                        <Plus style={{ width: 14, height: 14 }} />
                        Configure First Role
                    </button>
                </div>
            ) : (
                /* Credentials list */
                <>
                    <div className="cv-summary" aria-label="Vault summary">
                        <span className="cv-pill"><i />{credentials.length} {credentials.length === 1 ? 'role' : 'roles'}</span>
                        <span className="cv-pill" style={{ ['--cv-tone' as string]: 'var(--status-success, #22c55e)' }}><i />{credentials.filter(c => c.validation_status === 'valid').length} verified</span>
                        {attention > 0 && (
                            <span className="cv-pill" style={{ ['--cv-tone' as string]: 'var(--status-warning, #f59e0b)' }}><i />{attention} need attention</span>
                        )}
                    </div>

                    <div className="cv-list" role="table" aria-label="Target role credentials">
                        <div className="cv-head" role="row">
                            {COLUMNS.map(name => (
                                <div key={name} role="columnheader" className={name === 'Actions' ? 'cv-h-actions' : undefined}>{name}</div>
                            ))}
                        </div>
                        <div role="rowgroup" className="cv-body">
                        {credentials.map((c, i) => {
                            const isTesting = testingId === c.id;
                            const result = testResults[c.id];
                            const elevated = isElevatedCredential(c);
                            const st = statusMeta(c.validation_status);
                            const { secrets, probePath } = splitCredentialEntries(c.credentials);
                            const json = JSON.stringify(c.credentials);
                            const when = formatWhen(c.last_validated_at);
                            const level = levelMeta(c);
                            const detail = c.validation_status === 'valid' ? null : (c.validation_error || st.hint || null);

                            return (
                                <div
                                    key={c.id}
                                    role="row"
                                    className="cv-row"
                                    data-tone={st.tone}
                                    style={{ ['--i' as string]: i, ['--cv-av' as string]: elevated ? 'var(--status-error, #ef4444)' : 'var(--accent-primary)' }}
                                >
                                    {/* Role */}
                                    <div role="cell" className="cv-c-role">
                                        <div className="cv-avatar">
                                            {elevated ? <Lock style={{ width: 17, height: 17 }} /> : <User style={{ width: 17, height: 17 }} />}
                                        </div>
                                        <div style={{ minWidth: 0 }}>
                                            <div className="cv-name" title={c.role_name}>{c.role_name}</div>
                                            {(c.has_otp || c.is_baseline_role) && (
                                                <div className="cv-tags">
                                                    {c.has_otp && <span data-testid="credential-otp-badge" className="cv-tag" title="A static one-time password is stored for this role">OTP</span>}
                                                    {c.is_baseline_role && <span className="cv-tag cv-tag-accent" title="Baseline role other roles are compared against for access-control checks">Reference Role</span>}
                                                </div>
                                            )}
                                        </div>
                                    </div>

                                    {/* Access level */}
                                    <div role="cell" className="cv-c-level" data-label="Access level">
                                        <span data-testid="credential-privilege" className="cv-level" data-level={level.tone} title={level.hint}>
                                            {privilegeBadgeText(c.privilege_level, c.privilege_source)}
                                        </span>
                                    </div>

                                    {/* Auth type */}
                                    <div role="cell" className="cv-c-auth" data-label="Auth type">
                                        <span className="cv-auth">
                                            <Layers style={{ width: 12, height: 12 }} />
                                            {c.auth_type}
                                        </span>
                                    </div>

                                    {/* Masked secrets */}
                                    <div role="cell" className="cv-c-secret" data-label="Credentials (masked)">
                                        <div className="cv-secret">
                                            <Key style={{ width: 13, height: 13, color: 'var(--text-faint)', flexShrink: 0 }} />
                                            <div className="cv-secret-chips">
                                                {secrets.length === 0 ? (
                                                    <span className="cv-kv cv-kv-empty"><span>No stored values</span></span>
                                                ) : secrets.map(([k, v]) => {
                                                    const val = typeof v === 'string' ? v : JSON.stringify(v);
                                                    return (
                                                        <span key={k} className="cv-kv" title={`${k}: ${val}`}>
                                                            <b>{k}</b>
                                                            <span>{val}</span>
                                                        </span>
                                                    );
                                                })}
                                            </div>
                                            <button
                                                type="button"
                                                className="cv-btn cv-icon cv-copy"
                                                onClick={() => handleCopy(c.id, json)}
                                                title="Copy masked representation"
                                                aria-label="Copy masked representation"
                                            >
                                                {copiedId === c.id ? <Check style={{ width: 13, height: 13, color: 'var(--status-success, #22c55e)' }} /> : <Copy style={{ width: 13, height: 13 }} />}
                                            </button>
                                        </div>
                                    </div>

                                    {/* Probe path */}
                                    <div role="cell" className="cv-c-probe" data-label="Probe path">
                                        {probePath
                                            ? <code className="cv-path" title={`${targetHost}${probePath}`}>{probePath}</code>
                                            : <span className="cv-none" title="No probe path stored">—</span>}
                                    </div>

                                    {/* Health status */}
                                    <div role="cell" className="cv-c-status" data-label="Health status">
                                        <span className="cv-status">
                                            <span className="cv-dot" />
                                            {st.label}
                                        </span>
                                        {detail && <div className="cv-hint">{detail}</div>}
                                        {result && (
                                            <div
                                                className="cv-status-note"
                                                style={{ ['--cv-note' as string]: result.success ? 'var(--status-success, #22c55e)' : (result.validation_state === 'INCONCLUSIVE_PUBLIC' ? 'var(--status-warning, #f59e0b)' : 'var(--status-error, #ef4444)') }}
                                            >
                                                {result.validation_state === 'CONFIRMED_VALID' ? `Verified on ${result.probe_path || '/'} (${result.latency_ms}ms)` : result.message}
                                            </div>
                                        )}
                                    </div>

                                    {/* Last checked */}
                                    <div role="cell" className="cv-c-when" data-label="Last checked">
                                        {when
                                            ? <time className="cv-when" dateTime={c.last_validated_at ?? undefined}>{when}</time>
                                            : <span className="cv-none">Never tested</span>}
                                    </div>

                                    {/* Actions */}
                                    <div role="cell" className="cv-c-actions cv-actions">
                                        <button
                                            type="button"
                                            className="cv-btn"
                                            onClick={() => handleTest(c.id)}
                                            disabled={isTesting}
                                            title="Probe target with this role token"
                                        >
                                            {isTesting ? <Loader2 className="cv-spin" style={{ width: 13, height: 13 }} /> : <Play style={{ width: 12, height: 12, color: 'var(--accent-primary)' }} />}
                                            Test
                                        </button>
                                        <button type="button" className="cv-btn cv-icon" onClick={() => setEditingCredential(c)} title="Edit credential" aria-label="Edit credential">
                                            <Pencil style={{ width: 14, height: 14 }} />
                                        </button>
                                        <button type="button" className="cv-btn cv-icon" data-danger onClick={() => handleDeleteClick(c.id, c.role_name)} title="Delete role" aria-label="Delete role">
                                            <Trash2 style={{ width: 14, height: 14 }} />
                                        </button>
                                    </div>
                                </div>
                            );
                        })}
                        </div>
                    </div>
                </>
            )}

            {/* Add Role Credential Modal */}
            {isAddModalOpen && (
                <AddCredentialModal
                    targetId={targetId}
                    targetHost={targetHost}
                    onSave={handleCreate}
                    onClose={() => setIsAddModalOpen(false)}
                    existingRoles={credentials.map(c => c.role_name)}
                    hasBaselineRole={credentials.some(c => c.is_baseline_role)}
                />
            )}

            {editingCredential && (
                <EditCredentialModal
                    targetId={targetId}
                    targetHost={targetHost}
                    credential={editingCredential}
                    onSaved={async () => {
                        setEditingCredential(null);
                        await fetchCredentials();
                    }}
                    onClose={() => setEditingCredential(null)}
                />
            )}

            <ActionConfirmModal
                open={deleteOpen}
                onOpenChange={setDeleteOpen}
                intent="danger"
                animation="key-revoke"
                title="Delete credential"
                description={credentialToDelete ? `Remove the "${credentialToDelete.roleName}" credential from this target?` : 'Delete this credential?'}
                consequences={[
                    { icon: 'lose', text: 'The credential will be permanently removed' },
                    { icon: 'lose', text: 'This credential cannot be used for future scans' },
                    { icon: 'gain', text: 'Past scan results using this credential will remain' },
                    { icon: 'neutral', text: 'This action cannot be undone' },
                ]}
                confirmLabel="Delete credential"
                cancelLabel="Cancel"
                onConfirm={handleDelete}
                loading={deleting}
                onCancel={() => setDeleteOpen(false)}
            />
        </div>
    );
}
