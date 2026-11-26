/**
 * src/lib/config/tools.ts
 *
 * Single source of truth for all tool definitions on the frontend.
 *
 * Adding a new tool:
 *   1. Add one entry to the TOOLS array below
 *   2. ScanForm, ScansList, ScanDetailPage all update automatically
 *   3. ScanOptions type updates automatically via ToolOptionsMap
 *
 * Nothing else needs to change on the frontend.
 */

// ─────────────────────────────────────────────────────────────────────────────
// FIELD TYPES
// ─────────────────────────────────────────────────────────────────────────────

export interface SelectChoice {
  value: string;
  label: string;
  desc: string;
  time: string;
  requiresNote?: string;   // e.g. "Requires root" — shown as a warning badge
}

export interface SelectField {
  type: 'select';
  key: string;
  label: string;
  default: string;
  choices: SelectChoice[];
}

export interface ToggleField {
  type: 'toggle';
  key: string;
  label: string;
  desc: string;
  default: boolean;
}

export interface NumberField {
  type: 'number';
  key: string;
  label: string;
  desc: string;
  default: number;
  min: number;
  max: number;
}

export type ToolOptionField = SelectField | ToggleField | NumberField;

// ─────────────────────────────────────────────────────────────────────────────
// TOOL DEFINITION
// ─────────────────────────────────────────────────────────────────────────────

export interface ToolDefinition {
  id: string;
  label: string;
  displayName: string;  // friendly name shown in UI (no raw tool names visible to users)
  desc: string;
  color: string;   // CSS variable or hex, used for checkbox + badge
  configurable: boolean;  // true = show ⚙ Options button in ScanForm
  fields: ToolOptionField[];
}

// ─────────────────────────────────────────────────────────────────────────────
// THE REGISTRY
// ─────────────────────────────────────────────────────────────────────────────

