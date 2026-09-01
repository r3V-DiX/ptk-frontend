'use client';

import { useEffect, useState, useRef } from 'react';
import Link from 'next/link';
import { Zap, Globe, Shield, Search, Network, Sparkles } from 'lucide-react';

const TOOLS = [
  { icon: Zap,     name: 'Vulnerability Scanner', result: '12 findings',  color: 'var(--mk-red)'     },
  { icon: Network, name: 'Port Scanner',           result: '3 open ports', color: 'var(--mk-warning)' },
  { icon: Shield,  name: 'Headers Analyzer',       result: '2 issues',     color: 'var(--mk-warning)' },
  { icon: Search,  name: 'TLS Analyzer',           result: 'Secure',       color: 'var(--mk-success)' },
];

const PROGRESS_STEPS = [15, 35, 55, 75, 100];

export default function Hero() {
  const [toolsVisible, setToolsVisible] = useState(0);
  const [showSummary, setShowSummary] = useState(false);
  const [showAI, setShowAI] = useState(false);
  const [scanning, setScanning] = useState(true);
  const [progress, setProgress] = useState(PROGRESS_STEPS[0]);
  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([]);

  useEffect(() => {
    function run() {
      timersRef.current.forEach(clearTimeout);
      timersRef.current = [];
      setToolsVisible(0); setShowSummary(false); setShowAI(false);
      setScanning(true); setProgress(PROGRESS_STEPS[0]);

      const schedule = (fn: () => void, ms: number) => {
        const t = setTimeout(fn, ms);
        timersRef.current.push(t);
      };

      schedule(() => { setToolsVisible(1); setProgress(PROGRESS_STEPS[1]); }, 600);
      schedule(() => { setToolsVisible(2); setProgress(PROGRESS_STEPS[2]); }, 1400);
      schedule(() => { setToolsVisible(3); setProgress(PROGRESS_STEPS[3]); }, 2200);
      schedule(() => { setToolsVisible(4); setScanning(false); setProgress(PROGRESS_STEPS[4]); }, 3000);
      schedule(() => setShowSummary(true), 3600);
      schedule(() => setShowAI(true), 4400);
      schedule(() => run(), 10000);
    }

    const t = setTimeout(run, 600);
    return () => { clearTimeout(t); timersRef.current.forEach(clearTimeout); };
  }, []);

  return (
    <section style={{
      paddingTop: 100,
      paddingBottom: 80,
      position: 'relative', overflow: 'hidden',
      background: 'linear-gradient(160deg, #EEF2FF 0%, #F8FAFF 35%, #F5F3FF 65%, #EFF6FF 100%)',
    }}>

      {/* ── Large top-right indigo glow ── */}
      <div style={{
        position: 'absolute', top: '-15%', right: '-10%',
        width: 800, height: 800,
        background: 'radial-gradient(circle, rgba(99,102,241,0.18) 0%, rgba(99,102,241,0.07) 40%, transparent 68%)',
        pointerEvents: 'none', zIndex: 0,
      }} />

      {/* ── Bottom-left violet glow ── */}
      <div style={{
        position: 'absolute', bottom: '-10%', left: '-8%',
        width: 600, height: 600,
        background: 'radial-gradient(circle, rgba(139,92,246,0.12) 0%, transparent 65%)',
        pointerEvents: 'none', zIndex: 0,
      }} />

      {/* ── Dot grid ── */}
      <div style={{
        position: 'absolute', inset: 0,
        backgroundImage: 'radial-gradient(circle, rgba(99,102,241,0.25) 1px, transparent 1px)',
        backgroundSize: '28px 28px',
        pointerEvents: 'none', zIndex: 0,
        maskImage: 'radial-gradient(ellipse 90% 90% at 55% 45%, black 30%, transparent 100%)',
        WebkitMaskImage: 'radial-gradient(ellipse 90% 90% at 55% 45%, black 30%, transparent 100%)',
      }} />

      {/* ── Animated beams ── */}
      <div className="mk-beam mk-beam-h1" style={{
        position: 'absolute', top: '40%', left: 0, right: 0,
        height: 2, pointerEvents: 'none', zIndex: 0,
      }} />
      <div className="mk-beam mk-beam-h2" style={{
        position: 'absolute', top: '65%', left: 0, right: 0,
        height: 1, pointerEvents: 'none', zIndex: 0, opacity: 0.5,
      }} />
      <div className="mk-beam mk-beam-v1" style={{
        position: 'absolute', left: '63%', top: 0, bottom: 0,
        width: 2, pointerEvents: 'none', zIndex: 0, opacity: 0.45,
      }} />

      {/* ── Pulsing orb near card ── */}
      <div className="mk-orb" style={{
        position: 'absolute', top: '45%', left: '64%',
        width: 360, height: 360,
        background: 'radial-gradient(circle, rgba(99,102,241,0.22) 0%, rgba(99,102,241,0.07) 50%, transparent 70%)',
        transform: 'translate(-50%, -50%)',
        pointerEvents: 'none', zIndex: 0,
      }} />

      {/* ── Bottom fade to next section ── */}
      <div style={{
        position: 'absolute', bottom: 0, left: 0, right: 0, height: 120,
        background: 'linear-gradient(to bottom, transparent, rgba(241,245,249,0.8))',
        pointerEvents: 'none', zIndex: 0,
      }} />

      <div className="mk-container" style={{ position: 'relative', zIndex: 1, width: '100%' }}>
        <div style={{
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: 72,
          alignItems: 'center',
          padding: '48px 0',
        }} className="mk-hero-grid">

          {/* ── Left: Copy ── */}
          <div>
            <div className="mk-hero-item mk-hero-item-0" style={{
              display: 'inline-flex', alignItems: 'center', gap: 6,
              background: 'var(--mk-accent-dim)',
              border: '1px solid var(--mk-accent-border)',
              borderRadius: 'var(--mk-radius-pill)',
              padding: '5px 14px', marginBottom: 28,
            }}>
              <Zap size={12} color="var(--mk-accent)" />
              <span style={{
                fontFamily: 'var(--mk-font-sans)', fontSize: 11, fontWeight: 600,
                color: 'var(--mk-accent-text)', textTransform: 'uppercase',
                letterSpacing: '0.07em',
              }}>
                AI-Powered Security Scanning
              </span>
            </div>

            <h1 className="mk-hero-item mk-hero-item-1" style={{
              fontFamily: 'var(--mk-font-sans)',
              fontSize: 'clamp(38px, 4.8vw, 56px)',
              fontWeight: 800, lineHeight: 1.06,
              color: 'var(--mk-text)', marginBottom: 20,
              letterSpacing: '-0.03em',
            }}>
              Security scanning<br />
              that{' '}
              <span className="mk-shimmer-text">explains itself.</span>
            </h1>

            <p className="mk-hero-item mk-hero-item-2" style={{
              fontFamily: 'var(--mk-font-sans)',
              fontSize: 17, lineHeight: 1.7,
              color: 'var(--mk-text-muted)',
              maxWidth: 460,
            }}>
              20+ professional tools. AI explains every finding —
              what it means, why it&apos;s dangerous, and exactly how to fix it.
            </p>

            <div className="mk-hero-item mk-hero-item-3" style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginTop: 36 }}>
              <Link href="/register" className="mk-cta-primary" style={{
                display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                height: 46, padding: '0 28px',
                fontFamily: 'var(--mk-font-sans)', fontSize: 14, fontWeight: 600,
                background: 'var(--mk-accent)', color: '#fff',
                borderRadius: 'var(--mk-radius-sm)',
                textDecoration: 'none',
                boxShadow: '0 4px 14px rgba(99,102,241,0.4)',
                transition: 'transform 0.15s, box-shadow 0.15s',
              }}>
                Get Started Free
              </Link>
              <a href="#ai" className="mk-cta-ghost" style={{
                display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                height: 46, padding: '0 24px',
                fontFamily: 'var(--mk-font-sans)', fontSize: 14, fontWeight: 500,
                background: 'transparent', color: 'var(--mk-text-muted)',
                border: '1px solid var(--mk-border-strong)',
                borderRadius: 'var(--mk-radius-sm)',
                textDecoration: 'none', transition: 'all 0.15s',
              }}>
                See how it works →
              </a>
            </div>

            <div className="mk-hero-item mk-hero-item-4" style={{
              display: 'flex', alignItems: 'center', gap: 20,
              marginTop: 44,
              fontFamily: 'var(--mk-font-sans)', fontSize: 12,
              color: 'var(--mk-text-sub)',
            }}>
              {[
                { icon: '✓', text: 'No credit card' },
                { icon: '✓', text: 'Free to start' },
                { icon: '✓', text: 'Real-time AI' },
              ].map((item, i) => (
                <span key={item.text} style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                  {i > 0 && <span style={{ width: 1, height: 14, background: 'var(--mk-border-strong)', marginRight: 6 }} />}
                  <span style={{ color: 'var(--mk-success)', fontWeight: 600 }}>{item.icon}</span>
                  {item.text}
                </span>
              ))}
            </div>

            <div style={{
              display: 'inline-flex', alignItems: 'center', gap: 8, flexWrap: 'wrap',
              marginTop: 18, padding: '6px 12px', borderRadius: 6,
              background: 'var(--mk-bg-card)', border: '1px solid var(--mk-border)',
              fontSize: 11, color: 'var(--mk-text-muted)',
              fontFamily: 'var(--mk-font-sans)',
            }}>
              <span style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--mk-success)', flexShrink: 0 }} />
              <span>
                Backed by <strong>Rivedix</strong> · Protecting 50+ enterprises · DPDP & ISO 27001 ready
              </span>
              <a href="#team" style={{ color: 'var(--mk-accent)', textDecoration: 'none', fontWeight: 600, marginLeft: 2 }}>
                Meet the team →
              </a>
            </div>
          </div>

          {/* ── Right: Animated product card ── */}
          <div className="mk-hero-item mk-hero-item-1" style={{ display: 'flex', justifyContent: 'center', position: 'relative' }}>

            {/* Floating badge — Critical finding (top-left) */}
            <div className="mk-float-badge mk-float-badge-tl" style={{
              position: 'absolute', top: -18, left: -24, zIndex: 10,
              background: 'var(--mk-bg-card)',
              border: '1px solid rgba(220,38,38,0.3)',
              borderRadius: 10,
              padding: '8px 12px',
              display: 'flex', alignItems: 'center', gap: 8,
              boxShadow: '0 4px 20px rgba(220,38,38,0.15), 0 1px 4px rgba(15,23,42,0.08)',
              animation: 'mk-float-in-tl 0.7s cubic-bezier(0.22,1,0.36,1) 1.2s both, mk-bob 4s ease-in-out 2s infinite',
              pointerEvents: 'none',
            }}>
              <span style={{
                width: 8, height: 8, borderRadius: '50%',
                background: '#DC2626',
                flexShrink: 0,
                boxShadow: '0 0 0 3px rgba(220,38,38,0.2)',
                animation: 'mk-pulse-dot 1.5s ease infinite',
              }} />
              <div>
                <div style={{ fontFamily: 'var(--mk-font-sans)', fontSize: 11, fontWeight: 700, color: '#DC2626', letterSpacing: '0.04em' }}>
                  CRITICAL FINDING
                </div>
                <div style={{ fontFamily: 'var(--mk-font-sans)', fontSize: 10, color: 'var(--mk-text-sub)', marginTop: 1 }}>
                  CVE-2021-23017 · nginx 1.18
                </div>
              </div>
            </div>

            {/* Floating badge — AI Fix Ready (bottom-right) */}
            <div className="mk-float-badge mk-float-badge-br" style={{
              position: 'absolute', bottom: -16, right: -20, zIndex: 10,
              background: 'var(--mk-bg-card)',
              border: '1px solid var(--mk-accent-border)',
              borderRadius: 10,
              padding: '8px 12px',
              display: 'flex', alignItems: 'center', gap: 8,
              boxShadow: '0 4px 20px rgba(99,102,241,0.18), 0 1px 4px rgba(15,23,42,0.08)',
              animation: 'mk-float-in-br 0.7s cubic-bezier(0.22,1,0.36,1) 1.8s both, mk-bob-slow 5s ease-in-out 2.5s infinite',
              pointerEvents: 'none',
            }}>
              <div style={{
                width: 28, height: 28, borderRadius: 8, flexShrink: 0,
                background: 'var(--mk-accent-dim)',
                border: '1px solid var(--mk-accent-border)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}>
                <Sparkles size={13} color="var(--mk-accent)" />
              </div>
              <div>
                <div style={{ fontFamily: 'var(--mk-font-sans)', fontSize: 11, fontWeight: 700, color: 'var(--mk-accent-text)' }}>
                  AI Fix Ready
                </div>
                <div style={{ fontFamily: 'var(--mk-font-sans)', fontSize: 10, color: 'var(--mk-text-sub)', marginTop: 1 }}>
                  Copy-paste remediation
                </div>
              </div>
            </div>

            {/* Floating badge — Security Score (top-right) */}
            <div className="mk-float-badge" style={{
              position: 'absolute', top: 60, right: -32, zIndex: 10,
              background: 'var(--mk-bg-card)',
              border: '1px solid rgba(16,185,129,0.3)',
              borderRadius: 10,
              padding: '8px 12px',
              display: 'flex', alignItems: 'center', gap: 10,
              boxShadow: '0 4px 20px rgba(16,185,129,0.12), 0 1px 4px rgba(15,23,42,0.08)',
              animation: 'mk-float-in-br 0.7s cubic-bezier(0.22,1,0.36,1) 2.4s both, mk-bob 4.5s ease-in-out 3s infinite',
              pointerEvents: 'none',
            }}>
              <div style={{
                fontFamily: 'var(--mk-font-sans)', fontSize: 22, fontWeight: 800,
                color: '#10B981', lineHeight: 1, letterSpacing: '-0.03em',
              }}>
                71
              </div>
              <div>
                <div style={{ fontFamily: 'var(--mk-font-sans)', fontSize: 10, fontWeight: 600, color: 'var(--mk-text-sub)' }}>
                  Security Score
                </div>
                <div style={{ fontFamily: 'var(--mk-font-sans)', fontSize: 10, color: '#10B981', fontWeight: 600, marginTop: 1 }}>
                  ↑ +4 this week
                </div>
              </div>
            </div>

            {/* Glowing border wrapper */}
            <div className="mk-card-glow-ring" style={{
              borderRadius: 18, padding: 1.5,
              width: '100%',
              background: 'linear-gradient(135deg, rgba(99,102,241,0.6) 0%, rgba(139,92,246,0.3) 50%, rgba(99,102,241,0.6) 100%)',
              backgroundSize: '200% 200%',
              animation: 'mk-border-spin 4s linear infinite',
              boxShadow: '0 0 32px rgba(99,102,241,0.20), 0 20px 60px rgba(15,23,42,0.10)',
              transition: 'box-shadow 0.4s ease',
            }}>
            <div style={{
              background: 'var(--mk-bg-card)',
              borderRadius: 16,
              overflow: 'hidden',
              width: '100%',
              transition: 'transform 0.4s ease',
            }}
              onMouseEnter={e => {
                const wrap = e.currentTarget.parentElement as HTMLDivElement;
                wrap.style.boxShadow = '0 0 48px rgba(99,102,241,0.35), 0 28px 72px rgba(15,23,42,0.12)';
              }}
              onMouseLeave={e => {
                const wrap = e.currentTarget.parentElement as HTMLDivElement;
                wrap.style.boxShadow = '0 0 32px rgba(99,102,241,0.20), 0 20px 60px rgba(15,23,42,0.10)';
              }}
            >
              {/* macOS dots */}
              <div style={{
                height: 44, background: 'var(--mk-bg-elevated)',
                borderBottom: '1px solid var(--mk-border)',
                padding: '0 16px',
                display: 'flex', alignItems: 'center', gap: 8,
              }}>
                <div style={{ display: 'flex', gap: 6 }}>
                  {['#FF5F57', '#FFBD2E', '#28C840'].map(c => (
                    <div key={c} style={{ width: 11, height: 11, borderRadius: '50%', background: c }} />
                  ))}
                </div>
                <span style={{
                  fontFamily: 'var(--mk-font-sans)', fontSize: 12, fontWeight: 600,
                  color: 'var(--mk-text-muted)', marginLeft: 6,
                }}>
                  Scan Results — api.example.com
                </span>
              </div>

              <div style={{ padding: '14px 16px', display: 'flex', flexDirection: 'column', gap: 10 }}>

                {/* Target + status */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <Globe size={13} color="var(--mk-accent)" />
                  <span style={{ fontFamily: 'var(--mk-font-mono)', fontSize: 13, color: 'var(--mk-text)' }}>
                    api.example.com
                  </span>
                  <span style={{
                    marginLeft: 'auto',
                    display: 'inline-flex', alignItems: 'center', gap: 5,
                    padding: '3px 10px', borderRadius: 'var(--mk-radius-pill)',
                    fontSize: 11, fontWeight: 600,
                    fontFamily: 'var(--mk-font-sans)',
                    background: scanning ? 'var(--mk-accent-dim)' : 'var(--mk-success-dim)',
                    color: scanning ? 'var(--mk-accent-text)' : 'var(--mk-success)',
                    transition: 'all 0.4s ease',
                  }}>
                    {scanning && (
                      <span style={{
                        width: 6, height: 6, borderRadius: '50%',
                        background: 'var(--mk-accent)',
                        animation: 'mk-pulse-dot 1s ease infinite',
                      }} />
                    )}
                    {scanning ? 'Scanning' : 'Complete'}
                  </span>
                </div>

                {/* Progress bar */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                  <div style={{
                    height: 5, background: 'var(--mk-bg-elevated)',
                    borderRadius: 'var(--mk-radius-pill)', overflow: 'hidden',
                  }}>
                    <div style={{
                      height: '100%', width: `${progress}%`,
                      background: scanning
                        ? 'linear-gradient(90deg, #6366f1, #a78bfa)'
                        : 'var(--mk-success)',
                      borderRadius: 'var(--mk-radius-pill)',
                      transition: 'width 600ms cubic-bezier(0.4,0,0.2,1), background 400ms ease',
                      boxShadow: scanning ? '0 0 8px rgba(99,102,241,0.5)' : 'none',
                    }} />
                  </div>
                  <div style={{
                    display: 'flex', justifyContent: 'space-between',
                    fontFamily: 'var(--mk-font-sans)', fontSize: 10, color: 'var(--mk-text-sub)',
                  }}>
                    <span>{scanning ? 'Running tools...' : 'All tools finished'}</span>
                    <span style={{ color: scanning ? 'var(--mk-accent-text)' : 'var(--mk-success)', fontWeight: 600 }}>
                      {progress}%
                    </span>
                  </div>
                </div>

                {/* Tool rows */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                  {TOOLS.map((tool, i) => {
                    const visible = toolsVisible > i;
                    return (
                      <div key={tool.name} style={{
                        display: 'flex', alignItems: 'center', gap: 10,
                        padding: '8px 10px',
                        background: visible ? 'var(--mk-bg-elevated)' : 'transparent',
                        borderRadius: 'var(--mk-radius-sm)',
                        opacity: visible ? 1 : 0.2,
                        transform: visible ? 'translateX(0)' : 'translateX(-6px)',
                        transition: 'all 350ms cubic-bezier(0.22,1,0.36,1)',
                        border: visible ? '1px solid var(--mk-border-dim)' : '1px solid transparent',
                      }}>
                        <tool.icon size={13} color={visible ? 'var(--mk-accent)' : 'var(--mk-text-sub)'} />
                        <span style={{ fontFamily: 'var(--mk-font-sans)', fontSize: 12, color: 'var(--mk-text-muted)', flex: 1 }}>
                          {tool.name}
                        </span>
                        {visible && (
                          <span style={{
                            fontFamily: 'var(--mk-font-sans)', fontSize: 11, fontWeight: 600,
                            color: tool.color,
                            animation: 'mk-pop-in 0.25s cubic-bezier(0.22,1,0.36,1)',
                          }}>
                            {tool.result}
                          </span>
                        )}
                        {!visible && (
                          <span style={{
                            width: 48, height: 8, borderRadius: 4,
                            background: 'var(--mk-border)', display: 'inline-block',
                          }} />
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Severity summary */}
                <div style={{
                  borderTop: '1px solid var(--mk-border)',
                  paddingTop: 10,
                  display: 'flex', justifyContent: 'space-between',
                  opacity: showSummary ? 1 : 0,
                  transform: showSummary ? 'translateY(0)' : 'translateY(6px)',
                  transition: 'all 400ms cubic-bezier(0.22,1,0.36,1)',
                }}>
                  {[
                    { label: '2 Critical', color: 'var(--mk-sev-critical)', bg: 'rgba(220,38,38,0.1)' },
                    { label: '10 High',    color: 'var(--mk-sev-high)',     bg: 'rgba(234,88,12,0.1)' },
                    { label: '5 Medium',   color: 'var(--mk-sev-medium)',   bg: 'rgba(217,119,6,0.1)' },
                  ].map(s => (
                    <span key={s.label} style={{
                      fontFamily: 'var(--mk-font-sans)', fontSize: 11, fontWeight: 600,
                      color: s.color, background: s.bg,
                      padding: '4px 10px', borderRadius: 6,
                    }}>
                      {s.label}
                    </span>
                  ))}
                </div>

                {/* AI card */}
                <div style={{
                  background: 'linear-gradient(135deg, rgba(99,102,241,0.08) 0%, rgba(139,92,246,0.06) 100%)',
                  border: '1px solid var(--mk-accent-border)',
                  borderRadius: 8,
                  padding: '10px 12px',
                  display: 'flex', gap: 8, alignItems: 'flex-start',
                  opacity: showAI ? 1 : 0,
                  transform: showAI ? 'translateY(0)' : 'translateY(6px)',
                  transition: 'all 400ms cubic-bezier(0.22,1,0.36,1)',
                }}>
                  <Sparkles size={14} color="var(--mk-accent)" style={{ flexShrink: 0, marginTop: 1 }} />
                  <span style={{
                    fontFamily: 'var(--mk-font-sans)', fontSize: 12,
                    color: 'var(--mk-accent-text)', lineHeight: 1.5, fontWeight: 500,
                  }}>
                    AI identified 2 critical paths requiring immediate attention. Remediation steps ready.
                  </span>
                </div>

              </div>
            </div>
            </div>{/* end glow ring */}
          </div>

        </div>
      </div>

      <style>{`
        /* ── Left stagger entrance ── */
        .mk-hero-item {
          opacity: 0;
          transform: translateY(20px);
          animation: mk-hero-in 0.65s cubic-bezier(0.22, 1, 0.36, 1) forwards;
        }
        .mk-hero-item-0 { animation-delay: 0.05s; }
        .mk-hero-item-1 { animation-delay: 0.18s; }
        .mk-hero-item-2 { animation-delay: 0.30s; }
        .mk-hero-item-3 { animation-delay: 0.44s; }
        .mk-hero-item-4 { animation-delay: 0.56s; }
        @keyframes mk-hero-in {
          to { opacity: 1; transform: translateY(0); }
        }

        /* ── Shimmer text ── */
        .mk-shimmer-text {
          background: linear-gradient(90deg, #6366f1 0%, #818cf8 35%, #a78bfa 60%, #6366f1 100%);
          background-size: 200% auto;
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          background-clip: text;
          animation: mk-shimmer 3.5s linear infinite;
        }
        @keyframes mk-shimmer {
          0%   { background-position: 0% center; }
          100% { background-position: 200% center; }
        }

        /* ── Beams ── */
        .mk-beam { overflow: hidden; }
        .mk-beam::after { content: ''; position: absolute; inset: 0; }
        .mk-beam-h1::after {
          background: linear-gradient(90deg, transparent 0%, rgba(99,102,241,0.5) 40%, rgba(99,102,241,0.7) 50%, rgba(99,102,241,0.5) 60%, transparent 100%);
          animation: mk-slide-h 8s cubic-bezier(0.4,0,0.2,1) infinite;
        }
        .mk-beam-h2::after {
          background: linear-gradient(90deg, transparent 0%, rgba(99,102,241,0.3) 40%, rgba(99,102,241,0.45) 50%, rgba(99,102,241,0.3) 60%, transparent 100%);
          animation: mk-slide-h 12s cubic-bezier(0.4,0,0.2,1) infinite;
          animation-delay: -4s;
        }
        .mk-beam-v1::after {
          background: linear-gradient(180deg, transparent 0%, rgba(99,102,241,0.35) 40%, rgba(99,102,241,0.5) 50%, rgba(99,102,241,0.35) 60%, transparent 100%);
          animation: mk-slide-v 10s cubic-bezier(0.4,0,0.2,1) infinite;
          animation-delay: -2s;
        }
        @keyframes mk-slide-h {
          0%   { transform: translateX(-100%); opacity: 0; }
          8%   { opacity: 1; }
          92%  { opacity: 1; }
          100% { transform: translateX(100%); opacity: 0; }
        }
        @keyframes mk-slide-v {
          0%   { transform: translateY(-100%); opacity: 0; }
          8%   { opacity: 1; }
          92%  { opacity: 1; }
          100% { transform: translateY(100%); opacity: 0; }
        }

        /* ── Orb pulse ── */
        .mk-orb { animation: mk-pulse-glow 6s ease-in-out infinite; }
        @keyframes mk-pulse-glow {
          0%, 100% { opacity: 0.7; transform: translate(-50%, -50%) scale(1); }
          50%      { opacity: 1;   transform: translate(-50%, -50%) scale(1.12); }
        }

        /* ── Scanning dot pulse ── */
        @keyframes mk-pulse-dot {
          0%, 100% { opacity: 1; transform: scale(1); }
          50%      { opacity: 0.4; transform: scale(0.7); }
        }

        /* ── Result pop-in ── */
        @keyframes mk-pop-in {
          0%   { opacity: 0; transform: scale(0.8); }
          100% { opacity: 1; transform: scale(1); }
        }

        /* ── Glowing card border spin ── */
        @keyframes mk-border-spin {
          0%   { background-position: 0% 50%; }
          50%  { background-position: 100% 50%; }
          100% { background-position: 0% 50%; }
        }

        /* ── Floating badges ── */
        @keyframes mk-float-in-tl {
          0%   { opacity: 0; transform: translate(-12px, -8px) scale(0.9); }
          100% { opacity: 1; transform: translate(0, 0) scale(1); }
        }
        @keyframes mk-float-in-br {
          0%   { opacity: 0; transform: translate(12px, 8px) scale(0.9); }
          100% { opacity: 1; transform: translate(0, 0) scale(1); }
        }
        @keyframes mk-bob {
          0%, 100% { transform: translateY(0px); }
          50%      { transform: translateY(-5px); }
        }
        @keyframes mk-bob-slow {
          0%, 100% { transform: translateY(0px); }
          50%      { transform: translateY(-4px); }
        }
        @media (max-width: 1100px) {
          .mk-float-badge { display: none !important; }
        }

        /* ── Button hovers ── */
        .mk-cta-primary:hover {
          transform: translateY(-2px) !important;
          box-shadow: 0 8px 20px rgba(99,102,241,0.45) !important;
        }
        .mk-cta-ghost:hover {
          color: var(--mk-text) !important;
          border-color: var(--mk-accent-border) !important;
          background: var(--mk-accent-dim) !important;
        }

        @media (max-width: 1100px) {
          .mk-hero-grid { grid-template-columns: 1fr !important; gap: 48px !important; }
        }
      `}</style>
    </section>
  );
}
