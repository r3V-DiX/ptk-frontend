'use client';
// src/components/findings/FindingCommentItem.tsx
// Avatar, CommentMenu, CommentItem, CommentComposer — shared comment sub-components.

import React, { useState, useEffect, useRef } from 'react';
import { MoreHorizontal, Pencil, Trash2, Loader2 } from 'lucide-react';
import type { FindingComment } from '@/lib/types/index';
import { findingsAPI } from '@/features/findings/services/findings.service';
import { timeAgo } from '@/lib/utils/time';
import ActionConfirmModal from '@/components/ui/ActionConfirmModal';

// ── Helpers ───────────────────────────────────────────────────────────────────

export function extractCommentError(err: unknown): string {
    const e = err as any;
    return e?.error?.detail ?? e?.message ?? 'An unexpected error occurred';
}

export function commentInitials(name: string | null, email: string | null): string {
    if (name) {
        const parts = name.trim().split(' ');
        return parts.length >= 2
            ? (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
            : name.slice(0, 2).toUpperCase();
    }
    if (email) return email.slice(0, 2).toUpperCase();
    return '??';
}

export function displayAuthor(name: string | null, email: string | null): string {
    return name || email || 'Unknown user';
}

// ── Avatar ────────────────────────────────────────────────────────────────────

export function CommentAvatar({
    name, email, size = 28,
}: { name: string | null; email: string | null; size?: number }) {
    return (
        <span style={{
            width: size, height: size, borderRadius: '50%',
            background: 'var(--accent-subtle)',
            border: '1px solid var(--accent-border)',
            color: 'var(--accent-primary-text)',
            fontSize: size * 0.35, fontWeight: 700,
            display: 'inline-flex', alignItems: 'center',
            justifyContent: 'center', flexShrink: 0,
            userSelect: 'none',
        }}>
            {commentInitials(name, email)}
        </span>
    );
}

// ── Comment action menu (⋯) ───────────────────────────────────────────────────

function CommentMenu({
    canEdit, canDelete, onEdit, onDelete,
}: {
    canEdit: boolean; canDelete: boolean;
    onEdit: () => void; onDelete: () => void;
}) {
    const [open, setOpen] = useState(false);
    const ref = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (!open) return;
        const handler = (e: MouseEvent) => {
            if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
        };
        document.addEventListener('mousedown', handler);
        return () => document.removeEventListener('mousedown', handler);
    }, [open]);

    if (!canEdit && !canDelete) return null;

    return (
        <div ref={ref} style={{ position: 'relative', flexShrink: 0 }}>
            <button
                onClick={() => setOpen(v => !v)}
                title="Comment actions"
                style={{
                    width: 22, height: 22,
                    display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                    borderRadius: 'var(--radius-sm)',
                    border: '1px solid transparent',
                    background: 'transparent',
                    color: 'var(--text-muted)',
                    cursor: 'pointer', transition: 'all 0.1s',
                }}
                onMouseEnter={e => {
                    (e.currentTarget as HTMLElement).style.border = '1px solid var(--border-default)';
                    (e.currentTarget as HTMLElement).style.background = 'var(--bg-elevated)';
                }}
                onMouseLeave={e => {
                    (e.currentTarget as HTMLElement).style.border = '1px solid transparent';
                    (e.currentTarget as HTMLElement).style.background = 'transparent';
                }}
            >
                <MoreHorizontal size={13} />
            </button>
            {open && (
                <div style={{
                    position: 'absolute', top: '100%', right: 0, zIndex: 50,
                    marginTop: 2, minWidth: 120,
                    background: 'var(--bg-card)',
                    border: '1px solid var(--border-default)',
                    borderRadius: 'var(--radius-md)',
                    boxShadow: '0 4px 16px rgba(0,0,0,0.18)',
                    overflow: 'hidden',
                }}>
                    {canEdit && (
                        <button
                            onClick={() => { setOpen(false); onEdit(); }}
                            style={{
                                width: '100%', display: 'flex', alignItems: 'center', gap: 7,
                                padding: '8px 12px', background: 'transparent', border: 'none',
                                cursor: 'pointer', fontSize: 12, color: 'var(--text-primary)',
                                fontFamily: 'var(--font-sans)', textAlign: 'left',
                            }}
                            onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = 'var(--bg-elevated)'}
                            onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = 'transparent'}
                        >
                            <Pencil size={11} /> Edit
                        </button>
                    )}
                    {canDelete && (
                        <button
                            onClick={() => { setOpen(false); onDelete(); }}
                            style={{
                                width: '100%', display: 'flex', alignItems: 'center', gap: 7,
                                padding: '8px 12px', background: 'transparent', border: 'none',
                                cursor: 'pointer', fontSize: 12, color: 'var(--sev-high-text)',
                                fontFamily: 'var(--font-sans)', textAlign: 'left',
                            }}
                            onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = 'var(--sev-high-bg)'}
                            onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = 'transparent'}
                        >
                            <Trash2 size={11} /> Delete
                        </button>
                    )}
                </div>
            )}
        </div>
    );
}