export const TOOLS: ToolDefinition[] = [

  // ── Nmap ────────────────────────────────────────────────────────────────
  {
    id: 'nmap',
    label: 'Port Scanner',
    displayName: 'Port Scanner',
    desc: 'Network mapping & open port scanner',
    color: 'var(--severity-info)',
    configurable: true,
    fields: [
      {
        type: 'select',
        key: 'scan_type',
        label: 'Scan Type',
        default: 'short',
        choices: [
          {
            value: 'short',
            label: 'Short',
            desc: 'Top 100 ports, service version detection',
            time: '~30s',
          },
          {
            value: 'fast',
            label: 'Fast',
            desc: 'Top 100 ports, aggressive T4 timing',
            time: '~15s',
          },
          {
            value: 'deep',
            label: 'Deep',
            desc: 'All 65535 ports, OS detection, full scripts',
            time: '~10-30m',
          },
          {
            value: 'stealth',
            label: 'Stealth (SYN)',
            desc: 'SYN scan — never completes TCP handshake, harder to log',
            time: '~1-5m',
            requiresNote: 'Requires root',
          },
          {
            value: 'decoy',
            label: 'Decoy',
            desc: 'Sends from random decoy IPs to confuse IDS attribution',
            time: '~2-5m',
            requiresNote: 'Requires root',
          },
          {
            value: 'udp',
            label: 'UDP Scan',
            desc: 'UDP ports — finds DNS, SNMP, TFTP, and other UDP services',
            time: '~5-15m',
            requiresNote: 'Requires root',
          },
          {
            value: 'version-intense',
            label: 'Version Intense',
            desc: 'Maximum version detection effort (intensity 9)',
            time: '~2-5m',
          },
          {
            value: 'script-vuln',
            label: 'Vuln Scripts',
            desc: 'Runs all Nmap vulnerability detection NSE scripts',
            time: '~5-15m',
          },
          {
            value: 'discovery',
            label: 'Discovery',
            desc: 'Host discovery only — no port scan',
            time: '~10s',
          },
          {
            value: 'firewall-bypass',
            label: 'Firewall Bypass',
            desc: 'ACK scan to detect stateful firewall rules',
            time: '~30s',
          },
          {
            value: 'slow',
            label: 'Slow / Stealthy',
            desc: '200ms inter-probe delay to evade rate-based IDS',
            time: 'varies',
          },
          {
            value: 'masscan-fast',
            label: 'Masscan → Nmap (Fast)',
            desc: 'Masscan top-1000 ports at 100k pps, Nmap service detection on hits',
            time: '~30s-2m',
            requiresNote: 'Requires root · Masscan must be installed',
          },
          {
            value: 'masscan-full',
            label: 'Masscan → Nmap (Full)',
            desc: 'Masscan all 65535 ports, Nmap service detection on open ports only',
            time: '~2-5m',
            requiresNote: 'Requires root · Masscan must be installed',
          },
          {
            value: 'rustscan-deep',
            label: 'RustScan → Nmap (Deep)',
            desc: 'RustScan all ports in seconds, Nmap full -sV -sC on hits',
            time: '~1-3m',
          },
        ],
      },
    ],
  },

  // ── HTTPX ───────────────────────────────────────────────────────────────
  {
    id: 'httpx',
    label: 'HTTP Prober',
    displayName: 'HTTP Prober',
    desc: 'HTTP probe & service fingerprinting',
    color: 'var(--severity-medium)',
    configurable: false,   // no user options yet
    fields: [],
  },

  // ── Subfinder ───────────────────────────────────────────────────────────
  {
    id: 'subfinder',
    label: 'Subdomain Scanner',
    displayName: 'Subdomain Scanner',
    desc: 'Passive attack surface reconnaissance',
    color: 'var(--info)',
    configurable: true,
    fields: [
      {
        type: 'toggle',
        key: 'recursive',
        label: 'Recursive Discovery',
        desc: 'Also enumerate subdomains of discovered subdomains (slower)',
        default: false,
      },
    ],
  },

  // ── TLS Info ────────────────────────────────────────────────────────────
  {
    id: 'tlsinfo',
    label: 'SSL/TLS Scanner',
    displayName: 'SSL/TLS Scanner',
    desc: 'SSL/TLS certificate & cipher suite analysis',
    color: 'var(--accent)',
    configurable: true,
    fields: [
      {
        type: 'toggle',
        key: 'enumerate_ciphers',
        label: 'Enumerate Cipher Suites',
        desc: 'Test every supported cipher — slower but produces full SSL Labs-style table',
        default: true,
      },
    ],
  },

  // ── Nuclei ──────────────────────────────────────────────────────────────
  {
    id: 'nuclei',
    label: 'Vulnerability Scanner',
    displayName: 'Vulnerability Scanner',
    desc: 'Template-based CVE vulnerability assessment',
    color: 'var(--severity-critical)',
    configurable: true,
    fields: [
      {
        type: 'select',
        key: 'severity',
        label: 'Severity Filter',
        default: 'all',
        choices: [
          { value: 'all', label: 'All Severities', desc: 'Run all templates', time: 'varies' },
          { value: 'critical,high', label: 'Crit + High', desc: 'Critical and high templates only', time: '~faster' },
          { value: 'critical,high,medium', label: 'Med +', desc: 'Medium severity and above', time: '~medium' },
          { value: 'critical', label: 'Critical Only', desc: 'Critical severity templates only', time: '~fastest' },
        ],
      },
      {
        type: 'number',
        key: 'rate_limit',
        label: 'Rate Limit (req/sec)',
        desc: 'Maximum HTTP requests per second sent to the target',
        default: 50,
        min: 10,
        max: 500,
      },
    ],
  },

  // ── WPScan ──────────────────────────────────────────────────────────────
  {
    id: 'wpscan',
    label: 'WordPress Scanner',
    displayName: 'WordPress Scanner',
    desc: 'WordPress vulnerability & component scanner',
    color: 'var(--severity-high)',
    configurable: true,
    fields: [
      {
        type: 'select',
        key: 'scan_mode',
        label: 'Scan Mode',
        default: 'light',
        choices: [
          { value: 'light', label: 'Light', desc: 'Vulnerable plugins only — good for CI/CD', time: '~30s-3m' },
          { value: 'standard', label: 'Standard', desc: 'Plugins, themes, and user enumeration', time: '~5-10m' },
          { value: 'full', label: 'Full', desc: 'Complete enumeration of everything', time: '~15-30m' },
        ],
      },
    ],
  },

  // ── Nikto ───────────────────────────────────────────────────────────────
  {
    id: 'nikto',
    label: 'Web Scanner',
    displayName: 'Web Scanner',
    desc: 'Web server & misconfiguration scanner',
    color: 'var(--warn)',
    configurable: true,
    fields: [
      {
        type: 'select',
        key: 'scan_mode',
        label: 'Scan Mode',
        default: 'quick',
        choices: [
          { value: 'quick', label: 'Quick', desc: 'Essential checks — files, misconfig, info disclosure', time: '~2-5m' },
          { value: 'standard', label: 'Standard', desc: 'Most checks, no denial-of-service tests', time: '~10-15m' },
          { value: 'thorough', label: 'Thorough', desc: 'All ~6700 checks including full tuning', time: '~20-40m' },
        ],
      },
    ],
  },

  // ── WAF Detector ────────────────────────────────────────────────────────
  {
    id: 'waf',
    label: 'WAF Detector',
    displayName: 'WAF Detector',
    desc: 'Web Application Firewall detector',
    color: '#ea580c',
    configurable: false,
    fields: [],
  },


  // ── DMARC Checker ───────────────────────────────────────────────────────
  {
    id: 'dmarc',
    label: 'Email Security',
    displayName: 'Email Security',
    desc: 'Email security: DMARC, SPF, DKIM & spoofing defense',
    color: '#0284c7',
    configurable: false,
    fields: [],
  },

  // ── Email Headers Checker ────────────────────────────────────────────────
  {
    id: 'email_headers',
    label: 'Email Headers',
    displayName: 'Email Headers Checker',
    desc: 'Email security headers: MTA-STS, TLS-RPT, BIMI & SMTP transport encryption',
    color: '#0284c7',
    configurable: false,
    fields: [],
  },


  // ── Header Analyzer ───────────────────────────────────────────────────────
  {
    id: 'headers',
    label: 'Security Headers',
    displayName: 'Security Headers',
    desc: 'HTTP security headers analysis & grading',
    color: '#7c3aed',
    configurable: false,
    fields: [],
  },

  {
    id: 'cors',
    label: 'CORS Scanner',
    displayName: 'CORS Scanner',
    desc: 'Cross-origin resource sharing misconfiguration analyzer',
    color: '#0891b2',
    configurable: false,
    fields: [],
  },

  {
    id: 'js_hunter',
    label: 'JS & Shadow API Hunter',
    displayName: 'JS & Shadow API Hunter',
    desc: 'Client-side bundle analysis, shadow API discovery, sourcemaps and leaked secret detection',
    color: '#eab308',
    configurable: true,
    fields: [
      {
        type: 'number' as const,
        key: 'max_scripts',
        label: 'Max Scripts',
        desc: 'Maximum external JavaScript files to inspect',
        default: 25,
        min: 1,
        max: 100,
      },
      {
        type: 'toggle' as const,
        key: 'check_sourcemaps',
        label: 'Check Sourcemaps',
        desc: 'Scan for exposed .map files and recover original frontend sources',
        default: true,
      },
      {
        type: 'toggle' as const,
        key: 'scan_secrets',
        label: 'Scan for Secrets',
        desc: 'Inspect script bundles for leaked API keys, tokens, and credentials',
        default: true,
      },
      {
        type: 'toggle' as const,
        key: 'probe_endpoints',
        label: 'Probe Endpoints',
        desc: 'Safely verify discovered API routes for unauthenticated access',
        default: true,
      },
    ],
  },

  {
    id: 'dns',
    label: 'DNS Scanner',
    displayName: 'DNS Scanner',
    desc: 'DNS enumeration, zone analysis & wildcard detection',
    color: '#0f766e',
    configurable: false,
    fields: [],
  },

  {
    id: 'takeover',
    label: 'Subdomain Takeover',
    displayName: 'Subdomain Takeover',
    desc: 'Detects dangling DNS records pointing to unclaimed cloud services',
    color: '#dc2626',
    configurable: false,
    fields: [],
  },

  // ═══════════════════════════════════════════════════ INTEL APIs ════

  // {
  //   id:           'shodan',
  //   label:        'Shodan',
  //   desc:         'Passive open ports & service intel via Shodan API',
  //   color:        '#ef4444',
  //   configurable: false,
  //   fields:       [],
  // },

  // {
  //   id:           'censys',
  //   label:        'Censys',
  //   desc:         'Certificate & host intel via Censys Search API',
  //   color:        '#3b82f6',
  //   configurable: false,
  //   fields:       [],
  // },

  {
    id: 'virustotal',
    label: 'Threat Lookup',
    displayName: 'Threat Lookup',
    desc: 'Global threat intelligence aggregator',
    color: '#1d4ed8',
    configurable: false,
    fields: [],
  },

  //   {
  //     id:           'abuseipdb',
  //     label:        'AbuseIPDB',
  //     desc:         'IP reputation & abuse history check',
  //     color:        '#dc2626',
  //     configurable: false,
  //     fields:       [],
  //   },

  //   {
  //     id:           'ipinfo',
  //     label:        'IPinfo',
  //     desc:         'IP metadata — ASN, org, geo, VPN/proxy/hosting detection',
  //     color:        '#0284c7',
  //     configurable: false,
  //     fields:       [],
  //   },

  {
    id: 'xon',
    label: 'Breach Monitor',
    displayName: 'Breach Monitor',
    desc: 'Dark web credential exposure & data breach monitor',
    color: '#7c3aed',
    configurable: false,
    fields: [],
  },

  // ══════════════════════════════ RECON — parameter & URL discovery ════

  {
    id: 'arjun',
    label: 'Parameter Discovery',
    displayName: 'Parameter Discovery',
    desc: 'HTTP parameter discovery — finds hidden GET/POST params before active scans',
    color: '#7c3aed',
    configurable: true,
    fields: [
      {
        type: 'select' as const,
        key: 'scan_mode',
        label: 'Scan Mode',
        default: 'standard',
        choices: [
          { value: 'fast',     label: 'Fast',     desc: '10 threads, stable mode',          time: '~30s'    },
          { value: 'standard', label: 'Standard', desc: '5 threads, stable mode (default)', time: '~1-2m'   },
          { value: 'deep',     label: 'Deep',     desc: 'Full wordlist, 3 threads',         time: '~5-10m'  },
        ],
      },
    ],
  },

  {
    id: 'gau',
    label: 'URL History Discovery',
    displayName: 'URL History Discovery',
    desc: 'Fetch historical URLs from Wayback Machine, Common Crawl & URLScan',
    color: '#0891b2',
    configurable: false,
    fields: [],
  },

  {
    id: 'theharvester',
    label: 'OSINT Harvester',
    displayName: 'OSINT Harvester',
    desc: 'OSINT gathering — emails, subdomains & IPs from public sources',
    color: '#b45309',
    configurable: true,
    fields: [
      {
        type: 'select' as const,
        key: 'scan_mode',
        label: 'Scan Mode',
        default: 'standard',
        choices: [
          { value: 'fast',     label: 'Fast',     desc: '3 sources — crtsh, dnsdumpster, duckduckgo', time: '~1m'    },
          { value: 'standard', label: 'Standard', desc: '6 sources including Google & Bing',          time: '~3-5m'  },
          { value: 'deep',     label: 'Deep',     desc: 'All sources including URLScan & OTX',        time: '~5-10m' },
        ],
      },
    ],
  },

  // ══════════════════════════════════════ INJECTION & FUZZING ════

  {
    id: 'sqlmap',
    label: 'SQL Injection Scanner',
    displayName: 'SQL Injection Scanner',
    desc: 'Automated SQL injection detection',
    color: '#b45309',
    configurable: true,
    fields: [
      {
        type: 'select' as const,
        key: 'scan_mode',
        label: 'Scan Mode',
        default: 'detection',
        choices: [
          { value: 'detection', label: 'Detection', desc: 'Safe — no exploitation, no data extraction', time: '~2-5m' },
          { value: 'standard', label: 'Standard', desc: 'Standard detection with form crawling', time: '~5-10m' },
          { value: 'thorough', label: 'Thorough', desc: 'Deep — enumerate databases (owned targets)', time: '~15-30m' },
        ],
      },
    ],
  },

  {
    id: 'commix',
    label: 'Command Injection Scanner',
    displayName: 'Command Injection Scanner',
    desc: 'Automated OS command injection detection',
    color: '#dc2626',
    configurable: true,
    fields: [
      {
        type: 'select' as const,
        key: 'scan_mode',
        label: 'Scan Mode',
        default: 'standard',
        choices: [
          { value: 'fast',     label: 'Fast',     desc: 'Level 1 — classic technique only',    time: '~1-2m'   },
          { value: 'standard', label: 'Standard', desc: 'Level 2 — multiple techniques',       time: '~3-5m'   },
          { value: 'deep',     label: 'Deep',     desc: 'Level 3 — all techniques exhaustive', time: '~10-20m' },
        ],
      },
    ],
  },

  {
    id:           'dalfox',
    label:        'XSS Scanner',
    displayName:  'XSS Scanner',
    desc:         'Fast XSS scanner with parameter & DOM analysis',
    color:        '#f59e0b',
    configurable: true,
    fields: [
      {
        type:    'select' as const,
        key:     'scan_mode',
        label:   'Scan Mode',
        default: 'standard',
        choices: [
          { value: 'fast',     label: 'Fast',     desc: 'Discovery only — no payload verification', time: '~30s-2m' },
          { value: 'standard', label: 'Standard', desc: 'Full XSS detection with payloads',          time: '~2-5m'   },
          { value: 'deep',     label: 'Deep',     desc: 'Deep DOM XSS analysis',                     time: '~5-15m'  },
        ],
      },
    ],
  },

  {
    id:           'ffuf',
    label:        'Directory Fuzzer',
    displayName:  'Directory Fuzzer',
    desc:         'Fast directory & endpoint brute-force fuzzer',
    color:        '#16a34a',
    configurable: true,
    fields: [
      {
        type:    'select' as const,
        key:     'scan_mode',
        label:   'Wordlist Size',
        default: 'quick',
        choices: [
          { value: 'quick',    label: 'Quick',    desc: 'Common paths (~4700 words)',       time: '~1-3m'   },
          { value: 'standard', label: 'Standard', desc: 'Medium wordlist (~11k words)',     time: '~3-8m'   },
          { value: 'thorough', label: 'Thorough', desc: 'Large wordlist — all status codes',time: '~10-20m' },
        ],
      },
    ],
  },

  {
    id:           'whatweb',
    label:        'Tech Detector',
    displayName:  'Tech Detector',
    desc:         'Web technology fingerprinting and framework detection',
    color:        '#0ea5e9',
    configurable: false,
    fields:       [],
  },

  // // ══════════════════════════════════════════ CLOUD & DEVSECOPS ════

  //   {
  //     id:           'scoutsuite',
  //     label:        'ScoutSuite',
  //     desc:         'Multi-cloud security audit — AWS, Azure, GCP',
  //     color:        '#f97316',
  //     configurable: true,
  //     fields: [
  //       {
  //         type:    'select' as const,
  //         key:     'provider',
  //         label:   'Cloud Provider',
  //         default: 'aws',
  //         choices: [
  //           { value: 'aws',   label: 'AWS',   desc: 'Amazon Web Services audit',    time: '~5-15m' },
  //           { value: 'azure', label: 'Azure', desc: 'Microsoft Azure audit',         time: '~5-15m' },
  //           { value: 'gcp',   label: 'GCP',   desc: 'Google Cloud Platform audit',   time: '~5-15m' },
  //         ],
  //       },
  //     ],
  //   },

  //   {
  //     id:           'prowler',
  //     label:        'Prowler',
  //     desc:         'AWS security & CIS benchmark assessment',
  //     color:        '#f59e0b',
  //     configurable: false,
  //     fields:       [],
  //   },



  // ════════════════════════════════════════════════════════════════════════
  // FUTURE TOOL TEMPLATE — copy this block when adding a new tool
  // ════════════════════════════════════════════════════════════════════════
  //
  // {
  //   id:           'dmarc',
  //   label:        'DMARC Checker',
  //   desc:         'DNS-based email authentication record checker',
  //   color:        'var(--severity-info)',
  //   configurable: true,
  //   fields: [
  //     {
  //       type:    'toggle',
  //       key:     'check_spf',
  //       label:   'Also Check SPF',
  //       desc:    'Validate SPF record in addition to DMARC',
  //       default: true,
  //     },
  //     {
  //       type:    'number',
  //       key:     'timeout',
  //       label:   'DNS Timeout (s)',
  //       desc:    'Timeout per DNS lookup in seconds',
  //       default: 10,
  //       min:     2,
  //       max:     30,
  //     },
  //   ],
  // },

  // ══════════════════════════════════════════ CLOUD & DEVSECOPS ════

  {
    id: 's3scanner',
    label: 'Cloud Storage Scanner',
    displayName: 'Cloud Storage Scanner',
    desc: 'Discover exposed cloud storage buckets (S3, Azure Blob, GCP, DO Spaces)',
    color: '#f97316',
    configurable: false,
    fields: [],
  },

  {
    id: 'trivy',
    label: 'Container & Repo Scanner',
    displayName: 'Container & Repo Scanner',
    desc: 'Container image & dependency vulnerability scanner',
    color:        '#0ea5e9',
    configurable: true,
    fields: [
      {
        type:    'select' as const,
        key:     'scan_mode',
        label:   'Scan Mode',
        default: 'image',
        choices: [
          { value: 'image', label: 'Docker Image',  desc: 'Scan a container image for OS and library CVEs', time: '~1-3m' },
          { value: 'fs',    label: 'Filesystem',    desc: 'Scan app source code and dependency files',      time: '~1-2m' },
          { value: 'repo',  label: 'Git Repository',desc: 'Scan a remote git repo for CVEs',               time: '~2-5m' },
        ],
      },
      {
        type:    'select' as const,
        key:     'severity_filter',
        label:   'Severity Filter',
        default: 'CRITICAL,HIGH,MEDIUM,LOW',
        choices: [
          { value: 'CRITICAL,HIGH',            label: 'Critical & High only', desc: 'Focus on highest risk', time: '~1m' },
          { value: 'CRITICAL,HIGH,MEDIUM,LOW', label: 'All severities',       desc: 'Full CVE coverage',     time: '~2m' },
        ],
      },
    ],
  },

];

