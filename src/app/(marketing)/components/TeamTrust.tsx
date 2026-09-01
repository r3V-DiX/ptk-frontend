'use client';

import React from 'react';
import {
  ShieldCheck,
  Award,
  Globe,
  Users,
  Linkedin,
  ExternalLink,
  Lock,
  FileCheck2,
  CheckCircle,
} from 'lucide-react';
import { FadeUp } from './motion';

interface Leader {
  name: string;
  role: string;
  badge: string;
  badgeBg: string;
  badgeColor: string;
  bio: string;
  image: string;
  linkedin: string;
}

interface Advisor {
  name: string;
  role: string;
  pedigree: string;
  image: string;
  linkedin: string;
}

interface Engineer {
  name: string;
  role: string;
  specialty: string;
  initials: string;
  linkedin: string;
}

const LEADERS: Leader[] = [
  {
    name: 'Santosh Kamane',
    role: 'Founder & CEO, Rivedix',
    badge: 'Privacy & Governance',
    badgeBg: 'rgba(99, 102, 241, 0.1)',
    badgeColor: 'var(--mk-accent)',
    bio: 'Founded Rivedix to democratize enterprise-grade cybersecurity for mid-market and fast-growing companies. Specialist in cybersecurity strategy, DPDP Act 2023 compliance, GDPR, and AI governance frameworks.',
    image: 'https://cdn.sanity.io/images/ouf1ikdu/production/8bb15f01a914e547d5e79f88d575baf5e0d26e01-600x600.jpg',
    linkedin: 'https://www.linkedin.com/in/santoshkamane',
  },
  {
    name: 'Rashmin Sanwatsarkar',
    role: 'CTO, Rivedix',
    badge: 'ex-Deutsche Bank Security Head',
    badgeBg: 'rgba(16, 185, 129, 0.1)',
    badgeColor: '#059669',
    bio: '25+ years of enterprise security leadership, formerly Head of IT Security at Deutsche Bank. Deep practitioner background across security architecture, enterprise ISMS, SOC operations, and high-consequence cloud environments.',
    image: 'https://cdn.sanity.io/images/ouf1ikdu/production/da01be51a73244fbfbd5cb5dc546e3bf703ea2ea-585x585.jpg',
    linkedin: 'https://www.linkedin.com/in/rashmin-sanwatsarkar/',
  },
];

const ADVISORS: Advisor[] = [
  {
    name: 'Sridhar Nuti',
    role: 'Advisor – Cloud Security',
    pedigree: '26+ yrs ex-Nutanix & VMware cloud infrastructure leadership',
    image: 'https://cdn.sanity.io/images/ouf1ikdu/production/b4540323d0cc570eaaf11bc13f226d6096a5195e-1000x1000.jpg',
    linkedin: 'https://www.linkedin.com/in/sridhar-nuti-787a1982/',
  },
  {
    name: 'Neelam Verma',
    role: 'Advisor – IoT & Critical Infrastructure',
    pedigree: 'IEC 62443 certified · Medical Device & Automotive Security',
    image: 'https://cdn.sanity.io/images/ouf1ikdu/production/aae891cb83995b782a4dcef2c432c94b5c58191a-628x765.jpg',
    linkedin: 'https://www.linkedin.com/in/neelamv/',
  },
  {
    name: 'Kavita Kiran',
    role: 'Advisor – Strategic Communications',
    pedigree: '16+ yrs tech & healthcare communications · Identity1st Host',
    image: 'https://cdn.sanity.io/images/ouf1ikdu/production/e1a9d1ef4fb5bfe9d664ace4dd83729bc80a54fa-424x518.jpg',
    linkedin: 'https://www.linkedin.com/in/kavita-kiran/',
  },
];

const ENGINEERS: Engineer[] = [
  {
    name: 'Shantanu Jadhav',
    role: 'Senior Cyber Security Engineer',
    specialty: 'VAPT Lead · Penetration Testing & Vulnerability Research',
    initials: 'SJ',
    linkedin: 'https://www.linkedin.com/in/shantanu-jadhav-720020241/',
  },
  {
    name: 'Akshay Kondke',
    role: 'Cyber Security Engineer',
    specialty: 'OWASP & PTES Methodologies · Application Security',
    initials: 'AK',
    linkedin: 'https://www.linkedin.com/in/akshay-kondke-12b07a246/',
  },
  {
    name: 'Nilesh Mankape',
    role: 'Cyber Security Engineer',
    specialty: 'Web & Mobile Security · Threat Baseline Auditing',
    initials: 'NM',
    linkedin: 'https://www.linkedin.com/in/nilesh-mankape-467b93239/',
  },
  {
    name: 'Yograj Hukumdar',
    role: 'Software Development Engineer',
    specialty: 'Distributed Scanner Architecture & DevOps Pipelines',
    initials: 'YH',
    linkedin: 'https://www.linkedin.com/in/yograj-hukumdar-b90111228/',
  },
];

