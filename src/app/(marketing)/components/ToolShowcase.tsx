'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Search, Shield, Globe, Terminal, Database } from 'lucide-react';
import { FadeUp, useTilt } from './motion';

export type ToolCat = 'recon' | 'web' | 'network' | 'intelligence';

interface Tool { id: string; label: string; cat: ToolCat; desc: string; findings: string[] }

const CAT: Record<ToolCat, { color: string; dim: string; label: string; emoji: string; desc: string }> = {
  recon: {
    color: '#10B981', dim: 'rgba(16,185,129,0.08)',
    label: 'Reconnaissance', emoji: '🔍',
    desc: 'Passive asset discovery, DNS enumeration, and dangling record takeovers.',
  },
  web: {
    color: '#8B5CF6', dim: 'rgba(139,92,246,0.08)',
    label: 'Web Security', emoji: '🌐',
    desc: 'Vulnerability template scanners, XSS analysis, WAF detection, and tech fingerprinting.',
  },
  network: {
    color: '#6366F1', dim: 'rgba(99,102,241,0.08)',
    label: 'Network & Infra', emoji: '🔌',
    desc: 'Port scanning, service fingerprinting, SSL/TLS cipher suite audits.',
  },
  intelligence: {
    color: '#0EA5E9', dim: 'rgba(14,165,233,0.08)',
    label: 'Threat Intel & OSINT', emoji: '🛰️',
    desc: 'Zero-footprint passive lookups across global threat feeds, certificates, and breach leaks.',
  },
};

