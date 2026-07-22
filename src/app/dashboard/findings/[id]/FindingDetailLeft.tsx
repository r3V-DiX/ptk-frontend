'use client';
// src/app/dashboard/findings/[id]/FindingDetailLeft.tsx
// Left column: description, AI fix, evidence, notes.

import React, { useState } from 'react';
import { FileText, Sparkles, Code, MessageSquare } from 'lucide-react';
import type { Finding } from '@/lib/types/index';
import { findingsAPI } from '@/features/findings/services/findings.service';
import { AIAnalysisPanel } from '@/components/investigation/AIAnalysisPanel';

interface Props {
    finding:   Finding;
    findingId: string;
    status:    Finding['status'];
}

const CardHeader = ({ icon, title, right }: { icon: React.ReactNode; title: string; right?: React.ReactNode }) => (
    <div style={{ padding: '14px 20px', borderBottom: '1px solid var(--border-default)', background: 'var(--bg-elevated)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {icon}
            <span style={{ fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--text-muted)' }}>{title}</span>
        </div>
        {right}
    </div>
);

const card: React.CSSProperties = {
    background:    'var(--bg-card)',
    border:        '1px solid var(--border-default)',
    borderRadius:  'var(--radius-md)',
    overflow:      'hidden',
    marginBottom:  20,
};

function renderDescription(desc: string) {
    if (desc.length <= 200) return <p style={{ fontSize: 14, color: 'var(--text-secondary)', lineHeight: 1.8, margin: 0 }}>{desc}</p>;
    const paras = desc.split(/\.\s+/).filter(Boolean);
    return (
        <div>
            {paras.map((p, i) => (
                <p key={i} style={{ fontSize: 14, color: 'var(--text-secondary)', lineHeight: 1.8, margin: '0 0 12px' }}>
                    {p}{!p.endsWith('.') ? '.' : ''}
                </p>
            ))}
        </div>
    );
}

export default function FindingDetailLeft({ finding, findingId, status }: Props) {
    const [notes,       setNotes]       = useState(finding.notes ?? '');
    const [savingNotes, setSavingNotes] = useState(false);
    const [notesSaved,  setNotesSaved]  = useState(false);

    const saveNotes = async () => {
        setSavingNotes(true);
        try {
            await findingsAPI.update(findingId, { notes });
            setNotesSaved(true);
            setTimeout(() => setNotesSaved(false), 1500);
        } finally {
            setSavingNotes(false);
        }
    };

    const raw        = finding.ai_remediation as Record<string, unknown> | null;
    const initialAI  = raw && !raw.__error__ ? (raw as unknown as Parameters<typeof AIAnalysisPanel>[0]['initialData']) : null;

    return (
        <div>
            {/* Card 1 — Description */}
            <div style={card}>
                <CardHeader icon={<FileText size={12} color="var(--text-muted)" />} title="Description" />
                <div style={{ padding: 20 }}>
                    {finding.description
                        ? renderDescription(finding.description)
                        : <p style={{ fontSize: 13, color: 'var(--text-muted)', fontStyle: 'italic', margin: 0 }}>No description available.</p>
                    }
                </div>
            </div>

            {/* Card 2 — AI Fix */}
            {status !== 'false_positive' && (
                <div style={card}>
                    <CardHeader
                        icon={<Sparkles size={12} color="var(--accent-primary)" />}
                        title="AI Fix Recommendation"
                        right={<span style={{ fontSize: 10, color: 'var(--text-muted)', fontStyle: 'italic' }}>Powered by Pentoolkit AI</span>}
                    />
                    <div style={{ padding: 20 }}>
                        <AIAnalysisPanel findingId={findingId} initialData={initialAI} />
                    </div>
                </div>
            )}

            {/* Card 3 — Evidence */}
            {finding.evidence && (
                <div style={card}>
                    <CardHeader icon={<Code size={12} color="var(--text-muted)" />} title="Evidence" />
                    <div style={{ padding: '16px 20px' }}>
                        <pre style={{ background: 'var(--bg-primary)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-sm)', padding: '16px 20px', fontFamily: 'var(--font-mono)', fontSize: 12, color: 'var(--text-primary)', lineHeight: 1.7, overflowX: 'auto', whiteSpace: 'pre-wrap', wordBreak: 'break-all', maxHeight: 400, overflowY: 'auto', margin: 0 }}>
                            {finding.evidence}
                        </pre>
                    </div>
                </div>
            )}

            {/* Card 4 — Notes */}
            <div style={card}>
                <CardHeader icon={<MessageSquare size={12} color="var(--text-muted)" />} title="Notes" />
                <div style={{ padding: 20 }}>
                    {finding.notes && (
                        <p style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.7, margin: '0 0 12px' }}>{finding.notes}</p>
                    )}
                    <textarea
                        value={notes}
                        onChange={e => setNotes(e.target.value)}
                        placeholder="Add notes about this finding…"
                        style={{ width: '100%', minHeight: 80, padding: '10px 12px', background: 'var(--bg-elevated)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-sm)', fontSize: 13, fontFamily: 'var(--font-sans)', color: 'var(--text-primary)', resize: 'vertical', outline: 'none', boxSizing: 'border-box' }}
                    />
                    <button
                        onClick={saveNotes}
                        disabled={savingNotes}
                        style={{ marginTop: 8, height: 30, padding: '0 14px', borderRadius: 'var(--radius-sm)', border: 'none', background: notesSaved ? 'var(--status-success-bg)' : 'var(--accent-primary)', color: notesSaved ? 'var(--status-success)' : 'var(--text-inverse)', fontSize: 12, fontWeight: 600, cursor: savingNotes ? 'not-allowed' : 'pointer', fontFamily: 'var(--font-sans)', opacity: savingNotes ? 0.7 : 1 }}
                    >
                        {notesSaved ? 'Saved ✓' : savingNotes ? 'Saving…' : 'Save Notes'}
                    </button>
                </div>
            </div>
        </div>
    );
}
