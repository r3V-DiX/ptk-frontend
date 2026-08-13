'use client';

import Link from 'next/link';
import Image from 'next/image';
import { Keyboard, ClipboardList, Users, Target, Play, Sparkles, ArrowRight } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { FadeUp, StaggerChildren, useTilt } from './motion';

const PERSONAS: { Icon: LucideIcon; title: string; body: string; features: string[] }[] = [
  {
    Icon: Keyboard,
    title: 'The solo pentester',
    body: 'You run port scanners, vulnerability scanners, and subdomain mappers separately and lose track of findings. PTK gives you one place for everything — plus AI that writes the briefing so you don\'t have to.',
    features: [
      '20+ tools, zero config overhead',
      'AI briefing after every scan',
      'Raw XML/JSON always accessible',
      'No credits, no per-scan limits',
    ],
  },
  {
    Icon: Users,
    title: 'The security team',
    body: 'Your company has 50 domains and needs continuous monitoring. PTK runs scheduled scans, AI explains what changed each week, and your score trend proves security is improving over time.',
    features: [
      'Scheduled scanning with email alerts',
      'AI daily briefing explains score changes',
      'Finding status tracking (open/fixed/accepted)',
      '30-day security score trend',
    ],
  },
  {
    Icon: ClipboardList,
    title: 'The consultant',
    body: 'You scan client assets and need professional deliverables. PTK organizes targets by client, AI writes the finding explanations, and PDF reports include remediation steps clients can follow.',
    features: [
      'Target groups per client',
      'AI remediation in exported reports',
      'Bulk scan up to 500 targets',
      'PDF, CSV, JSON export in one click',
    ],
  },
];

function PersonaCard({ p }: { p: typeof PERSONAS[number] }) {
  const Icon = p.Icon;
  const { ref, onMouseMove, onMouseLeave } = useTilt(5);
  return (
    <div
      ref={ref}
      onMouseMove={onMouseMove}
      onMouseLeave={onMouseLeave}
      style={{
        background: 'var(--mk-bg-card)', border: '1px solid var(--mk-border)',
        borderRadius: 'var(--mk-radius-lg)', padding: '32px 28px',
        boxShadow: 'var(--mk-shadow-sm)',
        transition: 'box-shadow 0.15s, border-color 0.15s, transform 0.15s',
        willChange: 'transform',
      }}
    >
      <div style={{ marginBottom: 18 }}>
        <Icon size={24} color="var(--mk-accent)" />
      </div>
      <div style={{ fontFamily: 'var(--mk-font-sans)', fontSize: 15, color: 'var(--mk-text)', marginBottom: 12, fontWeight: 600 }}>
        {p.title}
      </div>
      <p style={{ fontFamily: 'var(--mk-font-sans)', fontSize: 14, color: 'var(--mk-text-muted)', lineHeight: 1.75, marginBottom: 22 }}>
        {p.body}
      </p>
      <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
        {p.features.map(f => (
          <li key={f} style={{
            fontFamily: 'var(--mk-font-sans)', fontSize: 12, color: 'var(--mk-text-muted)',
            padding: '6px 0', borderBottom: '1px solid var(--mk-border-dim)',
            display: 'flex', alignItems: 'center', gap: 8,
          }}>
            <ArrowRight size={11} color="var(--mk-accent)" /> {f}
          </li>
        ))}
      </ul>
    </div>
  );
}

export function Personas() {
  return (
    <section id="personas" className="mk-section" style={{ background: 'var(--mk-bg-card)' }}>
      <div className="mk-container">
        <FadeUp>
          <div className="mk-label">Who it&apos;s for</div>
          <h2 style={{ fontFamily: 'var(--mk-font-sans)', fontWeight: 700, fontSize: 'clamp(24px, 3vw, 34px)', color: 'var(--mk-text)', marginBottom: 12 }}>
            Built for people who<br />actually run scans.
          </h2>
          <p style={{ fontFamily: 'var(--mk-font-sans)', fontSize: 15, color: 'var(--mk-text-muted)', marginBottom: 48 }}>
            Not a compliance checkbox. A working tool for working security professionals.
          </p>
        </FadeUp>

        <StaggerChildren stagger={120} style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 14 }} className="mk-personas-grid">
          {PERSONAS.map(p => <PersonaCard key={p.title} p={p} />)}
        </StaggerChildren>
      </div>

      <style>{`
        @media (max-width: 900px) {
          .mk-personas-grid { grid-template-columns: 1fr !important; }
        }
      `}</style>
    </section>
  );
}

