// Path: src/components/ui/ToolPill.tsx
// Shared primitive — used in dashboard/page.tsx, targets/[id]/page.tsx,
// scans/[id]/page.tsx, scans/page.tsx

import React from 'react';

const mono: React.CSSProperties = { fontFamily: "'JetBrains Mono', 'Fira Code', monospace" };

const TOOL_COLORS: Record<string, string> = {
  nmap:      'var(--severity-info)',
  httpx:     'var(--severity-medium)',
  nuclei:    'var(--severity-critical)',
  wpscan:    'var(--severity-high)',
  subfinder: 'var(--severity-info)',
  headers:   'var(--accent)',
  tlsinfo:   'var(--accent)',
  cors:      'var(--warn)',
  dns:       'var(--severity-low)',
  dmarc:     'var(--severity-low)',
  takeover:  'var(--severity-high)',
  waf:       'var(--severity-medium)',
  nikto:     'var(--severity-high)',
  ffuf:      'var(--severity-medium)',
  sqlmap:    'var(--severity-critical)',
  dalfox:    'var(--severity-high)',
};

const TOOL_DISPLAY_NAMES: Record<string, string> = {
  nmap:      'Port Scanner',
  nuclei:    'Vulnerability Scanner',
  subfinder: 'Subdomain Mapper',
  httpx:     'Web Prober',
  nikto:     'Web Auditor',
  wpscan:    'CMS Scanner',
  ffuf:      'Dir Fuzzer',
  waf:       'WAF Detector',
  tlsinfo:   'TLS Analyzer',
  dns:       'DNS Analyzer',
  dmarc:     'DMARC Checker',
  headers:   'Headers Analyzer',
  cors:      'CORS Checker',
  takeover:  'Takeover Check',
  sqlmap:    'SQLi Scanner',
  dalfox:    'XSS Scanner',
};

interface ToolPillProps {
  name: string;
}

export default function ToolPill({ name }: ToolPillProps) {
  const c = TOOL_COLORS[name] ?? 'var(--text-muted)';
  const label = TOOL_DISPLAY_NAMES[name] ?? name;
  return (
    <span
      style={{
        ...mono,
        fontSize:        9,
        padding:         '2px 6px',
        borderRadius:    2,
        color:           c,
        backgroundColor: `${c}15`,
        border:          `1px solid ${c}30`,
        whiteSpace:      'nowrap',
        flexShrink:      0,
      }}
    >
      {label}
    </span>
  );
}