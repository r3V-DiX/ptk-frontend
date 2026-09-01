'use client';

import React from 'react';
import { Target, Play, Sparkles, FileText, ArrowRight, CheckCircle2 } from 'lucide-react';
import { FadeUp, StaggerChildren, useTilt } from './motion';

const STEPS = [
  {
    num: '01',
    icon: Target,
    title: 'Scope & Map Perimeter',
    body: 'Add apex domains, single IPs, or CIDRs. Subdomain Scanner passively uncovers subdomains, shadow IT, and cloud assets across 40+ sources without alerting target firewalls.',
    preview: {
      tag: 'Passive Recon',
      label: 'example.com',
      detail: '+14 subdomains mapped',
      color: 'var(--mk-accent)',
    },
    accent: false,
  },
  {
    num: '02',
    icon: Play,
    title: 'Run 20+ Security Tools',
    body: 'Pick automated presets or individual engines. Smart Celery queues dispatch fast tools first, queue deep CVE templates, and scan up to 500 targets in parallel.',
    preview: {
      tag: 'Celery Distributed',
      label: 'Port Scanner · Vuln Scanner · HTTP Prober',
      detail: 'Smart batching active',
      color: '#10B981',
    },
    accent: false,
  },
  {
    num: '03',
    icon: Sparkles,
    title: 'AI Correlates & Explains',
    body: 'Raw terminal dumps and XML logs are automatically translated into plain-language root causes, CVSS v3.1 exploitability vectors, and attack blast radius assessments.',
    preview: {
      tag: 'AI Intelligence',
      label: 'Root Cause & Blast Radius',
      detail: 'Remediation pre-computed',
      color: '#6366F1',
    },
    accent: true,
    badge: 'AI LAYER',
  },
  {
    num: '04',
    icon: FileText,
    title: 'Export Executive Deliverables',
    body: 'Assemble white-label PDF assessments, technical CSV exports, and copy-paste remediation commands. Share audit-ready deliverables with clients in seconds.',
    preview: {
      tag: 'Report Studio',
      label: 'Executive Summary PDF',
      detail: 'White-label branded',
      color: '#EC4899',
    },
    accent: false,
  },
];