export function SelfHosted() {
  const steps: { num: string; Icon: LucideIcon; title: string; body: string; accent: boolean }[] = [
    { num: '01', Icon: Users,    title: 'Create your account',  body: 'Sign up in seconds. No credit card required. Your account is ready immediately.', accent: false },
    { num: '02', Icon: Target,   title: 'Add your targets',     body: 'Add domains, IPs, or CIDR ranges. Organize them into groups by client or project.', accent: false },
    { num: '03', Icon: Play,     title: 'Run your first scan',  body: 'Pick a preset, launch. Results appear in real time. AI analysis starts automatically.', accent: false },
    { num: '04', Icon: Sparkles, title: 'Read your briefing',   body: 'AI explains every finding — what it means, why it\'s dangerous, and how to fix it.', accent: true },
  ];

  return (
    <section id="getstarted" style={{
      background: 'var(--mk-bg)',
      borderTop: '1px solid var(--mk-border)',
      borderBottom: '1px solid var(--mk-border)',
    }} className="mk-section">
      <div className="mk-container">
        <FadeUp>
          <div className="mk-label">Get started</div>
          <h2 style={{ fontFamily: 'var(--mk-font-sans)', fontWeight: 700, fontSize: 'clamp(24px, 3vw, 34px)', color: 'var(--mk-text)', marginBottom: 12 }}>
            Up and scanning<br />in minutes.
          </h2>
          <p style={{ fontFamily: 'var(--mk-font-sans)', fontSize: 15, color: 'var(--mk-text-muted)', marginBottom: 52 }}>
            No installation. No configuration. Open your browser, start scanning, get AI insights.
          </p>
        </FadeUp>

        <StaggerChildren stagger={100} style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 10 }} className="mk-getstarted-grid">
          {steps.map((s, i) => {
            const Icon = s.Icon;
            return (
              <div key={s.num} style={{
                background: s.accent
                  ? 'linear-gradient(160deg, rgba(99,102,241,0.07) 0%, rgba(99,102,241,0.02) 100%)'
                  : 'var(--mk-bg-card)',
                border: s.accent ? '1px solid var(--mk-accent-border)' : '1px solid var(--mk-border)',
                borderRadius: 'var(--mk-radius-lg)', padding: '26px 22px', position: 'relative',
                boxShadow: s.accent ? '0 0 0 1px rgba(99,102,241,0.1), var(--mk-shadow-sm)' : 'var(--mk-shadow-sm)',
                transition: 'transform 0.2s, box-shadow 0.2s',
              }}
                onMouseEnter={e => { const el = e.currentTarget as HTMLDivElement; el.style.transform = 'translateY(-2px)'; el.style.boxShadow = 'var(--mk-shadow-md)'; }}
                onMouseLeave={e => { const el = e.currentTarget as HTMLDivElement; el.style.transform = ''; el.style.boxShadow = s.accent ? '0 0 0 1px rgba(99,102,241,0.1), var(--mk-shadow-sm)' : 'var(--mk-shadow-sm)'; }}
              >
                {i < steps.length - 1 && (
                  <div style={{
                    position: 'absolute', right: -14, top: '50%',
                    transform: 'translateY(-50%)', zIndex: 2,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                  }}>
                    <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                      <path d="M3 8h10M9 4l4 4-4 4" stroke="var(--mk-accent)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                  </div>
                )}
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 18 }}>
                  <div style={{
                    width: 28, height: 28, borderRadius: '50%', flexShrink: 0,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    background: s.accent ? 'var(--mk-accent)' : 'var(--mk-bg-elevated)',
                    border: s.accent ? 'none' : '1px solid var(--mk-border-strong)',
                    fontFamily: 'var(--mk-font-sans)', fontSize: 11, fontWeight: 700,
                    color: s.accent ? '#fff' : 'var(--mk-text-sub)',
                  }}>
                    {i + 1}
                  </div>
                  <Icon size={16} color={s.accent ? 'var(--mk-accent)' : 'var(--mk-text-muted)'} />
                </div>
                <div style={{ fontFamily: 'var(--mk-font-sans)', fontSize: 13, color: 'var(--mk-text)', fontWeight: 600, marginBottom: 8 }}>
                  {s.title}
                </div>
                <p style={{ fontFamily: 'var(--mk-font-sans)', fontSize: 13, color: 'var(--mk-text-muted)', lineHeight: 1.65 }}>{s.body}</p>
              </div>
            );
          })}
        </StaggerChildren>

        <div style={{ marginTop: 44, textAlign: 'center' }}>
          <Link href="/register" style={{
            display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
            height: 42, padding: '0 24px',
            fontFamily: 'var(--mk-font-sans)', fontSize: 14, fontWeight: 600,
            background: 'var(--mk-accent)', color: '#fff',
            borderRadius: 'var(--mk-radius-sm)',
            textDecoration: 'none', transition: 'opacity 0.15s',
          }}>
            Create free account
          </Link>
        </div>
      </div>

      <style>{`
        @media (max-width: 900px) { .mk-getstarted-grid { grid-template-columns: repeat(2,1fr) !important; } }
        @media (max-width: 540px) { .mk-getstarted-grid { grid-template-columns: 1fr !important; } }
      `}</style>
    </section>
  );
}

