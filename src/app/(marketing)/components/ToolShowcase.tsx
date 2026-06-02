'use client';

import { useState } from 'react';
import { ChevronRight } from 'lucide-react';

type ToolCat = 'all' | 'network' | 'web' | 'recon' | 'email' | 'cms' | 'intelligence';

const TOOLS = [
  { id: 'nmap',       label: 'Port Scanner',        cat: 'network'      as ToolCat, desc: 'Port scanning, service detection & CVE matching',         findings: ['Open ports & services', 'OS fingerprinting', 'CVE matching', 'Firewall analysis'] },
  { id: 'tlsinfo',    label: 'TLS Analyzer',        cat: 'network'      as ToolCat, desc: 'SSL/TLS certificate & cipher suite analysis',             findings: ['Expired certificates', 'Weak cipher suites', 'Protocol mismatches', 'HSTS issues'] },
  { id: 'nuclei',     label: 'Vulnerability Scanner', cat: 'web'        as ToolCat, desc: 'Template-based vulnerability scanning (7,000+ templates)', findings: ['CVEs & exposures', 'Misconfigurations', 'Default credentials', '7,000+ templates'] },
  { id: 'nikto',      label: 'Web Auditor',          cat: 'web'          as ToolCat, desc: 'Web server misconfiguration & vulnerability scanning',    findings: ['Server misconfigs', 'Outdated software', 'Default files', 'Info disclosure'] },
  { id: 'httpx',      label: 'Web Prober',           cat: 'web'          as ToolCat, desc: 'HTTP probing, tech fingerprinting & redirect analysis',   findings: ['HTTP/HTTPS status', 'Tech stack', 'Redirects', 'Response analysis'] },
  { id: 'waf',        label: 'WAF Detector',         cat: 'web'          as ToolCat, desc: 'Web Application Firewall detection (180+ vendors)',        findings: ['WAF vendor', 'Bypass opportunities', 'Protection gaps'] },
  { id: 'headers',    label: 'Headers Analyzer',     cat: 'web'          as ToolCat, desc: 'HTTP security headers analysis & grading (A–F)',           findings: ['Missing CSP', 'Missing HSTS', 'X-Frame-Options', 'Grade A–F'] },
  { id: 'cors',       label: 'CORS Checker',         cat: 'web'          as ToolCat, desc: 'CORS misconfiguration detection',                         findings: ['Wildcard origins', 'Credential exposure', 'Origin reflection'] },
  { id: 'dalfox',     label: 'XSS Scanner',          cat: 'web'          as ToolCat, desc: 'Cross-site scripting detection with parameter discovery',  findings: ['Reflected XSS', 'Stored XSS', 'DOM-based XSS', 'Parameter injection'] },
  { id: 'whatweb',    label: 'Tech Fingerprinter',   cat: 'web'          as ToolCat, desc: 'Web technology fingerprinting & version detection',        findings: ['CMS detection', 'Framework detection', 'Version identification', 'Plugin detection'] },
  { id: 'subfinder',  label: 'Subdomain Mapper',     cat: 'recon'        as ToolCat, desc: 'Passive subdomain discovery (40+ sources)',               findings: ['Subdomains', 'Hidden assets', 'Scope expansion', '40+ passive sources'] },
  { id: 'dns',        label: 'DNS Analyzer',         cat: 'recon'        as ToolCat, desc: 'DNS enumeration, zone transfer & CNAME detection',        findings: ['Zone transfers', 'Dangling CNAMEs', 'Wildcard DNS', 'MX records'] },
  { id: 'takeover',   label: 'Takeover Check',       cat: 'recon'        as ToolCat, desc: 'Subdomain takeover detection (S3, GitHub, Heroku)',       findings: ['Unclaimed S3 buckets', 'Heroku dangling', 'GitHub Pages', 'Azure endpoints'] },
  { id: 'dmarc',      label: 'DMARC Checker',        cat: 'email'        as ToolCat, desc: 'Email security: DMARC, SPF, DKIM & MX analysis',         findings: ['Missing DMARC', 'SPF misconfig', 'DKIM failures', 'Email spoofing risk'] },
  { id: 'wpscan',     label: 'CMS Scanner',          cat: 'cms'          as ToolCat, desc: 'WordPress vulnerability & enumeration scanning',          findings: ['Vulnerable plugins', 'Outdated themes', 'User enumeration', 'WP core CVEs'] },
  { id: 'shodan',     label: 'Shodan',            cat: 'intelligence' as ToolCat, desc: 'Internet-wide scan data — historical port/service info',  findings: ['Historical ports', 'Exposed services', 'Banners', 'Geolocation'] },
  { id: 'censys',     label: 'Censys',            cat: 'intelligence' as ToolCat, desc: 'Certificate and service intelligence',                     findings: ['Certificate data', 'Service enumeration', 'ASN info', 'TLS metadata'] },
  { id: 'abuseipdb',  label: 'AbuseIPDB',         cat: 'intelligence' as ToolCat, desc: 'IP reputation and abuse history lookup',                  findings: ['Abuse score', 'Report count', 'Attack history', 'Country data'] },
  { id: 'virustotal', label: 'VirusTotal',         cat: 'intelligence' as ToolCat, desc: 'URL and domain reputation across 70+ AV engines',        findings: ['Malware detection', 'Phishing flags', 'Domain reputation', 'URL analysis'] },
  { id: 'xon', label: 'XposedOrNot', cat: 'intelligence' as ToolCat, desc: 'XposedOrNot — free breach data exposure check, no API key needed', findings: ['Breach history', 'Exposed records', 'Data categories', 'Verified breaches'] },
];

