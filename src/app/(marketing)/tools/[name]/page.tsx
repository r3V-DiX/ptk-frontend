// src/app/(marketing)/tools/[name]/page.tsx
// Individual tool pages — all 13 tools, static content, no auth required

import { notFound } from 'next/navigation';
import Link from 'next/link';
import Nav from '../../components/Nav';
import { Footer } from '../../components/Sections';

// ─────────────────────────────────────────────────────────────────────────────
// TYPES
// ─────────────────────────────────────────────────────────────────────────────

type Severity = 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW' | 'INFO';
type Speed    = 'Fast' | 'Medium' | 'Slow';
type Cat      = 'network' | 'web' | 'recon' | 'email' | 'cms';

interface ScanOption {
  value:   string;
  desc:    string;
  time:    string;
  note?:   string;
  default?: boolean;
}

interface ExampleFinding {
  severity: Severity;
  title:    string;
}

interface ToolPage {
  id:          string;
  label:       string;
  cat:         Cat;
  speed:       Speed;
  tagline:     string;
  color:       string;
  subtitle:    string;
  description: string[];           // paragraphs
  options?:    ScanOption[];
  finds:       string[];
  examples:    ExampleFinding[];
  relatedIds:  string[];
}

// ─────────────────────────────────────────────────────────────────────────────
// CONTENT
// ─────────────────────────────────────────────────────────────────────────────

