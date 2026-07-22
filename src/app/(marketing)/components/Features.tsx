'use client';

import { CheckCircle } from 'lucide-react';
import { FadeUp } from './motion';

function VisualCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div style={{
      background: 'var(--mk-bg-card)',
      border: '1px solid var(--mk-border)',
      borderRadius: 'var(--mk-radius-lg)', overflow: 'hidden',
      boxShadow: 'var(--mk-shadow-lg)',
    }}>
      <div style={{
        background: 'var(--mk-bg-elevated)', borderBottom: '1px solid var(--mk-border)',
        padding: '11px 16px', display: 'flex', alignItems: 'center', gap: 8,
        fontFamily: 'var(--mk-font-sans)', fontSize: 12, fontWeight: 600,
        color: 'var(--mk-text-muted)',
      }}>
        {title}
      </div>
      <div style={{ padding: 22 }}>{children}</div>
    </div>
  );
}

function Dot({ status }: { status: 'done' | 'running' | 'queued' }) {
  const map = {
    done:    { bg: 'var(--mk-success)',   label: 'done',    c: 'var(--mk-success)'   },
    running: { bg: 'var(--mk-warning)',   label: 'running', c: 'var(--mk-warning)'   },
    queued:  { bg: 'var(--mk-text-sub)',  label: 'queued',  c: 'var(--mk-text-sub)'  },
  }[status];
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
      <div style={{ width: 6, height: 6, borderRadius: '50%', background: map.bg }} />
      <span style={{ fontFamily: 'var(--mk-font-sans)', fontSize: 10, color: map.c }}>{map.label}</span>
    </div>
  );
}

function FeatureText({ label, title, body, bullets }: { label: string; title: React.ReactNode; body: string; bullets: string[] }) {
  return (
    <div>
      <div className="mk-label">{label}</div>
      <h3 style={{ fontFamily: 'var(--mk-font-sans)', fontSize: 'clamp(20px, 2.6vw, 28px)', fontWeight: 700, color: 'var(--mk-text)', marginBottom: 14, lineHeight: 1.25 }}>
        {title}
      </h3>
      <p style={{ fontFamily: 'var(--mk-font-sans)', fontSize: 15, lineHeight: 1.8, color: 'var(--mk-text-muted)', marginBottom: 24 }}>{body}</p>
      <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
        {bullets.map(b => (
          <li key={b} style={{
            fontFamily: 'var(--mk-font-sans)', fontSize: 13, color: 'var(--mk-text-muted)',
            padding: '9px 0', borderBottom: '1px solid var(--mk-border-dim)',
            display: 'flex', alignItems: 'center', gap: 10,
          }}>
            <CheckCircle size={13} color="var(--mk-accent)" />{b}
          </li>
        ))}
      </ul>
    </div>
  );
}

