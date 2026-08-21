'use client';
// src/app/dashboard/tools/tools-components.tsx
// Overengineered Security Tool Registry & Arsenal components

import React from 'react';
import Link from 'next/link';
import {
  Globe,
  HardDrives,
  Binoculars,
  EnvelopeSimple,
  Article,
  Wrench,
  SlidersHorizontal,
  Play,
  ArrowSquareOut,
  ShieldCheck,
  CheckCircle,
  XCircle,
} from '@phosphor-icons/react';

export interface ToolGuide {
  target_types?: string[];
  placeholder?: string;
  default_target?: string;
  speed?: string;
  checks?: string[];
  usage_tip?: string;
}

export interface ToolEntry {
  id: string;
  name?: string;
  label: string;
  display_name?: string;
  description: string;
  category: string;
  color?: string;
  report_color?: string;
  report_icon?: string;
  has_options?: boolean;
  configurable?: boolean;
  enabled: boolean;
  capabilities?: string[];
  guide?: ToolGuide;
  options?: Record<string, any>;
  fields?: any[];
}

const CATEGORY_ICONS: Record<string, React.ReactNode> = {
  'Web Scanner': <Globe size={15} color="var(--accent-primary)" />,
  'Network': <HardDrives size={15} color="var(--status-info)" />,
  'Recon': <Binoculars size={15} color="var(--sev-medium-text)" />,
  'Email Security': <EnvelopeSimple size={15} color="var(--status-success)" />,
  'CMS': <Article size={15} color="var(--warn)" />,
  'Injection & Fuzzing': <Wrench size={15} color="var(--accent-primary)" />,
  'Cloud & DevSecOps': <HardDrives size={15} color="var(--status-info)" />,
  'Intel API': <Globe size={15} color="var(--status-success)" />,
};

const TOOL_CAPABILITIES: Record<string, string[]> = {
  nmap: ['TCP/UDP', 'Port Recon', 'Service Versioning', 'NSE Scripts'],
  httpx: ['HTTP/S Probe', 'Tech Stack', 'Title & Status', 'CDN Detect'],
  subfinder: ['Passive OSINT', 'DNS Subdomains', 'Certificate Transparency'],
  tlsinfo: ['SSL/TLS Ciphers', 'Cert Expiry', 'Protocol Versions', 'Security Grade'],
  nuclei: ['CVE Templates', 'Misconfigurations', 'Default Creds', '0-Day Detection'],
  wpscan: ['WordPress Core', 'Plugin Vulns', 'Theme Enumeration', 'User Enumeration'],
  sslyze: ['Heartbleed', 'ROBOT', 'OpenSSL Ciphers', 'Client Renegotiation'],
  nikto: ['Server Misconfig', 'Dangerous Files', 'Outdated Daemons', 'CGI Checks'],
  sqlmap: ['SQL Injection', 'DB Exfiltration', 'Blind Time/Boolean', 'DB Fingerprint'],
  dmarc: ['SPF Validation', 'DMARC Enforcement', 'DKIM Record', 'Spoofing Risk'],
  whois: ['Registrar Data', 'Nameservers', 'Creation Date', 'ASN Info'],
  paramspider: ['Parameter Mining', 'Hidden Endpoints', 'URL Crawl'],
  cors: ['CORS Misconfig', 'Null Origin', 'Wildcard Creds', 'Arbitrary Headers'],
  headers: ['HSTS', 'CSP Policy', 'X-Frame-Options', 'Security Headers'],
};