const TOOLS: Record<string, ToolPage> = {
  nmap: {
    id: 'nmap', label: 'Nmap', cat: 'network', speed: 'Slow',
    color: '#60a5fa',
    tagline: 'The industry standard for port scanning, service detection, and network mapping.',
    subtitle: 'Network Mapper · Port Scanner',
    description: [
      'Nmap is the most widely used network scanner in security. It sends crafted packets to discover which ports are open on a target, what services are running on those ports, and which versions of those services are installed. From a single IP address to a /16 network range, nmap gives you a complete picture of what\'s exposed.',
      'PTK exposes 10 different nmap scan types — from a fast top-100-ports sweep to a deep full-port scan with script execution and OS detection. Each scan type produces structured findings with port numbers, service names, version strings, and CVE matches when a vulnerable version is detected.',
      'Use nmap as the first tool on any new target. Its findings tell you what attack surface exists before running deeper tools like nuclei or nikto.',
    ],
    options: [
      { value: 'fast',           desc: 'Top 100 most common ports, fast timing',       time: '~2 min/host'  },
      { value: 'short',          desc: 'Top 1000 ports + service/version detection',   time: '~5 min/host',  default: true },
      { value: 'deep',           desc: 'All 65535 ports, scripts, OS detection',       time: '~16 min/host' },
      { value: 'stealth',        desc: 'SYN scan — less likely to be logged',          time: '~3 min/host',  note: 'Requires root' },
      { value: 'decoy',          desc: 'Scan with randomized decoy IPs',               time: '~3 min/host',  note: 'Requires root' },
      { value: 'udp',            desc: 'UDP port scan (often skipped, very valuable)', time: '~10 min/host', note: 'Requires root' },
      { value: 'version-intense',desc: 'Full version detection intensity',             time: '~8 min/host'  },
      { value: 'script-vuln',    desc: 'Run NSE vulnerability scripts on open ports',  time: '~10 min/host' },
      { value: 'discovery',      desc: 'Host discovery only — no port scan',           time: '~1 min/host'  },
      { value: 'slow',           desc: 'Paranoid timing — IDS/IPS evasion',            time: '~20 min/host' },
    ],
    finds: [
      'Open ports exposing services to the internet',
      'Service names and version strings (nginx 1.18.0, OpenSSH 7.9, etc.)',
      'Outdated service versions with known CVEs',
      'Operating system fingerprints',
      'Firewall rules and filtered port behavior',
      'UDP services (DNS, SNMP, RDP, TFTP)',
    ],
    examples: [
      { severity: 'CRITICAL', title: 'Port 22 — SSH Exposed to 0.0.0.0/0'                   },
      { severity: 'HIGH',     title: 'Port 3306 — MySQL Exposed Without Authentication'      },
      { severity: 'HIGH',     title: 'OpenSSH 7.9 — CVE-2023-38408 Remote Code Execution'   },
      { severity: 'MEDIUM',   title: 'Port 8080 — HTTP Admin Interface Accessible'           },
    ],
    relatedIds: ['httpx', 'nuclei', 'subfinder'],
  },

  tlsinfo: {
    id: 'tlsinfo', label: 'TLS Info', cat: 'network', speed: 'Medium',
    color: '#34d399',
    tagline: 'Deep SSL/TLS inspection — certificates, cipher suites, protocol versions, and known weaknesses.',
    subtitle: 'SSL/TLS Analyzer',
    description: [
      'TLS misconfigurations are among the most common and overlooked security issues. Expired certificates break user trust. Weak cipher suites allow decryption of traffic. Old protocol versions (SSLv3, TLS 1.0) have known vulnerabilities that make connections attackable.',
      'tlsinfo performs a comprehensive SSL/TLS assessment: it checks certificate validity and expiry, enumerates the full cipher suite list, identifies deprecated protocol versions, and checks for known weaknesses like BEAST, POODLE, HEARTBLEED, and ROBOT. With the enumerate_ciphers option enabled, it tests each cipher individually — useful for compliance assessments requiring specific cipher lists.',
    ],
    options: [
      { value: 'enumerate_ciphers ON', desc: 'Test every cipher suite individually — slower but gives full cipher inventory. Required for PCI-DSS compliance checks.', time: '~60 sec/host', default: true },
    ],
    finds: [
      'Expired or soon-to-expire SSL certificates',
      'Self-signed certificates',
      'Weak cipher suites (RC4, DES, 3DES, export-grade)',
      'Deprecated protocol versions (SSLv3, TLS 1.0, TLS 1.1)',
      'Missing HSTS header',
      'Certificate chain issues',
      'Weak key sizes (RSA < 2048 bits)',
      'Known protocol vulnerabilities (BEAST, POODLE, HEARTBLEED, ROBOT)',
    ],
    examples: [
      { severity: 'CRITICAL', title: 'SSL Certificate Expired — 47 days ago'              },
      { severity: 'HIGH',     title: 'TLS 1.0 Supported — Protocol Downgrade Risk'        },
      { severity: 'HIGH',     title: 'RC4 Cipher Suite Accepted — Weak Encryption'        },
      { severity: 'MEDIUM',   title: 'Certificate Expires in 14 Days'                     },
    ],
    relatedIds: ['headers', 'httpx'],
  },

  nuclei: {
    id: 'nuclei', label: 'Nuclei', cat: 'web', speed: 'Slow',
    color: '#f87171',
    tagline: '7,000+ community templates scanning for CVEs, misconfigs, exposed panels, and default credentials.',
    subtitle: 'Template-Based Vulnerability Scanner',
    description: [
      'Nuclei is a template-based vulnerability scanner maintained by ProjectDiscovery. Each template is a YAML file describing how to detect a specific vulnerability — a CVE, a misconfiguration, an exposed admin panel, a default password. The community maintains thousands of these templates and they\'re updated continuously as new vulnerabilities are discovered.',
      'PTK runs nuclei with the full template library against your targets. You can filter by severity (only run critical and high templates, skip info) and set a rate limit to avoid overwhelming the target or triggering WAFs. Nuclei finds things that generic scanners miss because its templates are written by security researchers who have actually exploited these vulnerabilities in the wild.',
    ],
    options: [
      { value: 'critical only',       desc: 'Critical severity templates only',       time: '~fastest'  },
      { value: 'critical + high',     desc: 'Critical and high templates only',       time: '~faster',  default: true },
      { value: 'medium and above',    desc: 'Medium severity and above',              time: '~medium'   },
      { value: 'all severities',      desc: 'Run all templates including info/low',   time: '~slowest'  },
    ],
    finds: [
      'CVEs in web applications and frameworks',
      'Exposed admin panels (phpMyAdmin, Jenkins, Grafana, Kibana)',
      'Default credentials on common services',
      'API keys and secrets exposed in responses',
      'SSRF (Server-Side Request Forgery) vulnerabilities',
      'Path traversal vulnerabilities',
      'Misconfigured cloud services (S3, Azure, GCP)',
      'Exposed .git, .env, backup files',
      'Subdomain takeover candidates',
    ],
    examples: [
      { severity: 'CRITICAL', title: 'CVE-2021-44228 — Log4Shell RCE in Apache Log4j'      },
      { severity: 'CRITICAL', title: 'Jenkins — Unauthenticated Remote Code Execution'      },
      { severity: 'HIGH',     title: 'phpMyAdmin Exposed — Default Credentials Accepted'    },
      { severity: 'HIGH',     title: '.env File Exposed — Contains Database Credentials'    },
    ],
    relatedIds: ['httpx', 'nmap', 'subfinder'],
  },

  nikto: {
    id: 'nikto', label: 'Nikto', cat: 'web', speed: 'Slow',
    color: '#fbbf24',
    tagline: 'Web server misconfiguration scanner — dangerous files, outdated software, and known vulnerabilities.',
    subtitle: 'Web Server Scanner',
    description: [
      'Nikto is one of the oldest and most reliable web vulnerability scanners. It focuses specifically on web server misconfigurations that are commonly overlooked: test files left in production, backup files containing source code, outdated server software, dangerous HTTP methods enabled, information leakage in headers and error pages.',
      'Unlike nuclei which is template-based, nikto uses a comprehensive database of known bad patterns and dangerous paths. It checks thousands of potential issues in a systematic way. Three scan modes let you balance speed against coverage.',
    ],
    options: [
      { value: 'quick',    desc: 'Fast surface check — top issues only',                       time: '~5 min/host'  },
      { value: 'standard', desc: 'Comprehensive scan — most checks, recommended',              time: '~10 min/host', default: true },
      { value: 'thorough', desc: 'Exhaustive check — everything, slowest',                     time: '~20 min/host' },
    ],
    finds: [
      'Dangerous HTTP methods enabled (PUT, DELETE, TRACE)',
      'Test and backup files exposed (/test.php, /backup.zip, /.bak)',
      'Default files and installations (/phpinfo.php, /server-status)',
      'Outdated web server software with known CVEs',
      'Information disclosure in headers and error pages',
      'Insecure cookie attributes',
      'Directory listing enabled',
      'CGI vulnerabilities',
    ],
    examples: [
      { severity: 'HIGH',   title: 'HTTP PUT Method Enabled — File Upload Possible'          },
      { severity: 'HIGH',   title: '/phpinfo.php Exposed — Full PHP Config Leaked'            },
      { severity: 'MEDIUM', title: 'Apache 2.4.49 — Path Traversal CVE-2021-41773'           },
      { severity: 'MEDIUM', title: 'Directory Listing Enabled at /uploads/'                   },
    ],
    relatedIds: ['httpx', 'headers', 'nuclei'],
  },

  httpx: {
    id: 'httpx', label: 'HTTPX', cat: 'web', speed: 'Fast',
    color: '#a78bfa',
    tagline: 'Fast HTTP/HTTPS prober — discover live hosts, technologies, redirects, and response details.',
    subtitle: 'HTTP Probe & Technology Fingerprinting',
    description: [
      'httpx is the essential first step before running any deeper web scanner. It probes each target over HTTP and HTTPS, determines if the host is alive and responding, and collects a wealth of information from the response: status codes, titles, content-type, server headers, redirect chains, content length, and detected technologies.',
      'For bulk scanning scenarios, running httpx first across all discovered subdomains tells you which ones are live HTTP services worth scanning further. Dead hosts, HTTPS redirects, and parked domains are identified immediately — saving hours of scanner time on targets that aren\'t real web applications.',
      'httpx has no configurable options in PTK — it runs with sensible defaults and completes in seconds per host.',
    ],
    finds: [
      'HTTP and HTTPS availability (which hosts are live)',
      'HTTP status codes (200, 301, 403, 500, etc.)',
      'Page titles — often reveals application type',
      'Server header (nginx, Apache, IIS, Cloudflare)',
      'Technology fingerprinting (React, WordPress, Laravel, etc.)',
      'Redirect chains and final destination',
      'CDN detection (Cloudflare, Fastly, AWS CloudFront)',
    ],
    examples: [
      { severity: 'HIGH',   title: 'HTTP Basic Auth Dialog on /admin — Credential Brute-Force Risk' },
      { severity: 'MEDIUM', title: 'HTTP Used Instead of HTTPS — Unencrypted Traffic'               },
      { severity: 'MEDIUM', title: 'Server Header Exposes nginx/1.14.0 — Outdated Version'          },
      { severity: 'INFO',   title: 'WordPress 6.2 Detected — title: "Just another WordPress site"' },
    ],
    relatedIds: ['nmap', 'nuclei', 'subfinder', 'headers'],
  },

  waf: {
    id: 'waf', label: 'WAF Detector', cat: 'web', speed: 'Fast',
    color: '#fb923c',
    tagline: 'Detects WAF presence and identifies the vendor — Cloudflare, AWS WAF, Akamai, and 180+ others.',
    subtitle: 'Web Application Firewall Detection',
    description: [
      'Before running active scans against a target, knowing whether it\'s protected by a WAF helps plan the assessment. A WAF may block or alert on aggressive scanning, rate-limit requests, or return misleading responses. Some WAFs also indicate a higher-value target worth deeper investigation.',
      'PTK uses wafw00f to send crafted requests that trigger WAF-specific response patterns. It identifies not just whether a WAF is present, but which specific product — Cloudflare, AWS WAF, Akamai, Imperva, F5 BIG-IP, and 180+ others. No configurable options — it runs once and gives you a clear answer.',
    ],
    finds: [
      'WAF presence confirmed (or not detected)',
      'WAF vendor identification (Cloudflare, AWS WAF, Akamai, Imperva, etc.)',
      'Generic WAF detection when vendor cannot be identified',
    ],
    examples: [
      { severity: 'INFO', title: 'Cloudflare WAF Detected'                      },
      { severity: 'INFO', title: 'No WAF Detected — Direct Access to Web Server' },
      { severity: 'INFO', title: 'AWS WAF Detected'                             },
      { severity: 'INFO', title: 'F5 BIG-IP ASM Detected'                      },
    ],
    relatedIds: ['httpx', 'nuclei', 'nikto'],
  },

  headers: {
    id: 'headers', label: 'Headers', cat: 'web', speed: 'Fast',
    color: '#818cf8',
    tagline: 'Checks every security header against best practices — CSP, HSTS, X-Frame-Options, and more.',
    subtitle: 'HTTP Security Headers Analysis',
    description: [
      'HTTP security headers are the browser\'s first line of defense against attacks like clickjacking, cross-site scripting, and protocol downgrade. They\'re also one of the most commonly misconfigured and overlooked security controls. A missing Content-Security-Policy header enables XSS. A missing X-Frame-Options header enables clickjacking. Missing HSTS allows attackers to force HTTP connections.',
      'The headers tool fetches each target and grades every security header against OWASP and industry best practices. Missing headers, misconfigured values, and dangerous settings all become findings with clear severity ratings.',
    ],
    finds: [
      'Missing Content-Security-Policy (CSP)',
      'Missing or misconfigured Strict-Transport-Security (HSTS)',
      'Missing X-Frame-Options (clickjacking protection)',
      'Missing X-Content-Type-Options',
      'Missing Referrer-Policy',
      'Missing Permissions-Policy',
      'Server header exposing software version',
      'X-Powered-By header leaking technology stack',
      'Overly permissive CORS headers',
    ],
    examples: [
      { severity: 'HIGH',   title: 'Content-Security-Policy Missing — XSS Risk'           },
      { severity: 'HIGH',   title: 'X-Frame-Options Missing — Clickjacking Possible'      },
      { severity: 'MEDIUM', title: 'Strict-Transport-Security Missing — HTTP Downgrade Risk'},
      { severity: 'LOW',    title: 'X-Powered-By: PHP/7.4.33 Leaking Version'             },
    ],
    relatedIds: ['httpx', 'cors', 'tlsinfo'],
  },

  cors: {
    id: 'cors', label: 'CORS Checker', cat: 'web', speed: 'Fast',
    color: '#22d3ee',
    tagline: 'Tests for CORS misconfigurations that allow malicious sites to read your API responses.',
    subtitle: 'Cross-Origin Resource Sharing Analyzer',
    description: [
      'CORS (Cross-Origin Resource Sharing) controls which websites are allowed to make cross-origin requests to your API. A misconfigured CORS policy can allow any website on the internet to make authenticated requests to your API and read the responses — effectively allowing attackers to steal data from your users.',
      'The most dangerous misconfigurations are: allowing all origins with credentials, reflecting the request\'s Origin header back without validation, and allowing null origins. This tool sends targeted requests that test for these patterns specifically.',
    ],
    finds: [
      'Wildcard CORS with credentials enabled (critical misconfiguration)',
      'Origin reflection without validation',
      'Null origin accepted (exploitable from sandboxed iframes)',
      'Overly permissive CORS headers on sensitive endpoints',
    ],
    examples: [
      { severity: 'CRITICAL', title: 'CORS — Arbitrary Origin Reflected with Credentials'   },
      { severity: 'HIGH',     title: 'CORS — Null Origin Accepted (Sandboxed Iframe Attack)' },
      { severity: 'HIGH',     title: 'CORS — Wildcard Origin with Credentials Enabled'       },
      { severity: 'MEDIUM',   title: 'CORS — Overly Broad Origin Pattern Accepted'           },
    ],
    relatedIds: ['headers', 'httpx', 'nuclei'],
  },

  subfinder: {
    id: 'subfinder', label: 'Subfinder', cat: 'recon', speed: 'Medium',
    color: '#4ade80',
    tagline: 'Passive subdomain discovery from 40+ sources — Certificate Transparency, DNS records, search engines, and more.',
    subtitle: 'Passive Subdomain Enumerator',
    description: [
      'The attack surface of an organization is almost always larger than anyone knows. Production subdomains, forgotten staging environments, internal tools accidentally exposed, old services left running — subfinder finds them all using passive sources that require no active scanning of the target.',
      'subfinder queries 40+ passive sources simultaneously: Certificate Transparency logs (every SSL cert ever issued is public), DNS enumeration datasets, passive DNS databases, search engine indices, GitHub, Shodan, and more. Because it\'s entirely passive, it\'s undetectable — no requests are sent to the target itself.',
      'The optional recursive setting runs subfinder on every discovered subdomain, revealing the full depth of the subdomain tree. This is essential for large organizations where api.internal.example.com might be more interesting than api.example.com.',
    ],
    options: [
      { value: 'recursive OFF', desc: 'Standard discovery — subdomains of the target domain only', time: '~30 sec/host', default: true },
      { value: 'recursive ON',  desc: 'Also enumerate subdomains of discovered subdomains. Slower but thorough for large orgs.', time: '~2 min/host' },
    ],
    finds: [
      'All subdomains of the target domain (passive, undetectable)',
      'Subdomains of subdomains (with recursive mode)',
      'Forgotten staging and development environments',
      'Internal tools accidentally exposed',
      'Third-party service integrations (mail.domain.com → SendGrid)',
    ],
    examples: [
      { severity: 'INFO', title: 'Subdomain Discovered: api.example.com'            },
      { severity: 'INFO', title: 'Subdomain Discovered: admin.example.com'          },
      { severity: 'INFO', title: 'Subdomain Discovered: dev-internal.example.com'   },
      { severity: 'INFO', title: '12 total subdomains discovered'                   },
    ],
    relatedIds: ['nmap', 'httpx', 'takeover', 'dns'],
  },

  dns: {
    id: 'dns', label: 'DNS Recon', cat: 'recon', speed: 'Fast',
    color: '#2dd4bf',
    tagline: 'Comprehensive DNS enumeration — all record types, zone transfers, CNAME chains, and email security records.',
    subtitle: 'DNS Enumeration & Analysis',
    description: [
      'DNS records reveal the full infrastructure behind a domain. A records show IP addresses. MX records show mail servers. CNAME records can reveal internal hostnames and third-party services. TXT records often contain sensitive configuration data. NS records reveal the DNS provider. Zone transfers (when allowed) can dump the entire DNS database.',
      'The DNS tool queries all standard record types and checks for zone transfer vulnerability — a misconfiguration that lets any client download the complete DNS zone file, revealing every hostname in the domain. It also validates SPF, DKIM, and DMARC email security records.',
    ],
    finds: [
      'All DNS record types (A, AAAA, MX, NS, TXT, CNAME, SOA, PTR)',
      'Zone transfer vulnerability (AXFR allowed)',
      'Wildcard DNS misconfiguration',
      'Dangling CNAME records pointing to unclaimed services',
      'Missing or misconfigured SPF records',
      'Internal hostnames leaked via DNS',
      'Third-party services revealed by CNAME chains',
    ],
    examples: [
      { severity: 'CRITICAL', title: 'DNS Zone Transfer Allowed — Full Zone Exposed'         },
      { severity: 'HIGH',     title: 'Wildcard DNS — All Subdomains Resolve to Same IP'      },
      { severity: 'HIGH',     title: 'Dangling CNAME — Points to Unclaimed Service'          },
      { severity: 'MEDIUM',   title: 'SPF Record Missing — Email Spoofing Risk'              },
    ],
    relatedIds: ['subfinder', 'dmarc', 'takeover'],
  },

  takeover: {
    id: 'takeover', label: 'Subdomain Takeover', cat: 'recon', speed: 'Fast',
    color: '#f43f5e',
    tagline: 'Detects dangling DNS records pointing to deleted or expired external services.',
    subtitle: 'Subdomain Takeover Detector',
    description: [
      'Subdomain takeover is a critical vulnerability where a DNS record (usually a CNAME) points to an external service — an S3 bucket, a GitHub Pages site, a Heroku app, a Fastly endpoint — that has since been deleted. An attacker can claim that external service and now controls what subdomain.example.com serves.',
      'This affects major organizations regularly. A deleted Heroku app, an archived GitHub Pages repository, an abandoned Azure endpoint — if the DNS record still points to it, the subdomain is vulnerable. This tool checks each target against dozens of known-vulnerable service fingerprints.',
    ],
    finds: [
      'Dangling CNAMEs to AWS S3 (unclaimed buckets)',
      'Dangling CNAMEs to GitHub Pages (deleted repositories)',
      'Dangling CNAMEs to Heroku (deleted apps)',
      'Dangling CNAMEs to Azure (deleted endpoints)',
      'Dangling CNAMEs to Fastly, Shopify, Zendesk, Ghost, and 50+ others',
    ],
    examples: [
      { severity: 'CRITICAL', title: 'Subdomain Takeover — shop.example.com → Shopify (unclaimed)'     },
      { severity: 'CRITICAL', title: 'Subdomain Takeover — docs.example.com → GitHub Pages (deleted)'  },
      { severity: 'HIGH',     title: 'Potential Takeover — assets.example.com → S3 (bucket deleted)'   },
      { severity: 'HIGH',     title: 'Potential Takeover — app.example.com → Heroku (app removed)'     },
    ],
    relatedIds: ['subfinder', 'dns'],
  },

  dmarc: {
    id: 'dmarc', label: 'DMARC Checker', cat: 'email', speed: 'Fast',
    color: '#38bdf8',
    tagline: 'Checks DMARC, SPF, and DKIM configuration — identifies email spoofing risk before attackers exploit it.',
    subtitle: 'Email Security Analyzer',
    description: [
      'Email spoofing is one of the most common attack vectors in phishing campaigns. Without DMARC, anyone can send emails that appear to come from your domain — your employees, your customers, your partners will see emails from you that you never sent.',
      'The DMARC tool checks three related email authentication standards: SPF (which mail servers are allowed to send from your domain), DKIM (email cryptographic signing), and DMARC (what to do with emails that fail SPF/DKIM — reject, quarantine, or do nothing). It also checks MX records to verify mail server configuration. A missing or permissive DMARC record is a direct spoofing risk.',
    ],
    finds: [
      'Missing DMARC record (anyone can spoof your domain)',
      'DMARC policy set to "none" (monitoring only, no protection)',
      'DMARC policy not enforced on all subdomains',
      'Missing SPF record',
      'SPF record with too many DNS lookups (fails RFC)',
      'Missing DKIM record',
      'Weak DMARC reporting configuration',
    ],
    examples: [
      { severity: 'CRITICAL', title: 'DMARC Missing — Domain Can Be Spoofed for Phishing'  },
      { severity: 'HIGH',     title: 'DMARC Policy: none — No Protection, Monitoring Only'  },
      { severity: 'HIGH',     title: 'SPF Record Missing — Any Server Can Spoof This Domain' },
      { severity: 'MEDIUM',   title: 'DMARC Subdomain Policy Not Enforced'                  },
    ],
    relatedIds: ['dns'],
  },

  wpscan: {
    id: 'wpscan', label: 'WPScan', cat: 'cms', speed: 'Slow',
    color: '#fb7185',
    tagline: 'WordPress-specific vulnerability scanner — plugins, themes, users, and core vulnerabilities.',
    subtitle: 'WordPress Security Scanner',
    description: [
      'WordPress powers 43% of all websites. It\'s also one of the most targeted CMSes because of its plugin ecosystem — thousands of third-party plugins with varying security quality. WPScan is the industry-standard WordPress vulnerability scanner, maintained by the WPScan team with a continuously updated vulnerability database.',
      'PTK runs wpscan against WordPress installations to enumerate plugins, themes, users, and configuration issues. It checks installed plugins and themes against a database of known CVEs. Three scan modes balance speed against coverage.',
    ],
    options: [
      { value: 'light',    desc: 'Fast check — plugin list, obvious issues',                      time: '~4 min/host'  },
      { value: 'standard', desc: 'Plugin + theme CVEs, user enumeration',                         time: '~5 min/host', default: true },
      { value: 'full',     desc: 'Aggressive plugin detection, all checks',                       time: '~8 min/host'  },
    ],
    finds: [
      'Vulnerable WordPress plugins (CVEs with CVSS scores)',
      'Vulnerable WordPress themes',
      'Outdated WordPress core version',
      'User enumeration via author pages',
      'XML-RPC endpoint exposed (brute force amplification)',
      'WordPress readme.html exposed (reveals exact version)',
      'Upload directory listing enabled',
      'Default admin username in use',
    ],
    examples: [
      { severity: 'CRITICAL', title: 'Contact Form 7 5.3.1 — CVE-2021-39659 SQL Injection'      },
      { severity: 'HIGH',     title: 'XML-RPC Enabled — Brute Force Amplification Risk'          },
      { severity: 'HIGH',     title: 'WordPress 6.1.0 — 3 Known Vulnerabilities (update to 6.4.3)'},
      { severity: 'MEDIUM',   title: 'readme.html Exposed — WordPress Version Disclosed'         },
    ],
    relatedIds: ['httpx', 'nuclei', 'nikto'],
  },
};

