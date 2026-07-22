'use client';

import { useState } from 'react';
import { FadeUp, useTilt } from './motion';

type ToolCat = 'network' | 'web' | 'recon' | 'email' | 'cms' | 'intelligence';

interface Tool { id: string; label: string; cat: ToolCat; desc: string; findings: string[] }

const CAT: Record<ToolCat, { color: string; dim: string; label: string; emoji: string }> = {
  network:     { color: '#6366F1', dim: 'rgba(99,102,241,0.08)',   label: 'Network',      emoji: '🔌' },
  web:         { color: '#8B5CF6', dim: 'rgba(139,92,246,0.08)',   label: 'Web Scanners', emoji: '🌐' },
  recon:       { color: '#10B981', dim: 'rgba(16,185,129,0.08)',   label: 'Recon',        emoji: '🔍' },
  email:       { color: '#F59E0B', dim: 'rgba(245,158,11,0.08)',   label: 'Email',        emoji: '✉️' },
  cms:         { color: '#EC4899', dim: 'rgba(236,72,153,0.08)',   label: 'CMS',          emoji: '📝' },
  intelligence:{ color: '#0EA5E9', dim: 'rgba(14,165,233,0.08)',   label: 'Intelligence', emoji: '🛰️' },
};

const TOOLS: Tool[] = [
  { id: 'nmap',       label: 'PortMapper',     cat: 'network',       desc: 'Port scanning, service detection & CVE matching',             findings: ['Open ports', 'OS fingerprinting', 'CVE matching', 'Firewall analysis'] },
  { id: 'tlsinfo',    label: 'TLSGuard',       cat: 'network',       desc: 'SSL/TLS certificate & cipher suite analysis',                 findings: ['Expired certs', 'Weak ciphers', 'HSTS issues', 'Protocol mismatches'] },
  { id: 'nuclei',     label: 'VulnEngine',     cat: 'web',           desc: 'Template-based vulnerability scanning — 7,000+ templates',    findings: ['CVEs & exposures', 'Misconfigurations', 'Default credentials'] },
  { id: 'nikto',      label: 'WebAudit',       cat: 'web',           desc: 'Web server misconfiguration & vulnerability scanning',         findings: ['Server misconfigs', 'Outdated software', 'Info disclosure'] },
  { id: 'httpx',      label: 'HTTPProbe',      cat: 'web',           desc: 'HTTP probing, tech fingerprinting & redirect analysis',        findings: ['HTTP/S status', 'Tech stack', 'Redirects'] },
  { id: 'waf',        label: 'ShieldDetect',   cat: 'web',           desc: 'Web Application Firewall detection — 180+ vendors',            findings: ['WAF vendor', 'Bypass opportunities', 'Protection gaps'] },
  { id: 'headers',    label: 'HeaderScan',     cat: 'web',           desc: 'HTTP security headers analysis — graded A through F',          findings: ['Missing CSP', 'Missing HSTS', 'X-Frame-Options'] },
  { id: 'cors',       label: 'OriginGuard',    cat: 'web',           desc: 'CORS misconfiguration detection',                              findings: ['Wildcard origins', 'Credential exposure', 'Origin reflection'] },
  { id: 'dalfox',     label: 'XSSHunter',      cat: 'web',           desc: 'Cross-site scripting detection with parameter discovery',      findings: ['Reflected XSS', 'Stored XSS', 'DOM-based XSS'] },
  { id: 'whatweb',    label: 'StackID',        cat: 'web',           desc: 'Web technology fingerprinting & version detection',            findings: ['CMS detection', 'Framework versions', 'Plugin detection'] },
  { id: 'subfinder',  label: 'SubMapper',      cat: 'recon',         desc: 'Passive subdomain discovery across 40+ sources',               findings: ['Subdomains', 'Hidden assets', 'Scope expansion'] },
  { id: 'dns',        label: 'DNSScan',        cat: 'recon',         desc: 'DNS enumeration, zone transfer & CNAME detection',             findings: ['Zone transfers', 'Dangling CNAMEs', 'Wildcard DNS'] },
  { id: 'takeover',   label: 'TakeoverWatch',  cat: 'recon',         desc: 'Subdomain takeover — S3, GitHub, Heroku detection',            findings: ['Unclaimed S3', 'Heroku dangling', 'GitHub Pages'] },
  { id: 'dmarc',      label: 'MailGuard',      cat: 'email',         desc: 'Email security — DMARC, SPF, DKIM & MX analysis',             findings: ['Missing DMARC', 'SPF misconfig', 'Email spoofing risk'] },
  { id: 'wpscan',     label: 'CMSAudit',       cat: 'cms',           desc: 'CMS vulnerability & enumeration scanning',                     findings: ['Vulnerable plugins', 'Outdated themes', 'Core CVEs'] },
  { id: 'shodan',     label: 'NetIntel',       cat: 'intelligence',  desc: 'Internet-wide historical port & service data',                 findings: ['Historical ports', 'Exposed services', 'Banners'] },
  { id: 'censys',     label: 'CertIntel',      cat: 'intelligence',  desc: 'Certificate and service intelligence',                         findings: ['Certificate data', 'Service enumeration', 'TLS metadata'] },
  { id: 'abuseipdb',  label: 'IPReputation',   cat: 'intelligence',  desc: 'IP reputation and abuse history lookup',                       findings: ['Abuse score', 'Report count', 'Attack history'] },
  { id: 'virustotal', label: 'ThreatLookup',   cat: 'intelligence',  desc: 'URL & domain reputation across 70+ AV engines',               findings: ['Malware detection', 'Phishing flags', 'Domain reputation'] },
  { id: 'xon',        label: 'BreachMonitor',  cat: 'intelligence',  desc: 'Breach data exposure check — no credentials required',        findings: ['Breach history', 'Exposed records', 'Data categories'] },
];

