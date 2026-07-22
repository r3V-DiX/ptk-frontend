'use client';

import { Target, Play, Sparkles, Flag } from 'lucide-react';
import { FadeUp, StaggerChildren, useTilt } from './motion';

const STEPS = [
  {
    num: '01',
    icon: Target,
    title: 'Define what you\'re protecting',
    body: 'Add domains, IPs, or CIDR ranges as targets. Organize subdomains under parent domains. PTK tracks your entire attack surface across every scan.',
    accent: false,
  },
  {
    num: '02',
    icon: Play,
    title: 'Scan with 20+ professional tools',
    body: 'Choose a preset or pick specific tools. Run single scans, bulk scan 500 targets at once, or schedule recurring checks automatically with cron.',
    accent: false,
  },
  {
    num: '03',
    icon: Sparkles,
    title: 'AI explains every finding',
    body: 'Every scan automatically generates a plain-language briefing — what was found, why it matters, and exactly what to fix first. No digging required.',
    accent: true,
    badge: 'AI LAYER',
  },
  {
    num: '04',
    icon: Flag,
    title: 'Fix and track progress',
    body: 'Get copy-paste fix instructions per finding. Mark findings as resolved. Watch your security score improve over time. Export professional reports.',
    accent: false,
  },
];

function StepCard({ step, i }: { step: typeof STEPS[number]; i: number }) {
  const Icon = step.icon;
  const isLast = i === STEPS.length - 1;
  const { ref, onMouseMove, onMouseLeave } = useTilt(5);
  return (
    <div
      ref={ref}
      onMouseMove={onMouseMove}
      onMouseLeave={onMouseLeave}
      style={{
        background: step.accent
          ? 'linear-gradient(160deg, rgba(99,102,241,0.07) 0%, rgba(99,102,241,0.03) 100%)'
          : 'var(--mk-bg-card)',
        border: step.accent ? '1px solid var(--mk-accent-border)' : '1px solid var(--mk-border)',
        borderRadius: 'var(--mk-radius-lg)',
        padding: '28px 24px 28px',
        position: 'relative',
        boxShadow: step.accent ? '0 0 0 1px rgba(99,102,241,0.1), var(--mk-shadow-md)' : 'var(--mk-shadow-sm)',
        transition: 'transform 0.15s ease, box-shadow 0.15s ease',
        willChange: 'transform',
      }}
    >
      {/* Step number + connector */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 20 }}>
        <div style={{
          width: 28, height: 28, borderRadius: '50%', flexShrink: 0,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          background: step.accent ? 'var(--mk-accent)' : 'var(--mk-bg-elevated)',
          border: step.accent ? 'none' : '1px solid var(--mk-border-strong)',
          fontFamily: 'var(--mk-font-sans)', fontSize: 11, fontWeight: 700,
          color: step.accent ? '#fff' : 'var(--mk-text-sub)',
        }}>{step.num}</div>
        {!isLast && (
          <div style={{
            flex: 1, height: 1,
            background: step.accent
              ? 'linear-gradient(90deg, var(--mk-accent-border), transparent)'
              : 'var(--mk-border)',
          }} />
        )}
      </div>

      {/* Icon */}
      <div style={{
        width: 40, height: 40,
        border: step.accent ? '1px solid var(--mk-accent-border)' : '1px solid var(--mk-border)',
        background: step.accent ? 'rgba(99,102,241,0.1)' : 'var(--mk-bg-elevated)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        marginBottom: 16, borderRadius: 'var(--mk-radius-sm)',
      }}>
        <Icon size={18} color={step.accent ? 'var(--mk-accent)' : 'var(--mk-text-muted)'} />
      </div>

      {step.badge && (
        <div style={{
          display: 'inline-flex', alignItems: 'center', gap: 5,
          background: 'var(--mk-accent-dim)', border: '1px solid var(--mk-accent-border)',
          borderRadius: 'var(--mk-radius-sm)', padding: '3px 8px', marginBottom: 10,
          fontFamily: 'var(--mk-font-sans)', fontSize: 9, fontWeight: 700,
          color: 'var(--mk-accent-text)', letterSpacing: '0.1em',
        }}>✦ {step.badge}</div>
      )}

      <h3 style={{ fontSize: 14, color: 'var(--mk-text)', marginBottom: 10, fontFamily: 'var(--mk-font-sans)', fontWeight: 600, lineHeight: 1.35 }}>
        {step.title}
      </h3>
      <p style={{ fontFamily: 'var(--mk-font-sans)', fontSize: 13, lineHeight: 1.75, color: 'var(--mk-text-muted)', margin: 0 }}>
        {step.body}
      </p>
    </div>
  );
}

export default function HowItWorks() {
  return (
    <section
      id="features"
      className="mk-section"
      style={{
        background: 'var(--mk-bg)',
        borderTop: '1px solid var(--mk-border)',
        borderBottom: '1px solid var(--mk-border)',
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      {/* Subtle radial glow behind step 3 */}
      <div style={{
        position: 'absolute', top: '30%', left: '55%',
        width: 480, height: 480,
        background: 'radial-gradient(circle, rgba(99,102,241,0.07) 0%, transparent 70%)',
        transform: 'translate(-50%, -50%)',
        pointerEvents: 'none',
      }} />

      <div className="mk-container" style={{ position: 'relative', zIndex: 1 }}>
        <FadeUp style={{ maxWidth: 560, marginBottom: 52 }}>
          <div className="mk-label">How it works</div>
          <h2 style={{
            fontFamily: 'var(--mk-font-sans)', fontWeight: 700,
            fontSize: 'clamp(26px, 3.2vw, 36px)', color: 'var(--mk-text)',
            marginBottom: 12,
          }}>
            From target to report in four steps
          </h2>
          <p style={{ fontFamily: 'var(--mk-font-sans)', fontSize: 15, color: 'var(--mk-text-muted)', lineHeight: 1.7, margin: 0 }}>
            Scan, analyze, understand, fix. The AI step is what makes it different.
          </p>
        </FadeUp>

        <StaggerChildren stagger={100} style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(4, 1fr)',
          gap: 12,
          position: 'relative',
        }} className="mk-steps-grid">

          {STEPS.map((step, i) => <StepCard key={step.num} step={step} i={i} />)}
        </StaggerChildren>
      </div>

      <style>{`
        @media (max-width: 1100px) {
          .mk-steps-grid { grid-template-columns: repeat(2, 1fr) !important; }
        }
        @media (max-width: 640px) {
          .mk-steps-grid { grid-template-columns: 1fr !important; }
        }
      `}</style>
    </section>
  );
}
