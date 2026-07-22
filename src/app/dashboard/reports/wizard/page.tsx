'use client';
// src/app/dashboard/reports/wizard/page.tsx
// Report Generation Wizard — 6-step guided workflow.
// Entry: /dashboard/reports/wizard?scan=<scanId>&target=<target>

import React, { Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { ChevronLeft, ChevronRight, X, Wand2, Lock } from 'lucide-react';
import { useAuth } from '@/contexts/auth-context';
import {
    useWizard,
    WIZARD_STEPS,
    STEP_LABELS,
    STEP_NUMBERS,
    type WizardStep,
} from '@/features/reports/hooks/useWizard';
import { StepSource }   from '@/features/reports/components/wizard/StepSource';
import { StepFindings } from '@/features/reports/components/wizard/StepFindings';
import { StepTemplate } from '@/features/reports/components/wizard/StepTemplate';
import { StepOptions }  from '@/features/reports/components/wizard/StepOptions';
import { StepPreview }  from '@/features/reports/components/wizard/StepPreview';
import { StepExport }   from '@/features/reports/components/wizard/StepExport';
import type { ReportTemplateId } from '@/features/reports/types';

// ── Wizard inner (needs useSearchParams) ─────────────────────────────────────

function WizardInner() {
    const router       = useRouter();
    const searchParams = useSearchParams();
    const initScanId   = searchParams.get('scan')   ?? undefined;
    const initTarget   = searchParams.get('target') ?? undefined;

    const wizard = useWizard(initScanId, initTarget);

    const {
        step, stepIndex, totalSteps, state, filteredFindings, includedCount, canProceed,
        goNext, goPrev,
        setSource, setFindings, toggleFinding, toggleAllFindings,
        setSeverityFilter, setFindingSearch,
        setTemplateId, setReportName, setIncludeAISummary,
        buildDoc, setDoc,
    } = wizard;

    // ── Step content ──────────────────────────────────────────────────────────

    function renderStep() {
        switch (step) {
            case 'source':
                return (
                    <StepSource
                        state={state}
                        onSelect={(scanId, target) => setSource(scanId, target, 'scan')}
                    />
                );
            case 'findings':
                return (
                    <StepFindings
                        state={state}
                        filteredFindings={filteredFindings}
                        includedCount={includedCount}
                        onSetFindings={setFindings}
                        onToggle={toggleFinding}
                        onToggleAll={toggleAllFindings}
                        onSeverityFilter={setSeverityFilter}
                        onSearch={setFindingSearch}
                    />
                );
            case 'template':
                return (
                    <StepTemplate
                        state={state}
                        onSelect={(id: ReportTemplateId) => setTemplateId(id)}
                    />
                );
            case 'options':
                return (
                    <StepOptions
                        state={state}
                        onNameChange={setReportName}
                        onToggleAI={setIncludeAISummary}
                    />
                );
            case 'preview':
                return (
                    <StepPreview
                        state={state}
                        doc={state.doc}
                        onBuildDoc={buildDoc}
                        onSetDoc={setDoc}
                    />
                );
            case 'export':
                return <StepExport doc={state.doc} />;
        }
    }

    return (
        <div style={{
            maxWidth: 680, margin: '0 auto',
            padding: 'clamp(16px, 3vw, 28px)',
            fontFamily: 'var(--font-sans)',
        }}>
            {/* ── Header ─────────────────────────────────────────────── */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <div style={{ width: 34, height: 34, borderRadius: 'var(--radius-md)', backgroundColor: 'var(--accent-subtle)', border: '1px solid var(--accent-border)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <Wand2 size={16} color="var(--accent-primary)" />
                    </div>
                    <div>
                        <p style={{ margin: 0, fontSize: 16, fontWeight: 700, color: 'var(--text-primary)', letterSpacing: '-0.01em' }}>
                            Report Wizard
                        </p>
                        <p style={{ margin: 0, fontSize: 11, color: 'var(--text-muted)' }}>
                            {STEP_NUMBERS[step]} of {totalSteps} — {STEP_LABELS[step]}
                        </p>
                    </div>
                </div>
                <button
                    onClick={() => router.push('/dashboard/reports')}
                    title="Cancel"
                    style={{ width: 30, height: 30, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'none', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-sm)', cursor: 'pointer', color: 'var(--text-muted)' }}
                >
                    <X size={14} />
                </button>
            </div>

            {/* ── Progress bar ───────────────────────────────────────── */}
            <div style={{ marginBottom: 24 }}>
                {/* Step pills */}
                <div style={{ display: 'flex', gap: 4, marginBottom: 8, overflow: 'hidden' }}>
                    {WIZARD_STEPS.map((s: WizardStep) => {
                        const idx      = WIZARD_STEPS.indexOf(s);
                        const done     = idx < stepIndex;
                        const current  = s === step;
                        return (
                            <div
                                key={s}
                                style={{ flex: 1, height: 3, borderRadius: 2, backgroundColor: done || current ? 'var(--accent-primary)' : 'var(--border-default)', transition: 'background 200ms', opacity: current ? 1 : done ? 0.7 : 0.35 }}
                            />
                        );
                    })}
                </div>
                {/* Step labels (desktop) */}
                <div style={{ display: 'flex', gap: 4 }}>
                    {WIZARD_STEPS.map((s: WizardStep) => {
                        const idx     = WIZARD_STEPS.indexOf(s);
                        const done    = idx < stepIndex;
                        const current = s === step;
                        return (
                            <div key={s} style={{ flex: 1, textAlign: 'center' }}>
                                <span style={{ fontSize: 9, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: current ? 'var(--accent-primary)' : done ? 'var(--text-secondary)' : 'var(--text-muted)' }}>
                                    {STEP_LABELS[s]}
                                </span>
                            </div>
                        );
                    })}
                </div>
            </div>

            {/* ── Step content ───────────────────────────────────────── */}
            <div style={{ backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-lg)', padding: 24, marginBottom: 16 }}>
                {renderStep()}
            </div>

            {/* ── Navigation ─────────────────────────────────────────── */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <button
                    onClick={goPrev}
                    disabled={stepIndex === 0}
                    style={{ display: 'flex', alignItems: 'center', gap: 6, height: 36, padding: '0 16px', fontSize: 12, fontWeight: 600, color: 'var(--text-secondary)', backgroundColor: 'transparent', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-sm)', cursor: stepIndex === 0 ? 'not-allowed' : 'pointer', opacity: stepIndex === 0 ? 0.4 : 1, fontFamily: 'var(--font-sans)' }}
                >
                    <ChevronLeft size={14} /> Back
                </button>

                <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                    {STEP_NUMBERS[step]} / {totalSteps}
                </span>

                {step !== 'export' ? (
                    <button
                        onClick={goNext}
                        disabled={!canProceed}
                        style={{ display: 'flex', alignItems: 'center', gap: 6, height: 36, padding: '0 20px', fontSize: 12, fontWeight: 600, color: 'white', backgroundColor: canProceed ? 'var(--accent-primary)' : 'var(--bg-elevated)', border: `1px solid ${canProceed ? 'var(--accent-primary)' : 'var(--border-default)'}`, borderRadius: 'var(--radius-sm)', cursor: canProceed ? 'pointer' : 'not-allowed', fontFamily: 'var(--font-sans)', transition: 'all 100ms' }}
                    >
                        Continue <ChevronRight size={14} />
                    </button>
                ) : (
                    <button
                        onClick={() => router.push('/dashboard/reports')}
                        style={{ display: 'flex', alignItems: 'center', gap: 6, height: 36, padding: '0 20px', fontSize: 12, fontWeight: 600, color: 'var(--text-secondary)', backgroundColor: 'transparent', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-sm)', cursor: 'pointer', fontFamily: 'var(--font-sans)' }}
                    >
                        Done
                    </button>
                )}
            </div>
        </div>
    );
}

// ── Feature gate ─────────────────────────────────────────────────────────────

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

// ── Page export ───────────────────────────────────────────────────────────────

export default function ReportWizardPage() {
    const { user, hasFeature } = useAuth();
    const isAdmin = user?.role === 'ADMIN';

    if (!isAdmin && !hasFeature('report_wizard')) {
        return <FeatureLockedScreen feature="report_wizard" label="Report Wizard" />;
    }

    return (
        <Suspense fallback={
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '60vh', fontFamily: 'var(--font-sans)', fontSize: 13, color: 'var(--text-muted)' }}>
                Loading wizard…
            </div>
        }>
            <WizardInner />
        </Suspense>
    );
}
