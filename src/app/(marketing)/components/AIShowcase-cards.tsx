'use client';

import { Sparkles, Wrench, Lightbulb, ClipboardList } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useInView, useTyping, useTilt } from './motion';

// ── Shared card shell ────────────────────────────────────────────────────────
export function AICard({
  label, labelSub, Icon, title, body, children,
}: {
  label: string; labelSub: string; Icon: LucideIcon;
  title: string; body: string; children: React.ReactNode;
}) {
  const { ref, onMouseMove, onMouseLeave } = useTilt(4);
  return (
    <div
      ref={ref}
      onMouseMove={onMouseMove}
      onMouseLeave={onMouseLeave}
      style={{
        background: 'var(--mk-bg-card)', border: '1px solid var(--mk-border)',
        borderRadius: 'var(--mk-radius-lg)', overflow: 'hidden',
        display: 'flex', flexDirection: 'column', height: '100%',
        boxShadow: 'var(--mk-shadow-md)',
        transition: 'box-shadow 0.15s, border-color 0.15s, transform 0.15s',
        willChange: 'transform',
      }}
    >
      <div style={{ padding: '20px 22px 16px', borderBottom: '1px solid var(--mk-border)', background: 'var(--mk-accent-dim)' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
          <span style={{ fontFamily: 'var(--mk-font-sans)', fontSize: 9, fontWeight: 700, letterSpacing: '0.12em', color: 'var(--mk-accent-text)', background: 'var(--mk-accent-dim)', border: '1px solid var(--mk-accent-border)', padding: '3px 8px', borderRadius: 'var(--mk-radius-sm)', textTransform: 'uppercase' }}>{label}</span>
          <span style={{ fontFamily: 'var(--mk-font-sans)', fontSize: 10, color: 'var(--mk-text-sub)' }}>{labelSub}</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
          <div style={{ width: 36, height: 36, flexShrink: 0, background: 'var(--mk-accent-dim)', border: '1px solid var(--mk-accent-border)', borderRadius: 'var(--mk-radius-sm)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Icon size={18} color="var(--mk-accent)" />
          </div>
          <div>
            <div style={{ fontFamily: 'var(--mk-font-sans)', fontSize: 14, fontWeight: 600, color: 'var(--mk-text)', marginBottom: 6, lineHeight: 1.3 }}>{title}</div>
            <p style={{ fontFamily: 'var(--mk-font-sans)', fontSize: 13, color: 'var(--mk-text-muted)', lineHeight: 1.65, margin: 0 }}>{body}</p>
          </div>
        </div>
      </div>
      <div style={{ padding: '18px 22px 22px', flex: 1 }}>{children}</div>
    </div>
  );
}

export function MockBlock({ children }: { children: React.ReactNode }) {
  return (
    <div style={{ background: 'var(--mk-bg)', border: '1px solid var(--mk-border)', borderRadius: 'var(--mk-radius-sm)', padding: '14px 16px', fontFamily: 'var(--mk-font-sans)', fontSize: 12, lineHeight: 1.75 }}>
      {children}
    </div>
  );
}

// ── InsightsCard — typing animation ──────────────────────────────────────────
const AI_LINES = [
  { text: 'Restrict SSH port 22 to known IPs only.', isGood: false, delay: 0 },
  { text: 'Update nginx to 1.21+ — CVE-2021-23017 patch.', isGood: false, delay: 900 },
  { text: 'TLS configuration looks good. No action needed.', isGood: true, delay: 1900 },
];

export function InsightsCard() {
  const { ref, inView } = useInView();
  const briefing = useTyping(
    'Two issues need immediate attention on api.example.com. SSH is exposed to the internet and nginx is running a vulnerable version.',
    22, inView, 400,
  );
  const showCursor = briefing.length > 0 && briefing.length < 120;

  return (
    <AICard label="Scan Insights" labelSub="after every scan" Icon={Sparkles}
      title="Plain-language security briefing"
      body="After every scan, AI reads the findings and writes a summary any developer can understand. Critical issues first, safe things confirmed."
    >
      <MockBlock>
        <div ref={ref}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
            <span style={{ color: 'var(--mk-accent-text)', fontSize: 11, fontWeight: 600 }}>AI ANALYSIS</span>
            <span style={{ fontSize: 9, fontWeight: 700, padding: '2px 7px', borderRadius: 'var(--mk-radius-sm)', background: 'var(--mk-red-dim)', color: 'var(--mk-red)', letterSpacing: '0.08em' }}>HIGH RISK</span>
          </div>
          <div style={{ color: 'var(--mk-text-muted)', marginBottom: 10, fontSize: 12, lineHeight: 1.6, minHeight: 54 }}>
            {briefing}
            {showCursor && <span style={{ display: 'inline-block', width: 2, height: 12, background: 'var(--mk-accent)', marginLeft: 1, verticalAlign: 'middle', animation: 'mk-blink 0.8s step-end infinite' }} />}
          </div>
          <div style={{ color: 'var(--mk-text)', fontSize: 11, fontWeight: 600, marginBottom: 6 }}>PRIORITY ACTIONS</div>
          {AI_LINES.map((line, i) => (
            <div key={i} style={{ display: 'flex', gap: 8, fontSize: 11, color: line.isGood ? 'var(--mk-success)' : 'var(--mk-text-muted)', padding: '3px 0', opacity: inView ? 1 : 0, transform: inView ? 'translateY(0)' : 'translateY(6px)', transition: `opacity 0.4s ease ${line.delay + 2200}ms, transform 0.4s ease ${line.delay + 2200}ms` }}>
              <span style={{ color: line.isGood ? 'var(--mk-success)' : 'var(--mk-text-sub)', minWidth: 14 }}>{line.isGood ? '✓' : `${i + 1}.`}</span>
              {line.text}
            </div>
          ))}
        </div>
      </MockBlock>
      <style>{`@keyframes mk-blink{0%,100%{opacity:1}50%{opacity:0}}`}</style>
    </AICard>
  );
}

// ── RemediationCard — lines slide in from left ────────────────────────────────
export function RemediationCard() {
  const { ref, inView } = useInView();
  const sl = (d: number) => ({
    opacity: inView ? 1 : 0,
    transform: inView ? 'translateX(0)' : 'translateX(-10px)',
    transition: `opacity 0.38s ease ${d}ms, transform 0.38s ease ${d}ms`,
  });

  return (
    <AICard label="AI Remediation" labelSub="per finding" Icon={Wrench}
      title="Exact fix instructions, stack-aware"
      body="Click any finding to get step-by-step fix instructions specific to your detected stack. Copy-paste ready commands, Docker instructions included."
    >
      <MockBlock>
        <div ref={ref}>
          <div style={{ color: 'var(--mk-text)', fontSize: 11, fontWeight: 600, marginBottom: 8 }}>HOW TO FIX THIS</div>
          <div style={{ color: 'var(--mk-text-sub)', fontSize: 11, marginBottom: 10, fontFamily: 'var(--mk-font-mono)', ...sl(80) }}>
            nginx 1.18 — CVE-2021-23017
          </div>
          <div style={{ color: 'var(--mk-text-muted)', fontSize: 11, marginBottom: 8, lineHeight: 1.6, ...sl(200) }}>
            Path traversal flaw in nginx allows attackers to read files outside the web root.
          </div>
          <div style={{ color: 'var(--mk-text)', fontSize: 11, fontWeight: 600, marginBottom: 4, ...sl(340) }}>Fix (Ubuntu/Debian):</div>
          {['sudo apt update', 'sudo apt install nginx'].map((cmd, i) => (
            <div key={i} style={{ fontFamily: 'var(--mk-font-mono)', fontSize: 11, color: 'var(--mk-accent-text)', padding: '2px 0', ...sl(440 + i * 160) }}>
              {cmd}
            </div>
          ))}
          <div style={{ marginTop: 8, paddingTop: 8, borderTop: '1px solid var(--mk-border-dim)', color: 'var(--mk-text)', fontSize: 11, fontWeight: 600, marginBottom: 4, ...sl(760) }}>
            Docker:
          </div>
          <div style={{ color: 'var(--mk-accent-text)', fontSize: 11, fontFamily: 'var(--mk-font-mono)', ...sl(860) }}>FROM nginx:1.21-alpine</div>
          <div style={{ color: 'var(--mk-text-sub)', fontSize: 10, marginTop: 2, ...sl(920) }}>(was: 1.18)</div>
        </div>
      </MockBlock>
    </AICard>
  );
}

// ── PresetCard — recommendation slides up, buttons fade in ───────────────────
export function PresetCard() {
  const { ref, inView } = useInView();
  const up = (d: number, y = 12) => ({
    opacity: inView ? 1 : 0,
    transform: inView ? 'translateY(0)' : `translateY(${y}px)`,
    transition: `opacity 0.45s ease ${d}ms, transform 0.45s ease ${d}ms`,
  });

  return (
    <AICard label="AI Preset Picker" labelSub="before every scan" Icon={Lightbulb}
      title="AI recommends what to scan"
      body="PTK learns from your scan history. Before running a scan, it suggests the best preset based on what was found before and what's detected on the target."
    >
      <MockBlock>
        <div ref={ref}>
          <div style={{ color: 'var(--mk-text-sub)', fontSize: 10, marginBottom: 8, fontWeight: 600, letterSpacing: '0.06em', ...up(0, 6) }}>
            AI RECOMMENDATION
          </div>
          <div style={{ background: 'var(--mk-accent-dim)', border: '1px solid var(--mk-accent-border)', borderRadius: 'var(--mk-radius-sm)', padding: '10px 12px', marginBottom: 10, ...up(160) }}>
            <div style={{ color: 'var(--mk-text)', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Vulnerability Scan</div>
            <div style={{ color: 'var(--mk-text-muted)', fontSize: 11, lineHeight: 1.6 }}>Previous scan found nginx 1.18 (still vulnerable). Track CVE status.</div>
            <div style={{ color: 'var(--mk-text-sub)', fontSize: 10, marginTop: 6 }}>Estimated: ~20 minutes · Confidence: HIGH</div>
          </div>
          <div style={{ display: 'flex', gap: 6, ...up(400) }}>
            <div style={{ flex: 1, background: 'var(--mk-accent)', color: '#fff', fontFamily: 'var(--mk-font-sans)', fontSize: 11, fontWeight: 600, padding: '7px 0', textAlign: 'center', borderRadius: 'var(--mk-radius-sm)', cursor: 'pointer' }}>
              Use recommendation
            </div>
            <div style={{ flex: 1, background: 'transparent', border: '1px solid var(--mk-border-strong)', fontFamily: 'var(--mk-font-sans)', fontSize: 11, color: 'var(--mk-text-muted)', padding: '7px 0', textAlign: 'center', borderRadius: 'var(--mk-radius-sm)', cursor: 'pointer' }}>
              Pick manually
            </div>
          </div>
        </div>
      </MockBlock>
    </AICard>
  );
}

// ── BriefingCard — rows appear one by one ────────────────────────────────────
const ATTENTION_ITEMS = [
  { host: 'api.example.com', note: '2 critical · 3 days old', color: 'var(--mk-red)' },
  { host: 'admin.example.com', note: 'not scanned · 14d ago', color: 'var(--mk-warning)' },
];

export function BriefingCard() {
  const { ref, inView } = useInView();
  const fi = (d: number) => ({
    opacity: inView ? 1 : 0,
    transform: inView ? 'translateY(0)' : 'translateY(8px)',
    transition: `opacity 0.4s ease ${d}ms, transform 0.4s ease ${d}ms`,
  });

  return (
    <AICard label="Daily Briefing" labelSub="every morning" Icon={ClipboardList}
      title="Your daily security summary"
      body="Your dashboard opens with a plain-language summary of what changed, why your score moved, and what needs attention today. No digging through logs."
    >
      <MockBlock>
        <div ref={ref}>
          <div style={{ color: 'var(--mk-text)', fontSize: 11, fontWeight: 600, marginBottom: 8, ...fi(0) }}>
            SECURITY BRIEFING — Today
          </div>
          <div style={{ background: 'var(--mk-red-dim)', borderLeft: '2px solid var(--mk-red)', padding: '6px 10px', marginBottom: 10, fontSize: 11, color: 'var(--mk-text-muted)', lineHeight: 1.6, borderRadius: '0 var(--mk-radius-sm) var(--mk-radius-sm) 0', ...fi(150) }}>
            Your score dropped <span style={{ color: 'var(--mk-red)' }}>78 → 61</span>.<br />
            Cause: 2 new critical issues on <span style={{ fontFamily: 'var(--mk-font-mono)' }}>api.example.com</span>.
          </div>
          <div style={{ color: 'var(--mk-text)', fontSize: 11, fontWeight: 600, marginBottom: 6, ...fi(360) }}>
            NEEDS ATTENTION TODAY:
          </div>
          {ATTENTION_ITEMS.map((item, i) => (
            <div key={i} style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0', borderBottom: '1px solid var(--mk-border-dim)', fontSize: 11, ...fi(460 + i * 160) }}>
              <span style={{ color: 'var(--mk-text-muted)', fontFamily: 'var(--mk-font-mono)' }}>{item.host}</span>
              <span style={{ color: item.color }}>{item.note}</span>
            </div>
          ))}
          <div style={{ marginTop: 8, fontSize: 11, color: 'var(--mk-success)', display: 'flex', gap: 6, ...fi(780) }}>
            <span>✓</span>
            <span><span style={{ fontFamily: 'var(--mk-font-mono)' }}>mail.example.com</span> improved: 72 → 89</span>
          </div>
        </div>
      </MockBlock>
    </AICard>
  );
}