const TOOLS: Tool[] = [
  // Reconnaissance
  { id: 'subdomain-scanner',  label: 'Subdomain Scanner',     cat: 'recon',         desc: 'Passive subdomain discovery across 40+ threat sources',       findings: ['Subdomains', 'Hidden assets', 'Scope expansion'] },
  { id: 'dns-scanner',        label: 'DNS Scanner',           cat: 'recon',         desc: 'DNS enumeration, zone transfer & CNAME detection',             findings: ['Zone transfers', 'Dangling CNAMEs', 'Wildcard DNS'] },
  { id: 'subdomain-takeover', label: 'Subdomain Takeover',    cat: 'recon',         desc: 'Dangling DNS records pointing to unclaimed external services', findings: ['Unclaimed S3', 'Heroku dangling', 'GitHub Pages'] },

  // Web Security
  { id: 'vulnerability-scanner', label: 'Vulnerability Scanner', cat: 'web',        desc: 'Template-based vulnerability scanning — 7,000+ signatures',    findings: ['CVEs & exposures', 'Misconfigurations', 'Default credentials'] },
  { id: 'xss-scanner',        label: 'XSS Scanner',           cat: 'web',           desc: 'Cross-site scripting detection with parameter discovery',      findings: ['Reflected XSS', 'Stored XSS', 'DOM-based XSS'] },
  { id: 'web-scanner',        label: 'Web Scanner',           cat: 'web',           desc: 'Web server misconfiguration & vulnerability scanning',         findings: ['Server misconfigs', 'Outdated software', 'Info disclosure'] },
  { id: 'http-prober',        label: 'HTTP Prober',           cat: 'web',           desc: 'HTTP probing, tech fingerprinting & redirect analysis',        findings: ['HTTP/S status', 'Tech stack', 'Redirects'] },
  { id: 'tech-detector',      label: 'Tech Detector',         cat: 'web',           desc: 'Web technology fingerprinting & version detection',            findings: ['CMS detection', 'Framework versions', 'Plugin detection'] },
  { id: 'waf-detector',       label: 'WAF Detector',          cat: 'web',           desc: 'Web Application Firewall detection across 180+ providers',    findings: ['WAF vendor', 'Bypass opportunities', 'Protection gaps'] },
  { id: 'security-headers',   label: 'Security Headers',      cat: 'web',           desc: 'HTTP security headers analysis graded A through F',            findings: ['Missing CSP', 'Missing HSTS', 'X-Frame-Options'] },
  { id: 'cors-scanner',       label: 'CORS Scanner',          cat: 'web',           desc: 'CORS misconfiguration detection and exploit validation',       findings: ['Wildcard origins', 'Credential exposure', 'Origin reflection'] },
  { id: 'wordpress-scanner',  label: 'WordPress Scanner',     cat: 'web',           desc: 'CMS vulnerability & plugin enumeration scanning',              findings: ['Vulnerable plugins', 'Outdated themes', 'Core CVEs'] },

  // Network & Infra
  { id: 'port-scanner',       label: 'Port Scanner',          cat: 'network',       desc: 'High-speed network discovery & service fingerprinting',        findings: ['Open ports', 'OS fingerprinting', 'CVE matching', 'Firewall analysis'] },
  { id: 'ssl-tls-scanner',    label: 'SSL/TLS Scanner',       cat: 'network',       desc: 'SSL/TLS certificate & cipher suite inspection',                findings: ['Expired certs', 'Weak ciphers', 'HSTS issues', 'Protocol mismatches'] },

  // Threat Intel & OSINT
  { id: 'network-intel',      label: 'Network Intel',         cat: 'intelligence',  desc: 'Internet-wide historical port & service intelligence',         findings: ['Historical ports', 'Exposed services', 'Banners'] },
  { id: 'cert-intel',         label: 'Certificate Intel',     cat: 'intelligence',  desc: 'Certificate Transparency & origin asset discovery',            findings: ['Certificate data', 'Service enumeration', 'TLS metadata'] },
  { id: 'ip-reputation',      label: 'IP Reputation',         cat: 'intelligence',  desc: 'Crowdsourced IP reputation and abuse history verification',   findings: ['Abuse score', 'Report count', 'Attack history'] },
  { id: 'threat-lookup',      label: 'Threat Lookup',         cat: 'intelligence',  desc: 'URL & domain reputation across 70+ threat intelligence feeds', findings: ['Malware detection', 'Phishing flags', 'Domain reputation'] },
  { id: 'breach-monitor',     label: 'Breach Monitor',        cat: 'intelligence',  desc: 'Dark web breach exposure check — zero credentials needed',      findings: ['Breach history', 'Exposed records', 'Data categories'] },
  { id: 'email-security',     label: 'Email Security',        cat: 'intelligence',  desc: 'Email authentication defense — DMARC, SPF, DKIM analysis',     findings: ['Missing DMARC', 'SPF misconfig', 'Email spoofing risk'] },
];