export function FinalCTA() {
  return (
    <section className="mk-section" style={{ background: 'var(--mk-bg-card)', textAlign: 'center', position: 'relative', overflow: 'hidden' }}>
      <div className="mk-container" style={{ position: 'relative', zIndex: 1 }}>
        <FadeUp>
        <div style={{ fontFamily: 'var(--mk-font-sans)', fontSize: 11, fontWeight: 600, letterSpacing: '0.12em', color: 'var(--mk-accent-text)', textTransform: 'uppercase', marginBottom: 20 }}>
          Get started today
        </div>
        <h2 style={{ fontFamily: 'var(--mk-font-sans)', fontWeight: 700, fontSize: 'clamp(24px, 4vw, 44px)', color: 'var(--mk-text)', marginBottom: 16, lineHeight: 1.15 }}>
          Security scanning that<br />
          <span style={{ color: 'var(--mk-accent-text)' }}>actually explains itself.</span>
        </h2>
        <p style={{ fontFamily: 'var(--mk-font-sans)', fontSize: 16, color: 'var(--mk-text-muted)', marginBottom: 16, maxWidth: 480, marginLeft: 'auto', marginRight: 'auto' }}>
          20+ tools. AI insights on every finding.<br />
          Professional reports. Free to start.
        </p>

        <div style={{
          display: 'inline-block',
          fontFamily: 'var(--mk-font-sans)', fontSize: 13,
          color: 'var(--mk-text-muted)',
          background: 'var(--mk-accent-dim)',
          border: '1px solid var(--mk-accent-border)',
          borderRadius: 'var(--mk-radius-sm)', padding: '10px 18px',
          marginBottom: 36,
          lineHeight: 1.6,
        }}>
          Every scan automatically tells you <strong style={{ color: 'var(--mk-text)' }}>what was found</strong>,{' '}
          <strong style={{ color: 'var(--mk-text)' }}>why it&apos;s dangerous</strong>,{' '}
          and <strong style={{ color: 'var(--mk-text)' }}>exactly how to fix it.</strong>
        </div>

        <div style={{ display: 'flex', justifyContent: 'center', gap: 12, flexWrap: 'wrap', marginBottom: 28 }}>
          <Link href="/register" style={{
            display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
            height: 42, padding: '0 24px',
            fontFamily: 'var(--mk-font-sans)', fontSize: 14, fontWeight: 600,
            background: 'var(--mk-accent)', color: '#fff',
            borderRadius: 'var(--mk-radius-sm)',
            textDecoration: 'none', transition: 'opacity 0.15s',
          }}>
            Start scanning free
          </Link>
          <a href="#tools" style={{
            display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
            height: 42, padding: '0 24px',
            fontFamily: 'var(--mk-font-sans)', fontSize: 14, fontWeight: 500,
            background: 'transparent', color: 'var(--mk-text-muted)',
            border: '1px solid var(--mk-border-strong)',
            borderRadius: 'var(--mk-radius-sm)',
            textDecoration: 'none',
          }}>
            See the tools →
          </a>
        </div>
        <div style={{
          display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 12,
          fontFamily: 'var(--mk-font-sans)', fontSize: 11, color: 'var(--mk-text-sub)',
        }}>
          {['No credit card', 'No setup', 'Free to start'].map((t, i) => (
            <span key={t} style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              {i > 0 && <span style={{ width: 1, height: 12, background: 'var(--mk-border)', display: 'inline-block' }} />}
              {t}
            </span>
          ))}
        </div>
        </FadeUp>
      </div>
    </section>
  );
}

