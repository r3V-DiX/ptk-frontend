'use client';

import { Target, Search, CheckCircle, Play, FolderTree } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

const STEPS: { num: string; Icon: LucideIcon; title: string; lines: { color: string; text: string }[] }[] = [
  {
    num: 'STEP 01', Icon: Target, title: 'Add target',
    lines: [
      { color: 'var(--mk-text-muted)', text: 'example.com' },
      { color: 'var(--mk-text-sub)',   text: 'Add your root domain' },
    ],
  },
  {
    num: 'STEP 02', Icon: Search, title: 'Run Subdomain Mapper',
    lines: [
      { color: 'var(--mk-accent-text)', text: 'Passive discovery' },
      { color: 'var(--mk-text-sub)',     text: '40+ sources' },
    ],
  },
  {
    num: 'STEP 03', Icon: CheckCircle, title: 'Subdomains found',
    lines: [
      { color: 'var(--mk-success)', text: 'api.example.com' },
      { color: 'var(--mk-success)', text: 'admin.example.com' },
      { color: 'var(--mk-success)', text: 'mail.example.com' },
      { color: 'var(--mk-text-sub)', text: '+ 9 more discovered' },
    ],
  },
  {
    num: 'STEP 04', Icon: Play, title: 'Bulk scan all',
    lines: [
      { color: 'var(--mk-text-muted)', text: 'Port Scanner · 12 targets' },
      { color: 'var(--mk-accent-text)', text: 'Per-target progress' },
      { color: 'var(--mk-text-sub)',    text: 'Smart batching' },
    ],
  },
  {
    num: 'STEP 05', Icon: FolderTree, title: 'Organized',
    lines: [
      { color: 'var(--mk-text-muted)', text: 'example.com' },
      { color: 'var(--mk-accent-text)', text: '  ├─ api. 88' },
      { color: 'var(--mk-red)',         text: '  ├─ admin. 34' },
      { color: 'var(--mk-text-sub)',    text: 'Auto-organized' },
    ],
  },
];

export function SubfinderFlow() {
  return (
    <section style={{
      background: 'var(--mk-bg-card)',
    }} className="mk-section">
      <div className="mk-container">
        <div className="mk-label">Subdomain discovery</div>
        <h2 style={{ fontFamily: 'var(--mk-font-sans)', fontWeight: 700, fontSize: 'clamp(26px,3.2vw,36px)', color: 'var(--mk-text)', marginBottom: 12 }}>
          From domain to attack surface<br />in two clicks.
        </h2>
        <p style={{ fontFamily: 'var(--mk-font-sans)', fontSize: 15, color: 'var(--mk-text-muted)', marginBottom: 60 }}>
          PTK's Subdomain Mapper is its most powerful feature. Discover, organize, and bulk scan
          your entire subdomain landscape automatically.
        </p>

        <div style={{ display: 'flex', gap: 0, overflowX: 'auto', paddingBottom: 8 }}
          className="mk-flow-steps"
        >
          {STEPS.map((step, i) => {
            const Icon = step.Icon;
            return (
              <div key={step.num} style={{
                flex: 1, minWidth: 180,
                background: 'var(--mk-bg)',
                border: '1px solid var(--mk-border)',
                borderRadius: 'var(--mk-radius)', padding: '28px 20px',
                position: 'relative',
                marginRight: i < STEPS.length - 1 ? 30 : 0,
              }}>
                {i < STEPS.length - 1 && (
                  <div style={{
                    position: 'absolute', right: -20, top: '50%',
                    transform: 'translateY(-50%)',
                    color: 'var(--mk-accent)',
                    fontSize: 14, zIndex: 1,
                  }}>→</div>
                )}
                <div style={{ fontFamily: 'var(--mk-font-sans)', fontSize: 10, fontWeight: 600, color: 'var(--mk-text-sub)', letterSpacing: '0.12em', marginBottom: 12 }}>
                  {step.num}
                </div>
                <div style={{ marginBottom: 12 }}>
                  <Icon size={20} color="var(--mk-accent)" />
                </div>
                <h4 style={{ fontFamily: 'var(--mk-font-sans)', fontSize: 13, fontWeight: 600, color: 'var(--mk-text)', marginBottom: 10 }}>
                  {step.title}
                </h4>
                <div style={{ fontFamily: 'var(--mk-font-mono)', fontSize: 11, lineHeight: 2 }}>
                  {step.lines.map((l, j) => (
                    <div key={j} style={{ color: l.color }}>{l.text}</div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <style>{`
        @media (max-width: 900px) {
          .mk-flow-steps { flex-direction: column !important; }
          .mk-flow-steps > div { margin-right: 0 !important; margin-bottom: 16px; }
          .mk-flow-steps > div > div[style*="position: absolute"] { display: none; }
        }
      `}</style>
    </section>
  );
}
