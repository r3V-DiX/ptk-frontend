'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowRight, Shield, Mail, Phone, Globe, ExternalLink, MapPin } from 'lucide-react';
import { FadeUp } from './motion';

export default function Footer() {
  return (
    <footer style={{
      background: '#0B132B',
      color: '#E2E8F0',
      borderTop: '1px solid rgba(255, 255, 255, 0.08)',
      position: 'relative',
      overflow: 'hidden',
    }}>
      {/* ── Top Assessment Band (matching rivedix.com) ── */}
      <div style={{
        borderBottom: '1px solid rgba(255, 255, 255, 0.06)',
        background: 'linear-gradient(180deg, rgba(99, 102, 241, 0.08) 0%, rgba(15, 23, 42, 0) 100%)',
        padding: '36px 0',
      }}>
        <div className="mk-container">
          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 24,
            flexWrap: 'wrap',
          }}>
            <div>
              <div style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '4px 10px',
                borderRadius: 99,
                background: 'rgba(99, 102, 241, 0.15)',
                border: '1px solid rgba(99, 102, 241, 0.3)',
                fontSize: 11,
                fontWeight: 700,
                color: '#A5B4FC',
                textTransform: 'uppercase',
                letterSpacing: '0.08em',
                marginBottom: 8,
              }}>
                <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#6366F1' }} />
                Instant Attack Surface Scan
              </div>
              <h3 style={{
                fontFamily: 'var(--mk-font-sans)',
                fontSize: 'clamp(18px, 2.2vw, 24px)',
                fontWeight: 800,
                color: '#FFFFFF',
                margin: '0 0 6px 0',
                letterSpacing: '-0.02em',
              }}>
                Not sure where your biggest perimeter risks are?
              </h3>
              <p style={{
                fontFamily: 'var(--mk-font-sans)',
                fontSize: 14,
                color: '#94A3B8',
                margin: 0,
              }}>
                Launch 20+ automated scanners in parallel and receive an AI-correlated executive briefing in under 60 seconds.
              </p>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
              <Link
                href="/register"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  background: '#6366F1',
                  color: '#FFFFFF',
                  padding: '10px 20px',
                  borderRadius: 8,
                  fontSize: 13,
                  fontWeight: 700,
                  textDecoration: 'none',
                  transition: 'opacity 0.15s',
                }}
              >
                Start Scanning Free <ArrowRight size={14} />
              </Link>
              <Link
                href="/pricing"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  background: 'rgba(255, 255, 255, 0.06)',
                  color: '#CBD5E1',
                  border: '1px solid rgba(255, 255, 255, 0.15)',
                  padding: '10px 18px',
                  borderRadius: 8,
                  fontSize: 13,
                  fontWeight: 600,
                  textDecoration: 'none',
                }}
              >
                View Plans &amp; Pricing
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* ── Main Footer Columns (matching rivedix.com structure) ── */}
      <div style={{ padding: '60px 0 40px' }}>
        <div className="mk-container">
          <div style={{
            display: 'grid',
            gridTemplateColumns: '1.4fr 1fr 1fr 1fr',
            gap: 40,
            marginBottom: 48,
          }} className="mk-footer-grid">

            {/* Column 1: Brand & Contact Info */}
            <div>
              <div style={{ marginBottom: 16, display: 'flex', alignItems: 'center', gap: 10 }}>
                <Image
                  src="/logo-white.svg"
                  alt="Pentoolkit"
                  width={150}
                  height={44}
                  style={{ objectFit: 'contain', objectPosition: 'left center' }}
                />
              </div>

              <p style={{
                fontFamily: 'var(--mk-font-sans)',
                fontSize: 13,
                color: '#94A3B8',
                lineHeight: 1.7,
                marginBottom: 16,
                maxWidth: 320,
              }}>
                Enterprise attack surface management &amp; automated offensive security platform.
                Engineered by <strong style={{ color: '#F1F5F9' }}>Rivedix Technology Solutions</strong>.
              </p>

              <div style={{
                display: 'flex',
                flexDirection: 'column',
                gap: 8,
                fontSize: 12,
                color: '#94A3B8',
                marginBottom: 18,
              }}>
                <a
                  href="mailto:info@rivedix.com"
                  style={{ color: '#CBD5E1', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: 7 }}
                >
                  <Mail size={13} color="#818CF8" /> info@rivedix.com
                </a>
                <a
                  href="mailto:support@pentoolkit.com"
                  style={{ color: '#94A3B8', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: 7 }}
                >
                  <Mail size={13} color="#64748B" /> support@pentoolkit.com
                </a>
                <a
                  href="tel:+918788089916"
                  style={{ color: '#CBD5E1', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: 7 }}
                >
                  <Phone size={13} color="#818CF8" /> +91 87880 89916
                </a>
                <div style={{ color: '#CBD5E1', display: 'flex', alignItems: 'center', gap: 7 }}>
                  <MapPin size={13} color="#818CF8" /> Pune, Maharashtra, India
                </div>
                <a
                  href="https://www.rivedix.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ color: '#818CF8', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: 7, fontWeight: 600 }}
                >
                  <Globe size={13} color="#818CF8" /> www.rivedix.com
                </a>
              </div>

              {/* Social Links */}
              <div style={{ display: 'flex', gap: 10 }}>
                <a
                  href="https://www.linkedin.com/in/santoshkamane"
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    width: 32, height: 32, borderRadius: 6,
                    background: 'rgba(255,255,255,0.06)',
                    border: '1px solid rgba(255,255,255,0.1)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    color: '#CBD5E1', textDecoration: 'none', fontSize: 11, fontWeight: 700,
                  }}
                  title="LinkedIn"
                >
                  in
                </a>
                <a
                  href="https://x.com/rivedix"
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    width: 32, height: 32, borderRadius: 6,
                    background: 'rgba(255,255,255,0.06)',
                    border: '1px solid rgba(255,255,255,0.1)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    color: '#CBD5E1', textDecoration: 'none', fontSize: 11, fontWeight: 700,
                  }}
                  title="X (Twitter)"
                >
                  𝕏
                </a>
                <a
                  href="https://www.rivedix.com/about#team"
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    padding: '0 10px', height: 32, borderRadius: 6,
                    background: 'rgba(255,255,255,0.06)',
                    border: '1px solid rgba(255,255,255,0.1)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    color: '#A5B4FC', textDecoration: 'none', fontSize: 11, fontWeight: 600,
                  }}
                >
                  Meet Leadership →
                </a>
              </div>
            </div>

            {/* Column 2: Platform & Scanners */}
            <div>
              <div style={{
                fontFamily: 'var(--mk-font-sans)',
                fontSize: 11, fontWeight: 700,
                color: '#F1F5F9',
                letterSpacing: '0.08em',
                textTransform: 'uppercase',
                marginBottom: 16,
              }}>
                Platform &amp; Scanners
              </div>
              <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: 10 }}>
                <li>
                  <Link href="/tools/subdomain-scanner" style={{ color: '#94A3B8', textDecoration: 'none', fontSize: 13, transition: 'color 0.15s' }}>
                    Subdomain Scanner
                  </Link>
                </li>
                <li>
                  <Link href="/tools/port-scanner" style={{ color: '#94A3B8', textDecoration: 'none', fontSize: 13, transition: 'color 0.15s' }}>
                    Port Scanner
                  </Link>
                </li>
                <li>
                  <Link href="/tools/vulnerability-scanner" style={{ color: '#94A3B8', textDecoration: 'none', fontSize: 13, transition: 'color 0.15s' }}>
                    Vulnerability Scanner
                  </Link>
                </li>
                <li>
                  <Link href="/tools/web-scanner" style={{ color: '#94A3B8', textDecoration: 'none', fontSize: 13, transition: 'color 0.15s' }}>
                    Web Scanner
                  </Link>
                </li>
                <li>
                  <Link href="/#features" style={{ color: '#94A3B8', textDecoration: 'none', fontSize: 13, transition: 'color 0.15s' }}>
                    Threat Exposure Graph (Live Demo)
                  </Link>
                </li>
                <li>
                  <Link href="/#features" style={{ color: '#94A3B8', textDecoration: 'none', fontSize: 13, transition: 'color 0.15s' }}>
                    Report Studio (Deliverables)
                  </Link>
                </li>
                <li>
                  <Link href="/pricing" style={{ color: '#A5B4FC', textDecoration: 'none', fontSize: 13, fontWeight: 600 }}>
                    Pricing Plans &amp; Tiers →
                  </Link>
                </li>
              </ul>
            </div>

            {/* Column 3: Legal & Compliance */}
            <div>
              <div style={{
                fontFamily: 'var(--mk-font-sans)',
                fontSize: 11, fontWeight: 700,
                color: '#F1F5F9',
                letterSpacing: '0.08em',
                textTransform: 'uppercase',
                marginBottom: 16,
              }}>
                Legal &amp; Compliance
              </div>
              <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: 10 }}>
                <li>
                  <Link href="/terms-and-conditions" style={{ color: '#94A3B8', textDecoration: 'none', fontSize: 13, transition: 'color 0.15s' }}>
                    Terms of Service
                  </Link>
                </li>
                <li>
                  <Link href="/privacy-policy" style={{ color: '#94A3B8', textDecoration: 'none', fontSize: 13, transition: 'color 0.15s' }}>
                    Privacy Policy
                  </Link>
                </li>
                <li>
                  <Link href="/privacy-center" style={{ color: '#94A3B8', textDecoration: 'none', fontSize: 13, transition: 'color 0.15s' }}>
                    Privacy Center (DPDP Act)
                  </Link>
                </li>
                <li>
                  <Link href="/policy" style={{ color: '#94A3B8', textDecoration: 'none', fontSize: 13, transition: 'color 0.15s' }}>
                    Security Policy
                  </Link>
                </li>
                <li>
                  <Link href="/terms-and-conditions#authorization" style={{ color: '#94A3B8', textDecoration: 'none', fontSize: 13, transition: 'color 0.15s' }}>
                    Rules of Engagement (RoE)
                  </Link>
                </li>
              </ul>
            </div>

            {/* Column 4: Rivedix Parent Services */}
            <div>
              <div style={{
                fontFamily: 'var(--mk-font-sans)',
                fontSize: 11, fontWeight: 700,
                color: '#F1F5F9',
                letterSpacing: '0.08em',
                textTransform: 'uppercase',
                marginBottom: 16,
              }}>
                Rivedix Services
              </div>
              <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: 10 }}>
                <li>
                  <a
                    href="https://www.rivedix.com/about"
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ color: '#94A3B8', textDecoration: 'none', fontSize: 13, display: 'inline-flex', alignItems: 'center', gap: 4 }}
                  >
                    About Rivedix <ExternalLink size={11} color="#64748B" />
                  </a>
                </li>
                <li>
                  <a
                    href="https://www.rivedix.com/about#team"
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ color: '#94A3B8', textDecoration: 'none', fontSize: 13, display: 'inline-flex', alignItems: 'center', gap: 4 }}
                  >
                    Leadership &amp; Team <ExternalLink size={11} color="#64748B" />
                  </a>
                </li>
                <li>
                  <a
                    href="https://www.rivedix.com/services#cybersecurity"
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ color: '#94A3B8', textDecoration: 'none', fontSize: 13, display: 'inline-flex', alignItems: 'center', gap: 4 }}
                  >
                    VAPT &amp; Offensive Security <ExternalLink size={11} color="#64748B" />
                  </a>
                </li>
                <li>
                  <a
                    href="https://www.rivedix.com/services#grc"
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ color: '#94A3B8', textDecoration: 'none', fontSize: 13, display: 'inline-flex', alignItems: 'center', gap: 4 }}
                  >
                    Cyber GRC &amp; ISO 27001 <ExternalLink size={11} color="#64748B" />
                  </a>
                </li>
                <li>
                  <a
                    href="https://www.rivedix.com/careers"
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ color: '#94A3B8', textDecoration: 'none', fontSize: 13, display: 'inline-flex', alignItems: 'center', gap: 4 }}
                  >
                    Careers at Rivedix <ExternalLink size={11} color="#64748B" />
                  </a>
                </li>
                <li>
                  <Link
                    href="/contact"
                    style={{ color: '#A5B4FC', textDecoration: 'none', fontSize: 13, display: 'inline-flex', alignItems: 'center', gap: 4, fontWeight: 600 }}
                  >
                    Contact &amp; Office HQ →
                  </Link>
                </li>
              </ul>
            </div>
          </div>

          {/* ── DPDP Act Grievance Officer Strip (matching rivedix.com) ── */}
          <div style={{
            background: 'rgba(255, 255, 255, 0.03)',
            border: '1px solid rgba(255, 255, 255, 0.08)',
            borderRadius: 8,
            padding: '12px 18px',
            marginBottom: 24,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
            flexWrap: 'wrap',
            fontSize: 12,
            color: '#94A3B8',
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <span style={{ fontWeight: 700, color: '#CBD5E1' }}>Grievance Officer (DPDP Act 2023):</span>
              <span style={{ color: '#F1F5F9' }}>Santosh Kamane</span>
              <span>·</span>
              <a href="mailto:info@rivedix.com" style={{ color: '#818CF8', textDecoration: 'none' }}>
                info@rivedix.com
              </a>
              <span>·</span>
              <a href="tel:+918788089916" style={{ color: '#818CF8', textDecoration: 'none' }}>
                +91 87880 89916
              </a>
            </div>
            <div style={{ color: '#64748B', fontSize: 11 }}>
              Jurisdiction: Pune, Maharashtra, India
            </div>
          </div>

          {/* ── Bottom Legal Bar ── */}
          <div style={{
            borderTop: '1px solid rgba(255, 255, 255, 0.08)',
            paddingTop: 24,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 14,
            fontSize: 12,
            color: '#64748B',
          }}>
            <div>
              &copy; 2026 Rivedix Technology Solutions Pvt. Ltd. · Pune, Maharashtra, India. All rights reserved.
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
              <Link href="/contact" style={{ color: '#94A3B8', textDecoration: 'none' }}>
                Contact &amp; Office
              </Link>
              <Link href="/privacy-policy" style={{ color: '#94A3B8', textDecoration: 'none' }}>
                Privacy Policy
              </Link>
              <Link href="/terms-and-conditions" style={{ color: '#94A3B8', textDecoration: 'none' }}>
                Terms of Service
              </Link>
              <Link href="/privacy-center" style={{ color: '#94A3B8', textDecoration: 'none' }}>
                Privacy Center
              </Link>
              <Link href="/policy" style={{ color: '#94A3B8', textDecoration: 'none' }}>
                Security Policy
              </Link>
            </div>
          </div>
        </div>
      </div>

      <style>{`
        @media (max-width: 992px) {
          .mk-footer-grid {
            grid-template-columns: 1fr 1fr !important;
            gap: 32px !important;
          }
        }
        @media (max-width: 540px) {
          .mk-footer-grid {
            grid-template-columns: 1fr !important;
            gap: 28px !important;
          }
        }
      `}</style>
    </footer>
  );
}
