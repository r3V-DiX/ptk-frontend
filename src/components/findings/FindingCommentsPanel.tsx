'use client';
// src/components/findings/FindingCommentsPanel.tsx
// Orchestrates loading, state, pagination for finding-level comments.
// Sub-components live in FindingCommentItem.tsx.

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { MessageSquare, Loader2 } from 'lucide-react';
import { useAuth } from '@/contexts/auth-context';
import type { FindingComment } from '@/lib/types/index';
import { findingsAPI } from '@/features/findings/services/findings.service';
import { CommentItem, CommentComposer, extractCommentError } from './FindingCommentItem';

interface Props {
    findingId: string;
}

const LIMIT = 50;

function dedupeById(items: FindingComment[]): FindingComment[] {
    const seen = new Set<string>();
    return items.filter(c => { if (seen.has(c.id)) return false; seen.add(c.id); return true; });
}

export default function FindingCommentsPanel({ findingId }: Props) {
    const { user } = useAuth();

    const [comments,    setComments]    = useState<FindingComment[]>([]);
    const [total,       setTotal]       = useState(0);
    const [hasMore,     setHasMore]     = useState(false);
    const [loading,     setLoading]     = useState(true);
    const [loadError,   setLoadError]   = useState<string | null>(null);
    const [loadingMore, setLoadingMore] = useState(false);

    // Guard against stale responses when findingId changes mid-flight.
    const activeIdRef = useRef(findingId);

    const loadComments = useCallback(async (id: string, offset: number, append: boolean) => {
        const setter = append ? setLoadingMore : setLoading;
        setter(true);
        if (!append) setLoadError(null);
        try {
            const res   = await findingsAPI.listComments(id, { limit: LIMIT, offset });
            if (id !== activeIdRef.current) return; // stale — ignore
            const items = res.items ?? [];
            setComments(prev => append ? dedupeById([...prev, ...items]) : items);
            setTotal(res.total ?? 0);
            setHasMore((res.has_more ?? false) || (res.total ?? 0) > offset + items.length);
        } catch {
            if (id !== activeIdRef.current) return;
            setLoadError('Failed to load comments.');
        } finally {
            setter(false);
        }
    }, []);

    // Reset + reload on finding change
    useEffect(() => {
        activeIdRef.current = findingId;
        setComments([]);
        setTotal(0);
        setHasMore(false);
        setLoadError(null);
        loadComments(findingId, 0, false);
    }, [findingId, loadComments]);

    const handleAdded = useCallback((comment: FindingComment) => {
        setComments(prev => dedupeById([...prev, comment]));
        setTotal(prev => prev + 1);
    }, []);

    const handleUpdated = useCallback((updated: FindingComment) => {
        setComments(prev => prev.map(c => c.id === updated.id ? updated : c));
    }, []);

    const handleDeleted = useCallback((id: string) => {
        setComments(prev => prev.filter(c => c.id !== id));
        setTotal(prev => Math.max(0, prev - 1));
    }, []);

    const currentUserId    = user?.id ?? null;
    const currentUserName  = user ? `${user.firstName} ${user.lastName}`.trim() : null;
    const currentUserEmail = user?.email ?? null;

    return (
        <div style={{
            background:   'var(--bg-card)',
            border:       '1px solid var(--border-default)',
            borderRadius: 'var(--radius-md)',
            overflow:     'hidden',
        }}>
            {/* Header */}
            <div style={{
                display: 'flex', alignItems: 'center', gap: 8,
                padding: '10px 14px',
                borderBottom: '1px solid var(--border-default)',
                background: 'var(--bg-elevated)',
            }}>
                <MessageSquare size={13} color="var(--text-muted)" />
                <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-primary)', flex: 1 }}>
                    Comments
                </span>
                {!loading && total > 0 && (
                    <span style={{
                        fontSize: 10, fontWeight: 700,
                        padding: '1px 7px', borderRadius: 10,
                        background: 'var(--bg-primary)',
                        border: '1px solid var(--border-default)',
                        color: 'var(--text-muted)',
                    }}>
                        {total}
                    </span>
                )}
            </div>

            {/* Body */}
            <div>
                {/* Loading skeleton */}
                {loading && (
                    <div style={{ padding: '12px 14px', display: 'flex', flexDirection: 'column', gap: 12 }}>
                        {[0, 1].map(i => (
                            <div key={i} style={{ display: 'flex', gap: 10 }}>
                                <div style={{ width: 28, height: 28, borderRadius: '50%', background: 'var(--bg-elevated)', flexShrink: 0, animation: 'ptk-pulse 1.5s ease-in-out infinite' }} />
                                <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 6 }}>
                                    <div style={{ height: 11, width: '40%', borderRadius: 3, background: 'var(--bg-elevated)', animation: 'ptk-pulse 1.5s ease-in-out infinite' }} />
                                    <div style={{ height: 30, width: '85%', borderRadius: 3, background: 'var(--bg-elevated)', animation: 'ptk-pulse 1.5s ease-in-out infinite' }} />
                                </div>
                            </div>
                        ))}
                    </div>
                )}

                {/* Load error */}
                {!loading && loadError && (
                    <div style={{ padding: '14px', display: 'flex', flexDirection: 'column', gap: 8, alignItems: 'center' }}>
                        <p style={{ fontSize: 12, color: 'var(--sev-high-text)', margin: 0 }}>{loadError}</p>
                        <button
                            onClick={() => loadComments(findingId, 0, false)}
                            style={{
                                height: 26, padding: '0 12px', fontSize: 11,
                                border: '1px solid var(--border-default)',
                                borderRadius: 'var(--radius-sm)', background: 'transparent',
                                color: 'var(--text-muted)', cursor: 'pointer',
                                fontFamily: 'var(--font-sans)',
                            }}
                        >
                            Retry
                        </button>
                    </div>
                )}

                {/* Empty state */}
                {!loading && !loadError && comments.length === 0 && (
                    <div style={{ padding: '20px 14px', textAlign: 'center', display: 'flex', flexDirection: 'column', gap: 4 }}>
                        <p style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-muted)', margin: 0 }}>
                            No comments yet.
                        </p>
                        <p style={{ fontSize: 11, color: 'var(--text-muted)', margin: 0, lineHeight: 1.5 }}>
                            Add context, remediation notes, or verification details for your team.
                        </p>
                    </div>
                )}

                {/* Comments list */}
                {!loading && !loadError && comments.length > 0 && comments.map(comment => (
                    <CommentItem
                        key={comment.id}
                        comment={comment}
                        currentUserId={currentUserId}
                        onUpdated={handleUpdated}
                        onDeleted={handleDeleted}
                    />
                ))}

                {/* Load more */}
                {!loading && !loadError && hasMore && (
                    <div style={{ padding: '8px 14px', textAlign: 'center' }}>
                        <button
                            onClick={() => loadComments(findingId, comments.length, true)}
                            disabled={loadingMore}
                            style={{
                                height: 28, padding: '0 14px',
                                fontSize: 11, borderRadius: 'var(--radius-sm)',
                                border: '1px solid var(--border-default)',
                                background: 'transparent', color: 'var(--text-muted)',
                                cursor: loadingMore ? 'not-allowed' : 'pointer',
                                fontFamily: 'var(--font-sans)',
                                display: 'inline-flex', alignItems: 'center', gap: 5,
                            }}
                        >
                            {loadingMore && <Loader2 size={11} style={{ animation: 'ptk-spin 0.75s linear infinite' }} />}
                            {loadingMore ? 'Loading…' : 'Load more'}
                        </button>
                    </div>
                )}
            </div>

            {/* Composer — always shown */}
            <CommentComposer
                findingId={findingId}
                currentUserName={currentUserName}
                currentUserEmail={currentUserEmail}
                onAdded={handleAdded}
            />
        </div>
    );
}