function ToolCard({ tool }: { tool: Tool }) {
  const cs = CAT[tool.cat];
  const initials = tool.label.slice(0, 2).toUpperCase();
  const { ref, onMouseMove, onMouseLeave } = useTilt(4);

  return (
    <Link
      href={`/tools/${tool.id}`}
      style={{ textDecoration: 'none', color: 'inherit', display: 'flex' }}
    >
      <div
        ref={ref}
        onMouseMove={onMouseMove}
        onMouseLeave={onMouseLeave}
        style={{
          background: 'var(--mk-bg-card)', borderRadius: 'var(--mk-radius-lg)',
          border: '1px solid var(--mk-border)',
          borderLeft: `3px solid ${cs.color}`,
          padding: '18px 18px 16px', display: 'flex', flexDirection: 'column', gap: 10,
          boxShadow: 'var(--mk-shadow-sm)',
          transition: 'box-shadow 0.2s ease, transform 0.2s ease, border-color 0.2s ease',
          willChange: 'transform',
          cursor: 'pointer',
          width: '100%',
        }}
        className="mk-tool-card"
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{
            width: 34, height: 34, borderRadius: 'var(--mk-radius-sm)', flexShrink: 0,
            background: cs.dim, border: `1px solid ${cs.color}33`,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontFamily: 'var(--mk-font-sans)', fontSize: 11, fontWeight: 800,
            color: cs.color, letterSpacing: '0.02em',
          }}>{initials}</div>
          <div style={{ flex: 1 }}>
            <div style={{ fontFamily: 'var(--mk-font-sans)', fontSize: 13, fontWeight: 700, color: 'var(--mk-text)', lineHeight: 1.2 }}>{tool.label}</div>
            <div style={{ fontFamily: 'var(--mk-font-sans)', fontSize: 10, fontWeight: 600, color: cs.color, textTransform: 'uppercase', letterSpacing: '0.08em', marginTop: 2 }}>{cs.label}</div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', color: 'var(--mk-text-sub)' }} className="mk-tool-arrow">
            <ArrowRight size={13} />
          </div>
        </div>

        <p style={{ fontFamily: 'var(--mk-font-sans)', fontSize: 12, color: 'var(--mk-text-muted)', lineHeight: 1.6, margin: 0 }}>{tool.desc}</p>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
          {tool.findings.map(f => (
            <span key={f} style={{
              fontFamily: 'var(--mk-font-sans)', fontSize: 10, fontWeight: 500,
              color: 'var(--mk-text-sub)', background: 'var(--mk-bg-elevated)',
              border: '1px solid var(--mk-border)', padding: '2px 7px',
              borderRadius: 'var(--mk-radius-pill)',
            }}>{f}</span>
          ))}
        </div>

        <div style={{
          marginTop: 'auto', paddingTop: 4,
          display: 'flex', alignItems: 'center', gap: 4,
          fontFamily: 'var(--mk-font-sans)', fontSize: 11, fontWeight: 600,
          color: cs.color,
        }}>
          <span>View scan findings</span>
          <span>→</span>
        </div>
      </div>
    </Link>
  );
}