// ─────────────────────────────────────────────────────────────────────────────
// DERIVED TYPES & HELPERS
// ─────────────────────────────────────────────────────────────────────────────

/** Map of tool ID → its option object shape (used for ScanOptions type) */
export type ToolOptionsMap = {
  [K in typeof TOOLS[number]['id']]?: Record<string, string | boolean | number>;
};

/** Lookup a tool definition by ID */
export function getTool(id: string, tools: ToolDefinition[] = TOOLS): ToolDefinition | undefined {
  return tools.find(t => t.id === id);
}

/** Get the default options object for a tool */
export function getToolDefaults(id: string, tools: ToolDefinition[] = TOOLS): Record<string, string | boolean | number> {
  const tool = getTool(id, tools);
  if (!tool) return {};
  return Object.fromEntries(
    tool.fields.map(f => [f.key, f.default])
  );
}

/** Check if a tool has any configurable options */
export function isConfigurable(id: string, tools: ToolDefinition[] = TOOLS): boolean {
  return getTool(id, tools)?.configurable ?? false;
}

/**
 * Get a human-readable label for a specific option value.
 * e.g. getOptionLabel('nmap', 'scan_type', 'deep') → 'Deep'
 */
export function getOptionLabel(toolId: string, fieldKey: string, value: string, tools: ToolDefinition[] = TOOLS): string {
  const tool = getTool(toolId, tools);
  if (!tool) return value;
  const field = tool.fields.find(f => f.key === fieldKey);
  if (!field || field.type !== 'select') return value;
  return (field as SelectField).choices.find(c => c.value === value)?.label ?? value;
}

