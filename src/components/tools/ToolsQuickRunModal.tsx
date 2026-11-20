'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import {
  Play,
  X,
  SlidersHorizontal,
  ArrowSquareOut,
  ShieldCheck,
  WarningCircle,
  Lightning,
  Clock,
  Target,
  Globe,
  HardDrives,
  Binoculars,
  EnvelopeSimple,
  Article,
  Wrench,
  CheckCircle,
} from '@phosphor-icons/react';
import {
  getTool,
  getToolDefaults,
  getToolDisplayName,
  type ToolDefinition,
  type SelectField,
  type ToggleField,
  type NumberField,
} from '@/lib/config/tools';
import type { ToolEntry } from '@/app/dashboard/tools/tools-components';

interface ToolGuideInfo {
  targetTypes: string[];
  placeholder: string;
  defaultTarget: string;
  speed: string;
  checks: string[];
  usageTip: string;
}

const TOOL_GUIDES: Record<string, ToolGuideInfo> = {
  waf: {
    targetTypes: ['Domain', 'URL'],
    placeholder: 'e.g. example.com or https://example.com',
    defaultTarget: 'example.com',
    speed: '~5–20s',
    checks: [
      'WAF detection across 180+ vendors (Cloudflare, AWS WAF, Akamai, Imperva)',
      'Active web firewall rule filtering and response anomaly testing',
      'Reverse proxy and load balancer fingerprinting',
    ],
    usageTip: 'Provide either the root domain or a specific HTTPS URL to test firewall presence and rule triggers.',
  },
  nmap: {
    targetTypes: ['Domain', 'Hostname', 'IPv4', 'IPv6'],
    placeholder: 'e.g. example.com or 192.168.1.1',
    defaultTarget: 'example.com',
    speed: '~15s–3m',
    checks: [
      'Top 100 or full 65,535 TCP/UDP port reconnaissance',
      'Running daemon and application service version discovery',
      'OS fingerprinting and NSE vulnerability script scanning',
    ],
    usageTip: 'Use Hostname or IP address. Choose "Short" scan for fast triage, or "Deep" for comprehensive mapping.',
  },
  nuclei: {
    targetTypes: ['URL', 'Domain', 'Hostname'],
    placeholder: 'e.g. https://target.com or app.example.com',
    defaultTarget: 'example.com',
    speed: '~30s–3m',
    checks: [
      'Community CVE template-based vulnerability assessment',
      'Exposed admin dashboards, sensitive files & debug consoles',
      'Security misconfigurations & default credential exposure',
    ],
    usageTip: 'Provide a full URL (including scheme) or domain for automated template matching across thousands of vulnerability signatures.',
  },
  httpx: {
    targetTypes: ['Domain', 'URL', 'IP'],
    placeholder: 'e.g. example.com or https://target.com',
    defaultTarget: 'example.com',
    speed: '~5–15s',
    checks: [
      'Fast HTTP/HTTPS service probing and status code resolution',
      'Technology stack, web server & framework detection',
      'Page title extraction and CDN infrastructure identification',
    ],
    usageTip: 'Fastest web prober for testing web server availability and identifying underlying web technologies.',
  },
  subfinder: {
    targetTypes: ['Apex Domain (e.g. example.com)'],
    placeholder: 'e.g. example.com (no http/https)',
    defaultTarget: 'example.com',
    speed: '~15–45s',
    checks: [
      'Passive DNS reconnaissance & Certificate Transparency log analysis',
      'OSINT public search discovery of active subdomains',
      'Non-intrusive target attack surface expansion',
    ],
    usageTip: 'Supply the apex domain without protocols (e.g., domain.com). Does not send direct traffic to target subdomains.',
  },
  tlsinfo: {
    targetTypes: ['Domain', 'Hostname', 'IP:Port'],
    placeholder: 'e.g. example.com or mail.example.com:465',
    defaultTarget: 'example.com',
    speed: '~10–30s',
    checks: [
      'SSL/TLS certificate chain, issuer, and validity expiration checks',
      'Supported cipher suite strength and encryption protocol versions',
      'Detection of weak/deprecated ciphers (TLS 1.0/1.1, RC4, 3DES)',
    ],
    usageTip: 'Analyze certificate health and encryption standards on port 443 (or custom port).',
  },
  wpscan: {
    targetTypes: ['WordPress Site URL'],
    placeholder: 'e.g. https://blog.example.com',
    defaultTarget: 'https://example.com',
    speed: '~30s–2m',
    checks: [
      'WordPress core version vulnerability identification',
      'Installed plugin and theme security auditing',
      'Author username enumeration and exposed config backup detection',
    ],
    usageTip: 'Provide the full URL of the WordPress installation.',
  },
  nikto: {
    targetTypes: ['Web URL', 'Domain', 'IP:Port'],
    placeholder: 'e.g. http://example.com:8080 or example.com',
    defaultTarget: 'example.com',
    speed: '~1–4m',
    checks: [
      '6,700+ potentially dangerous files, scripts and CGI scripts',
      'Outdated server software components & insecure configuration items',
      'Dangerous HTTP methods (PUT, DELETE, TRACE) & index exposure',
    ],
    usageTip: 'Best suited for thorough legacy server inspections and dangerous file discovery.',
  },
  sqlmap: {
    targetTypes: ['URL with Query Parameter'],
    placeholder: 'e.g. https://example.com/item.php?id=1',
    defaultTarget: 'https://example.com/search?q=test',
    speed: '~30s–3m',
    checks: [
      'Blind (boolean/time-based), Union-based, and Error-based SQL injection detection',
      'Database management system (DBMS) banner and version fingerprinting',
      'Injection parameter surface verification',
    ],
    usageTip: 'Enter a URL with dynamic parameters (e.g., ?id=1, ?query=test) for automated injection tests.',
  },
  dmarc: {
    targetTypes: ['Email Domain'],
    placeholder: 'e.g. company.com',
    defaultTarget: 'example.com',
    speed: '~5–15s',
    checks: [
      'DMARC policy (p=reject/quarantine/none) verification',
      'SPF record syntax and lookup limit evaluation',
      'Email spoofing susceptibility and MX infrastructure sanity',
    ],
    usageTip: 'Test email authentication records on root domains to prevent spoofing and phishing attacks.',
  },
  email_headers: {
    targetTypes: ['Email Domain'],
    placeholder: 'e.g. company.com',
    defaultTarget: 'example.com',
    speed: '~3–10s',
    checks: [
      'MTA-STS policy and HTTPS .well-known deployment audit',
      'SMTP TLS Reporting (TLS-RPT) and BIMI indicator check',
      'Direct MX probe for STARTTLS encryption & banner disclosure',
    ],
    usageTip: 'Inspect transport encryption security and strict transport security policies for email domains.',
  },
  headers: {
    targetTypes: ['Web URL', 'Domain'],
    placeholder: 'e.g. https://example.com',
    defaultTarget: 'https://example.com',
    speed: '~5–10s',
    checks: [
      'HSTS (Strict-Transport-Security) configuration',
      'Content-Security-Policy (CSP) and Permissions-Policy audit',
      'X-Frame-Options (Clickjacking) & X-Content-Type-Options verification',
    ],
    usageTip: 'Instantly check HTTP response headers against modern browser defense standards.',
  },
  cors: {
    targetTypes: ['Web URL', 'API Endpoint'],
    placeholder: 'e.g. https://api.example.com/v1/user',
    defaultTarget: 'https://example.com',
    speed: '~5–15s',
    checks: [
      'Arbitrary Origin reflection and Wildcard (*) with credentials check',
      'Null Origin trust and subdomain trust flaws',
      'Insecure cross-origin resource access vectors',
    ],
    usageTip: 'Input API endpoints or web applications that handle authenticated user requests.',
  },
  dns: {
    targetTypes: ['Domain'],
    placeholder: 'e.g. example.com',
    defaultTarget: 'example.com',
    speed: '~5–15s',
    checks: [
      'All DNS resource record types (A, AAAA, MX, TXT, NS, SOA, CNAME)',
      'DNS zone transfer (AXFR) vulnerability testing',
      'DNSSEC cryptographic validation status',
    ],
    usageTip: 'Provides comprehensive DNS record enumeration and zone configuration hygiene.',
  },
  takeover: {
    targetTypes: ['Domain', 'Subdomain'],
    placeholder: 'e.g. sub.example.com or example.com',
    defaultTarget: 'example.com',
    speed: '~10–30s',
    checks: [
      'Dangling CNAME detection pointing to abandoned cloud services',
      'GitHub Pages, AWS S3, Heroku, Azure, Shopify takeover verification',
      'Subdomain hijack susceptibility audit',
    ],
    usageTip: 'Check if any subdomains point to decommissioned cloud providers that can be claimed by attackers.',
  },
};

