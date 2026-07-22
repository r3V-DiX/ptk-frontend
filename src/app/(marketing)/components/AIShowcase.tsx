'use client';

import { FadeUp, StaggerChildren } from './motion';
import { InsightsCard, RemediationCard, PresetCard, BriefingCard } from './AIShowcase-cards';

export default function AIShowcase() {
  return (
    <section
      id="ai"
      className="mk-section"
      style={{ background: 'var(--mk-bg-card)', position: 'relative', overflow: 'hidden' }}
    >
      <div className="mk-container" style={{ position: 'relative', zIndex: 1 }}>

        <FadeUp style={{ maxWidth: 600, marginBottom: 56 }}>
          <div className="mk-label">AI Layer</div>
          <h2 style={{ fontFamily: 'var(--mk-font-sans)', fontWeight: 700, fontSize: 'clamp(26px, 3.2vw, 36px)', color: 'var(--mk-text)', marginBottom: 12 }}>
            AI that works for you,<br />not the other way around.
          </h2>
          <p style={{ fontFamily: 'var(--mk-font-sans)', fontSize: 15, color: 'var(--mk-text-muted)', lineHeight: 1.75 }}>
            Every scan produces intelligence, not just data. Four AI layers built directly
            into the platform — no add-ons, no extra cost, no setup.
          </p>
        </FadeUp>

        <StaggerChildren
          stagger={120}
          style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 16, alignItems: 'stretch' }}
          className="mk-ai-grid"
        >
          <InsightsCard />
          <RemediationCard />
          <PresetCard />
          <BriefingCard />
        </StaggerChildren>

        <FadeUp delay={200} style={{ marginTop: 32 }}>
          <div style={{
            textAlign: 'center', fontFamily: 'var(--mk-font-sans)', fontSize: 13,
            color: 'var(--mk-text-muted)', padding: '16px',
            background: 'var(--mk-bg-card)', border: '1px solid var(--mk-border)',
            borderRadius: 'var(--mk-radius-sm)',
          }}>
            AI insights are included in every exported report — PDF and CSV downloads contain the full analysis.{' '}
            <a href="/register" style={{ color: 'var(--mk-accent-text)', textDecoration: 'none', fontWeight: 600 }}>
              Start for free →
            </a>
          </div>
        </FadeUp>
      </div>

      <style>{`
        @media (max-width: 900px) {
          .mk-ai-grid { grid-template-columns: 1fr !important; }
        }
      `}</style>
    </section>
  );
}
