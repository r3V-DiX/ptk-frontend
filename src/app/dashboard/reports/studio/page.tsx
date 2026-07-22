'use client';
// src/app/dashboard/reports/studio/page.tsx
// Studio landing — shows recent drafts; redirects to studio for the latest one.

import React, { useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { FlaskConical, Plus, ArrowRight, FileText, Clock, Lock } from 'lucide-react';
import { loadAllDrafts } from '@/features/reports/store';
import { REPORT_TEMPLATES } from '@/features/reports/templates';
import { useAuth } from '@/contexts/auth-context';

function FeatureLockedScreen({ feature, label }: { feature: string; label: string }) {
    const router = useRouter();
    return (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '60vh', padding: 32, fontFamily: 'var(--font-sans)', textAlign: 'center' }}>
            <div style={{ width: 56, height: 56, borderRadius: 'var(--radius-lg)', backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border-default)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 20 }}>
                <Lock size={24} color="var(--text-muted)" />
            </div>
            <h2 style={{ fontSize: 18, fontWeight: 700, color: 'var(--text-primary)', margin: '0 0 8px', letterSpacing: '-0.01em' }}>
                {label} — Restricted Access
            </h2>
            <p style={{ fontSize: 13, color: 'var(--text-muted)', margin: '0 0 4px', maxWidth: 380 }}>
                This feature is available on paid plans.
            </p>
            <p style={{ fontSize: 12, color: 'var(--text-disabled)', margin: '0 0 24px', maxWidth: 380 }}>
                Contact your administrator to enable <code style={{ fontFamily: 'var(--font-mono)', fontSize: 11, padding: '1px 5px', backgroundColor: 'var(--bg-elevated)', borderRadius: 3 }}>{feature}</code> for your account.
            </p>
            <button
                onClick={() => router.push('/dashboard/reports')}
                style={{ height: 36, padding: '0 20px', fontSize: 12, fontWeight: 600, color: 'var(--text-secondary)', backgroundColor: 'transparent', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-sm)', cursor: 'pointer', fontFamily: 'var(--font-sans)' }}
            >
                Back to Reports
            </button>
        </div>
    );
}

