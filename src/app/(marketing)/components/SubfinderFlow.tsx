'use client';

import { Target, Search, CheckCircle, Play, FolderTree } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { FadeUp, StaggerChildren } from './motion';

const STEPS: {
  num: string; Icon: LucideIcon; title: string;
  lines: { color: string; text: string }[];
}[] = [
  {
    num: '01', Icon: Target, title: 'Add target',
    lines: [
      { color: 'var(--mk-text-muted)', text: 'example.com' },
      { color: 'var(--mk-text-sub)',   text: 'Root domain added' },
    ],
  },
  {
    num: '02', Icon: Search, title: 'Subdomain Scanner',
    lines: [
      { color: 'var(--mk-accent-text)', text: 'Passive discovery' },
      { color: 'var(--mk-text-sub)',     text: '40+ sources' },
    ],
  },
  {
    num: '03', Icon: CheckCircle, title: 'Subdomains found',
    lines: [
      { color: 'var(--mk-success)', text: 'api.example.com' },
      { color: 'var(--mk-success)', text: 'admin.example.com' },
      { color: 'var(--mk-success)', text: 'mail.example.com' },
      { color: 'var(--mk-text-sub)', text: '+ 9 more discovered' },
    ],
  },
  {
    num: '04', Icon: Play, title: 'Bulk scan all',
    lines: [
      { color: 'var(--mk-text-muted)',  text: 'Port Scanner · 12 targets' },
      { color: 'var(--mk-accent-text)', text: 'Per-target progress' },
      { color: 'var(--mk-text-sub)',    text: 'Smart batching' },
    ],
  },
  {
    num: '05', Icon: FolderTree, title: 'Organized results',
    lines: [
      { color: 'var(--mk-text-muted)',  text: 'example.com (parent)' },
      { color: 'var(--mk-accent-text)', text: 'api · score 88' },
      { color: 'var(--mk-red)',         text: 'admin · score 34' },
      { color: 'var(--mk-text-sub)',    text: 'Auto-organized' },
    ],
  },
];

export function SubfinderFlow() {
  return (
    <section style={{ background: 'var(--mk-bg-card)' }} className="mk-section">
      <div className="mk-container">

        <FadeUp style={{ maxWidth: 560, marginBottom: 52 }}>
          <div className="mk-label">Subdomain discovery</div>
          <h2 style={{ fontFamily: 'var(--mk-font-sans)', fontWeight: 700, fontSize: 'clamp(26px,3.2vw,36px)', color: 'var(--mk-text)', marginBottom: 12 }}>
            From domain to attack surface<br />in two clicks.
          </h2>
          <p style={{ fontFamily: 'var(--mk-font-sans)', fontSize: 15, color: 'var(--mk-text-muted)', lineHeight: 1.7, margin: 0 }}>
            Subdomain Scanner discovers, organizes, and bulk-scans your entire subdomain landscape automatically — passively, with no traffic sent to your target.
          </p>
        </FadeUp>

        <StaggerChildren stagger={90} style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(5, 1fr)',
          gap: 24,
        }} className="mk-flow-steps">
          {STEPS.map((step, i) => {
            const Icon = step.Icon;
            const isLast = i === STEPS.length - 1;
            return (
              <div key={step.num} style={{
                background: 'var(--mk-bg)',
                border: '1px solid var(--mk-border)',
                borderRadius: 'var(--mk-radius-lg)',
                padding: '28px 24px 26px',
                position: 'relative',
                boxShadow: 'var(--mk-shadow-sm)',
                transition: 'border-color 0.2s, box-shadow 0.2s, transform 0.2s',
              }}
                onMouseEnter={e => {
                  const el = e.currentTarget as HTMLDivElement;
                  el.style.borderColor = 'var(--mk-accent-border)';
                  el.style.boxShadow = 'var(--mk-shadow-md)';
                  el.style.transform = 'translateY(-2px)';
                }}
                onMouseLeave={e => {
                  const el = e.currentTarget as HTMLDivElement;
                  el.style.borderColor = 'var(--mk-border)';
                  el.style.boxShadow = 'var(--mk-shadow-sm)';
                  el.style.transform = 'translateY(0)';
                }}
              >
                {/* Connector arrow — sits outside the card, centred in the gap */}
                {!isLast && (
                  <div style={{
                    position: 'absolute', right: -16, top: '50%',
                    transform: 'translateY(-50%)',
                    zIndex: 2, pointerEvents: 'none',
                  }}>
                    <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                      <path d="M3 8h10M9 4l4 4-4 4" stroke="var(--mk-accent)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                  </div>
                )}

                {/* Step number + icon row */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
                  <div style={{
                    width: 24, height: 24, borderRadius: '50%',
                    background: 'var(--mk-accent)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontFamily: 'var(--mk-font-sans)', fontSize: 10, fontWeight: 700, color: '#fff',
                  }}>
                    {i + 1}
                  </div>
                  <Icon size={16} color="var(--mk-accent)" />
                </div>

                <h4 style={{ fontFamily: 'var(--mk-font-sans)', fontSize: 14, fontWeight: 600, color: 'var(--mk-text)', marginBottom: 14, lineHeight: 1.3 }}>
                  {step.title}
                </h4>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {step.lines.map((l, j) => (
                    <div key={j} style={{
                      fontFamily: 'var(--mk-font-sans)', fontSize: 12,
                      color: l.color, lineHeight: 1.55,
                    }}>
                      {l.text}
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </StaggerChildren>
      </div>

      <style>{`
        @media (max-width: 1100px) {
          .mk-flow-steps { grid-template-columns: repeat(3, 1fr) !important; }
        }
        @media (max-width: 720px) {
          .mk-flow-steps { grid-template-columns: repeat(2, 1fr) !important; }
        }
        @media (max-width: 480px) {
          .mk-flow-steps { grid-template-columns: 1fr !important; }
        }
      `}</style>
    </section>
  );
}