function AIReportVisual() {
  return (
    <VisualCard title="Report — api.example.com — scan #2841">
      {/* AI Summary */}
      <div style={{
        background: 'var(--mk-accent-dim)',
        border: '1px solid var(--mk-accent-border)',
        borderRadius: 'var(--mk-radius-sm)', padding: '14px 16px', marginBottom: 14,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
          <span style={{ fontFamily: 'var(--mk-font-sans)', fontSize: 11, fontWeight: 600, color: 'var(--mk-accent-text)' }}>
            AI SUMMARY
          </span>
        </div>
        <div style={{ fontFamily: 'var(--mk-font-sans)', fontSize: 12, color: 'var(--mk-text-muted)', lineHeight: 1.7 }}>
          2 critical issues require immediate action. SSH on port 22 is exposed to the entire internet.
          Nginx 1.18 has a known path traversal CVE. Fix these before deploying.
        </div>
        <div style={{ marginTop: 10 }}>
          {['Restrict SSH port 22 to known IPs', 'Update nginx to 1.21+'].map((action, i) => (
            <div key={i} style={{
              display: 'flex', gap: 8, fontSize: 12,
              color: 'var(--mk-text-muted)', padding: '2px 0',
              fontFamily: 'var(--mk-font-sans)',
            }}>
              <span style={{ color: 'var(--mk-red)' }}>{i + 1}.</span>
              {action}
            </div>
          ))}
        </div>
      </div>

      {/* Summary counts */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 6, marginBottom: 12 }}>
        {[
          { count: 3,  label: 'CRITICAL', color: 'var(--mk-sev-critical)' },
          { count: 7,  label: 'HIGH',     color: 'var(--mk-sev-high)'     },
          { count: 12, label: 'MEDIUM',   color: 'var(--mk-sev-medium)'   },
          { count: 8,  label: 'LOW',      color: 'var(--mk-text-muted)'   },
        ].map(c => (
          <div key={c.label} style={{ background: 'var(--mk-bg-elevated)', borderRadius: 'var(--mk-radius-sm)', padding: 10, textAlign: 'center' }}>
            <div style={{ fontFamily: 'var(--mk-font-sans)', fontSize: 20, fontWeight: 700, color: c.color }}>{c.count}</div>
            <div style={{ fontFamily: 'var(--mk-font-sans)', fontSize: 9, color: 'var(--mk-text-sub)', letterSpacing: '0.08em' }}>{c.label}</div>
          </div>
        ))}
      </div>

      {/* Export buttons */}
      <div style={{ display: 'flex', gap: 6 }}>
        {['PDF', 'CSV'].map(fmt => (
          <div key={fmt} style={{
            flex: 1, background: 'var(--mk-bg-elevated)',
            border: '1px solid var(--mk-border)',
            borderRadius: 'var(--mk-radius-sm)', padding: '6px 0', textAlign: 'center',
            fontFamily: 'var(--mk-font-sans)', fontSize: 10,
            color: 'var(--mk-text-muted)', cursor: 'pointer',
          }}>
            {fmt}
          </div>
        ))}
      </div>
    </VisualCard>
  );
}

function BulkScanVisual() {
  const cells: { host: string; status: 'done' | 'running' | 'queued' }[] = [
    { host: 'api.example.com',     status: 'done'    },
    { host: 'admin.example.com',   status: 'done'    },
    { host: 'mail.example.com',    status: 'running' },
    { host: 'dev.example.com',     status: 'running' },
    { host: 'staging.example.com', status: 'queued'  },
    { host: 'vpn.example.com',     status: 'queued'  },
    { host: 'cdn.example.com',     status: 'queued'  },
    { host: 'auth.example.com',    status: 'queued'  },
    { host: 'db.example.com',      status: 'queued'  },
  ];
  return (
    <VisualCard title="Bulk scan — 12 targets">
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 7 }}>
        {cells.map(c => (
          <div key={c.host} style={{ background: 'var(--mk-bg)', border: '1px solid var(--mk-border-dim)', borderRadius: 'var(--mk-radius-sm)', padding: '8px 9px' }}>
            <div style={{ fontFamily: 'var(--mk-font-mono)', fontSize: 10, color: 'var(--mk-text-muted)', marginBottom: 3, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {c.host}
            </div>
            <Dot status={c.status} />
          </div>
        ))}
      </div>
      <div style={{ marginTop: 14 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 5, fontFamily: 'var(--mk-font-sans)', fontSize: 11, color: 'var(--mk-text-sub)' }}>
          <span>Progress</span>
          <span style={{ color: 'var(--mk-accent-text)' }}>4 / 12 complete</span>
        </div>
        <div style={{ height: 5, background: 'var(--mk-bg-elevated)', borderRadius: 3, overflow: 'hidden' }}>
          <div style={{ height: '100%', width: '33%', background: 'var(--mk-accent)', borderRadius: 3 }} />
        </div>
      </div>
    </VisualCard>
  );
}

function ScheduleVisual() {
  const schedules = [
    { name: 'Production — Weekly full scan',      cron: '0 0 * * 1  ·  Mon 00:00 UTC',   status: 'ACTIVE', next: 'Next: Mon 00:00' },
    { name: 'Staging — Daily web probe',          cron: '0 6 * * *  ·  Daily 06:00 UTC',  status: 'ACTIVE', next: 'Next: 06:00 today' },
    { name: 'Client A — Monthly full scan',        cron: '0 0 1 * *  ·  1st of month',     status: 'PAUSED', next: '—' },
    { name: 'Bug bounty scope — Bi-weekly',        cron: '0 0 */14 * *  ·  Every 14 days', status: 'ACTIVE', next: 'Next: in 6 days' },
  ];
  return (
    <VisualCard title="Scheduled scans — active">
      <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
        {schedules.map(s => (
          <div key={s.name} style={{
            background: 'var(--mk-bg)', border: '1px solid var(--mk-border-dim)',
            borderRadius: 'var(--mk-radius-sm)', padding: '10px 12px',
            display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          }}>
            <div>
              <div style={{ fontFamily: 'var(--mk-font-sans)', fontSize: 12, color: 'var(--mk-text)', marginBottom: 2 }}>{s.name}</div>
              <div style={{ fontFamily: 'var(--mk-font-mono)', fontSize: 10, color: 'var(--mk-text-sub)' }}>{s.cron}</div>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 4 }}>
              <span style={{
                fontFamily: 'var(--mk-font-sans)', fontSize: 9, fontWeight: 700,
                padding: '2px 7px', borderRadius: 'var(--mk-radius-pill)', letterSpacing: '0.08em',
                background: s.status === 'ACTIVE' ? 'var(--mk-success-dim)' : 'var(--mk-bg-elevated)',
                color: s.status === 'ACTIVE' ? 'var(--mk-success)' : 'var(--mk-text-sub)',
              }}>{s.status}</span>
              <span style={{ fontFamily: 'var(--mk-font-sans)', fontSize: 10, color: s.status === 'ACTIVE' ? 'var(--mk-accent-text)' : 'var(--mk-text-sub)' }}>
                {s.next}
              </span>
            </div>
          </div>
        ))}
      </div>
    </VisualCard>
  );
}