function StepCard({ step, i }: { step: typeof STEPS[number]; i: number }) {
  const Icon = step.icon;
  const isLast = i === STEPS.length - 1;
  const { ref, onMouseMove, onMouseLeave } = useTilt(4);

  return (
    <div
      ref={ref}
      onMouseMove={onMouseMove}
      style={{
        background: step.accent
          ? 'linear-gradient(165deg, rgba(99,102,241,0.08) 0%, rgba(99,102,241,0.02) 100%)'
          : 'var(--mk-bg-card)',
        border: step.accent ? '1px solid var(--mk-accent-border)' : '1px solid var(--mk-border)',
        borderRadius: 'var(--mk-radius-lg)',
        padding: '24px 22px',
        position: 'relative',
        boxShadow: step.accent ? '0 0 0 1px rgba(99,102,241,0.1), var(--mk-shadow-md)' : 'var(--mk-shadow-sm)',
        transition: 'transform 0.2s ease, box-shadow 0.2s ease, border-color 0.2s ease',
        willChange: 'transform',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
      }}
      onMouseEnter={e => {
        if (!step.accent) {
          e.currentTarget.style.borderColor = 'var(--mk-accent-border)';
          e.currentTarget.style.boxShadow = 'var(--mk-shadow-md)';
        }
      }}
      onMouseLeave={e => {
        onMouseLeave();
        if (!step.accent) {
          e.currentTarget.style.borderColor = 'var(--mk-border)';
          e.currentTarget.style.boxShadow = 'var(--mk-shadow-sm)';
        }
      }}
    >
      <div>
        {/* Step number + Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <div style={{
              width: 28, height: 28, borderRadius: '50%', flexShrink: 0,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              background: step.accent ? 'var(--mk-accent)' : 'var(--mk-bg-elevated)',
              border: step.accent ? 'none' : '1px solid var(--mk-border-strong)',
              fontFamily: 'var(--mk-font-sans)', fontSize: 11, fontWeight: 700,
              color: step.accent ? '#fff' : 'var(--mk-text-sub)',
            }}>
              {step.num}
            </div>
            <span style={{
              fontFamily: 'var(--mk-font-sans)', fontSize: 11, fontWeight: 700,
              color: step.preview.color, textTransform: 'uppercase', letterSpacing: '0.06em',
            }}>
              {step.preview.tag}
            </span>
          </div>

          <div style={{
            width: 32, height: 32,
            border: step.accent ? '1px solid var(--mk-accent-border)' : '1px solid var(--mk-border)',
            background: step.accent ? 'rgba(99,102,241,0.1)' : 'var(--mk-bg-elevated)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            borderRadius: 8,
          }}>
            <Icon size={16} color={step.accent ? 'var(--mk-accent)' : 'var(--mk-text-muted)'} />
          </div>
        </div>

        {step.badge && (
          <div style={{
            display: 'inline-flex', alignItems: 'center', gap: 5,
            background: 'var(--mk-accent-dim)', border: '1px solid var(--mk-accent-border)',
            borderRadius: 'var(--mk-radius-sm)', padding: '3px 8px', marginBottom: 10,
            fontFamily: 'var(--mk-font-sans)', fontSize: 9, fontWeight: 700,
            color: 'var(--mk-accent-text)', letterSpacing: '0.08em',
          }}>
            ✦ {step.badge}
          </div>
        )}

        <h3 style={{
          fontSize: 15, color: 'var(--mk-text)', marginBottom: 8,
          fontFamily: 'var(--mk-font-sans)', fontWeight: 700, lineHeight: 1.3,
        }}>
          {step.title}
        </h3>

        <p style={{
          fontFamily: 'var(--mk-font-sans)', fontSize: 13, lineHeight: 1.65,
          color: 'var(--mk-text-muted)', margin: '0 0 16px 0',
        }}>
          {step.body}
        </p>
      </div>

      {/* Mini Visual Badge */}
      <div style={{
        background: 'var(--mk-bg-elevated)',
        border: '1px solid var(--mk-border-dim)',
        borderRadius: 8,
        padding: '10px 12px',
        marginTop: 'auto',
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ fontFamily: 'var(--mk-font-mono)', fontSize: 11, fontWeight: 600, color: 'var(--mk-text)' }}>
            {step.preview.label}
          </span>
          <span style={{ width: 6, height: 6, borderRadius: '50%', background: step.preview.color }} />
        </div>
        <div style={{ fontFamily: 'var(--mk-font-sans)', fontSize: 10, color: 'var(--mk-text-sub)', marginTop: 2 }}>
          {step.preview.detail}
        </div>
      </div>
    </div>
  );
}

export default function HowItWorks() {
  return (
    <section
      id="workflow"
      className="mk-section"
      style={{
        background: 'var(--mk-bg)',
        borderTop: '1px solid var(--mk-border)',
        borderBottom: '1px solid var(--mk-border)',
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      <div className="mk-container" style={{ position: 'relative', zIndex: 1 }}>
        <FadeUp style={{ maxWidth: 880, marginBottom: 28 }}>
          <div className="mk-label">The Core Workflow</div>
          <h2 style={{
            fontFamily: 'var(--mk-font-sans)', fontWeight: 800,
            fontSize: 'clamp(22px, 2.7vw, 34px)', color: 'var(--mk-text)',
            marginBottom: 10, letterSpacing: '-0.025em', lineHeight: 1.2,
          }}>
            From target to actionable report in four steps.
          </h2>
          <p style={{ fontFamily: 'var(--mk-font-sans)', fontSize: 15, color: 'var(--mk-text-muted)', lineHeight: 1.7, margin: 0, maxWidth: 680 }}>
            One unified pipeline that replaces manual terminal chains, scattered notes, and hours spent formatting assessment reports.
          </p>
        </FadeUp>

        <StaggerChildren stagger={100} style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(4, 1fr)',
          gap: 16,
          position: 'relative',
        }} className="mk-steps-grid">
          {STEPS.map((step, i) => <StepCard key={step.num} step={step} i={i} />)}
        </StaggerChildren>
      </div>

      <style>{`
        @media (max-width: 1100px) {
          .mk-steps-grid { grid-template-columns: repeat(2, 1fr) !important; gap: 16px !important; }
        }
        @media (max-width: 640px) {
          .mk-steps-grid { grid-template-columns: 1fr !important; }
        }
      `}</style>
    </section>
  );
}