// ─────────────────────────────────────────────────────────────────────────────
// HELPERS
// ─────────────────────────────────────────────────────────────────────────────

const SEV_STYLE: Record<Severity, { bg: string; color: string; label: string }> = {
  CRITICAL: { bg: 'rgba(255,68,85,0.12)',  color: '#ff4455', label: 'CRITICAL' },
  HIGH:     { bg: 'rgba(255,136,0,0.12)',  color: '#ff8800', label: 'HIGH'     },
  MEDIUM:   { bg: 'rgba(255,200,0,0.12)',  color: '#ffc800', label: 'MEDIUM'   },
  LOW:      { bg: 'rgba(74,222,128,0.12)', color: '#4ade80', label: 'LOW'      },
  INFO:     { bg: 'rgba(96,165,250,0.12)', color: '#60a5fa', label: 'INFO'     },
};

const CAT_STYLE: Record<Cat, { bg: string; color: string }> = {
  network: { bg: 'rgba(0,255,136,0.1)',   color: '#00ff88' },
  web:     { bg: 'rgba(96,165,250,0.1)',  color: '#60a5fa' },
  recon:   { bg: 'rgba(255,200,0,0.1)',   color: '#ffc800' },
  email:   { bg: 'rgba(56,189,248,0.1)',  color: '#38bdf8' },
  cms:     { bg: 'rgba(251,113,133,0.1)', color: '#fb7185' },
};