function AttackSurfaceVisual() {
  const children = [
    { host: 'api.example.com',     score: 88, level: 'ok'   },
    { host: 'admin.example.com',   score: 34, level: 'crit' },
    { host: 'mail.example.com',    score: 79, level: 'ok'   },
    { host: 'dev.example.com',     score: 51, level: 'warn' },
    { host: 'staging.example.com', score: 58, level: 'warn' },
  ];
  const scoreStyle = (level: string): React.CSSProperties => ({
    fontFamily: 'var(--mk-font-sans)', fontSize: 10, fontWeight: 600, padding: '2px 6px', borderRadius: 'var(--mk-radius-sm)',
    background: level === 'ok' ? 'var(--mk-success-dim)' : level === 'warn' ? 'var(--mk-warning-dim)' : 'var(--mk-red-dim)',
    color:      level === 'ok' ? 'var(--mk-success)'     : level === 'warn' ? 'var(--mk-warning)'     : 'var(--mk-red)',
  });
  return (
    <VisualCard title="Targets — attack surface view">
      <div style={{ fontFamily: 'var(--mk-font-sans)', fontSize: 12 }}>
        <div style={{ background: 'var(--mk-bg)', border: '1px solid var(--mk-border-dim)', borderRadius: 'var(--mk-radius-sm)', padding: '9px 11px', marginBottom: 5, display: 'flex', alignItems: 'center', justifyContent: 'space-between', color: 'var(--mk-text)' }}>
          <span style={{ fontFamily: 'var(--mk-font-mono)' }}>example.com</span>
          <span style={scoreStyle('warn')}>Score: 61</span>
        </div>
        {children.map((c, i) => (
          <div key={c.host} style={{ padding: '7px 11px 7px 26px', borderLeft: `1px solid ${c.level === 'crit' ? 'var(--mk-red)' : 'var(--mk-border-dim)'}`, margin: '2px 0 2px 11px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', color: 'var(--mk-text-muted)' }}>
            <span style={{ fontSize: 11, fontFamily: 'var(--mk-font-mono)' }}>{i < children.length - 1 ? '├─' : '└─'} {c.host}</span>
            <span style={scoreStyle(c.level)}>Score: {c.score}</span>
          </div>
        ))}
        <div style={{ marginTop: 14, fontSize: 10, color: 'var(--mk-text-sub)', borderTop: '1px solid var(--mk-border-dim)', paddingTop: 11 }}>
          <div style={{ marginBottom: 5 }}>Open ports across scope:</div>
          <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
            {[':22 SSH', ':80 HTTP', ':443 HTTPS'].map(p => (
              <span key={p} style={{ background: 'var(--mk-bg-elevated)', padding: '2px 7px', borderRadius: 'var(--mk-radius-sm)', color: 'var(--mk-text-muted)', fontFamily: 'var(--mk-font-mono)', fontSize: 10 }}>{p}</span>
            ))}
            {[':3306 MySQL', ':5432 Postgres'].map(p => (
              <span key={p} style={{ background: 'var(--mk-red-dim)', padding: '2px 7px', borderRadius: 'var(--mk-radius-sm)', color: 'var(--mk-red)', fontFamily: 'var(--mk-font-mono)', fontSize: 10 }}>{p}</span>
            ))}
          </div>
        </div>
      </div>
    </VisualCard>
  );
}

