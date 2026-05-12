'use client';

import { Target, Play, Sparkles, Flag } from 'lucide-react';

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
    badge: 'POWERED BY GEMINI AI',
  },
  {
    num: '04',
    icon: Flag,
    title: 'Fix and track progress',
    body: 'Get copy-paste fix instructions per finding. Mark findings as resolved. Watch your security score improve over time. Export professional reports.',
    accent: false,
  },
];

export default function HowItWorks() {
  return (
    <section id="how" className="mk-section" style={{ background: 'var(--mk-bg)', borderTop: '1px solid var(--mk-border)', borderBottom: '1px solid var(--mk-border)' }}>
      <div className="mk-container">
        <div className="mk-label">How it works</div>
        <h2 style={{
          fontFamily: 'var(--mk-font-sans)', fontWeight: 700,
          fontSize: 'clamp(26px, 3.2vw, 36px)', color: 'var(--mk-text)',
          marginBottom: 12,
        }}>
          From target to report in four steps
        </h2>
        <p style={{ fontFamily: 'var(--mk-font-sans)', fontSize: 15, color: 'var(--mk-text-muted)', marginBottom: 56, maxWidth: 520 }}>
          Scan, analyze, understand, fix. The AI step is what makes it different.
        </p>

        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(4, 1fr)',
          gap: 2,
        }} className="mk-steps-grid">
          {STEPS.map((step, i) => {
            const Icon = step.icon;
            return (
              <div key={step.num} style={{
                background: step.accent ? 'var(--mk-accent-dim)' : 'var(--mk-bg-card)',
                border: step.accent ? '1px solid var(--mk-accent-border)' : '1px solid var(--mk-border)',
                padding: '36px 28px',
                position: 'relative',
                borderRadius: 'var(--mk-radius-sm)',
                boxShadow: 'var(--mk-shadow-sm)',
                transition: 'border-color 0.2s, box-shadow 0.2s',
              }}
                onMouseEnter={e => { (e.currentTarget as HTMLDivElement).style.boxShadow = 'var(--mk-shadow-md)'; }}
                onMouseLeave={e => { (e.currentTarget as HTMLDivElement).style.boxShadow = 'var(--mk-shadow-sm)'; }}
              >
                {i < STEPS.length - 1 && (
                  <div style={{
                    position: 'absolute', right: -13, top: '38%',
                    color: step.accent ? 'var(--mk-accent)' : 'var(--mk-text-sub)',
                    fontSize: 16, zIndex: 2,
                  }}>
                    →
                  </div>
                )}

                <div style={{
                  fontFamily: 'var(--mk-font-sans)', fontSize: 10, fontWeight: 600,
                  color: step.accent ? 'var(--mk-accent-text)' : 'var(--mk-text-sub)',
                  letterSpacing: '0.1em', marginBottom: 18,
                }}>
                  {step.num} /
                </div>

                <div style={{
                  width: 42, height: 42,
                  border: step.accent ? '1px solid var(--mk-accent-border)' : '1px solid var(--mk-border)',
                  background: step.accent ? 'var(--mk-accent-dim)' : 'var(--mk-bg-elevated)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  marginBottom: 18, borderRadius: 'var(--mk-radius-sm)',
                }}>
                  <Icon size={18} color={step.accent ? 'var(--mk-accent)' : 'var(--mk-text-muted)'} />
                </div>

                {step.badge && (
                  <div style={{
                    display: 'inline-flex', alignItems: 'center', gap: 5,
                    background: 'var(--mk-accent-dim)',
                    border: '1px solid var(--mk-accent-border)',
                    borderRadius: 'var(--mk-radius-sm)', padding: '3px 8px', marginBottom: 12,
                    fontFamily: 'var(--mk-font-sans)', fontSize: 9, fontWeight: 700,
                    color: 'var(--mk-accent-text)', letterSpacing: '0.1em',
                  }}>
                    {step.badge}
                  </div>
                )}

                <h3 style={{
                  fontSize: 15, color: 'var(--mk-text)',
                  marginBottom: 10, fontFamily: 'var(--mk-font-sans)', fontWeight: 600,
                  lineHeight: 1.35,
                }}>
                  {step.title}
                </h3>
                <p style={{
                  fontFamily: 'var(--mk-font-sans)',
                  fontSize: 13, lineHeight: 1.75,
                  color: 'var(--mk-text-muted)',
                }}>
                  {step.body}
                </p>
              </div>
            );
          })}
        </div>
      </div>

      <style>{`
        @media (max-width: 1100px) {
          .mk-steps-grid {
            grid-template-columns: repeat(2, 1fr) !important;
          }
        }
        @media (max-width: 640px) {
          .mk-steps-grid {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>
    </section>
  );
}