const SPEED_STYLE: Record<Speed, { bg: string; color: string }> = {
  Fast:   { bg: 'rgba(74,222,128,0.1)',  color: '#4ade80' },
  Medium: { bg: 'rgba(255,200,0,0.1)',   color: '#ffc800' },
  Slow:   { bg: 'rgba(255,136,0,0.1)',   color: '#ff8800' },
};

const TOOL_LABELS: Record<string, string> = Object.fromEntries(
  Object.values(TOOLS).map(t => [t.id, t.label])
);

// ─────────────────────────────────────────────────────────────────────────────
// PAGE
// ─────────────────────────────────────────────────────────────────────────────

export default async function ToolPage({ params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  const tool = TOOLS[name];
  if (!tool) notFound();

  const catStyle   = CAT_STYLE[tool.cat];
  const speedStyle = SPEED_STYLE[tool.speed];

  return (
    <>
      <Nav />
      <div style={{ background: 'var(--mk-bg)', minHeight: '100vh', paddingTop: 60 }}>

        {/* ── Header ──────────────────────────────────────────────────────── */}
        <div style={{
          borderBottom: '1px solid var(--mk-border)',
          background: 'var(--mk-bg-card)',
        }}>
          <div className="mk-container" style={{ padding: '48px 32px 40px' }}>

            {/* Breadcrumb */}
            <div style={{
              fontFamily: 'var(--mk-mono)', fontSize: 12,
              color: 'var(--mk-text-dim)', marginBottom: 20,
              display: 'flex', alignItems: 'center', gap: 8,
            }}>
              <Link href="/#tools" style={{ color: 'var(--mk-text-dim)', textDecoration: 'none' }}>
                Tools
              </Link>
              <span>›</span>
              <span style={{ color: 'var(--mk-text-muted)' }}>{tool.label}</span>
            </div>

            {/* Badges */}
            <div style={{ display: 'flex', gap: 8, marginBottom: 20 }}>
              <span style={{
                fontFamily: 'var(--mk-mono)', fontSize: 10, fontWeight: 700,
                padding: '3px 10px', borderRadius: 2, letterSpacing: '0.1em',
                textTransform: 'uppercase',
                background: catStyle.bg, color: catStyle.color,
              }}>
                {tool.cat}
              </span>
              <span style={{
                fontFamily: 'var(--mk-mono)', fontSize: 10, fontWeight: 700,
                padding: '3px 10px', borderRadius: 2, letterSpacing: '0.1em',
                textTransform: 'uppercase',
                background: speedStyle.bg, color: speedStyle.color,
              }}>
                {tool.speed}
              </span>
            </div>

            {/* Title row */}
            <div style={{
              display: 'flex', alignItems: 'flex-start',
              justifyContent: 'space-between', gap: 24, flexWrap: 'wrap',
            }}>
              <div>
                <h1 style={{
                  fontFamily: 'var(--mk-mono)', fontSize: 'clamp(32px,4vw,48px)',
                  fontWeight: 700, color: tool.color,
                  letterSpacing: '-0.02em', lineHeight: 1.1, marginBottom: 8,
                }}>
                  {tool.label}
                </h1>
                <div style={{
                  fontFamily: 'var(--mk-mono)', fontSize: 13,
                  color: 'var(--mk-text-muted)', marginBottom: 14,
                }}>
                  {tool.subtitle}
                </div>
                <p style={{
                  fontSize: 16, color: 'var(--mk-text-muted)',
                  lineHeight: 1.6, maxWidth: 580,
                  fontStyle: 'italic',
                }}>
                  "{tool.tagline}"
                </p>
              </div>

              <Link href={`/register?redirect=/dashboard/scans/new?tools=${tool.id}`}
                style={{
                  display: 'inline-flex', alignItems: 'center', gap: 8,
                  fontFamily: 'var(--mk-mono)', fontSize: 13, fontWeight: 600,
                  background: 'var(--mk-accent)', color: '#000',
                  padding: '13px 24px', borderRadius: 3,
                  textDecoration: 'none', whiteSpace: 'nowrap',
                  flexShrink: 0,
                }}>
                ▶ Scan with {tool.label}
              </Link>
            </div>
          </div>
        </div>

        {/* ── Body ─────────────────────────────────────────────────────────── */}
        <div className="mk-container" style={{ padding: '60px 32px 80px' }}>
          <div style={{
            display: 'grid',
            gridTemplateColumns: '1fr 320px',
            gap: 60, alignItems: 'start',
          }}
            className="mk-tool-body"
          >
            {/* ── Left column ───────────────────────────────────────────── */}
            <div>

              {/* What it does */}
              <div style={{ marginBottom: 56 }}>
                <div style={{
                  fontFamily: 'var(--mk-mono)', fontSize: 11,
                  letterSpacing: '0.14em', color: 'var(--mk-accent)',
                  textTransform: 'uppercase', marginBottom: 16,
                  display: 'flex', alignItems: 'center', gap: 10,
                }}>
                  <span style={{ display: 'block', width: 18, height: 1, background: 'var(--mk-accent)' }} />
                  What it does
                </div>
                {tool.description.map((para, i) => (
                  <p key={i} style={{
                    fontSize: 15, color: 'var(--mk-text-muted)',
                    lineHeight: 1.8, marginBottom: 16,
                  }}>
                    {para}
                  </p>
                ))}
              </div>

              {/* Scan options */}
              {tool.options && tool.options.length > 0 && (
                <div style={{ marginBottom: 56 }}>
                  <div style={{
                    fontFamily: 'var(--mk-mono)', fontSize: 11,
                    letterSpacing: '0.14em', color: 'var(--mk-accent)',
                    textTransform: 'uppercase', marginBottom: 20,
                    display: 'flex', alignItems: 'center', gap: 10,
                  }}>
                    <span style={{ display: 'block', width: 18, height: 1, background: 'var(--mk-accent)' }} />
                    Scan options
                  </div>
                  <div style={{
                    background: 'var(--mk-bg-card)',
                    border: '1px solid var(--mk-border)',
                    borderRadius: 6, overflow: 'hidden',
                  }}>
                    {/* Table header */}
                    <div style={{
                      display: 'grid', gridTemplateColumns: '160px 1fr 100px',
                      padding: '10px 20px',
                      background: 'var(--mk-bg-elevated)',
                      borderBottom: '1px solid var(--mk-border)',
                      fontFamily: 'var(--mk-mono)', fontSize: 10,
                      color: 'var(--mk-text-dim)', letterSpacing: '0.1em',
                      textTransform: 'uppercase',
                    }}>
                      <span>Option</span>
                      <span>Description</span>
                      <span>Est. time</span>
                    </div>
                    {tool.options.map((opt, i) => (
                      <div key={i} style={{
                        display: 'grid', gridTemplateColumns: '160px 1fr 100px',
                        padding: '14px 20px',
                        borderBottom: i < (tool.options?.length ?? 0) - 1
                          ? '1px solid var(--mk-border-dim)' : 'none',
                        background: opt.default ? 'rgba(0,255,136,0.03)' : 'transparent',
                      }}>
                        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 8 }}>
                          <span style={{
                            fontFamily: 'var(--mk-mono)', fontSize: 12,
                            color: opt.default ? 'var(--mk-accent)' : 'var(--mk-text)',
                            fontWeight: opt.default ? 600 : 400,
                          }}>
                            {opt.value}
                          </span>
                          {opt.default && (
                            <span style={{
                              fontFamily: 'var(--mk-mono)', fontSize: 9,
                              background: 'rgba(0,255,136,0.12)', color: 'var(--mk-accent)',
                              padding: '1px 6px', borderRadius: 2,
                            }}>DEFAULT</span>
                          )}
                        </div>
                        <div>
                          <span style={{ fontSize: 13, color: 'var(--mk-text-muted)' }}>
                            {opt.desc}
                          </span>
                          {opt.note && (
                            <span style={{
                              display: 'inline-block', marginLeft: 8,
                              fontFamily: 'var(--mk-mono)', fontSize: 10,
                              background: 'rgba(255,136,0,0.1)', color: '#ff8800',
                              padding: '1px 6px', borderRadius: 2,
                            }}>
                              {opt.note}
                            </span>
                          )}
                        </div>
                        <span style={{
                          fontFamily: 'var(--mk-mono)', fontSize: 12,
                          color: 'var(--mk-text-dim)',
                        }}>
                          {opt.time}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Example findings */}
              <div style={{ marginBottom: 56 }}>
                <div style={{
                  fontFamily: 'var(--mk-mono)', fontSize: 11,
                  letterSpacing: '0.14em', color: 'var(--mk-accent)',
                  textTransform: 'uppercase', marginBottom: 20,
                  display: 'flex', alignItems: 'center', gap: 10,
                }}>
                  <span style={{ display: 'block', width: 18, height: 1, background: 'var(--mk-accent)' }} />
                  Example findings
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {tool.examples.map((ex, i) => {
                    const s = SEV_STYLE[ex.severity];
                    return (
                      <div key={i} style={{
                        display: 'flex', alignItems: 'center', gap: 12,
                        padding: '14px 16px',
                        background: 'var(--mk-bg-card)',
                        border: '1px solid var(--mk-border)',
                        borderLeft: `3px solid ${s.color}`,
                        borderRadius: '0 4px 4px 0',
                      }}>
                        <span style={{
                          fontFamily: 'var(--mk-mono)', fontSize: 9, fontWeight: 700,
                          padding: '3px 8px', borderRadius: 2,
                          background: s.bg, color: s.color,
                          letterSpacing: '0.08em', whiteSpace: 'nowrap',
                        }}>
                          {s.label}
                        </span>
                        <span style={{
                          fontSize: 14, color: 'var(--mk-text-muted)',
                          fontFamily: 'var(--mk-mono)',
                        }}>
                          {ex.title}
                        </span>
                        <span style={{
                          marginLeft: 'auto',
                          fontFamily: 'var(--mk-mono)', fontSize: 10,
                          color: tool.color,
                          background: `${tool.color}18`,
                          padding: '2px 8px', borderRadius: 2,
                        }}>
                          {tool.id}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Bottom nav */}
              <div style={{
                display: 'flex', alignItems: 'center',
                justifyContent: 'space-between',
                paddingTop: 32,
                borderTop: '1px solid var(--mk-border)',
                flexWrap: 'wrap', gap: 12,
              }}>
                <Link href="/#tools" style={{
                  fontFamily: 'var(--mk-mono)', fontSize: 13,
                  color: 'var(--mk-text-muted)', textDecoration: 'none',
                  display: 'flex', alignItems: 'center', gap: 6,
                }}>
                  ← Back to all tools
                </Link>
                <Link
                  href={`/register?redirect=/dashboard/scans/new?tools=${tool.id}`}
                  style={{
                    display: 'inline-flex', alignItems: 'center', gap: 8,
                    fontFamily: 'var(--mk-mono)', fontSize: 13, fontWeight: 600,
                    background: 'var(--mk-accent)', color: '#000',
                    padding: '11px 22px', borderRadius: 3, textDecoration: 'none',
                  }}>
                  ▶ Scan with {tool.label}
                </Link>
              </div>
            </div>

            {/* ── Right sidebar ─────────────────────────────────────────── */}
            <div style={{ position: 'sticky', top: 80 }}>

              {/* What it finds */}
              <div style={{
                background: 'var(--mk-bg-card)',
                border: '1px solid var(--mk-border)',
                borderRadius: 6, padding: '24px',
                marginBottom: 16,
              }}>
                <div style={{
                  fontFamily: 'var(--mk-mono)', fontSize: 11,
                  letterSpacing: '0.12em', color: 'var(--mk-accent)',
                  textTransform: 'uppercase', marginBottom: 16,
                }}>
                  What it finds
                </div>
                <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
                  {tool.finds.map((f, i) => (
                    <li key={i} style={{
                      fontFamily: 'var(--mk-mono)', fontSize: 12,
                      color: 'var(--mk-text-dim)', padding: '7px 0',
                      borderBottom: i < tool.finds.length - 1
                        ? '1px solid var(--mk-border-dim)' : 'none',
                      display: 'flex', alignItems: 'flex-start', gap: 8,
                      lineHeight: 1.5,
                    }}>
                      <span style={{ color: tool.color, flexShrink: 0, marginTop: 2 }}>▸</span>
                      {f}
                    </li>
                  ))}
                </ul>
              </div>

              {/* Works well with */}
              {tool.relatedIds.length > 0 && (
                <div style={{
                  background: 'var(--mk-bg-card)',
                  border: '1px solid var(--mk-border)',
                  borderRadius: 6, padding: '24px',
                }}>
                  <div style={{
                    fontFamily: 'var(--mk-mono)', fontSize: 11,
                    letterSpacing: '0.12em', color: 'var(--mk-accent)',
                    textTransform: 'uppercase', marginBottom: 16,
                  }}>
                    Works well with
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                    {tool.relatedIds.map(id => (
                      <Link key={id} href={`/tools/${id}`} style={{
                        fontFamily: 'var(--mk-mono)', fontSize: 12, fontWeight: 500,
                        padding: '6px 14px', borderRadius: 3,
                        background: 'var(--mk-bg-elevated)',
                        border: '1px solid var(--mk-border)',
                        color: 'var(--mk-text-muted)', textDecoration: 'none',
                        transition: 'all 0.15s',
                      }}>
                        {TOOL_LABELS[id] ?? id} →
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <Footer />

      <style>{`
        @media (max-width: 900px) {
          .mk-tool-body {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>
    </>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// STATIC PARAMS — pre-render all 13 tool pages at build time
// ─────────────────────────────────────────────────────────────────────────────

export function generateStaticParams() {
  return Object.keys(TOOLS).map(name => ({ name }));
}

export async function generateMetadata({ params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  const tool = TOOLS[name];
  if (!tool) return {};
  return {
    title: `${tool.label} — Pentoolkit`,
    description: tool.tagline,
  };
}