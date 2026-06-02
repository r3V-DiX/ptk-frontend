'use client';

import { useEffect, useState, useRef } from 'react';
import Link from 'next/link';
import { Zap, Globe, Shield, Search, Network, Sparkles } from 'lucide-react';

const TOOLS = [
  { icon: Zap, name: 'Vulnerability Scanner', result: '12 findings', color: 'var(--mk-red)' },
  { icon: Network, name: 'Port Scanner', result: '3 open ports', color: 'var(--mk-warning)' },
  { icon: Shield, name: 'Headers Analyzer', result: '2 issues', color: 'var(--mk-warning)' },
  { icon: Search, name: 'TLS Analyzer', result: 'Secure', color: 'var(--mk-success)' },
];

export default function Hero() {
  const [toolsVisible, setToolsVisible] = useState(0);
  const [showSummary, setShowSummary] = useState(false);
  const [showAI, setShowAI] = useState(false);
  const [scanning, setScanning] = useState(true);
  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([]);

  useEffect(() => {
    function run() {
      timersRef.current.forEach(clearTimeout);
      timersRef.current = [];

      setToolsVisible(0);
      setShowSummary(false);
      setShowAI(false);
      setScanning(true);

      const schedule = (fn: () => void, ms: number) => {
        const t = setTimeout(fn, ms);
        timersRef.current.push(t);
        return t;
      };

      schedule(() => setToolsVisible(1), 600);
      schedule(() => setToolsVisible(2), 1400);
      schedule(() => setToolsVisible(3), 2200);
      schedule(() => { setToolsVisible(4); setScanning(false); }, 3000);
      schedule(() => setShowSummary(true), 3600);
      schedule(() => setShowAI(true), 4400);
      schedule(() => run(), 10000);
    }

    const initial = setTimeout(run, 1000);
    return () => {
      clearTimeout(initial);
      timersRef.current.forEach(clearTimeout);
    };
  }, []);

  return (
    <section style={{
      minHeight: '100vh',
      display: 'flex', alignItems: 'center',
      paddingTop: 80,
      position: 'relative', overflow: 'hidden',
    }}>
      {/* Layer 1 — subtle dot grid */}
      <div style={{
        position: 'absolute', inset: 0,
        backgroundImage: 'radial-gradient(circle, rgba(99, 102, 241, 0.12) 1px, transparent 1px)',
        backgroundSize: '32px 32px',
        pointerEvents: 'none',
        zIndex: 0,
      }} />

      {/* Layer 2 — thin horizontal beam */}
      <div className="mk-beam mk-beam-h1" style={{
        position: 'absolute',
        top: '38%', left: 0, right: 0,
        height: 1,
        pointerEvents: 'none',
        zIndex: 0,
        opacity: 0.6,
      }} />

      {/* Layer 3 — thin secondary horizontal beam */}
      <div className="mk-beam mk-beam-h2" style={{
        position: 'absolute',
        top: '62%', left: 0, right: 0,
        height: 1,
        pointerEvents: 'none',
        zIndex: 0,
        opacity: 0.4,
      }} />

      {/* Layer 4 — thin vertical beam */}
      <div className="mk-beam mk-beam-v1" style={{
        position: 'absolute',
        left: '68%', top: 0, bottom: 0,
        width: 1,
        pointerEvents: 'none',
        zIndex: 0,
        opacity: 0.4,
      }} />

      {/* Layer 5 — ambient glow at intersection */}
      <div style={{
        position: 'absolute',
        top: '35%', left: '60%',
        width: 250, height: 250,
        background: 'radial-gradient(circle, rgba(99,102,241,0.04) 0%, transparent 70%)',
        transform: 'translate(-50%, -50%)',
        pointerEvents: 'none',
        zIndex: 0,
        animation: 'mk-pulse-glow 8s ease-in-out infinite',
      }} />

      {/* Layer 6 — edge fade */}
      <div style={{
        position: 'absolute', inset: 0,
        background: 'linear-gradient(to bottom, rgba(241,245,249,0.4) 0%, transparent 12%, transparent 88%, rgba(241,245,249,0.9) 100%)',
        pointerEvents: 'none',
        zIndex: 0,
      }} />

      <div className="mk-container" style={{ position: 'relative', zIndex: 1, width: '100%' }}>
        <div style={{
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: 72,
          alignItems: 'center',
          padding: '72px 0 64px',
        }} className="mk-hero-grid">

          {/* Left — Copy */}
          <div className="mk-fade-up">
            {/* Badge */}
            <div style={{
              display: 'inline-flex', alignItems: 'center', gap: 6,
              background: 'var(--mk-accent-dim)',
              border: '1px solid var(--mk-accent-border)',
              borderRadius: 'var(--mk-radius-pill)',
              padding: '4px 12px', marginBottom: 24,
            }}>
              <Zap size={12} color="var(--mk-accent)" />
              <span style={{
                fontFamily: 'var(--mk-font-sans)', fontSize: 11, fontWeight: 600,
                color: 'var(--mk-accent-text)', textTransform: 'uppercase',
                letterSpacing: '0.06em',
              }}>
                Professional Security Scanning
              </span>
            </div>

            <h1 style={{
              fontFamily: 'var(--mk-font-sans)',
              fontSize: 'clamp(32px, 4.4vw, 48px)',
              fontWeight: 800, lineHeight: 1.1,
              color: 'var(--mk-text)', marginBottom: 16,
              letterSpacing: '-0.02em',
            }}>
              Security scanning<br />
              that{' '}
              <span style={{ color: 'var(--mk-accent-text)' }}>explains itself.</span>
            </h1>

            <p style={{
              fontFamily: 'var(--mk-font-sans)',
              fontSize: 17, lineHeight: 1.6,
              color: 'var(--mk-text-muted)', marginTop: 16,
              maxWidth: 480,
            }}>
              20+ professional security tools. AI-powered insights on every finding —
              what it means, why it&apos;s dangerous, and exactly how to fix it.
            </p>

            {/* CTA buttons */}
            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginTop: 32 }}>
              <Link href="/register" style={{
                display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                height: 40, padding: '0 20px',
                fontFamily: 'var(--mk-font-sans)', fontSize: 13, fontWeight: 600,
                background: 'var(--mk-accent)', color: '#fff',
                borderRadius: 'var(--mk-radius-sm)',
                textDecoration: 'none', transition: 'opacity 0.15s',
              }}>
                Get Started Free
              </Link>
              <a href="#ai" style={{
                display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                height: 40, padding: '0 20px',
                fontFamily: 'var(--mk-font-sans)', fontSize: 13, fontWeight: 500,
                background: 'transparent', color: 'var(--mk-text-muted)',
                border: '1px solid var(--mk-border-strong)',
                borderRadius: 'var(--mk-radius-sm)',
                textDecoration: 'none', transition: 'color 0.15s, border-color 0.15s',
              }}>
                View Demo
              </a>
            </div>

            {/* Stats row */}
            <div style={{
              display: 'flex', alignItems: 'center', gap: 16,
              marginTop: 40,
              fontFamily: 'var(--mk-font-sans)', fontSize: 11,
              color: 'var(--mk-text-sub)',
            }}>
              {['25+ Tools', 'AI-Powered', 'Real-time Results'].map((t, i) => (
                <span key={t} style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                  {i > 0 && <span style={{ width: 1, height: 12, background: 'var(--mk-border)' }} />}
                  {t}
                </span>
              ))}
            </div>
          </div>

          {/* Right — Animated product demo */}
          <div className="mk-fade-up" style={{ animationDelay: '0.15s', display: 'flex', justifyContent: 'flex-start' }}>
            <div style={{
              background: 'var(--mk-bg-card)',
              border: '1px solid var(--mk-border)',
              borderRadius: 'var(--mk-radius-lg)',
              overflow: 'hidden',
              width: '100%', maxWidth: 520,
              boxShadow: 'var(--mk-shadow-lg)',
            }}>
              {/* Card header */}
              <div style={{
                height: 40,
                background: 'var(--mk-bg-elevated)',
                borderBottom: '1px solid var(--mk-border)',
                padding: '0 16px',
                display: 'flex', alignItems: 'center', gap: 8,
              }}>
                <div style={{ display: 'flex', gap: 6 }}>
                  {['#FF5F57', '#FFBD2E', '#28C840'].map(color => (
                    <div key={color} style={{
                      width: 10, height: 10, borderRadius: '50%',
                      background: color,
                      flexShrink: 0,
                    }} />
                  ))}
                </div>
                <span style={{
                  fontFamily: 'var(--mk-font-sans)', fontSize: 12, fontWeight: 600,
                  color: 'var(--mk-text-muted)', marginLeft: 8,
                }}>
                  Scan Results
                </span>
              </div>

              {/* Card body */}
              <div style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>

                {/* Target bar */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <Globe size={13} color="var(--mk-accent)" />
                  <span style={{
                    fontFamily: 'var(--mk-font-mono)', fontSize: 13,
                    color: 'var(--mk-text)',
                  }}>
                    api.example.com
                  </span>
                  <span style={{
                    marginLeft: 'auto',
                    display: 'inline-flex', alignItems: 'center', gap: 5,
                    padding: '3px 8px', borderRadius: 'var(--mk-radius-pill)',
                    fontSize: 11, fontWeight: 500,
                    fontFamily: 'var(--mk-font-sans)',
                    background: scanning ? 'var(--mk-accent-dim)' : 'var(--mk-success-dim)',
                    color: scanning ? 'var(--mk-accent-text)' : 'var(--mk-success)',
                    transition: 'all 0.3s ease',
                  }}>
                    {scanning && (
                      <span style={{
                        width: 5, height: 5, borderRadius: '50%',
                        background: 'var(--mk-accent)',
                        animation: 'mk-fade-up 0.8s ease infinite alternate',
                      }} />
                    )}
                    {scanning ? 'Scanning' : 'Complete'}
                  </span>
                </div>

                {/* Tool rows */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {TOOLS.map((tool, i) => {
                    const visible = toolsVisible > i;
                    return (
                      <div key={tool.name} style={{
                        display: 'flex', alignItems: 'center', gap: 10,
                        padding: '8px 10px',
                        background: visible ? 'var(--mk-bg-elevated)' : 'transparent',
                        borderRadius: 'var(--mk-radius-sm)',
                        opacity: visible ? 1 : 0,
                        transform: visible ? 'translateY(0)' : 'translateY(4px)',
                        transition: 'all 300ms ease',
                      }}>
                        <tool.icon size={14} color="var(--mk-text-sub)" />
                        <span style={{
                          fontFamily: 'var(--mk-font-sans)', fontSize: 12,
                          color: 'var(--mk-text-muted)', flex: 1,
                        }}>
                          {tool.name}
                        </span>
                        <span style={{
                          fontFamily: 'var(--mk-font-sans)', fontSize: 11, fontWeight: 500,
                          color: tool.color,
                        }}>
                          {tool.result}
                        </span>
                      </div>
                    );
                  })}
                </div>

                {/* Summary strip */}
                <div style={{
                  borderTop: '1px solid var(--mk-border)',
                  paddingTop: 12,
                  display: 'flex', justifyContent: 'space-between',
                  opacity: showSummary ? 1 : 0,
                  transform: showSummary ? 'translateY(0)' : 'translateY(4px)',
                  transition: 'all 300ms ease',
                }}>
                  {[
                    { label: '2 Critical', color: 'var(--mk-sev-critical)', bg: 'rgba(220, 38, 38, 0.12)' },
                    { label: '10 High', color: 'var(--mk-sev-high)', bg: 'rgba(234, 88, 12, 0.12)' },
                    { label: '5 Medium', color: 'var(--mk-sev-medium)', bg: 'rgba(217, 119, 6, 0.12)' },
                  ].map(s => (
                    <span key={s.label} style={{
                      fontFamily: 'var(--mk-font-sans)', fontSize: 11, fontWeight: 500,
                      color: s.color, background: s.bg,
                      padding: '3px 8px', borderRadius: 'var(--mk-radius-sm)',
                    }}>
                      {s.label}
                    </span>
                  ))}
                </div>

                {/* AI insight card */}
                <div style={{
                  background: 'var(--mk-accent-dim)',
                  border: '1px solid var(--mk-accent-border)',
                  borderRadius: 'var(--mk-radius-sm)',
                  padding: '10px 12px',
                  display: 'flex', gap: 8,
                  opacity: showAI ? 1 : 0,
                  transform: showAI ? 'translateY(0)' : 'translateY(4px)',
                  transition: 'all 300ms ease',
                }}>
                  <Sparkles size={13} color="var(--mk-accent)" style={{ flexShrink: 0, marginTop: 2 }} />
                  <span style={{
                    fontFamily: 'var(--mk-font-sans)', fontSize: 12,
                    color: 'var(--mk-accent-text)', lineHeight: 1.4,
                  }}>
                    AI identified 2 critical paths requiring immediate attention.
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <style>{`
        .mk-beam {
          overflow: hidden;
        }
        .mk-beam::after {
          content: '';
          position: absolute;
          inset: 0;
        }
        .mk-beam-h1::after {
          background: linear-gradient(90deg, transparent 0%, rgba(99,102,241,0.25) 35%, rgba(99,102,241,0.4) 50%, rgba(99,102,241,0.25) 65%, transparent 100%);
          animation: mk-slide-h 10s cubic-bezier(0.4, 0, 0.2, 1) infinite;
        }
        .mk-beam-h2::after {
          background: linear-gradient(90deg, transparent 0%, rgba(99,102,241,0.15) 35%, rgba(99,102,241,0.25) 50%, rgba(99,102,241,0.15) 65%, transparent 100%);
          animation: mk-slide-h 14s cubic-bezier(0.4, 0, 0.2, 1) infinite;
          animation-delay: -5s;
        }
        .mk-beam-v1::after {
          background: linear-gradient(180deg, transparent 0%, rgba(99,102,241,0.15) 35%, rgba(99,102,241,0.3) 50%, rgba(99,102,241,0.15) 65%, transparent 100%);
          animation: mk-slide-v 12s cubic-bezier(0.4, 0, 0.2, 1) infinite;
          animation-delay: -3s;
        }
        @keyframes mk-slide-h {
          0%   { transform: translateX(-100%); opacity: 0; }
          10%  { opacity: 1; }
          90%  { opacity: 1; }
          100% { transform: translateX(100%); opacity: 0; }
        }
        @keyframes mk-slide-v {
          0%   { transform: translateY(-100%); opacity: 0; }
          10%  { opacity: 1; }
          90%  { opacity: 1; }
          100% { transform: translateY(100%); opacity: 0; }
        }
        @keyframes mk-pulse-glow {
          0%, 100% { opacity: 0.4; transform: translate(-50%, -50%) scale(1); }
          50%      { opacity: 0.8; transform: translate(-50%, -50%) scale(1.15); }
        }
        @media (max-width: 1100px) {
          .mk-hero-grid {
            grid-template-columns: 1fr !important;
            gap: 48px !important;
          }
        }
      `}</style>
    </section>
  );
}