// ── Comment item ──────────────────────────────────────────────────────────────

export function CommentItem({
    comment, currentUserId, onUpdated, onDeleted,
}: {
    comment:       FindingComment;
    currentUserId: string | null;
    onUpdated:     (c: FindingComment) => void;
    onDeleted:     (id: string) => void;
}) {
    const [editing,    setEditing]    = useState(false);
    const [editText,   setEditText]   = useState(comment.comment);
    const [saving,     setSaving]     = useState(false);
    const [editError,  setEditError]  = useState<string | null>(null);
    const [confirmDel, setConfirmDel] = useState(false);
    const [deleting,   setDeleting]   = useState(false);
    const [delError,   setDelError]   = useState<string | null>(null);
    const textareaRef = useRef<HTMLTextAreaElement>(null);

    const isOwnComment = currentUserId != null && comment.user.id === currentUserId;

    useEffect(() => {
        if (editing) setTimeout(() => textareaRef.current?.focus(), 0);
    }, [editing]);

    const handleEditStart = () => {
        setEditText(comment.comment);
        setEditError(null);
        setEditing(true);
    };

    const handleEditCancel = () => {
        setEditing(false);
        setEditError(null);
        setEditText(comment.comment);
    };

    const handleEditSave = async () => {
        const trimmed = editText.trim();
        if (!trimmed || trimmed === comment.comment) { setEditing(false); return; }
        setSaving(true);
        setEditError(null);
        try {
            const updated = await findingsAPI.editComment(comment.id, { comment: trimmed });
            onUpdated(updated);
            setEditing(false);
        } catch (err) {
            setEditError(extractCommentError(err));
        } finally {
            setSaving(false);
        }
    };

    const handleEditKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
        if (e.key === 'Escape') { handleEditCancel(); return; }
        if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); handleEditSave(); }
    };

    const handleDeleteConfirm = async () => {
        setDeleting(true);
        setDelError(null);
        try {
            await findingsAPI.deleteComment(comment.id);
            // onDeleted(comment.id) removes this row from the parent's list —
            // deferred to onAfterClose so it doesn't unmount this component
            // (and the modal inside it) before the close animation finishes.
            setConfirmDel(false);
        } catch (err) {
            setDelError(extractCommentError(err));
        } finally {
            setDeleting(false);
        }
    };

    const isMac = typeof navigator !== 'undefined' && navigator.platform?.includes('Mac');

    return (
        <div style={{
            display: 'flex', gap: 10,
            padding: '10px 14px',
            borderBottom: '1px solid var(--border-subtle)',
        }}>
            <CommentAvatar name={comment.user.name} email={comment.user.email} size={28} />

            <div style={{ flex: 1, minWidth: 0 }}>
                {/* Author + time + menu row */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                    <span style={{
                        fontSize: 12, fontWeight: 600, color: 'var(--text-primary)',
                        flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                    }}>
                        {displayAuthor(comment.user.name, comment.user.email)}
                    </span>
                    <span style={{ fontSize: 10, color: 'var(--text-muted)', whiteSpace: 'nowrap', flexShrink: 0 }}>
                        {timeAgo(comment.created_at)}
                    </span>
                    {comment.edited && (
                        <span style={{ fontSize: 10, color: 'var(--text-muted)', fontStyle: 'italic', flexShrink: 0 }}>
                            Edited
                        </span>
                    )}
                    <CommentMenu
                        canEdit={isOwnComment}
                        canDelete={isOwnComment}
                        onEdit={handleEditStart}
                        onDelete={() => setConfirmDel(true)}
                    />
                </div>

                {/* Comment body or inline edit */}
                {editing ? (
                    <div>
                        <textarea
                            ref={textareaRef}
                            value={editText}
                            onChange={e => setEditText(e.target.value)}
                            onKeyDown={handleEditKeyDown}
                            disabled={saving}
                            rows={3}
                            style={{
                                width: '100%', boxSizing: 'border-box',
                                padding: '8px 10px',
                                background: 'var(--bg-primary)',
                                border: '1px solid var(--accent-border)',
                                borderRadius: 'var(--radius-sm)',
                                fontSize: 12, fontFamily: 'var(--font-sans)',
                                color: 'var(--text-primary)',
                                resize: 'vertical', outline: 'none', lineHeight: 1.6,
                            }}
                        />
                        {editError && (
                            <p style={{ fontSize: 11, color: 'var(--sev-high-text)', margin: '4px 0 0' }}>{editError}</p>
                        )}
                        <div style={{ display: 'flex', gap: 6, marginTop: 6, justifyContent: 'flex-end' }}>
                            <button
                                onClick={handleEditCancel}
                                disabled={saving}
                                style={{
                                    height: 26, padding: '0 10px', borderRadius: 'var(--radius-sm)',
                                    border: '1px solid var(--border-default)', background: 'transparent',
                                    color: 'var(--text-muted)', fontSize: 11, cursor: 'pointer',
                                    fontFamily: 'var(--font-sans)',
                                }}
                            >
                                Cancel
                            </button>
                            <button
                                onClick={handleEditSave}
                                disabled={saving || !editText.trim() || editText.trim() === comment.comment}
                                style={{
                                    height: 26, padding: '0 10px', borderRadius: 'var(--radius-sm)',
                                    border: 'none',
                                    background: 'var(--accent-primary)', color: 'var(--text-inverse)',
                                    fontSize: 11, fontWeight: 600,
                                    cursor: (saving || !editText.trim()) ? 'not-allowed' : 'pointer',
                                    fontFamily: 'var(--font-sans)',
                                    opacity: (saving || !editText.trim()) ? 0.6 : 1,
                                    display: 'inline-flex', alignItems: 'center', gap: 4,
                                }}
                            >
                                {saving && <Loader2 size={10} style={{ animation: 'ptk-spin 0.75s linear infinite' }} />}
                                {saving ? 'Saving…' : 'Save'}
                            </button>
                        </div>
                        <p style={{ fontSize: 10, color: 'var(--text-muted)', marginTop: 4 }}>
                            Esc to cancel · {isMac ? '⌘' : 'Ctrl'}+Enter to save
                        </p>
                    </div>
                ) : (
                    <p style={{
                        fontSize: 12, color: 'var(--text-secondary)',
                        margin: 0, lineHeight: 1.6,
                        whiteSpace: 'pre-wrap',
                        wordBreak: 'break-word', overflowWrap: 'break-word',
                    }}>
                        {comment.comment}
                    </p>
                )}

                {delError && (
                    <p style={{ fontSize: 11, color: 'var(--sev-high-text)', margin: '6px 0 0' }}>{delError}</p>
                )}
            </div>

            <ActionConfirmModal
                open={confirmDel}
                intent="danger"
                title="Delete comment?"
                description="This comment will be permanently removed."
                consequences={[
                    { icon: 'lose', text: 'The comment will be permanently deleted' },
                    { icon: 'neutral', text: 'This action cannot be undone' },
                ]}
                confirmLabel="Delete"
                cancelLabel="Cancel"
                error={delError}
                loading={deleting}
                onConfirm={handleDeleteConfirm}
                onAfterClose={() => onDeleted(comment.id)}
                onCancel={() => setConfirmDel(false)}
                onOpenChange={setConfirmDel}
            />
        </div>
    );
}

// CommentComposer is in FindingCommentComposer.tsx — re-export here for callers.
export { CommentComposer } from './FindingCommentComposer';
