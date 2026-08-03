'use client';
// src/components/findings/FindingCommentComposer.tsx
// Comment composer — textarea + submit button for adding new comments.

import React, { useState, useRef } from 'react';
import { Loader2, Send } from 'lucide-react';
import type { FindingComment } from '@/lib/types/index';
import { findingsAPI } from '@/features/findings/services/findings.service';
import { CommentAvatar, extractCommentError } from './FindingCommentItem';

interface Props {
    findingId:        string;
    currentUserName:  string | null;
    currentUserEmail: string | null;
    onAdded:          (c: FindingComment) => void;
}

export function CommentComposer({ findingId, currentUserName, currentUserEmail, onAdded }: Props) {
    const [text,        setText]        = useState('');
    const [submitting,  setSubmitting]  = useState(false);
    const [submitError, setSubmitError] = useState<string | null>(null);
    const textareaRef = useRef<HTMLTextAreaElement>(null);

    const canSubmit = text.trim().length > 0 && !submitting;
    const isMac = typeof navigator !== 'undefined' && navigator.platform?.includes('Mac');

    const handleSubmit = async () => {
        const trimmed = text.trim();
        if (!trimmed) return;
        setSubmitting(true);
        setSubmitError(null);
        try {
            const comment = await findingsAPI.addComment(findingId, { comment: trimmed });
            onAdded(comment);
            setText('');
            textareaRef.current?.focus();
        } catch (err) {
            setSubmitError(extractCommentError(err));
            // Text is preserved on failure — do not clear.
        } finally {
            setSubmitting(false);
        }
    };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
        if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
            e.preventDefault();
            if (canSubmit) handleSubmit();
        }
    };

    return (
        <div style={{ padding: '10px 14px', borderTop: '1px solid var(--border-default)', background: 'var(--bg-card)' }}>
            <div style={{ display: 'flex', gap: 8, alignItems: 'flex-start' }}>
                <CommentAvatar name={currentUserName} email={currentUserEmail} size={26} />
                <div style={{ flex: 1, minWidth: 0 }}>
                    <textarea
                        ref={textareaRef}
                        value={text}
                        onChange={e => { setText(e.target.value); setSubmitError(null); }}
                        onKeyDown={handleKeyDown}
                        disabled={submitting}
                        placeholder="Write a comment…"
                        rows={2}
                        style={{
                            width: '100%', boxSizing: 'border-box',
                            padding: '8px 10px',
                            background: 'var(--bg-elevated)',
                            border: '1px solid var(--border-default)',
                            borderRadius: 'var(--radius-sm)',
                            fontSize: 12, fontFamily: 'var(--font-sans)',
                            color: 'var(--text-primary)',
                            resize: 'vertical', outline: 'none', lineHeight: 1.5,
                            transition: 'border-color 0.15s',
                        }}
                        onFocus={e => (e.currentTarget as HTMLElement).style.borderColor = 'var(--accent-border)'}
                        onBlur={e => (e.currentTarget as HTMLElement).style.borderColor = 'var(--border-default)'}
                    />
                    {submitError && (
                        <p style={{ fontSize: 11, color: 'var(--sev-high-text)', margin: '4px 0 0' }}>
                            {submitError}
                        </p>
                    )}
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 6 }}>
                        <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>
                            {isMac ? '⌘' : 'Ctrl'}+Enter to submit
                        </span>
                        <button
                            onClick={handleSubmit}
                            disabled={!canSubmit}
                            style={{
                                height: 28, padding: '0 12px',
                                borderRadius: 'var(--radius-sm)',
                                background: canSubmit ? 'var(--accent-primary)' : 'var(--bg-elevated)',
                                color: canSubmit ? 'var(--text-inverse)' : 'var(--text-muted)',
                                border: canSubmit ? 'none' : '1px solid var(--border-default)',
                                fontSize: 11, fontWeight: 600,
                                cursor: canSubmit ? 'pointer' : 'not-allowed',
                                fontFamily: 'var(--font-sans)',
                                display: 'inline-flex', alignItems: 'center', gap: 5,
                                transition: 'all 0.15s',
                            }}
                        >
                            {submitting
                                ? <Loader2 size={11} style={{ animation: 'ptk-spin 0.75s linear infinite' }} />
                                : <Send size={11} />
                            }
                            {submitting ? 'Posting…' : 'Comment'}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
