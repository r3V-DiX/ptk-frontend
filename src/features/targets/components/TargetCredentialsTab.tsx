'use client';
// src/features/targets/components/TargetCredentialsTab.tsx

import React, { useState, useEffect, useCallback } from 'react';
import {
    Key,
    Shield,
    Plus,
    Trash2,
    Play,
    CheckCircle2,
    XCircle,
    AlertTriangle,
    Loader2,
    RefreshCw,
    Clock,
    Copy,
    Check,
    Layers,
    User,
    Lock,
} from 'lucide-react';
import { ptkClient } from '@/lib/api/client';
import { extractApiError } from '@/lib/utils/api-error';
import ActionConfirmModal from '@/components/ui/ActionConfirmModal';
import { ErrorRetryBanner } from '@/components/ui/ErrorRetryBanner';
import { useToast } from '@/contexts/toast-context';
import { AddCredentialModal, type AddCredentialPayload } from './AddCredentialModal';
import { privilegeBadgeText, isPrivilegeLevel, type PrivilegeLevel, type PrivilegeSource } from '../lib/role-privilege';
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

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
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
                /* Credentials Table */
                <div style={card({ overflow: 'hidden' })}>
                    <div style={{
                        display: 'grid',
                        gridTemplateColumns: '160px 140px 1fr 140px 160px',
                        padding: '10px 16px',
                        backgroundColor: 'var(--bg-elevated)',
                        borderBottom: '1px solid var(--border-default)',
                        fontSize: 11,
                        fontWeight: 600,
                        textTransform: 'uppercase',
                        letterSpacing: '0.05em',
                        color: 'var(--text-faint)',
                    }}>
                        <span>Role</span>
                        <span>Auth Type</span>
                        <span>Masked Secrets</span>
                        <span>Health Status</span>
                        <span style={{ textAlign: 'right' }}>Actions</span>
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column' }}>
                        {credentials.map(c => {
                            const isTesting = testingId === c.id;
                            const result = testResults[c.id];

                            return (
                                <div
                                    key={c.id}
                                    style={{
                                        display: 'grid',
                                        gridTemplateColumns: '160px 140px 1fr 140px 160px',
                                        padding: '14px 16px',
                                        alignItems: 'center',
                                        borderBottom: '1px solid var(--border-default)',
                                        backgroundColor: 'var(--bg-card)',
                                        fontSize: 12,
                                    }}
                                >
                                    {/* Role Name */}
                                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                        <div style={{
                                            width: 28, height: 28, borderRadius: '50%',
                                            backgroundColor: isElevatedCredential(c) ? 'rgba(239, 68, 68, 0.15)' : 'rgba(59, 130, 246, 0.15)',
                                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                                            color: isElevatedCredential(c) ? '#ef4444' : '#3b82f6',
                                            flexShrink: 0,
                                        }}>
                                            {isElevatedCredential(c) ? <Lock style={{ width: 14, height: 14 }} /> : <User style={{ width: 14, height: 14 }} />}
                                        </div>
                                        <div>
                                            <div style={{ fontWeight: 600, color: 'var(--text-primary)', textTransform: 'capitalize' }}>
                                                {c.role_name}
                                            </div>
                                            <span
                                                data-testid="credential-privilege"
                                                style={{ display: 'block', fontSize: 10, fontWeight: 500, color: 'var(--text-muted)', marginTop: 1 }}
                                            >
                                                {privilegeBadgeText(c.privilege_level, c.privilege_source)}
                                            </span>
                                            {c.is_baseline_role && (
                                                <span style={{
                                                    fontSize: 9,
                                                    fontWeight: 600,
                                                    color: 'var(--accent-primary)',
                                                    backgroundColor: 'rgba(59, 130, 246, 0.12)',
                                                    padding: '1px 5px',
                                                    borderRadius: 4,
                                                    display: 'inline-block',
                                                    marginTop: 2,
                                                }}>
                                                    Reference Role
                                                </span>
                                            )}
                                        </div>
                                    </div>

                                    {/* Auth Type */}
                                    <div>
                                        <span style={{
                                            display: 'inline-flex',
                                            alignItems: 'center',
                                            gap: 4,
                                            padding: '3px 8px',
                                            borderRadius: 4,
                                            backgroundColor: 'var(--bg-elevated)',
                                            border: '1px solid var(--border-default)',
                                            fontSize: 11,
                                            fontFamily: 'var(--font-mono)',
                                            color: 'var(--text-secondary)',
                                        }}>
                                            <Layers style={{ width: 11, height: 11 }} />
                                            {c.auth_type}
                                        </span>
                                    </div>

                                    {/* Masked Secrets Preview */}
                                    <div style={{ minWidth: 0, paddingRight: 16 }}>
                                        <div style={{
                                            display: 'flex',
                                            alignItems: 'center',
                                            gap: 6,
                                            backgroundColor: 'var(--bg-elevated)',
                                            border: '1px solid var(--border-default)',
                                            borderRadius: 4,
                                            padding: '4px 8px',
                                            fontFamily: 'var(--font-mono)',
                                            fontSize: 11,
                                            color: 'var(--text-muted)',
                                            maxWidth: 380,
                                            overflow: 'hidden',
                                            textOverflow: 'ellipsis',
                                            whiteSpace: 'nowrap',
                                        }}>
                                            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', flex: 1 }}>
                                                {JSON.stringify(c.credentials)}
                                            </span>
                                            <button
                                                onClick={() => handleCopy(c.id, JSON.stringify(c.credentials))}
                                                title="Copy masked representation"
                                                style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-faint)', padding: 0 }}
                                            >
                                                {copiedId === c.id ? <Check style={{ width: 12, height: 12, color: '#22c55e' }} /> : <Copy style={{ width: 12, height: 12 }} />}
                                            </button>
                                        </div>
                                    </div>

                                    {/* Health Status */}
                                    <div>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                                            {c.validation_status === 'valid' ? (
                                                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, color: '#22c55e', fontSize: 11, fontWeight: 500 }}>
                                                    <CheckCircle2 style={{ width: 13, height: 13 }} />
                                                    Confirmed Valid
                                                </span>
                                            ) : c.validation_status === 'inconclusive' ? (
                                                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, color: '#f59e0b', fontSize: 11, fontWeight: 500 }} title="Endpoint is public; does not enforce authentication">
                                                    <AlertTriangle style={{ width: 13, height: 13 }} />
                                                    Inconclusive
                                                </span>
                                            ) : c.validation_status === 'expired' ? (
                                                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, color: '#ef4444', fontSize: 11, fontWeight: 500 }} title="Token expired">
                                                    <Clock style={{ width: 13, height: 13 }} />
                                                    Expired Token
                                                </span>
                                            ) : c.validation_status === 'unreachable' ? (
                                                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, color: '#ef4444', fontSize: 11, fontWeight: 500 }} title="Host unreachable">
                                                    <XCircle style={{ width: 13, height: 13 }} />
                                                    Unreachable
                                                </span>
                                            ) : c.validation_status === 'failed' ? (
                                                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, color: '#ef4444', fontSize: 11, fontWeight: 500 }}>
                                                    <XCircle style={{ width: 13, height: 13 }} />
                                                    Rejected / Failed
                                                </span>
                                            ) : (
                                                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, color: 'var(--text-faint)', fontSize: 11 }}>
                                                    <Clock style={{ width: 13, height: 13 }} />
                                                    Untested
                                                </span>
                                            )}
                                        </div>
                                        {result && (
                                            <div style={{
                                                fontSize: 10,
                                                color: result.success ? '#22c55e' : (result.validation_state === 'INCONCLUSIVE_PUBLIC' ? '#f59e0b' : '#ef4444'),
                                                marginTop: 4,
                                                fontFamily: 'var(--font-mono)',
                                            }}>
                                                {result.validation_state === 'CONFIRMED_VALID' ? `Verified on ${result.probe_path || '/'} (${result.latency_ms}ms)` : result.message}
                                            </div>
                                        )}
                                    </div>

                                    {/* Actions */}
                                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 8 }}>
                                        <button
                                            onClick={() => handleTest(c.id)}
                                            disabled={isTesting}
                                            title="Probe target with this role token"
                                            style={{
                                                background: 'var(--bg-elevated)',
                                                border: '1px solid var(--border-default)',
                                                borderRadius: 'var(--radius-sm)',
                                                padding: '5px 10px',
                                                fontSize: 11,
                                                fontWeight: 500,
                                                color: 'var(--text-primary)',
                                                cursor: isTesting ? 'wait' : 'pointer',
                                                display: 'inline-flex',
                                                alignItems: 'center',
                                                gap: 5,
                                            }}
                                        >
                                            {isTesting ? (
                                                <Loader2 style={{ width: 12, height: 12, animation: 'spin 1s linear infinite' }} />
                                            ) : (
                                                <Play style={{ width: 11, height: 11, color: 'var(--accent-primary)' }} />
                                            )}
                                            Test
                                        </button>

                                        <button
                                            onClick={() => setEditingCredential(c)}
                                            title="Edit credential"
                                            style={{
                                                background: 'transparent',
                                                border: 'none',
                                                cursor: 'pointer',
                                                color: 'var(--text-faint)',
                                                padding: 6,
                                                borderRadius: 4,
                                            }}
                                            onMouseEnter={e => (e.currentTarget.style.color = 'var(--accent-primary)')}
                                            onMouseLeave={e => (e.currentTarget.style.color = 'var(--text-faint)')}
                                        >
                                            <Layers style={{ width: 13, height: 13 }} />
                                        </button>

                                        <button
                                            onClick={() => handleDeleteClick(c.id, c.role_name)}
                                            title="Delete role"
                                            style={{
                                                background: 'transparent',
                                                border: 'none',
                                                cursor: 'pointer',
                                                color: 'var(--text-faint)',
                                                padding: 6,
                                                borderRadius: 4,
                                            }}
                                            onMouseEnter={e => (e.currentTarget.style.color = '#ef4444')}
                                            onMouseLeave={e => (e.currentTarget.style.color = 'var(--text-faint)')}
                                        >
                                            <Trash2 style={{ width: 14, height: 14 }} />
                                        </button>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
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