export function Footer() {
  const cols = [
    {
      title: 'Product',
      links: [
        { label: 'Features', href: '#features' },
        { label: 'Tool library', href: '#tools' },
        { label: 'AI Insights', href: '#ai' },
        { label: 'Changelog', href: '#' },
      ],
    },
    {
      title: 'Resources',
      links: [
        { label: 'Documentation', href: '#' },
        { label: 'API reference', href: '#' },
        { label: 'Support', href: '#' },
      ],
    },
    {
      title: 'Legal',
      links: [
        { label: 'Privacy Policy', href: 'https://www.rivedix.com/privacy-policy' },
        { label: 'Terms of Use', href: 'https://www.rivedix.com/terms-and-conditions' },
      ],
    },
  ];

  return (
    <footer style={{ background: '#0F172A', padding: '56px 0 28px' }}>
      <div className="mk-container">
        <FadeUp>
        <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr 1fr', gap: 48, marginBottom: 44 }} className="mk-footer-grid">
          <div>
            {/* Logo */}
            <div style={{ marginBottom: 16 }}>
              <Image
                src="/logo-white.svg"
                alt="Pentoolkit"
                width={160}
                height={48}
                style={{ objectFit: 'contain', objectPosition: 'left center' }}
              />
            </div>
            <p style={{ fontFamily: 'var(--mk-font-sans)', fontSize: 13, color: '#94A3B8', lineHeight: 1.75, marginBottom: 12 }}>
              Professional security scanning platform.
            </p>
            <div style={{ fontFamily: 'var(--mk-font-sans)', fontSize: 11, color: '#64748B', marginBottom: 6 }}>
              AI-Powered Security Platform
            </div>
            <div style={{ fontFamily: 'var(--mk-font-sans)', fontSize: 11, color: '#64748B' }}>
              A product by{' '}
              <a href="https://rivedix.com" target="_blank" rel="noopener noreferrer" style={{ color: '#A5B4FC', textDecoration: 'none', fontWeight: 600 }}>
                Rivedix Technology Solutions
              </a>
            </div>
          </div>

          {cols.map(col => (
            <div key={col.title}>
              <div style={{ fontFamily: 'var(--mk-font-sans)', fontSize: 11, fontWeight: 600, color: '#94A3B8', letterSpacing: '0.08em', textTransform: 'uppercase', marginBottom: 14 }}>
                {col.title}
              </div>
              <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
                {col.links.map(l => (
                  <li key={l.label} style={{ marginBottom: 9 }}>
                    <a href={l.href} style={{ fontFamily: 'var(--mk-font-sans)', fontSize: 13, color: '#64748B', textDecoration: 'none', transition: 'color 0.15s' }}
                      onMouseEnter={e => (e.currentTarget.style.color = '#E2E8F0')}
                      onMouseLeave={e => (e.currentTarget.style.color = '#64748B')}
                    >
                      {l.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div style={{ borderTop: '1px solid rgba(255,255,255,0.08)', paddingTop: 22, display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontFamily: 'var(--mk-font-sans)', fontSize: 11, color: '#475569' }}>
          <span>© 2026 Pentoolkit · by Rivedix</span>
          <span>
            <a href="https://rivedix.com" target="_blank" rel="noopener noreferrer" style={{ color: '#475569', textDecoration: 'none' }}>rivedix.com</a>
          </span>
        </div>
        </FadeUp>
      </div>

      <style>{`
        @media (max-width: 768px) { .mk-footer-grid { grid-template-columns: 1fr 1fr !important; } }
        @media (max-width: 480px) { .mk-footer-grid { grid-template-columns: 1fr !important; } }
      `}</style>
    </footer>
  );
}