export function ToolCard({
  tool,
  isAdminDisabled,
  onQuickRun,
}: {
  tool: ToolEntry;
  isAdminDisabled?: boolean;
  onQuickRun?: (toolId: string) => void;
}) {
  const capabilities =
    tool.capabilities && tool.capabilities.length > 0
      ? tool.capabilities
      : TOOL_CAPABILITIES[tool.id] || ['Security Inspection', 'Automated Testing'];
  const categoryIcon = CATEGORY_ICONS[tool.category] || <Wrench size={15} color="var(--text-muted)" />;

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        borderRadius: 'var(--radius-lg)',
        backgroundColor: 'var(--bg-card)',
        border: '1px solid var(--border-default)',
        padding: '16px 18px',
        position: 'relative',
        transition: 'all var(--transition-fast)',
        opacity: isAdminDisabled ? 0.6 : 1,
        gap: 12,
      }}
      className="tool-card-container hover:border-[var(--border-strong)] hover:shadow-sm"
    >
      {/* Header */}
      <div>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <div
              style={{
                width: 28,
                height: 28,
                borderRadius: 'var(--radius-sm)',
                background: 'var(--bg-elevated)',
                border: '1px solid var(--border-subtle)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {categoryIcon}
            </div>
            <div>
              <h3
                style={{
                  fontSize: 14,
                  fontWeight: 700,
                  color: 'var(--text-primary)',
                  margin: 0,
                  lineHeight: 1.2,
                  letterSpacing: '-0.01em',
                }}
              >
                {tool.label}
              </h3>
              <span style={{ fontSize: 10, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
                {tool.id}
              </span>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            {tool.has_options && (
              <span
                title="Configurable engine options"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 3,
                  fontSize: 10,
                  fontWeight: 600,
                  color: 'var(--accent-primary)',
                  backgroundColor: 'var(--accent-subtle)',
                  border: '1px solid var(--accent-border)',
                  borderRadius: 'var(--radius-sm)',
                  padding: '2px 6px',
                }}
              >
                <SlidersHorizontal size={10} />
                Config
              </span>
            )}

            {isAdminDisabled ? (
              <span
                style={{
                  fontSize: 10,
                  fontWeight: 600,
                  color: 'var(--text-muted)',
                  backgroundColor: 'var(--bg-elevated)',
                  border: '1px solid var(--border-default)',
                  borderRadius: 'var(--radius-pill)',
                  padding: '2px 8px',
                }}
              >
                Disabled
              </span>
            ) : (
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 4,
                  fontSize: 10,
                  fontWeight: 600,
                  padding: '2px 8px',
                  borderRadius: 'var(--radius-pill)',
                  color: tool.enabled ? 'var(--status-success)' : 'var(--text-muted)',
                  backgroundColor: tool.enabled ? 'var(--status-success-bg)' : 'var(--bg-elevated)',
                  border: `1px solid ${tool.enabled ? 'var(--status-success-border)' : 'var(--border-default)'}`,
                }}
              >
                <span
                  style={{
                    width: 5,
                    height: 5,
                    borderRadius: '50%',
                    backgroundColor: tool.enabled ? 'var(--status-success)' : 'var(--text-muted)',
                  }}
                />
                {tool.enabled ? 'Active' : 'Inactive'}
              </span>
            )}
          </div>
        </div>

        {/* Description */}
        <p
          style={{
            fontSize: 12,
            lineHeight: 1.5,
            color: 'var(--text-secondary)',
            margin: '0 0 10px',
            minHeight: 36,
            display: '-webkit-box',
            WebkitLineClamp: 2,
            WebkitBoxOrient: 'vertical',
            overflow: 'hidden',
          }}
        >
          {tool.description}
        </p>

        {/* Capability Tags */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginBottom: 12 }}>
          {capabilities.map((cap) => (
            <span
              key={cap}
              style={{
                fontSize: 10,
                fontWeight: 500,
                fontFamily: 'var(--font-mono)',
                color: 'var(--text-muted)',
                backgroundColor: 'var(--bg-elevated)',
                border: '1px solid var(--border-subtle)',
                borderRadius: 'var(--radius-sm)',
                padding: '2px 6px',
              }}
            >
              {cap}
            </span>
          ))}
        </div>
      </div>

      {/* Footer Actions */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingTop: 10,
          borderTop: '1px solid var(--border-subtle)',
          gap: 8,
        }}
      >
        <Link
          href={`/dashboard/tools/${tool.id}`}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 4,
            fontSize: 11,
            fontWeight: 600,
            color: 'var(--text-secondary)',
            textDecoration: 'none',
          }}
          className="hover:text-[var(--text-primary)]"
        >
          View Specs
          <ArrowSquareOut size={12} />
        </Link>

        {!isAdminDisabled && (
          <button
            type="button"
            onClick={() => onQuickRun?.(tool.id)}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 5,
              padding: '5px 12px',
              borderRadius: 'var(--radius-sm)',
              background: 'var(--accent-primary)',
              color: 'var(--text-inverse)',
              border: 'none',
              fontSize: 11,
              fontWeight: 600,
              cursor: 'pointer',
              transition: 'opacity 0.12s',
            }}
            className="hover:opacity-90 active:scale-95"
          >
            <Play size={10} weight="fill" />
            Run Scan
          </button>
        )}
      </div>
    </div>
  );
}

export function CategorySection({
  name,
  tools,
  allDisabled,
  onQuickRun,
}: {
  name: string;
  tools: ToolEntry[];
  allDisabled?: boolean;
  onQuickRun?: (toolId: string) => void;
}) {
  const enabledCount = tools.filter((t) => t.enabled).length;
  const categoryIcon = CATEGORY_ICONS[name] || <Wrench size={14} color="var(--text-muted)" />;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {/* Category Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            fontSize: 12,
            fontWeight: 700,
            textTransform: 'uppercase',
            letterSpacing: '0.07em',
            color: 'var(--text-primary)',
            whiteSpace: 'nowrap',
          }}
        >
          {categoryIcon}
          <span>{name}</span>
        </div>
        <div style={{ flex: 1, height: 1, backgroundColor: 'var(--border-default)' }} />
        <span
          style={{
            fontSize: 11,
            fontWeight: 600,
            fontFamily: 'var(--font-mono)',
            padding: '2px 8px',
            borderRadius: 'var(--radius-sm)',
            color: allDisabled ? 'var(--text-muted)' : 'var(--accent-primary)',
            backgroundColor: allDisabled ? 'var(--bg-elevated)' : 'var(--accent-subtle)',
            border: `1px solid ${allDisabled ? 'var(--border-default)' : 'var(--accent-border)'}`,
          }}
        >
          {allDisabled ? `${tools.length} modules` : `${enabledCount}/${tools.length} active`}
        </span>
      </div>

      {/* Grid */}
      <div
        style={{
          display: 'grid',
          gap: 14,
          gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
        }}
      >
        {tools.map((tool) => (
          <ToolCard
            key={tool.id}
            tool={tool}
            isAdminDisabled={allDisabled}
            onQuickRun={onQuickRun}
          />
        ))}
      </div>
    </div>
  );
}