const TABS: { cat: ToolCat; label: string }[] = [
  { cat: 'all',          label: 'All (20+)'    },
  { cat: 'network',      label: 'Network'      },
  { cat: 'web',          label: 'Web Scanners' },
  { cat: 'recon',        label: 'Recon'        },
  { cat: 'email',        label: 'Email'        },
  { cat: 'cms',          label: 'CMS'          },
  { cat: 'intelligence', label: 'Intelligence' },
];

export default function ToolShowcase() {
  const [activeCat, setActiveCat] = useState<ToolCat>('all');
  const filtered = activeCat === 'all' ? TOOLS : TOOLS.filter(t => t.cat === activeCat);

  return (
    <section id="tools" style={{
      background: 'var(--mk-bg)',
      borderTop: '1px solid var(--mk-border)',
      borderBottom: '1px solid var(--mk-border)',
      paddingTop: 80,
      paddingBottom: 80,
    }} className="mk-section">
      <div className="mk-container">

        <div style={{ marginBottom: 48 }}>
          <div className="mk-label">Tool library</div>
          <h2 style={{ fontFamily: 'var(--mk-font-sans)', fontWeight: 700, fontSize: 'clamp(26px, 3.2vw, 36px)', color: 'var(--mk-text)', marginBottom: 12 }}>
            20+ professional tools.<br />Zero configuration overhead.
          </h2>
          <p style={{ fontFamily: 'var(--mk-font-sans)', fontSize: 15, color: 'var(--mk-text-muted)', maxWidth: 520 }}>
            Every tool pre-integrated, pre-configured with sane defaults, and producing structured findings.
            Intelligence tools run passively — no traffic sent to your target.
          </p>
        </div>

        {/* Tabs */}
        <div style={{
          display: 'flex', gap: 2, flexWrap: 'wrap',
          borderBottom: '1px solid var(--mk-border)',
          marginBottom: 32,
        }}>
          {TABS.map(({ cat, label }) => (
            <button key={cat} onClick={() => setActiveCat(cat)} style={{
              fontFamily: 'var(--mk-font-sans)', fontSize: 12, fontWeight: 500,
              padding: '10px 18px', cursor: 'pointer',
              border: 'none', background: 'none',
              color: activeCat === cat ? 'var(--mk-accent-text)' : 'var(--mk-text-muted)',
              borderBottom: activeCat === cat ? '2px solid var(--mk-accent)' : '2px solid transparent',
              marginBottom: -1, transition: 'all 0.15s',
            }}>
              {label}
            </button>
          ))}
        </div>

        {/* Intelligence passive note */}
        {activeCat === 'intelligence' && (
          <div style={{
            display: 'inline-flex', alignItems: 'center', gap: 8,
            background: 'var(--mk-accent-dim)',
            border: '1px solid var(--mk-accent-border)',
            borderRadius: 'var(--mk-radius-sm)', padding: '8px 14px', marginBottom: 24,
            fontFamily: 'var(--mk-font-sans)', fontSize: 12,
            color: 'var(--mk-text-muted)',
          }}>
            Intelligence tools are fully passive — no requests sent to your target.
          </div>
        )}

        {/* Grid */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(4, 1fr)',
          gap: 16,
        }} className="mk-tools-grid">
          {filtered.map(tool => (
            <div key={tool.id} style={{
              background: 'var(--mk-bg-card)',
              border: '1px solid var(--mk-border)',
              borderRadius: 'var(--mk-radius)', padding: '24px 20px',
              position: 'relative', overflow: 'hidden',
              boxShadow: 'var(--mk-shadow-sm)',
              transition: 'transform 0.18s, border-color 0.18s, box-shadow 0.18s',
              cursor: 'pointer',
            }}
              onMouseEnter={e => {
                const el = e.currentTarget as HTMLDivElement;
                el.style.transform = 'translateY(-2px)';
                el.style.borderColor = 'var(--mk-accent-border)';
                el.style.boxShadow = 'var(--mk-shadow-md)';
              }}
              onMouseLeave={e => {
                const el = e.currentTarget as HTMLDivElement;
                el.style.transform = 'translateY(0)';
                el.style.borderColor = 'var(--mk-border)';
                el.style.boxShadow = 'var(--mk-shadow-sm)';
              }}
            >
              {/* Accent bar */}
              <div style={{
                position: 'absolute', left: 0, top: 0, bottom: 0,
                width: 3, background: 'var(--mk-accent)',
              }} />

              <div style={{
                fontFamily: 'var(--mk-font-sans)', fontSize: 13, fontWeight: 600,
                color: 'var(--mk-text)', marginBottom: 4,
              }}>
                {tool.label}
              </div>
              <div style={{
                fontFamily: 'var(--mk-font-sans)', fontSize: 9, letterSpacing: '0.1em',
                color: 'var(--mk-text-sub)', marginBottom: 9, textTransform: 'uppercase',
              }}>
                {tool.cat}
              </div>
              <p style={{ fontFamily: 'var(--mk-font-sans)', fontSize: 12, color: 'var(--mk-text-muted)', lineHeight: 1.5, marginBottom: 12 }}>
                {tool.desc}
              </p>
              <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
                {tool.findings.map(f => (
                  <li key={f} style={{
                    fontFamily: 'var(--mk-font-sans)', fontSize: 11,
                    color: 'var(--mk-text-sub)', padding: '2px 0',
                    display: 'flex', alignItems: 'center', gap: 5,
                  }}>
                    <ChevronRight size={9} color="var(--mk-accent)" />{f}
                  </li>
                ))}
              </ul>
              <a href={`/tools/${tool.id}`} style={{
                display: 'inline-block', marginTop: 12,
                fontFamily: 'var(--mk-font-sans)', fontSize: 11, fontWeight: 500,
                color: 'var(--mk-accent-text)', textDecoration: 'none',
              }}>
                Learn more →
              </a>
            </div>
          ))}
        </div>
      </div>

      <style>{`
        @media (max-width: 1100px) {
          .mk-tools-grid { grid-template-columns: repeat(3, 1fr) !important; }
        }
        @media (max-width: 900px) {
          .mk-tools-grid { grid-template-columns: repeat(2, 1fr) !important; }
        }
        @media (max-width: 480px) {
          .mk-tools-grid { grid-template-columns: 1fr !important; }
        }
      `}</style>
    </section>
  );
}
