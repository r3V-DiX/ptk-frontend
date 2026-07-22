'use client';
// src/app/dashboard/reports/builder/new/page.tsx
// New report creation wizard: name → template → create → redirect to builder.

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { FileText, ArrowRight, ArrowLeft, Lock } from 'lucide-react';
import { ReportTemplateGrid } from '@/features/reports/components/ReportTemplateGrid';
import { createReport } from '@/features/reports/store';
import type { ReportTemplateId } from '@/features/reports/types';
import { useAuth } from '@/contexts/auth-context';

type Step = 'name' | 'template' | 'confirm';

export default function NewReportPage() {
    const router = useRouter();
    const { user, hasFeature } = useAuth();
    const isAdmin = user?.role === 'ADMIN';

    if (!isAdmin && !hasFeature('report_builder')) {
        return (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '60vh', padding: 32, fontFamily: 'var(--font-sans)', textAlign: 'center' }}>
                <div style={{ width: 56, height: 56, borderRadius: 'var(--radius-lg)', backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border-default)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 20 }}>
                    <Lock size={24} color="var(--text-muted)" />
                </div>
                <h2 style={{ fontSize: 18, fontWeight: 700, color: 'var(--text-primary)', margin: '0 0 8px', letterSpacing: '-0.01em' }}>
                    Report Builder — Restricted Access
                </h2>
                <p style={{ fontSize: 13, color: 'var(--text-muted)', margin: '0 0 4px', maxWidth: 380 }}>
                    This feature is available on paid plans.
                </p>
                <p style={{ fontSize: 12, color: 'var(--text-disabled)', margin: '0 0 24px', maxWidth: 380 }}>
                    Contact your administrator to enable <code style={{ fontFamily: 'var(--font-mono)', fontSize: 11, padding: '1px 5px', backgroundColor: 'var(--bg-elevated)', borderRadius: 3 }}>report_builder</code> for your account.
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
    const [step,       setStep]       = useState<Step>('name');
    const [name,       setName]       = useState('');
    const [templateId, setTemplateId] = useState<ReportTemplateId | null>(null);
    const [creating,   setCreating]   = useState(false);

    const canNext = step === 'name' ? name.trim().length > 0 : step === 'template' ? templateId !== null : true;

    const handleNext = () => {
        if (step === 'name')     { setStep('template'); return; }
        if (step === 'template') { setStep('confirm');  return; }
    };

    const handleCreate = () => {
        if (!name.trim() || !templateId) return;
        setCreating(true);
        const doc = createReport(name.trim(), templateId);
        router.push(`/dashboard/reports/builder/${doc.id}`);
    };

    return (
        <div style={{ padding: 'clamp(20px, 4vw, 40px)', maxWidth: 860, margin: '0 auto', fontFamily: 'var(--font-sans)' }}>
            {/* Header */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 32 }}>
                <div style={{ width: 36, height: 36, borderRadius: 'var(--radius-sm)', backgroundColor: 'var(--accent-subtle)', border: '1px solid var(--accent-border)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <FileText size={18} color="var(--accent-primary)" />
                </div>
                <div>
                    <h1 style={{ fontSize: 18, fontWeight: 700, color: 'var(--text-primary)', margin: 0, letterSpacing: '-0.02em' }}>New Report</h1>
                    <p style={{ fontSize: 12, color: 'var(--text-muted)', margin: 0 }}>Create a professional security assessment report</p>
                </div>
            </div>

            {/* Stepper */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 28 }}>
                {(['name', 'template', 'confirm'] as Step[]).map((s, i) => {
                    const done    = ['name', 'template', 'confirm'].indexOf(step) > i;
                    const current = step === s;
                    return (
                        <React.Fragment key={s}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                                <div style={{
                                    width: 22, height: 22, borderRadius: '50%', fontSize: 10, fontWeight: 700,
                                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                                    backgroundColor: done || current ? 'var(--accent-primary)' : 'var(--bg-elevated)',
                                    color: done || current ? 'white' : 'var(--text-muted)',
                                    border: `1px solid ${done || current ? 'var(--accent-primary)' : 'var(--border-default)'}`,
                                }}>
                                    {done ? '✓' : i + 1}
                                </div>
                                <span style={{ fontSize: 11, fontWeight: current ? 600 : 400, color: current ? 'var(--text-primary)' : 'var(--text-muted)', textTransform: 'capitalize' }}>
                                    {s === 'name' ? 'Name' : s === 'template' ? 'Template' : 'Create'}
                                </span>
                            </div>
                            {i < 2 && <div style={{ flex: 1, height: 1, backgroundColor: 'var(--border-subtle)', maxWidth: 40 }} />}
                        </React.Fragment>
                    );
                })}
            </div>

            {/* Step: Name */}
            {step === 'name' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                    <div>
                        <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 6 }}>Report Name</label>
                        <input
                            type="text"
                            value={name}
                            onChange={e => setName(e.target.value)}
                            onKeyDown={e => e.key === 'Enter' && canNext && handleNext()}
                            placeholder="e.g. Q4 2025 Web Application Assessment"
                            autoFocus
                            style={{
                                width: '100%', height: 40, padding: '0 14px', fontSize: 14,
                                fontFamily: 'var(--font-sans)', backgroundColor: 'var(--bg-elevated)',
                                border: '1px solid var(--border-default)', borderRadius: 'var(--radius-sm)',
                                color: 'var(--text-primary)', outline: 'none', boxSizing: 'border-box',
                            }}
                        />
                    </div>
                    <p style={{ fontSize: 11, color: 'var(--text-muted)', margin: 0 }}>
                        You can change this name later in the builder.
                    </p>
                </div>
            )}

            {/* Step: Template */}
            {step === 'template' && (
                <div>
                    <p style={{ fontSize: 12, color: 'var(--text-secondary)', margin: '0 0 16px' }}>
                        Choose a template to configure the default section layout. You can reorder or disable sections in the builder.
                    </p>
                    <ReportTemplateGrid
                        selected={templateId}
                        onSelect={id => setTemplateId(id)}
                    />
                </div>
            )}

            {/* Step: Confirm */}
            {step === 'confirm' && templateId && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                    <div style={{ padding: '20px 22px', backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-md)' }}>
                        <Row label="Report Name" value={name} />
                        <Row label="Template"    value={templateId.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())} />
                    </div>
                    <p style={{ fontSize: 11, color: 'var(--text-muted)', margin: 0 }}>
                        The report will be saved as a draft. You can link scans and targets inside the builder.
                    </p>
                </div>
            )}

            {/* Navigation */}
            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 28 }}>
                <button
                    onClick={() => {
                        if (step === 'template') { setStep('name'); return; }
                        if (step === 'confirm')  { setStep('template'); return; }
                        router.push('/dashboard/reports');
                    }}
                    style={{ display: 'flex', alignItems: 'center', gap: 6, height: 36, padding: '0 16px', fontSize: 12, fontWeight: 500, color: 'var(--text-secondary)', backgroundColor: 'transparent', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-sm)', cursor: 'pointer', fontFamily: 'var(--font-sans)' }}>
                    <ArrowLeft size={14} />
                    {step === 'name' ? 'Cancel' : 'Back'}
                </button>
                {step !== 'confirm' ? (
                    <button
                        onClick={handleNext}
                        disabled={!canNext}
                        style={{ display: 'flex', alignItems: 'center', gap: 6, height: 36, padding: '0 20px', fontSize: 12, fontWeight: 600, color: 'white', backgroundColor: canNext ? 'var(--accent-primary)' : 'var(--bg-elevated)', border: `1px solid ${canNext ? 'var(--accent-primary)' : 'var(--border-default)'}`, borderRadius: 'var(--radius-sm)', cursor: canNext ? 'pointer' : 'not-allowed', fontFamily: 'var(--font-sans)', opacity: canNext ? 1 : 0.5 }}>
                        Next
                        <ArrowRight size={14} />
                    </button>
                ) : (
                    <button
                        onClick={handleCreate}
                        disabled={creating || !canNext}
                        style={{ display: 'flex', alignItems: 'center', gap: 6, height: 36, padding: '0 20px', fontSize: 12, fontWeight: 600, color: 'white', backgroundColor: 'var(--accent-primary)', border: '1px solid var(--accent-primary)', borderRadius: 'var(--radius-sm)', cursor: creating ? 'not-allowed' : 'pointer', fontFamily: 'var(--font-sans)', opacity: creating ? 0.7 : 1 }}>
                        {creating ? 'Creating…' : 'Create Report'}
                        {!creating && <ArrowRight size={14} />}
                    </button>
                )}
            </div>
        </div>
    );
}

function Row({ label, value }: { label: string; value: string }) {
    return (
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '6px 0', borderBottom: '1px solid var(--border-subtle)' }}>
            <span style={{ fontSize: 10, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em', width: 100, flexShrink: 0 }}>{label}</span>
            <span style={{ fontSize: 12, color: 'var(--text-primary)', fontWeight: 600 }}>{value}</span>
        </div>
    );
}