/**
 * Get time estimate for a specific option value.
 * e.g. getOptionTime('nmap', 'scan_type', 'deep') → '~10-30m'
 */
export function getOptionTime(toolId: string, fieldKey: string, value: string, tools: ToolDefinition[] = TOOLS): string {
  const tool = getTool(toolId, tools);
  if (!tool) return '';
  const field = tool.fields.find(f => f.key === fieldKey);
  if (!field || field.type !== 'select') return '';
  return (field as SelectField).choices.find(c => c.value === value)?.time ?? '';
}

/**
 * Check if a specific option value requires root privileges.
 */
export function requiresRoot(toolId: string, fieldKey: string, value: string, tools: ToolDefinition[] = TOOLS): boolean {
  const tool = getTool(toolId, tools);
  if (!tool) return false;
  const field = tool.fields.find(f => f.key === fieldKey);
  if (!field || field.type !== 'select') return false;
  return !!(field as SelectField).choices.find(c => c.value === value)?.requiresNote;
}
/**
 * Get the user-facing display name for a tool ID.
 * Falls back to the raw ID if the tool is not in the registry.
 * Use this everywhere tool names appear in the UI.
 */
const TOOL_NAME_MAP: Record<string, string> = {
  nmap: 'Port Scanner',
  portscanner: 'Port Scanner',
  'port-scanner': 'Port Scanner',
  nuclei: 'Vulnerability Scanner',
  vulnscanner: 'Vulnerability Scanner',
  'vulnerability-scanner': 'Vulnerability Scanner',
  nikto: 'Web Scanner',
  webscanner: 'Web Scanner',
  'web-scanner': 'Web Scanner',
  subfinder: 'Subdomain Scanner',
  subdomainscanner: 'Subdomain Scanner',
  'subdomain-scanner': 'Subdomain Scanner',
  httpx: 'Target Reachability & Protocols',
  'http-prober': 'Target Reachability & Protocols',
  reachability: 'Target Reachability & Protocols',
  'target-reachability': 'Target Reachability & Protocols',
  tlsinfo: 'SSL/TLS Scanner',
  tls: 'SSL/TLS Scanner',
  'ssl-tls-scanner': 'SSL/TLS Scanner',
  waf: 'WAF Detector',
  wafw00f: 'WAF Detector',
  'waf-detector': 'WAF Detector',
  headers: 'Web Defense Headers',
  'security-headers': 'Web Defense Headers',
  'web-defense-headers': 'Web Defense Headers',
  cors: 'Cross-Origin Access Control (CORS)',
  'cors-scanner': 'Cross-Origin Access Control (CORS)',
  dns: 'DNS Scanner',
  'dns-scanner': 'DNS Scanner',
  takeover: 'Subdomain Takeover',
  'subdomain-takeover': 'Subdomain Takeover',
  dmarc: 'Email Anti-Spoofing & DMARC',
  email_headers: 'Email Headers Checker',
  'email-headers': 'Email Headers Checker',
  'email-headers-checker': 'Email Headers Checker',
  'email-security': 'Email Anti-Spoofing & DMARC',
  email_security: 'Email Anti-Spoofing & DMARC',
  'email-anti-spoofing': 'Email Anti-Spoofing & DMARC',
  ai_consolidation: 'AI Finding Consolidation',
  'ai-finding-consolidation': 'AI Finding Consolidation',
  __ai_merging__: 'AI Finding Consolidation',
  wpscan: 'WordPress Scanner',
  'wordpress-scanner': 'WordPress Scanner',
  dalfox: 'XSS Scanner',
  'xss-scanner': 'XSS Scanner',
  ffuf: 'Directory Fuzzer',
  'directory-fuzzer': 'Directory Fuzzer',
  whatweb: 'Tech Detector',
  'tech-detector': 'Tech Detector',
  shodan: 'Network Intel',
  'network-intel': 'Network Intel',
  censys: 'Certificate Intel',
  'cert-intel': 'Certificate Intel',
  abuseipdb: 'IP Reputation',
  'ip-reputation': 'IP Reputation',
  virustotal: 'Threat Lookup',
  'threat-lookup': 'Threat Lookup',
  xon: 'Breach Monitor',
  'breach-monitor': 'Breach Monitor',
  arjun: 'Parameter Discovery',
  gau: 'URL History Discovery',
  theharvester: 'OSINT Harvester',
  sqlmap: 'SQL Injection Scanner',
  commix: 'Command Injection Scanner',
  s3scanner: 'Cloud Storage Scanner',
  trivy: 'Container & Repo Scanner',
  js_hunter: 'JS & Shadow API Hunter',
  'js-hunter': 'JS & Shadow API Hunter',
};