const CATEGORY_ICONS: Record<string, React.ReactNode> = {
  'Web Scanner': <Globe size={18} color="var(--accent-primary)" />,
  'Network': <HardDrives size={18} color="var(--status-info)" />,
  'Recon': <Binoculars size={18} color="var(--sev-medium-text)" />,
  'Email Security': <EnvelopeSimple size={18} color="var(--status-success)" />,
  'CMS': <Article size={18} color="var(--warn)" />,
};

export function ToolsQuickRunModal({
  tool,
  targetInput,
  setTargetInput,
  launching,
  onClose,
  onExecute,
}: {
  tool: ToolEntry | null;
  targetInput: string;
  setTargetInput: (v: string) => void;
  launching: boolean;
  onClose: () => void;
  onExecute: (target: string, options?: Record<string, any>) => void;
}) {
  // Pull tool schema options if available
  const toolDef: ToolDefinition | undefined = useMemo(() => {
    if (!tool) return undefined;
    return getTool(tool.id);
  }, [tool]);

  const [activeTab, setActiveTab] = useState<'config' | 'guide'>('config');
  const [options, setOptions] = useState<Record<string, string | boolean | number>>({});
  const [validationError, setValidationError] = useState<string | null>(null);

  // Initialize options when tool opens
  useEffect(() => {
    if (tool) {
      const defaults = getToolDefaults(tool.id);
      setOptions(defaults);
      setValidationError(null);
      if (!targetInput.trim()) {
        const guide = TOOL_GUIDES[tool.id];
        if (guide?.defaultTarget) {
          // Prepopulate suggested format placeholder
        }
      }
    }
  }, [tool, targetInput]);

  // Keyboard escape listener
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  if (!tool) return null;

  const apiGuide = tool.guide;
  const localGuide = TOOL_GUIDES[tool.id];
  const guide = {
    targetTypes: apiGuide?.target_types || localGuide?.targetTypes || ['Domain', 'URL', 'Hostname', 'IP'],
    placeholder: apiGuide?.placeholder || localGuide?.placeholder || 'e.g. example.com or https://target.com',
    defaultTarget: apiGuide?.default_target || localGuide?.defaultTarget || 'example.com',
    speed: apiGuide?.speed || localGuide?.speed || '~15–45s',
    checks: apiGuide?.checks || localGuide?.checks || [
      'Automated security heuristics and signature matching',
      'Target network and application surface inspection',
      'Actionable vulnerability evidence discovery',
    ],
    usageTip: apiGuide?.usage_tip || localGuide?.usageTip || 'Specify the target hostname, domain, or URL to execute this standalone scanner.',
  };

  const categoryIcon = CATEGORY_ICONS[tool.category] || <Wrench size={18} color="var(--accent-primary)" />;

  const setOption = (key: string, value: string | boolean | number) => {
    setOptions((prev) => ({ ...prev, [key]: value }));
  };

  const handleLaunch = () => {
    const t = targetInput.trim();
    if (!t) {
      setValidationError('Please specify a target hostname, IP address, or URL.');
      return;
    }
    setValidationError(null);
    onExecute(t, options);
  };

  // Quick protocol helper
  const addProtocol = (proto: 'https://' | 'http://') => {
    let clean = targetInput.trim().replace(/^https?:\/\//i, '');
    setTargetInput(`${proto}${clean || 'example.com'}`);
    setValidationError(null);
  };

  const quickExample = (eg: string) => {
    setTargetInput(eg);
    setValidationError(null);
  };

  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 1000,
        backgroundColor: 'rgba(5, 10, 20, 0.75)',
        backdropFilter: 'blur(8px)',
        WebkitBackdropFilter: 'blur(8px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '20px 16px',
        animation: 'fadeIn 0.15s ease-out',
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          backgroundColor: 'var(--bg-card)',
          border: '1px solid var(--border-strong)',
          borderRadius: 'var(--radius-lg)',
          maxWidth: 620,
          width: '100%',
          maxHeight: '90vh',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          boxShadow: '0 24px 60px -12px rgba(0, 0, 0, 0.6), 0 0 0 1px var(--border-default)',
        }}
      >
        {/* Modal Hero Header */}
        <div
          style={{
            padding: '18px 22px',
            borderBottom: '1px solid var(--border-default)',
            background: 'var(--bg-elevated)',
            display: 'flex',
            alignItems: 'flex-start',
            justifyContent: 'space-between',
            gap: 16,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <div
              style={{
                width: 44,
                height: 44,
                borderRadius: 'var(--radius-md)',
                backgroundColor: 'var(--bg-card)',
                border: '1px solid var(--border-default)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.05)',
                flexShrink: 0,
              }}
            >
              {categoryIcon}
            </div>

            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 3 }}>
                <h2
                  style={{
                    fontSize: 16,
                    fontWeight: 700,
                    color: 'var(--text-primary)',
                    margin: 0,
                    letterSpacing: '-0.01em',
                  }}
                >
                  {getToolDisplayName(tool.id) || tool.label}
                </h2>
                <span
                  style={{
                    fontSize: 11,
                    color: 'var(--text-muted)',
                    backgroundColor: 'var(--bg-card)',
                    border: '1px solid var(--border-subtle)',
                    borderRadius: 'var(--radius-sm)',
                    padding: '1px 6px',
                  }}
                >
                  {tool.category || 'Security Engine'}
                </span>
                <span
                  style={{
                    fontSize: 10,
                    fontWeight: 600,
                    color: 'var(--accent-primary)',
                    backgroundColor: 'var(--accent-subtle)',
                    border: '1px solid var(--accent-border)',
                    borderRadius: 'var(--radius-pill)',
                    padding: '1px 8px',
                  }}
                >
                  {tool.category}
                </span>
              </div>
              <p style={{ fontSize: 12, color: 'var(--text-secondary)', margin: 0, lineHeight: 1.4 }}>
                {tool.description}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            style={{
              background: 'var(--bg-card)',
              border: '1px solid var(--border-subtle)',
              borderRadius: 'var(--radius-sm)',
              color: 'var(--text-muted)',
              cursor: 'pointer',
              padding: 6,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              transition: 'all var(--transition-fast)',
            }}
            className="hover:text-[var(--text-primary)] hover:border-[var(--border-default)]"
          >
            <X size={14} />
          </button>
        </div>

        {/* Tab Navigation */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 4,
            padding: '8px 22px 0',
            borderBottom: '1px solid var(--border-subtle)',
            backgroundColor: 'var(--bg-card)',
          }}
        >
          <button
            type="button"
            onClick={() => setActiveTab('config')}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '8px 14px',
              fontSize: 12,
              fontWeight: activeTab === 'config' ? 600 : 500,
              color: activeTab === 'config' ? 'var(--accent-primary)' : 'var(--text-muted)',
              borderBottom: activeTab === 'config' ? '2px solid var(--accent-primary)' : '2px solid transparent',
              background: 'none',
              borderTop: 'none',
              borderLeft: 'none',
              borderRight: 'none',
              cursor: 'pointer',
              marginBottom: -1,
            }}
          >
            <Target size={13} weight={activeTab === 'config' ? 'bold' : 'regular'} />
            Scan Parameters
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('guide')}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '8px 14px',
              fontSize: 12,
              fontWeight: activeTab === 'guide' ? 600 : 500,
              color: activeTab === 'guide' ? 'var(--accent-primary)' : 'var(--text-muted)',
              borderBottom: activeTab === 'guide' ? '2px solid var(--accent-primary)' : '2px solid transparent',
              background: 'none',
              borderTop: 'none',
              borderLeft: 'none',
              borderRight: 'none',
              cursor: 'pointer',
              marginBottom: -1,
            }}
          >
            <ShieldCheck size={13} weight={activeTab === 'guide' ? 'bold' : 'regular'} />
            Engine Capabilities & Scope
          </button>
        </div>

        {/* Scrollable Body Content */}
        <div
          style={{
            padding: '20px 22px',
            overflowY: 'auto',
            display: 'flex',
            flexDirection: 'column',
            gap: 18,
            flex: 1,
          }}
        >
          {activeTab === 'config' && (
            <>
              {/* Target Specification */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <label
                    htmlFor="quick-run-target-input"
                    style={{
                      fontSize: 11,
                      fontWeight: 700,
                      textTransform: 'uppercase',
                      letterSpacing: '0.06em',
                      color: 'var(--text-secondary)',
                    }}
                  >
                    Target Host / URL / IP
                  </label>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>Quick add:</span>
                    <button
                      type="button"
                      onClick={() => addProtocol('https://')}
                      style={{
                        fontSize: 10,
                        fontFamily: 'var(--font-mono)',
                        padding: '1px 6px',
                        borderRadius: 'var(--radius-sm)',
                        border: '1px solid var(--border-default)',
                        backgroundColor: 'var(--bg-elevated)',
                        color: 'var(--text-secondary)',
                        cursor: 'pointer',
                      }}
                    >
                      https://
                    </button>
                    <button
                      type="button"
                      onClick={() => addProtocol('http://')}
                      style={{
                        fontSize: 10,
                        fontFamily: 'var(--font-mono)',
                        padding: '1px 6px',
                        borderRadius: 'var(--radius-sm)',
                        border: '1px solid var(--border-default)',
                        backgroundColor: 'var(--bg-elevated)',
                        color: 'var(--text-secondary)',
                        cursor: 'pointer',
                      }}
                    >
                      http://
                    </button>
                  </div>
                </div>

                <div style={{ position: 'relative' }}>
                  <input
                    id="quick-run-target-input"
                    type="text"
                    autoFocus
                    value={targetInput}
                    onChange={(e) => {
                      setTargetInput(e.target.value);
                      if (validationError) setValidationError(null);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && targetInput.trim() && !launching) {
                        handleLaunch();
                      }
                    }}
                    placeholder={guide.placeholder}
                    style={{
                      width: '100%',
                      height: 42,
                      padding: '0 14px',
                      fontSize: 13,
                      fontFamily: 'var(--font-mono)',
                      color: 'var(--text-primary)',
                      backgroundColor: 'var(--bg-elevated)',
                      border: `1px solid ${validationError ? 'var(--sev-critical)' : 'var(--border-default)'}`,
                      borderRadius: 'var(--radius-sm)',
                      outline: 'none',
                      transition: 'border-color var(--transition-fast)',
                    }}
                    onFocus={(e) => {
                      if (!validationError) e.currentTarget.style.borderColor = 'var(--accent-primary)';
                    }}
                    onBlur={(e) => {
                      if (!validationError) e.currentTarget.style.borderColor = 'var(--border-default)';
                    }}
                  />
                </div>

                {validationError && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: 'var(--sev-critical)', fontSize: 11 }}>
                    <WarningCircle size={13} />
                    <span>{validationError}</span>
                  </div>
                )}

                {/* Target hints */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', marginTop: 2 }}>
                  <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>Accepted formats:</span>
                  {guide.targetTypes.map((t) => (
                    <span
                      key={t}
                      style={{
                        fontSize: 10,
                        padding: '1px 6px',
                        borderRadius: 'var(--radius-sm)',
                        backgroundColor: 'var(--bg-elevated)',
                        color: 'var(--text-secondary)',
                        border: '1px solid var(--border-subtle)',
                      }}
                    >
                      {t}
                    </span>
                  ))}
                  <span style={{ fontSize: 11, color: 'var(--text-muted)', marginLeft: 'auto' }}>
                    Est. Duration: <strong style={{ color: 'var(--text-primary)' }}>{guide.speed}</strong>
                  </span>
                </div>
              </div>

              {/* Dynamic Tool Options */}
              {toolDef && toolDef.fields.length > 0 && (
                <div
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 12,
                    padding: '14px 16px',
                    borderRadius: 'var(--radius-md)',
                    backgroundColor: 'var(--bg-elevated)',
                    border: '1px solid var(--border-subtle)',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <SlidersHorizontal size={13} color="var(--accent-primary)" />
                    <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-primary)' }}>
                      Engine Options & Mode
                    </span>
                  </div>

                  {toolDef.fields.map((field) => {
                    if (field.type === 'select') {
                      const f = field as SelectField;
                      const current = (options[f.key] as string) ?? f.default;
                      return (
                        <div key={f.key} style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                          <label style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-secondary)' }}>
                            {f.label}
                          </label>
                          <select
                            value={current}
                            onChange={(e) => setOption(f.key, e.target.value)}
                            style={{
                              width: '100%',
                              height: 36,
                              padding: '0 10px',
                              fontSize: 12,
                              color: 'var(--text-primary)',
                              backgroundColor: 'var(--bg-card)',
                              border: '1px solid var(--border-default)',
                              borderRadius: 'var(--radius-sm)',
                              outline: 'none',
                              cursor: 'pointer',
                            }}
                          >
                            {f.choices.map((c) => (
                              <option key={c.value} value={c.value}>
                                {c.label} ({c.time}) {c.requiresNote ? `— ${c.requiresNote}` : ''}
                              </option>
                            ))}
                          </select>
                        </div>
                      );
                    }

                    if (field.type === 'toggle') {
                      const f = field as ToggleField;
                      const current = (options[f.key] as boolean) ?? f.default;
                      return (
                        <div
                          key={f.key}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: 12,
                            padding: '8px 10px',
                            borderRadius: 'var(--radius-sm)',
                            border: '1px solid var(--border-subtle)',
                            backgroundColor: 'var(--bg-card)',
                          }}
                        >
                          <div>
                            <p style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-primary)', margin: '0 0 2px' }}>
                              {f.label}
                            </p>
                            <p style={{ fontSize: 11, color: 'var(--text-muted)', margin: 0 }}>
                              {f.desc}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => setOption(f.key, !current)}
                            style={{
                              position: 'relative',
                              width: 34,
                              height: 18,
                              borderRadius: 9,
                              flexShrink: 0,
                              backgroundColor: current ? 'var(--accent-primary)' : 'var(--bg-elevated)',
                              border: `1px solid ${current ? 'var(--accent-primary)' : 'var(--border-strong)'}`,
                              cursor: 'pointer',
                              transition: 'all var(--transition-fast)',
                            }}
                          >
                            <span
                              style={{
                                position: 'absolute',
                                top: 1,
                                left: current ? 16 : 1,
                                width: 14,
                                height: 14,
                                borderRadius: '50%',
                                backgroundColor: current ? 'var(--text-inverse)' : 'var(--text-muted)',
                                transition: 'left var(--transition-fast)',
                              }}
                            />
                          </button>
                        </div>
                      );
                    }

                    if (field.type === 'number') {
                      const f = field as NumberField;
                      const current = (options[f.key] as number) ?? f.default;
                      return (
                        <div key={f.key} style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                            <label style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-secondary)' }}>
                              {f.label}
                            </label>
                            <span style={{ fontSize: 11, fontFamily: 'var(--font-mono)', fontWeight: 700, color: 'var(--accent-primary)' }}>
                              {current}
                            </span>
                          </div>
                          <input
                            type="range"
                            min={f.min}
                            max={f.max}
                            value={current}
                            onChange={(e) => setOption(f.key, Number(e.target.value))}
                            style={{ width: '100%', accentColor: 'var(--accent-primary)' }}
                          />
                        </div>
                      );
                    }

                    return null;
                  })}
                </div>
              )}

              {/* Informational Execution Summary */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  padding: '10px 14px',
                  borderRadius: 'var(--radius-sm)',
                  backgroundColor: 'var(--accent-subtle)',
                  border: '1px solid var(--accent-border)',
                }}
              >
                <Lightning size={14} color="var(--accent-primary)" />
                <span style={{ fontSize: 11, color: 'var(--text-primary)', flex: 1 }}>
                  Running this scan triggers an isolated asynchronous execution worker and streams telemetry in real-time.
                </span>
              </div>
            </>
          )}

          {activeTab === 'guide' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              {/* How it works banner */}
              <div
                style={{
                  padding: '14px 16px',
                  borderRadius: 'var(--radius-md)',
                  backgroundColor: 'var(--bg-elevated)',
                  border: '1px solid var(--border-subtle)',
                }}
              >
                <h4 style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-primary)', margin: '0 0 6px' }}>
                  Operational Guide & Best Practices
                </h4>
                <p style={{ fontSize: 12, lineHeight: 1.5, color: 'var(--text-secondary)', margin: 0 }}>
                  {guide.usageTip}
                </p>
              </div>

              {/* Inspection Checks */}
              <div>
                <h4
                  style={{
                    fontSize: 11,
                    fontWeight: 700,
                    textTransform: 'uppercase',
                    letterSpacing: '0.06em',
                    color: 'var(--text-muted)',
                    margin: '0 0 10px',
                  }}
                >
                  Inspection Vectors & Checks
                </h4>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {guide.checks.map((chk, i) => (
                    <div
                      key={i}
                      style={{
                        display: 'flex',
                        alignItems: 'flex-start',
                        gap: 10,
                        padding: '8px 12px',
                        borderRadius: 'var(--radius-sm)',
                        backgroundColor: 'var(--bg-elevated)',
                        border: '1px solid var(--border-subtle)',
                      }}
                    >
                      <CheckCircle size={14} color="var(--status-success)" style={{ marginTop: 2, flexShrink: 0 }} />
                      <span style={{ fontSize: 12, color: 'var(--text-primary)', lineHeight: 1.4 }}>
                        {chk}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Sample Target Selector */}
              <div>
                <h4
                  style={{
                    fontSize: 11,
                    fontWeight: 700,
                    textTransform: 'uppercase',
                    letterSpacing: '0.06em',
                    color: 'var(--text-muted)',
                    margin: '0 0 8px',
                  }}
                >
                  Quick Example Targets
                </h4>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  {[guide.defaultTarget, 'example.com', '127.0.0.1'].filter(Boolean).map((eg) => (
                    <button
                      key={eg}
                      type="button"
                      onClick={() => {
                        quickExample(eg);
                        setActiveTab('config');
                      }}
                      style={{
                        fontSize: 11,
                        fontFamily: 'var(--font-mono)',
                        padding: '4px 10px',
                        borderRadius: 'var(--radius-sm)',
                        backgroundColor: 'var(--bg-elevated)',
                        border: '1px solid var(--border-default)',
                        color: 'var(--accent-primary)',
                        cursor: 'pointer',
                      }}
                    >
                      Use {eg}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div
          style={{
            padding: '14px 22px',
            borderTop: '1px solid var(--border-default)',
            background: 'var(--bg-elevated)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
          }}
        >
          <Link
            href={`/dashboard/tools/${tool.id}`}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 5,
              fontSize: 12,
              fontWeight: 600,
              color: 'var(--text-secondary)',
              textDecoration: 'none',
            }}
            className="hover:text-[var(--text-primary)]"
          >
            Detailed Specs
            <ArrowSquareOut size={12} />
          </Link>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <button
              type="button"
              onClick={onClose}
              disabled={launching}
              style={{
                padding: '7px 14px',
                fontSize: 12,
                fontWeight: 500,
                borderRadius: 'var(--radius-sm)',
                border: '1px solid var(--border-default)',
                background: 'var(--bg-card)',
                color: 'var(--text-secondary)',
                cursor: 'pointer',
              }}
            >
              Cancel
            </button>

            <button
              type="button"
              disabled={launching || !targetInput.trim()}
              onClick={handleLaunch}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 7,
                padding: '7px 20px',
                fontSize: 12,
                fontWeight: 600,
                borderRadius: 'var(--radius-sm)',
                border: 'none',
                backgroundColor: 'var(--accent-primary)',
                color: 'var(--text-inverse)',
                cursor: launching || !targetInput.trim() ? 'not-allowed' : 'pointer',
                opacity: launching || !targetInput.trim() ? 0.6 : 1,
                boxShadow: 'var(--shadow-sm)',
                transition: 'all var(--transition-fast)',
              }}
              className="hover:opacity-90 active:scale-95"
            >
              <Play size={12} weight="fill" />
              {launching ? 'Launching…' : `Start ${tool.label} Scan`}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
