'use client';

import React from 'react';
import { Sparkles, ShieldAlert, Wrench, ArrowRight, CheckCircle2, Terminal } from 'lucide-react';
import { FadeUp, StaggerChildren, useInView, useTyping, useTilt } from './motion';

function UnderstandPreview() {
  const { ref, inView } = useInView();
  const briefing = useTyping(
    'Two issues need immediate attention on api.example.com. SSH is exposed to the internet and nginx is running an outdated version with known memory corruption.',
    22, inView, 300,
  );
  const showCursor = briefing.length > 0 && briefing.length < 130;

  return (
    <div ref={ref} style={{
      background: 'var(--mk-bg)', border: '1px solid var(--mk-border)',
      borderRadius: 8, padding: '14px 16px', fontSize: 12,
    }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
        <span style={{ fontSize: 10, fontWeight: 700, color: 'var(--mk-accent-text)', letterSpacing: '0.06em' }}>
          RAW LOG TRANSLATION
        </span>
        <span style={{ fontSize: 9, fontWeight: 700, padding: '2px 6px', borderRadius: 4, background: 'rgba(239,68,68,0.1)', color: '#DC2626' }}>
          HIGH RISK
        </span>
      </div>
      <div style={{ color: 'var(--mk-text-muted)', fontSize: 12, lineHeight: 1.6, minHeight: 52 }}>
        {briefing}
        {showCursor && <span style={{ display: 'inline-block', width: 2, height: 12, background: 'var(--mk-accent)', marginLeft: 2, verticalAlign: 'middle', animation: 'mk-blink 0.8s step-end infinite' }} />}
      </div>
      <div style={{ marginTop: 8, paddingTop: 8, borderTop: '1px solid var(--mk-border-dim)', display: 'flex', alignItems: 'center', gap: 6, color: 'var(--mk-text-sub)', fontSize: 11 }}>
        <CheckCircle2 size={12} color="var(--mk-success)" />
        <span>Eliminates hours of manual terminal log triage</span>
      </div>
      <style>{`@keyframes mk-blink{0%,100%{opacity:1}50%{opacity:0}}`}</style>
    </div>
  );
}

function PrioritizePreview() {
  const { ref, inView } = useInView();
  return (
    <div ref={ref} style={{
      background: 'var(--mk-bg)', border: '1px solid var(--mk-border)',
      borderRadius: 8, padding: '14px 16px', fontSize: 12,
    }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
        <span style={{ fontSize: 10, fontWeight: 700, color: 'var(--mk-accent-text)', letterSpacing: '0.06em' }}>
          BLAST RADIUS & EXPLOITABILITY
        </span>
        <span style={{ fontSize: 9, fontWeight: 700, padding: '2px 6px', borderRadius: 4, background: 'rgba(234,88,12,0.1)', color: '#EA580C' }}>
          CVSS 9.8
        </span>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', padding: '5px 8px', background: 'rgba(220,38,38,0.06)', borderRadius: 4 }}>
          <span style={{ fontFamily: 'var(--mk-font-mono)', fontSize: 11, color: '#DC2626' }}>CVE-2021-23017 (nginx)</span>
          <span style={{ fontSize: 10, fontWeight: 700, color: '#DC2626' }}>PUBLIC EXPOSURE</span>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', padding: '5px 8px', background: 'var(--mk-bg-elevated)', borderRadius: 4 }}>
          <span style={{ fontFamily: 'var(--mk-font-mono)', fontSize: 11, color: 'var(--mk-text)' }}>Port 3306 (MySQL)</span>
          <span style={{ fontSize: 10, fontWeight: 600, color: '#EA580C' }}>0.0.0.0/0 INGRESS</span>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', padding: '5px 8px', background: 'var(--mk-bg-elevated)', borderRadius: 4 }}>
          <span style={{ fontFamily: 'var(--mk-font-mono)', fontSize: 11, color: 'var(--mk-text-muted)' }}>TLS 1.2 Cipher Suite</span>
          <span style={{ fontSize: 10, fontWeight: 600, color: 'var(--mk-success)' }}>ACCEPTABLE</span>
        </div>
      </div>
      <div style={{ marginTop: 8, paddingTop: 8, borderTop: '1px solid var(--mk-border-dim)', fontSize: 11, color: 'var(--mk-text-sub)' }}>
        Filters noise: focuses security teams on active attack paths
      </div>
    </div>
  );
}

function RemediatePreview() {
  const { ref, inView } = useInView();
  return (
    <div ref={ref} style={{
      background: 'var(--mk-bg)', border: '1px solid var(--mk-border)',
      borderRadius: 8, padding: '14px 16px', fontSize: 12,
    }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
        <span style={{ fontSize: 10, fontWeight: 700, color: 'var(--mk-accent-text)', letterSpacing: '0.06em' }}>
          STACK-AWARE PATCH
        </span>
        <span style={{ fontSize: 9, fontWeight: 700, padding: '2px 6px', borderRadius: 4, background: 'rgba(16,185,129,0.1)', color: '#059669' }}>
          READY
        </span>
      </div>
      <div style={{ fontFamily: 'var(--mk-font-mono)', fontSize: 11, color: 'var(--mk-text)', background: 'var(--mk-bg-card)', border: '1px solid var(--mk-border-dim)', borderRadius: 6, padding: '8px 10px', marginBottom: 8 }}>
        <div style={{ color: 'var(--mk-text-sub)', fontSize: 10, marginBottom: 2 }}># Ubuntu / Debian fix:</div>
        <div style={{ color: 'var(--mk-accent-text)' }}>sudo apt update &amp;&amp; apt install --only-upgrade nginx</div>
      </div>
      <div style={{ fontFamily: 'var(--mk-font-mono)', fontSize: 11, color: 'var(--mk-text)', background: 'var(--mk-bg-card)', border: '1px solid var(--mk-border-dim)', borderRadius: 6, padding: '8px 10px' }}>
        <div style={{ color: 'var(--mk-text-sub)', fontSize: 10, marginBottom: 2 }}># Dockerfile update:</div>
        <div style={{ color: '#10B981' }}>FROM nginx:1.21-alpine <span style={{ color: 'var(--mk-text-sub)' }}>(was 1.18)</span></div>
      </div>
    </div>
  );
}

const PILLARS = [
  {
    id: 'understand',
    icon: Sparkles,
    tag: 'Understand',
    title: 'Plain-Language Root Causes',
    body: 'Turns complex terminal dumps, XML scans, and cryptic CVE advisories into clear, human-readable explanations. Developers understand the risk in 10 seconds without security jargon.',
    preview: <UnderstandPreview />,
  },
  {
    id: 'prioritize',
    icon: ShieldAlert,
    tag: 'Prioritize',
    title: 'Exploitability & Blast Radius',
    body: 'Separates benign noise from true breach threats. Evaluates CVSS v3.1 vectors, checks whether vulnerable ports are publicly exposed, and highlights the attack path before attackers exploit it.',
    preview: <PrioritizePreview />,
  },
  {
    id: 'remediate',
    icon: Wrench,
    tag: 'Remediate',
    title: 'Stack-Aware Code Patches',
    body: 'Generates ready-to-execute fix commands tailored to your detected operating system, web server, and container environment. Fix issues directly rather than searching StackOverflow.',
    preview: <RemediatePreview />,
  },
];

function PillarCard({ pillar }: { pillar: typeof PILLARS[number] }) {
  const Icon = pillar.icon;
  const { ref, onMouseMove, onMouseLeave } = useTilt(4);

  return (
    <div
      ref={ref}
      onMouseMove={onMouseMove}
      style={{
        background: 'var(--mk-bg-card)',
        border: '1px solid var(--mk-border)',
        borderRadius: 'var(--mk-radius-lg)',
        padding: '24px 22px',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        boxShadow: 'var(--mk-shadow-sm)',
        transition: 'transform 0.2s, box-shadow 0.2s, border-color 0.2s',
      }}
      onMouseEnter={e => {
        e.currentTarget.style.borderColor = 'var(--mk-accent-border)';
        e.currentTarget.style.boxShadow = 'var(--mk-shadow-md)';
        e.currentTarget.style.transform = 'translateY(-2px)';
      }}
      onMouseLeave={e => {
        onMouseLeave();
        e.currentTarget.style.borderColor = 'var(--mk-border)';
        e.currentTarget.style.boxShadow = 'var(--mk-shadow-sm)';
        e.currentTarget.style.transform = 'translateY(0)';
      }}
    >
      <div>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
          <div style={{
            width: 36, height: 36, borderRadius: 8,
            background: 'var(--mk-accent-dim)', border: '1px solid var(--mk-accent-border)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <Icon size={18} color="var(--mk-accent)" />
          </div>
          <span style={{
            fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em',
            padding: '3px 8px', borderRadius: 4, background: 'var(--mk-accent-dim)', color: 'var(--mk-accent-text)',
          }}>
            {pillar.tag}
          </span>
        </div>

        <h3 style={{ fontFamily: 'var(--mk-font-sans)', fontSize: 16, fontWeight: 700, color: 'var(--mk-text)', marginBottom: 8 }}>
          {pillar.title}
        </h3>
        <p style={{ fontFamily: 'var(--mk-font-sans)', fontSize: 13, color: 'var(--mk-text-muted)', lineHeight: 1.65, marginBottom: 18 }}>
          {pillar.body}
        </p>
      </div>

      <div style={{ marginTop: 'auto' }}>
        {pillar.preview}
      </div>
    </div>
  );
}

export default function AIShowcase() {
  return (
    <section
      id="ai"
      className="mk-section"
      style={{ background: 'var(--mk-bg-card)', position: 'relative', overflow: 'hidden' }}
    >
      <div className="mk-container" style={{ position: 'relative', zIndex: 1 }}>
        <FadeUp style={{ maxWidth: 880, marginBottom: 28 }}>
          <div className="mk-label">The AI Advantage</div>
          <h2 style={{
            fontFamily: 'var(--mk-font-sans)', fontWeight: 800,
            fontSize: 'clamp(22px, 2.7vw, 34px)', color: 'var(--mk-text)',
            marginBottom: 10, letterSpacing: '-0.025em', lineHeight: 1.2,
          }}>
            AI that removes the tedious parts of security.
          </h2>
          <p style={{ fontFamily: 'var(--mk-font-sans)', fontSize: 15, color: 'var(--mk-text-muted)', lineHeight: 1.7, margin: 0, maxWidth: 680 }}>
            Instead of dumping raw terminal logs on you, Pentoolkit&apos;s AI performs the three jobs every security engineer needs:
            it translates findings, prioritizes true exploit paths, and writes exact remediation patches.
          </p>
        </FadeUp>

        <StaggerChildren
          stagger={100}
          style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 20, alignItems: 'stretch' }}
          className="mk-ai-grid"
        >
          {PILLARS.map(p => <PillarCard key={p.id} pillar={p} />)}
        </StaggerChildren>

        <FadeUp delay={160} style={{ marginTop: 28 }}>
          <div style={{
            textAlign: 'center', fontFamily: 'var(--mk-font-sans)', fontSize: 12,
            color: 'var(--mk-text-muted)', padding: '14px',
            background: 'var(--mk-bg)', border: '1px solid var(--mk-border)',
            borderRadius: 'var(--mk-radius-sm)',
          }}>
            ✦ AI insights, blast radius evaluations, and copy-paste remediation scripts are automatically bundled into all exported PDF reports.{' '}
            <a href="/register" style={{ color: 'var(--mk-accent-text)', textDecoration: 'none', fontWeight: 600, marginLeft: 4 }}>
              Try it free →
            </a>
          </div>
        </FadeUp>
      </div>

      <style>{`
        @media (max-width: 1024px) {
          .mk-ai-grid { grid-template-columns: 1fr !important; gap: 16px !important; }
        }
      `}</style>
    </section>
  );
}