const NAME_ACRONYMS = new Set(['dns', 'tls', 'ssl', 'http', 'https', 'waf', 'cors', 'api', 'sql', 'xss', 'js', 'ip', 'url', 'ai', 'osint', 'csp', 'spf', 'dkim', 'dmarc']);

/** Readable fallback for an unregistered tool ID, e.g. "dns_defense" -> "DNS Defense". */
function humanizeToolId(id: string): string {
  const words = id.split(/[_\-\s]+/).filter(Boolean);
  if (words.length === 0) return id;
  return words
    .map(word => (NAME_ACRONYMS.has(word.toLowerCase()) ? word.toUpperCase() : word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()))
    .join(' ');
}

/**
 * Get the user-facing display name for a tool ID.
 * Falls back to a humanised version of the ID if the tool is not in the registry.
 * Use this everywhere tool names appear in the UI.
 */
export function getToolDisplayName(id: string, tools: ToolDefinition[] = TOOLS): string {
  const normalized = id?.toLowerCase();
  if (TOOL_NAME_MAP[normalized]) return TOOL_NAME_MAP[normalized];
  const tool = getTool(id, tools);
  return tool?.displayName || tool?.label || humanizeToolId(id);
}

/** IDs of all registered tools */
export const TOOL_IDS = TOOLS.map(t => t.id);

/** IDs of configurable tools (have options UI) */
export const CONFIGURABLE_TOOL_IDS = TOOLS.filter(t => t.configurable).map(t => t.id);