export function TeamTrust() {
  return (
    <section id="about" className="mk-section" style={{
      background: 'var(--mk-bg)',
      borderTop: '1px solid var(--mk-border)',
      borderBottom: '1px solid var(--mk-border)',
      position: 'relative',
    }}>
      {/* Anchor for backward compatibility with #team */}
      <div id="team" style={{ position: 'absolute', top: -80, left: 0, pointerEvents: 'none' }} />
      <div className="mk-container">

        {/* Section Header */}
        <FadeUp style={{ maxWidth: 900, marginBottom: 28 }}>
          <div className="mk-label">About Us &amp; Leadership</div>
          <h2 style={{
            fontFamily: 'var(--mk-font-sans)', fontWeight: 800,
            fontSize: 'clamp(22px, 2.7vw, 34px)', color: 'var(--mk-text)',
            marginBottom: 10, letterSpacing: '-0.025em', lineHeight: 1.2,
          }}>
            About Us — Backed by practitioners who&apos;ve lived in the trenches.
          </h2>
          <p style={{
            fontFamily: 'var(--mk-font-sans)', fontSize: 15,
            color: 'var(--mk-text-muted)', lineHeight: 1.7, margin: 0, maxWidth: 720,
          }}>
            Pentoolkit is engineered by <strong>Rivedix Technology Solutions</strong> — a specialist cybersecurity, data privacy, and offensive security firm protecting organizations across India, USA, Europe, and the UAE.
          </p>
        </FadeUp>

        {/* ── METRICS TRUST BAND ── */}
        <FadeUp delay={40}>
          <div style={{
            background: 'var(--mk-bg-card)',
            border: '1px solid var(--mk-border)',
            borderRadius: 'var(--mk-radius-lg)',
            padding: '24px 32px',
            boxShadow: 'var(--mk-shadow-sm)',
            display: 'grid',
            gridTemplateColumns: 'repeat(4, 1fr)',
            gap: 24,
            marginBottom: 48,
          }} className="mk-trust-stats">
            <div>
              <div style={{ fontFamily: 'var(--mk-font-sans)', fontSize: 32, fontWeight: 800, color: 'var(--mk-accent)', lineHeight: 1 }}>
                50+
              </div>
              <div style={{ fontFamily: 'var(--mk-font-sans)', fontSize: 12, fontWeight: 600, color: 'var(--mk-text)', marginTop: 6 }}>
                Organizations Protected
              </div>
              <div style={{ fontFamily: 'var(--mk-font-sans)', fontSize: 11, color: 'var(--mk-text-sub)', marginTop: 2 }}>
                Across FinTech, Healthcare & SaaS
              </div>
            </div>

            <div>
              <div style={{ fontFamily: 'var(--mk-font-sans)', fontSize: 32, fontWeight: 800, color: 'var(--mk-text)', lineHeight: 1 }}>
                25+
              </div>
              <div style={{ fontFamily: 'var(--mk-font-sans)', fontSize: 12, fontWeight: 600, color: 'var(--mk-text)', marginTop: 6 }}>
                Years Security Leadership
              </div>
              <div style={{ fontFamily: 'var(--mk-font-sans)', fontSize: 11, color: 'var(--mk-text-sub)', marginTop: 2 }}>
                ex-Deutsche Bank, Nutanix & VMware
              </div>
            </div>

            <div>
              <div style={{ fontFamily: 'var(--mk-font-sans)', fontSize: 32, fontWeight: 800, color: 'var(--mk-text)', lineHeight: 1 }}>
                4
              </div>
              <div style={{ fontFamily: 'var(--mk-font-sans)', fontSize: 12, fontWeight: 600, color: 'var(--mk-text)', marginTop: 6 }}>
                Global Geographies
              </div>
              <div style={{ fontFamily: 'var(--mk-font-sans)', fontSize: 11, color: 'var(--mk-text-sub)', marginTop: 2 }}>
                India, USA, Europe & UAE
              </div>
            </div>

            <div>
              <div style={{ fontFamily: 'var(--mk-font-sans)', fontSize: 32, fontWeight: 800, color: 'var(--mk-success)', lineHeight: 1 }}>
                100%
              </div>
              <div style={{ fontFamily: 'var(--mk-font-sans)', fontSize: 12, fontWeight: 600, color: 'var(--mk-text)', marginTop: 6 }}>
                Compliance & Standards
              </div>
              <div style={{ fontFamily: 'var(--mk-font-sans)', fontSize: 11, color: 'var(--mk-text-sub)', marginTop: 2 }}>
                DPDP Act 2023, ISO 27001, OWASP
              </div>
            </div>
          </div>
        </FadeUp>

        {/* ── CORE LEADERSHIP DUO ── */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(2, 1fr)',
          gap: 24,
          marginBottom: 36,
        }} className="mk-leaders-grid">
          {LEADERS.map((leader, i) => (
            <FadeUp key={leader.name} delay={i * 60}>
              <div style={{
                background: 'var(--mk-bg-card)',
                borderRadius: 'var(--mk-radius-lg)',
                border: '1px solid var(--mk-border)',
                overflow: 'hidden',
                boxShadow: 'var(--mk-shadow-sm)',
                display: 'grid',
                gridTemplateColumns: '170px 1fr',
                height: '100%',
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
                {/* Photo container */}
                <div style={{
                  position: 'relative',
                  background: 'linear-gradient(135deg, #0F172A 0%, #1E3A8A 100%)',
                  overflow: 'hidden',
                }}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={leader.image}
                    alt={leader.name}
                    style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'center top' }}
                    loading="lazy"
                  />
                </div>

                {/* Info */}
                <div style={{ padding: '24px 22px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                  <div>
                    <div style={{
                      display: 'inline-flex', alignItems: 'center',
                      padding: '3px 8px', borderRadius: 4,
                      fontSize: 10, fontWeight: 700, letterSpacing: '0.06em',
                      textTransform: 'uppercase', marginBottom: 10,
                      background: leader.badgeBg, color: leader.badgeColor,
                    }}>
                      {leader.badge}
                    </div>
                    <h3 style={{ fontFamily: 'var(--mk-font-sans)', fontSize: 18, fontWeight: 800, color: 'var(--mk-text)', margin: '0 0 4px 0' }}>
                      {leader.name}
                    </h3>
                    <div style={{ fontFamily: 'var(--mk-font-sans)', fontSize: 12, fontWeight: 600, color: 'var(--mk-accent)', marginBottom: 12 }}>
                      {leader.role}
                    </div>
                    <p style={{ fontFamily: 'var(--mk-font-sans)', fontSize: 12, lineHeight: 1.65, color: 'var(--mk-text-muted)', margin: 0 }}>
                      {leader.bio}
                    </p>
                  </div>

                  <div style={{ marginTop: 16, paddingTop: 12, borderTop: '1px solid var(--mk-border-dim)' }}>
                    <a
                      href={leader.linkedin}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{
                        display: 'inline-flex', alignItems: 'center', gap: 6,
                        fontSize: 11, fontWeight: 600, color: 'var(--mk-accent-text)',
                        textDecoration: 'none',
                      }}
                    >
                      <Linkedin size={13} />
                      <span>View LinkedIn Profile</span>
                      <ExternalLink size={11} />
                    </a>
                  </div>
                </div>
              </div>
            </FadeUp>
          ))}
        </div>

        {/* ── ADVISORS ROW ── */}
        <div style={{ marginBottom: 36 }}>
          <div style={{
            fontFamily: 'var(--mk-font-sans)', fontSize: 12, fontWeight: 700,
            textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--mk-text-sub)',
            marginBottom: 16, display: 'flex', alignItems: 'center', gap: 8,
          }}>
            <span>Strategic Advisory Board</span>
            <div style={{ flex: 1, height: 1, background: 'var(--mk-border)' }} />
          </div>

          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(3, 1fr)',
            gap: 16,
          }} className="mk-advisors-grid">
            {ADVISORS.map((advisor, i) => (
              <FadeUp key={advisor.name} delay={100 + i * 40}>
                <div style={{
                  background: 'var(--mk-bg-card)',
                  borderRadius: 'var(--mk-radius-md)',
                  border: '1px solid var(--mk-border)',
                  padding: '16px 18px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 14,
                  boxShadow: 'var(--mk-shadow-sm)',
                }}>
                  <div style={{
                    width: 52, height: 52, borderRadius: 10, overflow: 'hidden',
                    flexShrink: 0, background: '#0F172A',
                  }}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={advisor.image}
                      alt={advisor.name}
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                      loading="lazy"
                    />
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <h4 style={{ fontFamily: 'var(--mk-font-sans)', fontSize: 14, fontWeight: 700, color: 'var(--mk-text)', margin: 0, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {advisor.name}
                      </h4>
                      <a href={advisor.linkedin} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--mk-text-sub)' }}>
                        <Linkedin size={12} />
                      </a>
                    </div>
                    <div style={{ fontFamily: 'var(--mk-font-sans)', fontSize: 11, fontWeight: 600, color: 'var(--mk-accent)', marginTop: 2 }}>
                      {advisor.role}
                    </div>
                    <div style={{ fontFamily: 'var(--mk-font-sans)', fontSize: 11, color: 'var(--mk-text-muted)', marginTop: 4, lineHeight: 1.4 }}>
                      {advisor.pedigree}
                    </div>
                  </div>
                </div>
              </FadeUp>
            ))}
          </div>
        </div>

        {/* ── OFFENSIVE SECURITY ENGINEERS ── */}
        <FadeUp delay={160}>
          <div style={{
            background: 'var(--mk-bg-elevated)',
            borderRadius: 'var(--mk-radius-lg)',
            border: '1px solid var(--mk-border)',
            padding: '24px 28px',
            boxShadow: 'var(--mk-shadow-sm)',
          }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, marginBottom: 20 }}>
              <div>
                <div style={{ fontFamily: 'var(--mk-font-sans)', fontSize: 14, fontWeight: 800, color: 'var(--mk-text)' }}>
                  Offensive Security Engineering & VAPT Practitioners
                </div>
                <div style={{ fontFamily: 'var(--mk-font-sans)', fontSize: 12, color: 'var(--mk-text-muted)', marginTop: 2 }}>
                  Hands-on penetration testers continually tuning Pentoolkit&apos;s 20+ automated scanners against live CVEs
                </div>
              </div>

              <a
                href="https://www.rivedix.com/about#team"
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  display: 'inline-flex', alignItems: 'center', gap: 6,
                  padding: '7px 14px', borderRadius: 6,
                  background: 'var(--mk-bg-card)', border: '1px solid var(--mk-border-strong)',
                  fontFamily: 'var(--mk-font-sans)', fontSize: 12, fontWeight: 600,
                  color: 'var(--mk-text)', textDecoration: 'none',
                }}
              >
                <span>View all practitioners on Rivedix</span>
                <ExternalLink size={12} />
              </a>
            </div>

            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(4, 1fr)',
              gap: 14,
            }} className="mk-engineers-grid">
              {ENGINEERS.map(eng => (
                <div key={eng.name} style={{
                  background: 'var(--mk-bg-card)',
                  borderRadius: 8,
                  border: '1px solid var(--mk-border)',
                  padding: '12px 14px',
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
                    <span style={{
                      width: 26, height: 26, borderRadius: '50%',
                      background: 'rgba(99,102,241,0.08)', color: 'var(--mk-accent)',
                      fontSize: 10, fontWeight: 800, display: 'flex', alignItems: 'center', justifyContent: 'center',
                    }}>
                      {eng.initials}
                    </span>
                    <a href={eng.linkedin} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--mk-text-sub)' }}>
                      <Linkedin size={12} />
                    </a>
                  </div>
                  <div style={{ fontFamily: 'var(--mk-font-sans)', fontSize: 12, fontWeight: 700, color: 'var(--mk-text)' }}>
                    {eng.name}
                  </div>
                  <div style={{ fontFamily: 'var(--mk-font-sans)', fontSize: 11, color: 'var(--mk-text-sub)', marginTop: 2 }}>
                    {eng.role}
                  </div>
                  <div style={{ fontFamily: 'var(--mk-font-sans)', fontSize: 10, color: 'var(--mk-text-muted)', marginTop: 4, lineHeight: 1.4 }}>
                    {eng.specialty}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </FadeUp>

      </div>

      <style>{`
        @media (max-width: 1024px) {
          .mk-trust-stats { grid-template-columns: repeat(2, 1fr) !important; gap: 20px !important; }
          .mk-advisors-grid { grid-template-columns: 1fr !important; }
          .mk-engineers-grid { grid-template-columns: repeat(2, 1fr) !important; }
        }
        @media (max-width: 768px) {
          .mk-leaders-grid { grid-template-columns: 1fr !important; }
        }
        @media (max-width: 540px) {
          .mk-trust-stats { grid-template-columns: 1fr !important; }
          .mk-engineers-grid { grid-template-columns: 1fr !important; }
        }
      `}</style>
    </section>
  );
}