function ToolCard({ tool }: { tool: Tool }) {
  const cs = CAT[tool.cat];
  const initials = tool.label.slice(0, 2).toUpperCase();
  const { ref, onMouseMove, onMouseLeave } = useTilt(4);
  return (
    <div
      ref={ref}
      onMouseMove={onMouseMove}
      onMouseLeave={onMouseLeave}
      style={{
        background: 'var(--mk-bg-card)', borderRadius: 'var(--mk-radius-lg)',
        border: '1px solid var(--mk-border)',
        borderLeft: `3px solid ${cs.color}`,
        padding: '20px 20px 18px', display: 'flex', flexDirection: 'column', gap: 12,
        boxShadow: 'var(--mk-shadow-sm)',
        transition: 'box-shadow 0.15s, transform 0.15s',
        willChange: 'transform',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <div style={{
          width: 38, height: 38, borderRadius: 'var(--mk-radius-sm)', flexShrink: 0,
          background: cs.dim, border: `1px solid ${cs.color}33`,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontFamily: 'var(--mk-font-sans)', fontSize: 11, fontWeight: 800,
          color: cs.color, letterSpacing: '0.02em',
        }}>{initials}</div>
        <div>
          <div style={{ fontFamily: 'var(--mk-font-sans)', fontSize: 14, fontWeight: 700, color: 'var(--mk-text)', lineHeight: 1.2 }}>{tool.label}</div>
          <div style={{ fontFamily: 'var(--mk-font-sans)', fontSize: 10, fontWeight: 600, color: cs.color, textTransform: 'uppercase', letterSpacing: '0.08em', marginTop: 2 }}>{cs.label}</div>
        </div>
      </div>
      <p style={{ fontFamily: 'var(--mk-font-sans)', fontSize: 12, color: 'var(--mk-text-muted)', lineHeight: 1.65, margin: 0 }}>{tool.desc}</p>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
        {tool.findings.map(f => (
          <span key={f} style={{
            fontFamily: 'var(--mk-font-sans)', fontSize: 10, fontWeight: 500,
            color: 'var(--mk-text-sub)', background: 'var(--mk-bg-elevated)',
            border: '1px solid var(--mk-border)', padding: '2px 8px',
            borderRadius: 'var(--mk-radius-pill)',
          }}>{f}</span>
        ))}
      </div>
    </div>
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

        <FadeUp style={{ maxWidth: 580, marginBottom: 52 }}>
          <div className="mk-label">Tool library</div>
          <h2 style={{ fontFamily: 'var(--mk-font-sans)', fontWeight: 700, fontSize: 'clamp(26px, 3.2vw, 36px)', color: 'var(--mk-text)', marginBottom: 12 }}>
            20+ professional tools.<br />Zero configuration overhead.
          </h2>
          <p style={{ fontFamily: 'var(--mk-font-sans)', fontSize: 15, color: 'var(--mk-text-muted)', lineHeight: 1.7, margin: 0 }}>
            Every tool pre-integrated, producing structured findings you can act on.
            Intelligence tools run passively — no traffic sent to your target.
          </p>
        </FadeUp>

        {/* Stats row */}
        <FadeUp delay={60} style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 1, background: 'var(--mk-border)', border: '1px solid var(--mk-border)', borderRadius: 'var(--mk-radius-lg)', overflow: 'hidden', marginBottom: 48 }} className="mk-tool-stats">
          {[['20+','Integrated tools'],['7k+','Nuclei templates'],['180+','WAF vendors'],['40+','Subdomain sources']].map(([v,l]) => (
            <div key={l} style={{ background: 'var(--mk-bg-card)', padding: '18px 0', textAlign: 'center' }}>
              <div style={{ fontFamily: 'var(--mk-font-sans)', fontSize: 24, fontWeight: 800, color: 'var(--mk-accent)', lineHeight: 1 }}>{v}</div>
              <div style={{ fontFamily: 'var(--mk-font-sans)', fontSize: 11, color: 'var(--mk-text-sub)', marginTop: 4 }}>{l}</div>
            </div>
          ))}
        </FadeUp>

        {/* Sidebar + Grid */}
        <FadeUp delay={100}>
          <div style={{ display: 'flex', gap: 24, alignItems: 'flex-start' }} className="mk-tools-layout">

            {/* LEFT — Category sidebar */}
            <div style={{ width: 210, flexShrink: 0 }} className="mk-tools-sidebar">
              <div style={{ fontFamily: 'var(--mk-font-sans)', fontSize: 11, fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--mk-text-sub)', marginBottom: 10, paddingLeft: 10 }}>
                Categories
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
                    borderRadius: 'var(--mk-radius-sm)', marginBottom: 3,
                    background: active ? meta.dim : 'transparent',
                    cursor: 'pointer', transition: 'all 0.15s', outline: 'none',
                  }}>
                    <span style={{ fontSize: 15, lineHeight: 1, flexShrink: 0 }}>{meta.emoji}</span>
                    <span style={{ fontFamily: 'var(--mk-font-sans)', fontSize: 13, fontWeight: active ? 600 : 500, color: active ? meta.color : 'var(--mk-text-muted)', flex: 1 }}>{meta.label}</span>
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

              {activeCat === 'intelligence' && (
                <div style={{ marginTop: 16, padding: '10px 12px', background: `rgba(14,165,233,0.06)`, border: '1px solid rgba(14,165,233,0.2)', borderRadius: 'var(--mk-radius-sm)', fontFamily: 'var(--mk-font-sans)', fontSize: 11, color: 'var(--mk-text-sub)', lineHeight: 1.6 }}>
                  ◎ Passive only — no requests sent to your target
                </div>
              )}
            </div>

            {/* RIGHT — Tool cards */}
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ marginBottom: 16, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ fontFamily: 'var(--mk-font-sans)', fontSize: 13, fontWeight: 600, color: cs.color }}>
                  {cs.label} <span style={{ fontWeight: 400, color: 'var(--mk-text-sub)' }}>— {tools.length} tool{tools.length !== 1 ? 's' : ''}</span>
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 12 }} className="mk-tools-grid">
                {tools.map(tool => <ToolCard key={tool.id} tool={tool} />)}
              </div>
            </div>
          </div>
        </FadeUp>
      </div>

      <style>{`
        @media (max-width: 900px) {
          .mk-tools-layout  { flex-direction: column !important; }
          .mk-tools-sidebar { width: 100% !important; display: flex; flex-wrap: wrap; gap: 6px; }
          .mk-tools-grid    { grid-template-columns: 1fr !important; }
        }
        @media (max-width: 700px) {
          .mk-tool-stats { grid-template-columns: repeat(2,1fr) !important; }
        }
      `}</style>
    </section>
  );
}
