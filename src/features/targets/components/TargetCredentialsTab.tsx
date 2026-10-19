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
import { useToast } from '@/contexts/toast-context';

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
    last_validated_at: string | null;
    validation_status: 'valid' | 'expired' | 'failed' | 'untested' | 'inconclusive' | 'unreachable';
    validation_error: string | null;
    created_at: string | null;
    credentials: Record<string, any>;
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
    const [roleName, setRoleName] = useState('user');
    const [authType, setAuthType] = useState<'bearer' | 'cookie_jar' | 'custom_headers' | 'basic'>('bearer');
    const [bearerToken, setBearerToken] = useState('');
    const [cookiesRaw, setCookiesRaw] = useState('');
    const [headersRaw, setHeadersRaw] = useState('');
    const [basicUser, setBasicUser] = useState('');
    const [basicPass, setBasicPass] = useState('');
    const [probePath, setProbePath] = useState('');
    const [isBaseline, setIsBaseline] = useState(false);
    const [saving, setSaving] = useState(false);
    const [modalError, setModalError] = useState('');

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

    const handleCreate = async (e: React.FormEvent) => {
        e.preventDefault();
        setSaving(true);
        setModalError('');

        let payload: Record<string, any> = {};
        if (authType === 'bearer') {
            if (!bearerToken.trim()) {
                setModalError('Bearer token is required.');
                setSaving(false);
                return;
            }
            let clean = bearerToken.trim().replace(/^Bearer\s+/i, '');
            let detectedUa: string | undefined = undefined;
            if (clean.startsWith('{')) {
                try {
                    const parsed = JSON.parse(clean);
                    clean = parsed.bearer_token || parsed.token || parsed.access_token || parsed.session_token || clean;
                    detectedUa = parsed.user_agent || parsed.userAgent;
                } catch {}
            }
            const currentUa = typeof navigator !== 'undefined' ? navigator.userAgent : undefined;
            payload = {
                token: clean,
                user_agent: detectedUa || currentUa,
            };
        } else if (authType === 'cookie_jar') {
            if (!cookiesRaw.trim()) {
                setModalError('Session cookies are required.');
                setSaving(false);
                return;
            }
            try {
                payload = cookiesRaw.trim().startsWith('{')
                    ? JSON.parse(cookiesRaw)
                    : {
                          cookies: Object.fromEntries(
                              cookiesRaw.split(';').map(c => {
                                  const [k, ...v] = c.split('=');
                                  return [k.trim(), v.join('=').trim()];
                              }).filter(([k, v]) => Boolean(k) && Boolean(v))
                          )
                      };
                const cookieDict = payload.cookies || payload;
                if (!cookieDict || Object.keys(cookieDict).length === 0) {
                    setModalError('Please provide at least one valid cookie (e.g. session_id=xyz)');
                    setSaving(false);
                    return;
                }
            } catch {
                setModalError('Invalid cookies format. Provide key=val; pairs or JSON.');
                setSaving(false);
                return;
            }
        } else if (authType === 'custom_headers') {
            if (!headersRaw.trim()) {
                setModalError('Custom headers are required.');
                setSaving(false);
                return;
            }
            try {
                payload = headersRaw.trim().startsWith('{')
                    ? JSON.parse(headersRaw)
                    : {
                          headers: Object.fromEntries(
                              headersRaw.split('\n').map(h => {
                                  const [k, ...v] = h.split(':');
                                  return [k.trim(), v.join(':').trim()];
                              }).filter(([k, v]) => Boolean(k) && Boolean(v))
                          )
                      };
                const headerDict = payload.headers || payload;
                if (!headerDict || Object.keys(headerDict).length === 0) {
                    setModalError('Please provide at least one valid header (e.g. X-API-Key: secret)');
                    setSaving(false);
                    return;
                }
            } catch {
                setModalError('Invalid headers format. Provide "Header: Value" per line or JSON.');
                setSaving(false);
                return;
            }
        } else if (authType === 'basic') {
            if (!basicUser.trim()) {
                setModalError('Username is required for basic auth.');
                setSaving(false);
                return;
            }
            payload = { username: basicUser.trim(), password: basicPass };
        }

        try {
            await ptkClient.post(`/api/v2/targets/${targetId}/credentials`, {
                role_name: roleName.trim().toLowerCase(),
                auth_type: authType,
                payload,
                probe_path: probePath.trim() || undefined,
                is_baseline_role: isBaseline,
            });

            setIsAddModalOpen(false);
            setBearerToken('');
            setCookiesRaw('');
            setHeadersRaw('');
            setBasicUser('');
            setBasicPass('');
            setProbePath('');
            setIsBaseline(false);
            await fetchCredentials();
        } catch (err) {
            setModalError(extractApiError(err, 'Failed to save credential.'));
        } finally {
            setSaving(false);
        }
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
                        onClick={() => {
                            setModalError('');
                            setIsAddModalOpen(true);
                        }}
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
            {error && (
                <div style={card({ padding: '12px 16px', borderColor: 'var(--sev-high-border)', backgroundColor: 'var(--sev-high-bg)' })}>
                    <p style={{ fontSize: 12, color: 'var(--sev-high-text)', margin: 0 }}>{error}</p>
                </div>
            )}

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
                                            backgroundColor: c.role_name === 'admin' ? 'rgba(239, 68, 68, 0.15)' : 'rgba(59, 130, 246, 0.15)',
                                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                                            color: c.role_name === 'admin' ? '#ef4444' : '#3b82f6',
                                            flexShrink: 0,
                                        }}>
                                            {c.role_name === 'admin' ? <Lock style={{ width: 14, height: 14 }} /> : <User style={{ width: 14, height: 14 }} />}
                                        </div>
                                        <div>
                                            <div style={{ fontWeight: 600, color: 'var(--text-primary)', textTransform: 'capitalize' }}>
                                                {c.role_name}
                                            </div>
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
                <div style={{
                    position: 'fixed',
                    inset: 0,
                    zIndex: 1000,
                    backgroundColor: 'rgba(0,0,0,0.65)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    backdropFilter: 'blur(4px)',
                }}>
                    <div style={{
                        backgroundColor: 'var(--bg-card)',
                        border: '1px solid var(--border-default)',
                        borderRadius: 'var(--radius-md)',
                        width: '100%',
                        maxWidth: 480,
                        overflow: 'hidden',
                        boxShadow: '0 24px 48px rgba(0,0,0,0.5)',
                    }}>
                        <div style={{
                            padding: '16px 20px',
                            borderBottom: '1px solid var(--border-default)',
                            backgroundColor: 'var(--bg-elevated)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                        }}>
                            <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)' }}>
                                Add Target Role Credential
                            </span>
                            <button
                                onClick={() => setIsAddModalOpen(false)}
                                style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-faint)', fontSize: 18 }}
                            >
                                ×
                            </button>
                        </div>

                        <form onSubmit={handleCreate} style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 16 }}>
                            {modalError && (
                                <div style={{
                                    padding: '8px 12px',
                                    borderRadius: 4,
                                    backgroundColor: 'rgba(239, 68, 68, 0.12)',
                                    border: '1px solid rgba(239, 68, 68, 0.3)',
                                    color: '#ef4444',
                                    fontSize: 12,
                                }}>
                                    {modalError}
                                </div>
                            )}

                            {/* Role Name */}
                            <div>
                                <label style={{ display: 'block', fontSize: 11, fontWeight: 600, color: 'var(--text-faint)', marginBottom: 6, textTransform: 'uppercase' }}>
                                    Role Name
                                </label>
                                <div style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
                                    {['user', 'admin', 'platformadmin', 'auditor'].map(r => (
                                        <button
                                            type="button"
                                            key={r}
                                            onClick={() => setRoleName(r)}
                                            style={{
                                                padding: '4px 10px',
                                                borderRadius: 4,
                                                fontSize: 11,
                                                cursor: 'pointer',
                                                border: `1px solid ${roleName === r ? 'var(--accent-primary)' : 'var(--border-default)'}`,
                                                backgroundColor: roleName === r ? 'rgba(59, 130, 246, 0.15)' : 'var(--bg-elevated)',
                                                color: roleName === r ? 'var(--accent-primary)' : 'var(--text-secondary)',
                                            }}
                                        >
                                            {r}
                                        </button>
                                    ))}
                                </div>
                                <input
                                    type="text"
                                    value={roleName}
                                    onChange={e => setRoleName(e.target.value)}
                                    placeholder="e.g. user, admin, editor"
                                    required
                                    style={{
                                        width: '100%',
                                        padding: '8px 12px',
                                        backgroundColor: 'var(--bg-elevated)',
                                        border: '1px solid var(--border-default)',
                                        borderRadius: 'var(--radius-sm)',
                                        color: 'var(--text-primary)',
                                        fontSize: 12,
                                        fontFamily: 'var(--font-mono)',
                                        outline: 'none',
                                    }}
                                />
                            </div>

                            {/* Auth Type */}
                            <div>
                                <label style={{ display: 'block', fontSize: 11, fontWeight: 600, color: 'var(--text-faint)', marginBottom: 6, textTransform: 'uppercase' }}>
                                    Authentication Method
                                </label>
                                <select
                                    value={authType}
                                    onChange={e => setAuthType(e.target.value as any)}
                                    style={{
                                        width: '100%',
                                        padding: '8px 12px',
                                        backgroundColor: 'var(--bg-elevated)',
                                        border: '1px solid var(--border-default)',
                                        borderRadius: 'var(--radius-sm)',
                                        color: 'var(--text-primary)',
                                        fontSize: 12,
                                        outline: 'none',
                                    }}
                                >
                                    <option value="bearer">Bearer Token (JWT / API Token)</option>
                                    <option value="cookie_jar">Cookie Jar (Session Cookie)</option>
                                    <option value="custom_headers">Custom Headers (e.g. X-API-Key)</option>
                                    <option value="basic">HTTP Basic Authentication</option>
                                </select>
                            </div>

                            {/* Payload Inputs depending on authType */}
                            {authType === 'bearer' && (
                                <div>
                                    <label style={{ display: 'block', fontSize: 11, fontWeight: 600, color: 'var(--text-faint)', marginBottom: 6, textTransform: 'uppercase' }}>
                                        Bearer Token
                                    </label>
                                    <textarea
                                        rows={3}
                                        value={bearerToken}
                                        onChange={e => setBearerToken(e.target.value)}
                                        placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6..."
                                        style={{
                                            width: '100%',
                                            padding: '8px 12px',
                                            backgroundColor: 'var(--bg-elevated)',
                                            border: '1px solid var(--border-default)',
                                            borderRadius: 'var(--radius-sm)',
                                            color: 'var(--text-primary)',
                                            fontSize: 11,
                                            fontFamily: 'var(--font-mono)',
                                            outline: 'none',
                                            resize: 'vertical',
                                        }}
                                    />
                                </div>
                            )}

                            {authType === 'cookie_jar' && (
                                <div>
                                    <label style={{ display: 'block', fontSize: 11, fontWeight: 600, color: 'var(--text-faint)', marginBottom: 6, textTransform: 'uppercase' }}>
                                        Session Cookies
                                    </label>
                                    <textarea
                                        rows={3}
                                        value={cookiesRaw}
                                        onChange={e => setCookiesRaw(e.target.value)}
                                        placeholder="session_id=abc123; csrf_token=xyz789"
                                        style={{
                                            width: '100%',
                                            padding: '8px 12px',
                                            backgroundColor: 'var(--bg-elevated)',
                                            border: '1px solid var(--border-default)',
                                            borderRadius: 'var(--radius-sm)',
                                            color: 'var(--text-primary)',
                                            fontSize: 11,
                                            fontFamily: 'var(--font-mono)',
                                            outline: 'none',
                                            resize: 'vertical',
                                        }}
                                    />
                                </div>
                            )}

                            {authType === 'custom_headers' && (
                                <div>
                                    <label style={{ display: 'block', fontSize: 11, fontWeight: 600, color: 'var(--text-faint)', marginBottom: 6, textTransform: 'uppercase' }}>
                                        Custom Headers
                                    </label>
                                    <textarea
                                        rows={3}
                                        value={headersRaw}
                                        onChange={e => setHeadersRaw(e.target.value)}
                                        placeholder="X-API-Key: secret_key_123&#10;X-Org-ID: org_456"
                                        style={{
                                            width: '100%',
                                            padding: '8px 12px',
                                            backgroundColor: 'var(--bg-elevated)',
                                            border: '1px solid var(--border-default)',
                                            borderRadius: 'var(--radius-sm)',
                                            color: 'var(--text-primary)',
                                            fontSize: 11,
                                            fontFamily: 'var(--font-mono)',
                                            outline: 'none',
                                            resize: 'vertical',
                                        }}
                                    />
                                </div>
                            )}

                            {authType === 'basic' && (
                                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                                    <div>
                                        <label style={{ display: 'block', fontSize: 11, fontWeight: 600, color: 'var(--text-faint)', marginBottom: 6, textTransform: 'uppercase' }}>
                                            Username
                                        </label>
                                        <input
                                            type="text"
                                            value={basicUser}
                                            onChange={e => setBasicUser(e.target.value)}
                                            style={{
                                                width: '100%',
                                                padding: '8px 12px',
                                                backgroundColor: 'var(--bg-elevated)',
                                                border: '1px solid var(--border-default)',
                                                borderRadius: 'var(--radius-sm)',
                                                color: 'var(--text-primary)',
                                                fontSize: 12,
                                                outline: 'none',
                                            }}
                                        />
                                    </div>
                                    <div>
                                        <label style={{ display: 'block', fontSize: 11, fontWeight: 600, color: 'var(--text-faint)', marginBottom: 6, textTransform: 'uppercase' }}>
                                            Password
                                        </label>
                                        <input
                                            type="password"
                                            value={basicPass}
                                            onChange={e => setBasicPass(e.target.value)}
                                            style={{
                                                width: '100%',
                                                padding: '8px 12px',
                                                backgroundColor: 'var(--bg-elevated)',
                                                border: '1px solid var(--border-default)',
                                                borderRadius: 'var(--radius-sm)',
                                                color: 'var(--text-primary)',
                                                fontSize: 12,
                                                outline: 'none',
                                            }}
                                        />
                                    </div>
                                </div>
                            )}

                            {/* Protected Probe Path */}
                            <div>
                                <label style={{ display: 'block', fontSize: 11, fontWeight: 600, color: 'var(--text-faint)', marginBottom: 6, textTransform: 'uppercase' }}>
                                    Protected Probe Path (Optional)
                                </label>
                                <input
                                    type="text"
                                    value={probePath}
                                    onChange={e => setProbePath(e.target.value)}
                                    placeholder="e.g. /api/me or /api/v1/profile"
                                    style={{
                                        width: '100%',
                                        padding: '8px 12px',
                                        backgroundColor: 'var(--bg-elevated)',
                                        border: '1px solid var(--border-default)',
                                        borderRadius: 'var(--radius-sm)',
                                        color: 'var(--text-primary)',
                                        fontSize: 12,
                                        fontFamily: 'var(--font-mono)',
                                        outline: 'none',
                                    }}
                                />
                                <span style={{ fontSize: 11, color: 'var(--text-muted)', display: 'block', marginTop: 4 }}>
                                    Optional protected endpoint to verify active session during preflight (defaults to auto-discovering /api/me).
                                </span>
                            </div>

                            {/* Baseline Toggle */}
                            <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: 12, color: 'var(--text-primary)' }}>
                                <input
                                    type="checkbox"
                                    checked={isBaseline}
                                    onChange={e => setIsBaseline(e.target.checked)}
                                />
                                Set as Baseline Role (unprivileged reference account for BOLA / IDOR cross-testing)
                            </label>

                            {/* Buttons */}
                            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 12 }}>
                                <button
                                    type="button"
                                    onClick={() => setIsAddModalOpen(false)}
                                    style={{
                                        background: 'none',
                                        border: '1px solid var(--border-default)',
                                        color: 'var(--text-secondary)',
                                        borderRadius: 'var(--radius-sm)',
                                        padding: '7px 14px',
                                        fontSize: 12,
                                        cursor: 'pointer',
                                    }}
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={saving}
                                    style={{
                                        backgroundColor: 'var(--accent-primary)',
                                        color: '#fff',
                                        border: 'none',
                                        borderRadius: 'var(--radius-sm)',
                                        padding: '7px 16px',
                                        fontSize: 12,
                                        fontWeight: 600,
                                        cursor: saving ? 'wait' : 'pointer',
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                        gap: 6,
                                    }}
                                >
                                    {saving && <Loader2 style={{ width: 13, height: 13, animation: 'spin 1s linear infinite' }} />}
                                    Save Credential
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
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
