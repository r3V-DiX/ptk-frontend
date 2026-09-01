'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  CheckCircle,
  Network,
  FileText,
  Layers,
  ShieldCheck,
  Terminal,
  Users,
  Sparkles,
  Clock,
  ArrowRight,
  Activity,
  Cpu,
  FileCode,
  ShieldAlert,
  Sliders,
} from 'lucide-react';
import { FadeUp } from './motion';
import { GraphShowcase } from './GraphShowcase';
import { ReportStudioShowcase } from './ReportStudioShowcase';

export default function Features() {
  return (
    <section id="features" className="mk-section" style={{ background: 'var(--mk-bg-card)', position: 'relative' }}>
      <div className="mk-container">
        {/* Section Header */}
        <FadeUp style={{ maxWidth: 880, marginBottom: 28 }}>
          <div className="mk-label">Platform Capabilities</div>
          <h2 style={{
            fontFamily: 'var(--mk-font-sans)', fontWeight: 800,
            fontSize: 'clamp(22px, 2.7vw, 34px)', color: 'var(--mk-text)',
            marginBottom: 10, letterSpacing: '-0.025em', lineHeight: 1.2,
          }}>
            Engineered for offensive security, <span className="mk-shimmer-text">built for enterprise clarity.</span>
          </h2>
          <p style={{
            fontFamily: 'var(--mk-font-sans)', fontSize: 15,
            color: 'var(--mk-text-muted)', lineHeight: 1.7, margin: 0, maxWidth: 680,
          }}>
            Everything from multidimensional attack surface graphs and white-label report builders to multi-client scoping and hybrid human-in-the-loop findings.
          </p>
        </FadeUp>

        {/* ── BENTO GRID CONTAINER ── */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>

          {/* ROW 1: Heroic Graph (Col 7) + Report Studio (Col 5) */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: '1.45fr 1fr',
            gap: 24,
            alignItems: 'stretch',
          }} className="mk-bento-row1">

            {/* BENTO CARD 1: Interactive Threat Exposure Graph */}
            <FadeUp delay={40} style={{ display: 'flex', height: '100%' }}>
              <div style={{ width: '100%' }}>
                <GraphShowcase />
              </div>
            </FadeUp>

            {/* BENTO CARD 2: Report Studio & Executive PDF */}
            <FadeUp delay={80} style={{ display: 'flex', height: '100%' }}>
              <div style={{ width: '100%' }}>
                <ReportStudioShowcase />
              </div>
            </FadeUp>
          </div>

          {/* ROW 2: Three Specialty Pillars (Client Engagements + Hybrid Findings + Celery Scaled Execution) */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(3, 1fr)',
            gap: 24,
            alignItems: 'stretch',
          }} className="mk-bento-row2">

            {/* BENTO CARD 3: Multi-Client Pentest Engagements */}
            <FadeUp delay={120}>
              <div style={{
                background: 'var(--mk-bg-card)',
                borderRadius: 'var(--mk-radius-lg)',
                border: '1px solid var(--mk-border)',
                padding: '24px 22px',
                height: '100%',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                boxShadow: 'var(--mk-shadow-sm)',
                transition: 'border-color 0.2s, box-shadow 0.2s, transform 0.2s',
              }}
                onMouseEnter={e => {
                  e.currentTarget.style.borderColor = 'var(--mk-accent-border)';
                  e.currentTarget.style.boxShadow = 'var(--mk-shadow-md)';
                  e.currentTarget.style.transform = 'translateY(-2px)';
                }}
                onMouseLeave={e => {
                  e.currentTarget.style.borderColor = 'var(--mk-border)';
                  e.currentTarget.style.boxShadow = 'var(--mk-shadow-sm)';
                  e.currentTarget.style.transform = 'translateY(0)';
                }}
              >
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
                    <div style={{
                      width: 36, height: 36, borderRadius: 8,
                      background: 'rgba(99,102,241,0.08)', border: '1px solid var(--mk-accent-border)',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                    }}>
                      <Users size={18} color="var(--mk-accent)" />
                    </div>
                    <span style={{
                      fontSize: 10, fontWeight: 700, textTransform: 'uppercase',
                      padding: '3px 8px', borderRadius: 4, letterSpacing: '0.06em',
                      background: 'rgba(99,102,241,0.08)', color: 'var(--mk-accent-text)',
                    }}>
                      Consultant & Org
                    </span>
                  </div>

                  <h3 style={{ fontFamily: 'var(--mk-font-sans)', fontSize: 16, fontWeight: 700, color: 'var(--mk-text)', marginBottom: 8 }}>
                    Engagements & Client Scoping
                  </h3>
                  <p style={{ fontFamily: 'var(--mk-font-sans)', fontSize: 13, color: 'var(--mk-text-muted)', lineHeight: 1.65, marginBottom: 16 }}>
                    Manage multiple clients with strict workspace boundaries, explicit Rules of Engagement (RoE), and out-of-scope safeguards.
                  </p>

                  {/* Visual Widget: Active Engagement Card */}
                  <div style={{
                    background: 'var(--mk-bg-elevated)', border: '1px solid var(--mk-border-dim)',
                    borderRadius: 8, padding: '12px 14px', marginBottom: 16,
                  }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                      <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--mk-text)', fontFamily: 'var(--mk-font-sans)' }}>
                        Client: FinPay International
                      </span>
                      <span style={{ fontSize: 9, fontWeight: 700, color: 'var(--mk-success)', background: 'var(--mk-success-dim)', padding: '2px 6px', borderRadius: 4 }}>
                        ACTIVE ROE
                      </span>
                    </div>
                    <div style={{ fontSize: 11, color: 'var(--mk-text-sub)', fontFamily: 'var(--mk-font-mono)', lineHeight: 1.5 }}>
                      <div>Scope: 8 Domains · 4 CIDR Blocks</div>
                      <div>Window: Sep 1 – Sep 14 · Non-destructive</div>
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, fontWeight: 600, color: 'var(--mk-accent-text)' }}>
                  <Link href="/register" style={{ color: 'inherit', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: 4 }}>
                    <span>Explore client workspaces</span>
                    <ArrowRight size={13} />
                  </Link>
                </div>
              </div>
            </FadeUp>

            {/* BENTO CARD 4: Hybrid Pentesting & Manual Findings */}
            <FadeUp delay={160}>
              <div style={{
                background: 'var(--mk-bg-card)',
                borderRadius: 'var(--mk-radius-lg)',
                border: '1px solid var(--mk-border)',
                padding: '24px 22px',
                height: '100%',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                boxShadow: 'var(--mk-shadow-sm)',
                transition: 'border-color 0.2s, box-shadow 0.2s, transform 0.2s',
              }}
                onMouseEnter={e => {
                  e.currentTarget.style.borderColor = 'var(--mk-accent-border)';
                  e.currentTarget.style.boxShadow = 'var(--mk-shadow-md)';
                  e.currentTarget.style.transform = 'translateY(-2px)';
                }}
                onMouseLeave={e => {
                  e.currentTarget.style.borderColor = 'var(--mk-border)';
                  e.currentTarget.style.boxShadow = 'var(--mk-shadow-sm)';
                  e.currentTarget.style.transform = 'translateY(0)';
                }}
              >
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
                    <div style={{
                      width: 36, height: 36, borderRadius: 8,
                      background: 'rgba(239, 68, 68, 0.08)', border: '1px solid rgba(239, 68, 68, 0.25)',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                    }}>
                      <ShieldAlert size={18} color="#EF4444" />
                    </div>
                    <span style={{
                      fontSize: 10, fontWeight: 700, textTransform: 'uppercase',
                      padding: '3px 8px', borderRadius: 4, letterSpacing: '0.06em',
                      background: 'rgba(239, 68, 68, 0.08)', color: '#DC2626',
                    }}>
                      Human + Automated
                    </span>
                  </div>

                  <h3 style={{ fontFamily: 'var(--mk-font-sans)', fontSize: 16, fontWeight: 700, color: 'var(--mk-text)', marginBottom: 8 }}>
                    Hybrid Findings & CVSS v3.1
                  </h3>
                  <p style={{ fontFamily: 'var(--mk-font-sans)', fontSize: 13, color: 'var(--mk-text-muted)', lineHeight: 1.65, marginBottom: 16 }}>
                    Record human penetration testing discoveries alongside 20+ automated scanners with proof-of-concept steps, calculators, and evidence.
                  </p>

                  {/* Visual Widget: Manual Finding Card */}
                  <div style={{
                    background: 'var(--mk-bg-elevated)', border: '1px solid var(--mk-border-dim)',
                    borderRadius: 8, padding: '12px 14px', marginBottom: 16,
                  }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                      <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--mk-text)' }}>
                        SQL Injection in Auth Header
                      </span>
                      <span style={{ fontSize: 9, fontWeight: 700, color: '#DC2626', background: 'rgba(239,68,68,0.1)', padding: '2px 6px', borderRadius: 4 }}>
                        CVSS 9.1
                      </span>
                    </div>
                    <div style={{ fontSize: 11, color: 'var(--mk-text-sub)', fontFamily: 'var(--mk-font-mono)', lineHeight: 1.5 }}>
                      <div>Type: Manual Pentest PoC · Exploit Verified</div>
                      <div>Attached: 2 HTTP Request/Response Dumps</div>
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, fontWeight: 600, color: 'var(--mk-accent-text)' }}>
                  <Link href="/register" style={{ color: 'inherit', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: 4 }}>
                    <span>Learn about hybrid testing</span>
                    <ArrowRight size={13} />
                  </Link>
                </div>
              </div>
            </FadeUp>

            {/* BENTO CARD 5: Celery Smart Batching & Live Streams */}
            <FadeUp delay={200}>
              <div style={{
                background: 'var(--mk-bg-card)',
                borderRadius: 'var(--mk-radius-lg)',
                border: '1px solid var(--mk-border)',
                padding: '24px 22px',
                height: '100%',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                boxShadow: 'var(--mk-shadow-sm)',
                transition: 'border-color 0.2s, box-shadow 0.2s, transform 0.2s',
              }}
                onMouseEnter={e => {
                  e.currentTarget.style.borderColor = 'var(--mk-accent-border)';
                  e.currentTarget.style.boxShadow = 'var(--mk-shadow-md)';
                  e.currentTarget.style.transform = 'translateY(-2px)';
                }}
                onMouseLeave={e => {
                  e.currentTarget.style.borderColor = 'var(--mk-border)';
                  e.currentTarget.style.boxShadow = 'var(--mk-shadow-sm)';
                  e.currentTarget.style.transform = 'translateY(0)';
                }}
              >
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
                    <div style={{
                      width: 36, height: 36, borderRadius: 8,
                      background: 'rgba(16, 185, 129, 0.08)', border: '1px solid rgba(16, 185, 129, 0.25)',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                    }}>
                      <Cpu size={18} color="#10B981" />
                    </div>
                    <span style={{
                      fontSize: 10, fontWeight: 700, textTransform: 'uppercase',
                      padding: '3px 8px', borderRadius: 4, letterSpacing: '0.06em',
                      background: 'rgba(16, 185, 129, 0.08)', color: '#059669',
                    }}>
                      Distributed Engine
                    </span>
                  </div>

                  <h3 style={{ fontFamily: 'var(--mk-font-sans)', fontSize: 16, fontWeight: 700, color: 'var(--mk-text)', marginBottom: 8 }}>
                    Celery Concurrency & Live Logs
                  </h3>
                  <p style={{ fontFamily: 'var(--mk-font-sans)', fontSize: 13, color: 'var(--mk-text-muted)', lineHeight: 1.65, marginBottom: 16 }}>
                    Scan up to 500 targets per batch. Celery workers prioritize fast tools first, queue deep scans, and stream terminal output in real time.
                  </p>

                  {/* Visual Widget: Worker Telemetry Card */}
                  <div style={{
                    background: '#0F172A', border: '1px solid var(--mk-border-dim)',
                    borderRadius: 8, padding: '12px 14px', marginBottom: 16, color: '#E2E8F0',
                  }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                      <span style={{ fontSize: 11, fontWeight: 700, color: '#38BDF8', fontFamily: 'var(--mk-font-mono)' }}>
                        celery@runner-node-03
                      </span>
                      <span style={{ fontSize: 9, fontWeight: 700, color: '#4ADE80', background: 'rgba(74,222,128,0.15)', padding: '2px 6px', borderRadius: 4 }}>
                        ACTIVE
                      </span>
                    </div>
                    <div style={{ fontSize: 10, color: '#94A3B8', fontFamily: 'var(--mk-font-mono)', lineHeight: 1.6 }}>
                      <div>[Vulnerability Scanner] 7,218 templates loaded · Rate: 150 req/s</div>
                      <div>[status] 12/12 targets dispatched · 0 timeouts</div>
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, fontWeight: 600, color: 'var(--mk-accent-text)' }}>
                  <Link href="/register" style={{ color: 'inherit', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: 4 }}>
                    <span>View scanner architecture</span>
                    <ArrowRight size={13} />
                  </Link>
                </div>
              </div>
            </FadeUp>

          </div>
        </div>
      </div>

      <style>{`
        @media (max-width: 1024px) {
          .mk-bento-row1 {
            grid-template-columns: 1fr !important;
          }
          .mk-bento-row2 {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>
    </section>
  );
}