export default function StudioLandingPage() {
    const router = useRouter();
    const { user, hasFeature } = useAuth();
    const isAdmin = user?.role === 'ADMIN';
    const drafts = useMemo(() => loadAllDrafts().slice(0, 10), []);

    if (!isAdmin && !hasFeature('report_builder')) {
        return <FeatureLockedScreen feature="report_builder" label="Report Studio" />;
    }

    return (
        <div style={{ padding: 'clamp(20px, 3vw, 32px)', maxWidth: 780, margin: '0 auto', fontFamily: 'var(--font-sans)' }}>
            {/* Header */}
            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 16, marginBottom: 28 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <div style={{ width: 40, height: 40, borderRadius: 'var(--radius-md)', backgroundColor: 'var(--accent-subtle)', border: '1px solid var(--accent-border)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <FlaskConical size={20} color="var(--accent-primary)" />
                    </div>
                    <div>
                        <h1 style={{ fontSize: 20, fontWeight: 700, color: 'var(--text-primary)', margin: 0, letterSpacing: '-0.02em' }}>Report Studio</h1>
                        <p style={{ fontSize: 12, color: 'var(--text-muted)', margin: '3px 0 0' }}>Professional report editing workspace</p>
                    </div>
                </div>
                <button
                    onClick={() => router.push('/dashboard/reports/builder/new')}
                    style={{ display: 'flex', alignItems: 'center', gap: 6, height: 36, padding: '0 16px', fontSize: 12, fontWeight: 600, color: 'white', backgroundColor: 'var(--accent-primary)', border: '1px solid var(--accent-primary)', borderRadius: 'var(--radius-sm)', cursor: 'pointer', fontFamily: 'var(--font-sans)', flexShrink: 0 }}
                >
                    <Plus size={13} /> New Report
                </button>
            </div>

            {/* Feature highlights */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 10, marginBottom: 28 }}>
                {[
                    { title: 'Three-Panel Layout',  desc: 'Explorer · Editor · Inspector' },
                    { title: 'Resizable Panels',    desc: 'Sizes persist across sessions' },
                    { title: 'Autosave',            desc: 'Real-time save status display' },
                    { title: 'AI Writer',           desc: 'AI-assisted section content'   },
                    { title: 'Outline Navigation',  desc: 'Jump to any section instantly' },
                    { title: 'Keyboard Shortcuts',  desc: 'Ctrl+S, Alt+Tab, and more'     },
                ].map(f => (
                    <div key={f.title} style={{ padding: '12px 14px', backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-sm)' }}>
                        <p style={{ margin: 0, fontSize: 12, fontWeight: 700, color: 'var(--text-primary)' }}>{f.title}</p>
                        <p style={{ margin: '3px 0 0', fontSize: 11, color: 'var(--text-muted)' }}>{f.desc}</p>
                    </div>
                ))}
            </div>

            {/* Recent drafts */}
            <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
                    <Clock size={14} style={{ color: 'var(--text-muted)' }} />
                    <p style={{ margin: 0, fontSize: 12, fontWeight: 700, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                        Recent Drafts
                    </p>
                    <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>({drafts.length})</span>
                </div>

                {drafts.length === 0 ? (
                    <div style={{ padding: '40px 24px', backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-md)', textAlign: 'center' }}>
                        <FileText size={24} style={{ color: 'var(--text-muted)', opacity: 0.4, marginBottom: 12 }} />
                        <p style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)', margin: '0 0 8px' }}>No reports yet</p>
                        <p style={{ fontSize: 12, color: 'var(--text-muted)', margin: '0 0 16px' }}>Create a report from the builder to get started.</p>
                        <button onClick={() => router.push('/dashboard/reports/builder/new')}
                            style={{ display: 'inline-flex', alignItems: 'center', gap: 6, height: 34, padding: '0 16px', fontSize: 12, fontWeight: 600, color: 'white', backgroundColor: 'var(--accent-primary)', border: '1px solid var(--accent-primary)', borderRadius: 'var(--radius-sm)', cursor: 'pointer', fontFamily: 'var(--font-sans)' }}>
                            <Plus size={13} /> Create First Report
                        </button>
                    </div>
                ) : (
                    <div style={{ backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-md)', overflow: 'hidden' }}>
                        {drafts.map((d, idx) => {
                            const template = REPORT_TEMPLATES.find(t => t.id === d.template_id);
                            return (
                                <div
                                    key={d.id}
                                    onClick={() => router.push(`/dashboard/reports/studio/${d.id}`)}
                                    style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 16px', cursor: 'pointer', borderBottom: idx < drafts.length - 1 ? '1px solid var(--border-subtle)' : 'none', transition: 'background 100ms ease' }}
                                    onMouseEnter={e => { e.currentTarget.style.backgroundColor = 'var(--bg-elevated)'; }}
                                    onMouseLeave={e => { e.currentTarget.style.backgroundColor = 'transparent'; }}
                                >
                                    <div style={{ width: 34, height: 34, borderRadius: 'var(--radius-sm)', backgroundColor: template?.bg ?? 'var(--accent-subtle)', border: `1px solid ${template?.border ?? 'var(--accent-border)'}`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, fontSize: 16 }}>
                                        {template?.icon ?? '📄'}
                                    </div>
                                    <div style={{ flex: 1, minWidth: 0 }}>
                                        <p style={{ margin: 0, fontSize: 13, fontWeight: 600, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{d.name}</p>
                                        <p style={{ margin: '2px 0 0', fontSize: 10, color: 'var(--text-muted)' }}>
                                            {template?.label ?? d.template_id} · {d.sections.filter(s => s.enabled).length} sections · Updated {new Date(d.updated_at).toLocaleDateString()}
                                        </p>
                                    </div>
                                    <span style={{ fontSize: 9, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', padding: '2px 7px', borderRadius: 'var(--radius-pill)', backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border-default)', color: 'var(--text-muted)', flexShrink: 0 }}>
                                        {d.status.replace('_', ' ')}
                                    </span>
                                    <ArrowRight size={14} style={{ color: 'var(--text-muted)', flexShrink: 0 }} />
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>
        </div>
    );
}