export default function Features() {
  const blocks = [
    {
      label: 'AI in every report',
      title: <>AI insights in<br />every exported report.</>,
      body: 'When you download a PDF, CSV, or JSON report, the AI analysis comes with it — plain-language summaries, priority actions, and fix instructions per finding. Share with your client without rewriting anything.',
      bullets: ['AI summary at the top of every PDF', 'Per-finding remediation included', 'Priority actions listed first', 'Positive notes on what\'s working'],
      visual: <AIReportVisual />,
      reverse: false,
    },
    {
      label: 'Bulk scanning',
      title: <>Scan 500 targets.<br />Watch every one.</>,
      body: 'Upload a list of targets or paste them directly. PTK fans out across Celery workers in smart batches — fast tools run immediately, slow tools queue intelligently. Watch per-target progress in real time.',
      bullets: ['Up to 500 targets per job', 'Per-target progress tracking', 'Smart batching by tool speed', 'AI analysis per target'],
      visual: <BulkScanVisual />,
      reverse: true,
    },
    {
      label: 'Scheduled monitoring',
      title: <>Set it. Get briefed<br />when something changes.</>,
      body: 'Schedule scans with cron — daily, weekly, monthly, or custom. Get email alerts on new critical findings. Your dashboard explains what changed and why, every morning.',
      bullets: ['6 built-in schedules + custom cron', 'Email on new critical findings', 'AI daily briefing on changes', 'Score trend over 30 days'],
      visual: <ScheduleVisual />,
      reverse: false,
    },
    {
      label: 'Attack surface tracking',
      title: <>Organize assets<br />like a professional.</>,
      body: 'Group subdomains under their parent domain. Every target gets its own score, finding history, and scan timeline. Discover subdomains and bulk-scan them in two clicks.',
      bullets: ['Parent → subdomain hierarchy', 'Per-target security score', 'Attack surface tracking', 'Subdomain Mapper → bulk scan in 2 clicks'],
      visual: <AttackSurfaceVisual />,
      reverse: true,
    },
  ];

  return (
    <section id="features" className="mk-section" style={{ background: 'var(--mk-bg-card)' }}>
      <div className="mk-container">
        <FadeUp style={{ maxWidth: 520, marginBottom: 64 }}>
          <div className="mk-label">Features</div>
          <h2 style={{ fontFamily: 'var(--mk-font-sans)', fontWeight: 700, fontSize: 'clamp(26px, 3.2vw, 36px)', color: 'var(--mk-text)', marginBottom: 0 }}>
            Everything you need.<br />Nothing you don&apos;t.
          </h2>
        </FadeUp>

        {blocks.map((b, i) => (
          <FadeUp key={b.label} delay={0} style={{ marginBottom: i < blocks.length - 1 ? 96 : 0 }}>
            <div style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: 80, alignItems: 'center',
              direction: b.reverse ? 'rtl' : 'ltr',
            }} className="mk-feature-block">
              <div style={{ direction: 'ltr' }}>
                <FeatureText label={b.label} title={b.title} body={b.body} bullets={b.bullets} />
              </div>
              <div style={{ direction: 'ltr' }}>{b.visual}</div>
            </div>
          </FadeUp>
        ))}
      </div>

      <style>{`
        @media (max-width: 900px) {
          .mk-feature-block {
            grid-template-columns: 1fr !important;
            direction: ltr !important;
            gap: 36px !important;
          }
        }
      `}</style>
    </section>
  );
}