export default function ToolShowcase() {
  const [activeCat, setActiveCat] = useState<ToolCat>('web');
  const tools = TOOLS.filter(t => t.cat === activeCat);
  const cs = CAT[activeCat];

  return (
    <section id="tools" className="mk-section" style={{
      background: 'var(--mk-bg)', borderTop: '1px solid var(--mk-border)',
      borderBottom: '1px solid var(--mk-border)', position: 'relative', overflow: 'hidden',
    }}>
      <div className="mk-container">

        <FadeUp style={{ maxWidth: 880, marginBottom: 28 }}>
          <div className="mk-label">Tool Ecosystem</div>
          <h2 style={{
            fontFamily: 'var(--mk-font-sans)', fontWeight: 800,
            fontSize: 'clamp(22px, 2.7vw, 34px)', color: 'var(--mk-text)',
            marginBottom: 10, letterSpacing: '-0.025em', lineHeight: 1.2,
          }}>
            20+ professional security engines in one unified workflow.
          </h2>
          <p style={{ fontFamily: 'var(--mk-font-sans)', fontSize: 15, color: 'var(--mk-text-muted)', lineHeight: 1.7, margin: 0, maxWidth: 680 }}>
            Every tool pre-integrated into an automated Celery pipeline. Select any security discipline below to inspect scanner capabilities and finding signatures.
          </p>
        </FadeUp>

        {/* Sidebar + Grid Layout */}
        <FadeUp delay={60}>
          <div style={{ display: 'flex', gap: 24, alignItems: 'flex-start' }} className="mk-tools-layout">

            {/* LEFT — 4 Security Disciplines */}
            <div style={{ width: 230, flexShrink: 0 }} className="mk-tools-sidebar">
              <div style={{ fontFamily: 'var(--mk-font-sans)', fontSize: 11, fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--mk-text-sub)', marginBottom: 10, paddingLeft: 10 }}>
                Disciplines
              </div>
              {(Object.entries(CAT) as [ToolCat, typeof CAT[ToolCat]][]).map(([cat, meta]) => {
                const count = TOOLS.filter(t => t.cat === cat).length;
                const active = activeCat === cat;
                return (
                  <button key={cat} onClick={() => setActiveCat(cat)} style={{
                    display: 'flex', alignItems: 'center', gap: 10,
                    width: '100%', textAlign: 'left', padding: '10px 12px',
                    border: active ? `1px solid ${meta.color}33` : '1px solid transparent',
                    borderLeft: active ? `3px solid ${meta.color}` : '3px solid transparent',
                    borderRadius: 'var(--mk-radius-sm)', marginBottom: 4,
                    background: active ? meta.dim : 'transparent',
                    cursor: 'pointer', transition: 'all 0.15s', outline: 'none',
                  }}>
                    <span style={{ fontSize: 15, lineHeight: 1, flexShrink: 0 }}>{meta.emoji}</span>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontFamily: 'var(--mk-font-sans)', fontSize: 13, fontWeight: active ? 700 : 500, color: active ? meta.color : 'var(--mk-text-muted)' }}>
                        {meta.label}
                      </div>
                    </div>
                    <span style={{
                      fontFamily: 'var(--mk-font-sans)', fontSize: 10, fontWeight: 600,
                      color: active ? meta.color : 'var(--mk-text-sub)',
                      background: active ? `${meta.color}18` : 'var(--mk-bg-elevated)',
                      border: `1px solid ${active ? meta.color + '33' : 'var(--mk-border)'}`,
                      padding: '1px 6px', borderRadius: 'var(--mk-radius-pill)',
                    }}>{count}</span>
                  </button>
                );
              })}

              <div style={{
                marginTop: 18, padding: '12px',
                background: 'var(--mk-bg-card)', border: '1px solid var(--mk-border)',
                borderRadius: 'var(--mk-radius-sm)',
                fontSize: 11, color: 'var(--mk-text-sub)', lineHeight: 1.5,
              }}>
                <strong style={{ color: 'var(--mk-text)', display: 'block', marginBottom: 4 }}>Unified Output:</strong>
                All {TOOLS.length} engines map findings into normalized CVSS v3.1 severity vectors with automated AI correlation.
              </div>
            </div>

            {/* RIGHT — Tool cards grid */}
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{
                display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                padding: '0 4px 14px', borderBottom: '1px solid var(--mk-border)', marginBottom: 16,
              }}>
                <div>
                  <span style={{ fontFamily: 'var(--mk-font-sans)', fontSize: 14, fontWeight: 700, color: 'var(--mk-text)' }}>
                    {cs.label}
                  </span>
                  <span style={{ fontFamily: 'var(--mk-font-sans)', fontSize: 12, color: 'var(--mk-text-muted)', marginLeft: 8 }}>
                    — {cs.desc}
                  </span>
                </div>
                <span style={{ fontSize: 11, fontWeight: 600, color: cs.color }}>
                  {tools.length} active scanners
                </span>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 12 }} className="mk-tools-grid">
                {tools.map(tool => <ToolCard key={tool.id} tool={tool} />)}
              </div>
            </div>
          </div>
        </FadeUp>
      </div>

      <style>{`
        .mk-tool-card:hover {
          border-color: var(--mk-accent-border) !important;
          box-shadow: 0 8px 24px rgba(15, 23, 42, 0.08), 0 2px 6px rgba(99, 102, 241, 0.12) !important;
          transform: translateY(-2px) !important;
        }
        .mk-tool-card:hover .mk-tool-arrow {
          color: var(--mk-accent) !important;
          transform: translateX(3px);
          transition: all 0.2s ease;
        }
        @media (max-width: 900px) {
          .mk-tools-layout  { flex-direction: column !important; }
          .mk-tools-sidebar { width: 100% !important; display: flex; flex-wrap: wrap; gap: 6px; }
          .mk-tools-grid    { grid-template-columns: 1fr !important; }
        }
      `}</style>
    </section>
  );
}
