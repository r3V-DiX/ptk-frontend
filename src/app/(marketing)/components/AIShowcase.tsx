'use client';

import { Sparkles, Wrench, Lightbulb, ClipboardList } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

function AICard({
  label,
  labelSub,
  Icon,
  title,
  body,
  children,
}: {
  label: string;
  labelSub: string;
  Icon: LucideIcon;
  title: string;
  body: string;
  children: React.ReactNode;
}) {
  return (
    <div style={{
      background: 'var(--mk-bg-card)',
      border: '1px solid var(--mk-border)',
      borderRadius: 'var(--mk-radius-lg)', overflow: 'hidden',
      display: 'flex', flexDirection: 'column',
      boxShadow: 'var(--mk-shadow-md)',
      transition: 'border-color 0.2s, transform 0.2s, box-shadow 0.2s',
    }}
      onMouseEnter={e => {
        const el = e.currentTarget as HTMLDivElement;
        el.style.borderColor = 'var(--mk-accent-border)';
        el.style.transform = 'translateY(-2px)';
      }}
      onMouseLeave={e => {
        const el = e.currentTarget as HTMLDivElement;
        el.style.borderColor = 'var(--mk-border)';
        el.style.transform = 'translateY(0)';
      }}
    >
      <div style={{
        padding: '20px 22px 16px',
        borderBottom: '1px solid var(--mk-border)',
        background: 'var(--mk-accent-dim)',
      }}>
        <div style={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          marginBottom: 12,
        }}>
          <div style={{
            fontFamily: 'var(--mk-font-sans)', fontSize: 9, fontWeight: 700,
            letterSpacing: '0.12em', color: 'var(--mk-accent-text)',
            background: 'var(--mk-accent-dim)',
            border: '1px solid var(--mk-accent-border)',
            padding: '3px 8px', borderRadius: 'var(--mk-radius-sm)',
            textTransform: 'uppercase',
          }}>
            {label}
          </div>
          <div style={{
            fontFamily: 'var(--mk-font-sans)', fontSize: 10,
            color: 'var(--mk-text-sub)',
          }}>
            {labelSub}
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
          <div style={{
            width: 36, height: 36, flexShrink: 0,
            background: 'var(--mk-accent-dim)',
            border: '1px solid var(--mk-accent-border)',
            borderRadius: 'var(--mk-radius-sm)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <Icon size={18} color="var(--mk-accent)" />
          </div>
          <div>
            <div style={{
              fontFamily: 'var(--mk-font-sans)', fontSize: 14, fontWeight: 600,
              color: 'var(--mk-text)', marginBottom: 6, lineHeight: 1.3,
            }}>
              {title}
            </div>
            <p style={{
              fontFamily: 'var(--mk-font-sans)',
              fontSize: 13, color: 'var(--mk-text-muted)',
              lineHeight: 1.65, margin: 0,
            }}>
              {body}
            </p>
          </div>
        </div>
      </div>

      <div style={{ padding: '18px 22px 22px', flex: 1 }}>
        {children}
      </div>
    </div>
  );
}

function MockBlock({ children }: { children: React.ReactNode }) {
  return (
    <div style={{
      background: 'var(--mk-bg)',
      border: '1px solid var(--mk-border)',
      borderRadius: 'var(--mk-radius-sm)',
      padding: '14px 16px',
      fontFamily: 'var(--mk-font-sans)', fontSize: 12,
      lineHeight: 1.75,
    }}>
      {children}
    </div>
  );
}

function InsightsCard() {
  return (
    <AICard
      label="Scan Insights"
      labelSub="after every scan"
      Icon={Sparkles}
      title="Plain-language security briefing"
      body="After every scan, AI reads the findings and writes a summary any developer can understand. Critical issues first, safe things confirmed."
    >
      <MockBlock>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
          <span style={{ color: 'var(--mk-accent-text)', fontSize: 11, fontWeight: 600 }}>AI ANALYSIS</span>
          <span style={{
            fontSize: 9, fontWeight: 700, padding: '2px 7px', borderRadius: 'var(--mk-radius-sm)',
            background: 'var(--mk-red-dim)', color: 'var(--mk-red)',
            letterSpacing: '0.08em',
          }}>HIGH RISK</span>
        </div>
        <div style={{ color: 'var(--mk-text-muted)', marginBottom: 10, fontSize: 12 }}>
          Two issues need immediate attention on<br />
          <span style={{ color: 'var(--mk-text)', fontFamily: 'var(--mk-font-mono)' }}>api.example.com</span>.
        </div>
        <div style={{ color: 'var(--mk-text)', fontSize: 11, fontWeight: 600, marginBottom: 6 }}>PRIORITY ACTIONS</div>
        {[
          'Restrict SSH port 22 to known IPs',
          'Update nginx to 1.21+ (CVE patch)',
          'No action needed on headers',
        ].map((line, i) => (
          <div key={i} style={{
            display: 'flex', gap: 8, fontSize: 11,
            color: i === 2 ? 'var(--mk-success)' : 'var(--mk-text-muted)',
            padding: '3px 0',
          }}>
            <span style={{ color: i === 2 ? 'var(--mk-success)' : 'var(--mk-text-sub)', minWidth: 14 }}>
              {i === 2 ? '✓' : `${i + 1}.`}
            </span>
            {line}
          </div>
        ))}
      </MockBlock>
    </AICard>
  );
}

function RemediationCard() {
  return (
    <AICard
      label="AI Remediation"
      labelSub="per finding"
      Icon={Wrench}
      title="Exact fix instructions, stack-aware"
      body="Click any finding to get step-by-step fix instructions specific to your detected stack. Copy-paste ready commands, Docker instructions included."
    >
      <MockBlock>
        <div style={{ color: 'var(--mk-text)', fontSize: 11, fontWeight: 600, marginBottom: 8 }}>
          HOW TO FIX THIS
        </div>
        <div style={{ color: 'var(--mk-text-sub)', fontSize: 11, marginBottom: 10, fontFamily: 'var(--mk-font-mono)' }}>
          nginx 1.18 — CVE-2021-23017
        </div>
        <div style={{ color: 'var(--mk-text-muted)', fontSize: 11, marginBottom: 8, lineHeight: 1.6 }}>
          Path traversal flaw in nginx allows attackers<br />to read files outside the web root.
        </div>
        <div style={{ color: 'var(--mk-text)', fontSize: 11, fontWeight: 600, marginBottom: 4 }}>
          Fix (Ubuntu/Debian):
        </div>
        {['sudo apt update', 'sudo apt install nginx'].map((cmd, i) => (
          <div key={i} style={{
            fontFamily: 'var(--mk-font-mono)', fontSize: 11,
            color: 'var(--mk-accent-text)', padding: '2px 0',
          }}>{cmd}</div>
        ))}
        <div style={{
          marginTop: 8, paddingTop: 8,
          borderTop: '1px solid var(--mk-border-dim)',
          color: 'var(--mk-text)', fontSize: 11, fontWeight: 600, marginBottom: 4,
        }}>
          Docker:
        </div>
        <div style={{ color: 'var(--mk-accent-text)', fontSize: 11, fontFamily: 'var(--mk-font-mono)' }}>
          FROM nginx:1.21-alpine
        </div>
        <div style={{ color: 'var(--mk-text-sub)', fontSize: 10, marginTop: 2 }}>
          (was: 1.18)
        </div>
      </MockBlock>
    </AICard>
  );
}

function PresetCard() {
  return (
    <AICard
      label="AI Preset Picker"
      labelSub="before every scan"
      Icon={Lightbulb}
      title="AI recommends what to scan"
      body="PTK learns from your scan history. Before running a scan, it suggests the best preset based on what was found before and what's detected on the target."
    >
      <MockBlock>
        <div style={{ color: 'var(--mk-text-sub)', fontSize: 10, marginBottom: 8, fontWeight: 600, letterSpacing: '0.06em' }}>
          AI RECOMMENDATION
        </div>
        <div style={{
          background: 'var(--mk-accent-dim)',
          border: '1px solid var(--mk-accent-border)',
          borderRadius: 'var(--mk-radius-sm)', padding: '10px 12px', marginBottom: 10,
        }}>
          <div style={{ color: 'var(--mk-text)', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>
            Vulnerability Scan
          </div>
          <div style={{ color: 'var(--mk-text-muted)', fontSize: 11, lineHeight: 1.6 }}>
            Previous scan found nginx 1.18 (still vulnerable). Track CVE status.
          </div>
          <div style={{ color: 'var(--mk-text-sub)', fontSize: 10, marginTop: 6 }}>
            Estimated: ~20 minutes · Confidence: HIGH
          </div>
        </div>
        <div style={{ display: 'flex', gap: 6 }}>
          <div style={{
            flex: 1, background: 'var(--mk-accent)', color: '#fff',
            fontFamily: 'var(--mk-font-sans)', fontSize: 11, fontWeight: 600,
            padding: '6px 0', textAlign: 'center', borderRadius: 'var(--mk-radius-sm)', cursor: 'pointer',
          }}>
            Use recommendation
          </div>
          <div style={{
            flex: 1, background: 'transparent',
            border: '1px solid var(--mk-border-strong)',
            fontFamily: 'var(--mk-font-sans)', fontSize: 11, color: 'var(--mk-text-muted)',
            padding: '6px 0', textAlign: 'center', borderRadius: 'var(--mk-radius-sm)', cursor: 'pointer',
          }}>
            Pick manually
          </div>
        </div>
      </MockBlock>
    </AICard>
  );
}

function BriefingCard() {
  return (
    <AICard
      label="Daily Briefing"
      labelSub="every morning"
      Icon={ClipboardList}
      title="Your daily security summary"
      body="Your dashboard opens with a plain-language summary of what changed, why your score moved, and what needs attention today. No digging through logs."
    >
      <MockBlock>
        <div style={{ color: 'var(--mk-text)', fontSize: 11, fontWeight: 600, marginBottom: 8 }}>
          SECURITY BRIEFING — Today
        </div>
        <div style={{
          background: 'var(--mk-red-dim)',
          borderLeft: '2px solid var(--mk-red)',
          padding: '6px 10px', marginBottom: 10, fontSize: 11,
          color: 'var(--mk-text-muted)', lineHeight: 1.6, borderRadius: '0 var(--mk-radius-sm) var(--mk-radius-sm) 0',
        }}>
          Your score dropped <span style={{ color: 'var(--mk-red)' }}>78 → 61</span>.<br />
          Cause: 2 new critical issues on <span style={{ fontFamily: 'var(--mk-font-mono)' }}>api.example.com</span>.
        </div>
        <div style={{ color: 'var(--mk-text)', fontSize: 11, fontWeight: 600, marginBottom: 6 }}>
          NEEDS ATTENTION TODAY:
        </div>
        {[
          { host: 'api.example.com', note: '2 critical · 3 days old', color: 'var(--mk-red)' },
          { host: 'admin.example.com', note: 'not scanned · 14d ago', color: 'var(--mk-warning)' },
        ].map((item, i) => (
          <div key={i} style={{
            display: 'flex', justifyContent: 'space-between',
            padding: '4px 0', borderBottom: '1px solid var(--mk-border-dim)',
            fontSize: 11,
          }}>
            <span style={{ color: 'var(--mk-text-muted)', fontFamily: 'var(--mk-font-mono)' }}>{item.host}</span>
            <span style={{ color: item.color }}>{item.note}</span>
          </div>
        ))}
        <div style={{
          marginTop: 8, fontSize: 11,
          color: 'var(--mk-success)',
          display: 'flex', gap: 6,
        }}>
          <span>✓</span>
          <span><span style={{ fontFamily: 'var(--mk-font-mono)' }}>mail.example.com</span> improved: 72 → 89</span>
        </div>
      </MockBlock>
    </AICard>
  );
}

export default function AIShowcase() {
  return (
    <section
      id="ai"
      className="mk-section"
      style={{
        background: 'var(--mk-bg-card)',
        position: 'relative', overflow: 'hidden',
      }}
    >
      <div className="mk-container" style={{ position: 'relative', zIndex: 1 }}>

        <div style={{ maxWidth: 600, marginBottom: 56 }}>
          <div className="mk-label">AI Layer</div>
          <h2 style={{ fontFamily: 'var(--mk-font-sans)', fontWeight: 700, fontSize: 'clamp(26px, 3.2vw, 36px)', color: 'var(--mk-text)', marginBottom: 12 }}>
            AI that works for you,<br />not the other way around.
          </h2>
          <p style={{ fontFamily: 'var(--mk-font-sans)', fontSize: 15, color: 'var(--mk-text-muted)', lineHeight: 1.75 }}>
            Every scan produces intelligence, not just data. Four AI layers built directly
            into the platform — no add-ons, no extra cost, no setup.
          </p>
        </div>

        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(2, 1fr)',
          gap: 16,
        }} className="mk-ai-grid">
          <InsightsCard />
          <RemediationCard />
          <PresetCard />
          <BriefingCard />
        </div>

        <div style={{
          marginTop: 32,
          textAlign: 'center',
          fontFamily: 'var(--mk-font-sans)', fontSize: 13,
          color: 'var(--mk-text-muted)',
          padding: '16px',
          background: 'var(--mk-bg-card)',
          border: '1px solid var(--mk-border)',
          borderRadius: 'var(--mk-radius-sm)',
        }}>
          AI insights are included in every exported report — PDF, CSV, and JSON downloads contain the full analysis.{' '}
          <a href="/register" style={{ color: 'var(--mk-accent-text)', textDecoration: 'none', fontWeight: 600 }}>
            Start for free →
          </a>
        </div>
      </div>

      <style>{`
        @media (max-width: 900px) {
          .mk-ai-grid {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>
    </section>
  );
}
