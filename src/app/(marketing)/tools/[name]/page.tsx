// src/app/(marketing)/tools/[name]/page.tsx
// Individual tool pages — static content, simple meaningful names, no auth required

import { notFound } from 'next/navigation';
import Link from 'next/link';
import Nav from '../../components/Nav';
import { Footer } from '../../components/Sections';

// ─────────────────────────────────────────────────────────────────────────────
// TYPES
// ─────────────────────────────────────────────────────────────────────────────

type Severity = 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW' | 'INFO';
type Speed    = 'Fast' | 'Medium' | 'Slow';
type Cat      = 'network' | 'web' | 'recon' | 'email' | 'cms' | 'intelligence';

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
  description: string[];
  options?:    ScanOption[];
  finds:       string[];
  examples:    ExampleFinding[];
  relatedIds:  string[];
}

// ─────────────────────────────────────────────────────────────────────────────
// CONTENT — Simple, Meaningful Names
// ─────────────────────────────────────────────────────────────────────────────

const TOOLS: Record<string, ToolPage> = {
  'port-scanner': {
    id: 'port-scanner',
    label: 'Port Scanner',
    cat: 'network',
    speed: 'Slow',
    color: '#60a5fa',
    tagline: 'High-speed network discovery, service fingerprinting, and attack surface mapping.',
    subtitle: 'Network Mapping & Open Port Scanner',
    description: [
      'Port Scanner is Pentoolkit\'s primary network discovery engine. It sends crafted probes to discover which ingress ports are open on a target, what services are running on those ports, and which versions of those services are installed. From a single IP address to a full /16 network range, Port Scanner gives you a complete picture of what\'s exposed.',
      'PTK exposes 10 different scan types — from a fast top-100-ports sweep to a deep full-port scan with script execution and OS detection. Each scan type produces structured findings with port numbers, service names, version strings, and CVE matches when a vulnerable version is detected.',
      'Use Port Scanner as the first tool on any new target. Its findings tell you what attack surface exists before running deeper tools like Vulnerability Scanner or Web Scanner.',
    ],
    options: [
      { value: 'fast',           desc: 'Top 100 most common ports, fast timing',       time: '~2 min/host'  },
      { value: 'short',          desc: 'Top 1000 ports + service/version detection',   time: '~5 min/host',  default: true },
      { value: 'deep',           desc: 'All 65535 ports, scripts, OS detection',       time: '~16 min/host' },
      { value: 'stealth',        desc: 'SYN scan — less likely to be logged',          time: '~3 min/host',  note: 'Requires root' },
      { value: 'decoy',          desc: 'Scan with randomized decoy IPs',               time: '~3 min/host',  note: 'Requires root' },
      { value: 'udp',            desc: 'UDP port scan (often skipped, very valuable)', time: '~10 min/host', note: 'Requires root' },
      { value: 'version-intense',desc: 'Full version detection intensity',             time: '~8 min/host'  },
      { value: 'script-vuln',    desc: 'Run vulnerability scripts on open ports',       time: '~10 min/host' },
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
    relatedIds: ['http-prober', 'vulnerability-scanner', 'subdomain-scanner'],
  },

  'ssl-tls-scanner': {
    id: 'ssl-tls-scanner',
    label: 'SSL/TLS Scanner',
    cat: 'network',
    speed: 'Medium',
    color: '#34d399',
    tagline: 'Deep SSL/TLS inspection — certificates, cipher suites, protocol versions, and known weaknesses.',
    subtitle: 'SSL/TLS & Cipher Suite Analyzer',
    description: [
      'TLS misconfigurations are among the most common and overlooked security issues. Expired certificates break user trust. Weak cipher suites allow decryption of traffic. Old protocol versions (SSLv3, TLS 1.0) have known vulnerabilities that make connections attackable.',
      'SSL/TLS Scanner performs a comprehensive cryptographic assessment: it checks certificate validity and expiry, enumerates the full cipher suite list, identifies deprecated protocol versions, and checks for known weaknesses like BEAST, POODLE, HEARTBLEED, and ROBOT. With cipher enumeration enabled, it tests each cipher individually for compliance.',
    ],
    options: [
      { value: 'enumerate_ciphers ON', desc: 'Test every cipher suite individually for full cipher inventory. Required for PCI-DSS compliance checks.', time: '~60 sec/host', default: true },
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
    relatedIds: ['security-headers', 'http-prober'],
  },

  'vulnerability-scanner': {
    id: 'vulnerability-scanner',
    label: 'Vulnerability Scanner',
    cat: 'web',
    speed: 'Slow',
    color: '#f87171',
    tagline: '7,000+ signatures scanning for CVEs, misconfigs, exposed panels, and default credentials.',
    subtitle: 'Template-Based Vulnerability Assessment Engine',
    description: [
      'Vulnerability Scanner is Pentoolkit\'s flagship vulnerability assessment engine, powered by 7,000+ updated security definitions. Each definition evaluates specific exposure vectors — zero-day CVEs, cloud misconfigurations, exposed administrative panels, and default credentials.',
      'PTK runs Vulnerability Scanner with automated rate-limiting and smart concurrency across your targets. You can filter by severity (only run critical and high templates, skip info) and set a rate limit to avoid overwhelming the target or triggering WAFs.',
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
    relatedIds: ['http-prober', 'port-scanner', 'subdomain-scanner'],
  },

  'web-scanner': {
    id: 'web-scanner',
    label: 'Web Scanner',
    cat: 'web',
    speed: 'Slow',
    color: '#fbbf24',
    tagline: 'Web server misconfiguration scanner — dangerous files, outdated software, and known vulnerabilities.',
    subtitle: 'Web Server & Misconfiguration Scanner',
    description: [
      'Web Scanner focuses specifically on web server misconfigurations that are commonly overlooked: test files left in production, backup files containing source code, outdated server software, dangerous HTTP methods enabled, and information leakage in headers and error pages.',
      'Unlike template-based tools, Web Scanner uses a comprehensive database of known bad patterns and dangerous paths. It checks thousands of potential issues in a systematic way. Three scan modes let you balance speed against coverage.',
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
    relatedIds: ['http-prober', 'security-headers', 'vulnerability-scanner'],
  },

  'http-prober': {
    id: 'http-prober',
    label: 'HTTP Prober',
    cat: 'web',
    speed: 'Fast',
    color: '#a78bfa',
    tagline: 'Fast HTTP/HTTPS prober — discover live hosts, technologies, redirects, and response details.',
    subtitle: 'HTTP Probing & Technology Fingerprinting',
    description: [
      'HTTP Prober is the essential first step before running any deeper web scanner. It probes each target over HTTP and HTTPS, determines if the host is alive and responding, and collects a wealth of information from the response: status codes, titles, content-type, server headers, redirect chains, content length, and detected technologies.',
      'For bulk scanning scenarios, running HTTP Prober first across all discovered subdomains tells you which ones are live HTTP services worth scanning further. Dead hosts, HTTPS redirects, and parked domains are identified immediately — saving hours of scanner time on targets that aren\'t real web applications.',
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
    relatedIds: ['port-scanner', 'vulnerability-scanner', 'subdomain-scanner', 'security-headers'],
  },

  'waf-detector': {
    id: 'waf-detector',
    label: 'WAF Detector',
    cat: 'web',
    speed: 'Fast',
    color: '#fb923c',
    tagline: 'Detects WAF presence and identifies the vendor — Cloudflare, AWS WAF, Akamai, and 180+ others.',
    subtitle: 'Web Application Firewall Detector',
    description: [
      'Before running active scans against a target, knowing whether it\'s protected by a WAF helps plan the assessment. A WAF may block or alert on aggressive scanning, rate-limit requests, or return misleading responses. Some WAFs also indicate a higher-value target worth deeper investigation.',
      'PTK evaluates response patterns against signatures for 180+ commercial providers — Cloudflare, AWS WAF, Akamai, Imperva, F5 BIG-IP, and others. Zero setup required — it executes in seconds and gives you an immediate posture reading.',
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
    relatedIds: ['http-prober', 'vulnerability-scanner', 'web-scanner'],
  },

  'security-headers': {
    id: 'security-headers',
    label: 'Security Headers',
    cat: 'web',
    speed: 'Fast',
    color: '#818cf8',
    tagline: 'Checks every security header against best practices — CSP, HSTS, X-Frame-Options, and more.',
    subtitle: 'HTTP Security Headers Grader',
    description: [
      'HTTP security headers are the browser\'s first line of defense against attacks like clickjacking, cross-site scripting, and protocol downgrade. They\'re also one of the most commonly misconfigured and overlooked security controls. A missing Content-Security-Policy header enables XSS. A missing X-Frame-Options header enables clickjacking. Missing HSTS allows attackers to force HTTP connections.',
      'Security Headers fetches each target and grades every security header against OWASP and industry best practices. Missing headers, misconfigured values, and dangerous settings all become findings with clear severity ratings.',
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
    relatedIds: ['http-prober', 'cors-scanner', 'ssl-tls-scanner'],
  },

  'cors-scanner': {
    id: 'cors-scanner',
    label: 'CORS Scanner',
    cat: 'web',
    speed: 'Fast',
    color: '#22d3ee',
    tagline: 'Tests for CORS misconfigurations that allow malicious sites to read your API responses.',
    subtitle: 'Cross-Origin Resource Sharing Analyzer',
    description: [
      'CORS (Cross-Origin Resource Sharing) controls which websites are allowed to make cross-origin requests to your API. A misconfigured CORS policy can allow any website on the internet to make authenticated requests to your API and read the responses — effectively allowing attackers to steal data from your users.',
      'The most dangerous misconfigurations are: allowing all origins with credentials, reflecting the request\'s Origin header back without validation, and allowing null origins. CORS Scanner sends targeted requests that test for these patterns specifically.',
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
    relatedIds: ['security-headers', 'http-prober', 'vulnerability-scanner'],
  },

  'subdomain-scanner': {
    id: 'subdomain-scanner',
    label: 'Subdomain Scanner',
    cat: 'recon',
    speed: 'Medium',
    color: '#4ade80',
    tagline: 'Passive subdomain discovery from 40+ sources — Certificate Transparency, DNS records, and search engines.',
    subtitle: 'Passive Attack Surface Reconnaissance Engine',
    description: [
      'The attack surface of an organization is almost always larger than anyone knows. Production subdomains, forgotten staging environments, internal tools accidentally exposed, old services left running — Subdomain Scanner finds them all using passive sources that require no active scanning of the target.',
      'Subdomain Scanner queries 40+ passive intelligence sources simultaneously: Certificate Transparency logs (every SSL cert ever issued is public), DNS enumeration datasets, passive DNS databases, search engine indices, and OSINT telemetry. Because it\'s entirely passive, it\'s undetectable — no requests are sent to the target itself.',
      'The optional recursive setting runs Subdomain Scanner on every discovered subdomain, revealing the full depth of the subdomain tree. This is essential for large organizations where api.internal.example.com might be more interesting than api.example.com.',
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
    relatedIds: ['port-scanner', 'http-prober', 'subdomain-takeover', 'dns-scanner'],
  },

  'dns-scanner': {
    id: 'dns-scanner',
    label: 'DNS Scanner',
    cat: 'recon',
    speed: 'Fast',
    color: '#2dd4bf',
    tagline: 'Comprehensive DNS enumeration — all record types, zone transfers, CNAME chains, and email security records.',
    subtitle: 'DNS Enumeration & Zone Analysis',
    description: [
      'DNS records reveal the full infrastructure behind a domain. A records show IP addresses. MX records show mail servers. CNAME records can reveal internal hostnames and third-party services. TXT records often contain sensitive configuration data. NS records reveal the DNS provider. Zone transfers (when allowed) can dump the entire DNS database.',
      'The DNS Scanner queries all standard record types and checks for zone transfer vulnerability — a misconfiguration that lets any client download the complete DNS zone file, revealing every hostname in the domain. It also validates SPF, DKIM, and DMARC email security records.',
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
    relatedIds: ['subdomain-scanner', 'email-security', 'subdomain-takeover'],
  },

  'subdomain-takeover': {
    id: 'subdomain-takeover',
    label: 'Subdomain Takeover',
    cat: 'recon',
    speed: 'Fast',
    color: '#f43f5e',
    tagline: 'Detects dangling DNS records pointing to deleted or expired external services.',
    subtitle: 'Subdomain Takeover Detector',
    description: [
      'Subdomain takeover is a critical vulnerability where a DNS record (usually a CNAME) points to an external service — an S3 bucket, a GitHub Pages site, a Heroku app, a Fastly endpoint — that has since been deleted. An attacker can claim that external service and now controls what subdomain.example.com serves.',
      'This affects major organizations regularly. A deleted Heroku app, an archived GitHub Pages repository, an abandoned Azure endpoint — if the DNS record still points to it, the subdomain is vulnerable. Subdomain Takeover checks each target against dozens of known-vulnerable service fingerprints.',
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
    relatedIds: ['subdomain-scanner', 'dns-scanner'],
  },

  'email-security': {
    id: 'email-security',
    label: 'Email Security',
    cat: 'email',
    speed: 'Fast',
    color: '#38bdf8',
    tagline: 'Checks DMARC, SPF, and DKIM configuration — identifies email spoofing risk before attackers exploit it.',
    subtitle: 'Email Security & Spoofing Defense',
    description: [
      'Email spoofing is one of the most common attack vectors in phishing campaigns. Without DMARC, anyone can send emails that appear to come from your domain — your employees, your customers, your partners will see emails from you that you never sent.',
      'Email Security evaluates three related email authentication standards: SPF (which mail servers are allowed to send from your domain), DKIM (email cryptographic signing), and DMARC (what to do with emails that fail SPF/DKIM — reject, quarantine, or do nothing). It also checks MX records to verify mail server configuration. A missing or permissive DMARC record is a direct spoofing risk.',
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
    relatedIds: ['dns-scanner'],
  },

  'wordpress-scanner': {
    id: 'wordpress-scanner',
    label: 'WordPress Scanner',
    cat: 'cms',
    speed: 'Slow',
    color: '#fb7185',
    tagline: 'CMS-specific vulnerability scanner — plugins, themes, users, and core vulnerabilities.',
    subtitle: 'WordPress Vulnerability & Plugin Scanner',
    description: [
      'Content Management Systems power over 40% of all public websites. They are heavily targeted because of third-party plugin ecosystems. WordPress Scanner is Pentoolkit\'s dedicated CMS security engine with continuously updated vulnerability signatures.',
      'PTK runs WordPress Scanner against installations to enumerate plugins, themes, active user accounts, and configuration issues. It cross-references installed components against known CVE databases. Three scan modes balance speed against depth.',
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
    relatedIds: ['http-prober', 'vulnerability-scanner', 'web-scanner'],
  },

  'xss-scanner': {
    id: 'xss-scanner',
    label: 'XSS Scanner',
    cat: 'web',
    speed: 'Medium',
    color: '#f43f5e',
    tagline: 'Blazing fast parameter analysis and XSS scanner with DOM, reflected, and blind verification.',
    subtitle: 'Cross-Site Scripting (XSS) Parameter Scanner',
    description: [
      'Cross-Site Scripting (XSS) remains one of the most common and damaging web application vulnerabilities. XSS Scanner is an advanced parameter analysis and dedicated injection engine. It parses endpoints, discovers hidden query and body parameters, and executes contextual payload tests to confirm exploitability without manual intervention.',
      'Unlike naive regex scanners, XSS Scanner tests the DOM execution context, checks for HTML entity encoding bypasses, detects filter behavior, and validates whether payloads actually trigger in modern browser runtimes. It handles reflected XSS, stored injection points, and client-side DOM vulnerabilities with minimal false positives.',
      'XSS Scanner works seamlessly when paired with HTTP Prober for live URL discovery and Vulnerability Scanner for broad CVE template coverage. It dives deep into input parameters to verify if user-supplied input can break out of JavaScript or HTML tags.',
    ],
    options: [
      { value: 'standard', desc: 'Standard parameter discovery with reflected payload verification', time: '~3 min/host', default: true },
      { value: 'deep-dom', desc: 'Comprehensive DOM-based XSS analysis with browser execution context', time: '~6 min/host' },
      { value: 'aggressive', desc: 'Intense payload mutation with WAF bypass heuristics', time: '~10 min/host' },
    ],
    finds: [
      'Reflected XSS in URL parameters and HTTP headers',
      'DOM-based XSS via source-to-sink data flows',
      'Stored XSS injection candidates',
      'Hidden parameter discovery (mining unspoken parameters)',
      'WAF evasion and filter bypass opportunities',
      'HTML entity encoding flaws and context escapes',
    ],
    examples: [
      { severity: 'CRITICAL', title: 'Reflected XSS on /search?q= — Unsanitized User Input' },
      { severity: 'HIGH',     title: 'DOM XSS via location.hash into innerHTML Sink' },
      { severity: 'HIGH',     title: 'Hidden Parameter Discovered: debug_redirect= (XSS Possible)' },
      { severity: 'MEDIUM',   title: 'WAF Filter Bypass — Unicode Encoding Bypasses Script Filter' },
    ],
    relatedIds: ['vulnerability-scanner', 'web-scanner', 'waf-detector', 'http-prober'],
  },

  'tech-detector': {
    id: 'tech-detector',
    label: 'Tech Detector',
    cat: 'web',
    speed: 'Fast',
    color: '#8b5cf6',
    tagline: 'Web framework and technology fingerprinter identifying CMSs, libraries, server software, and widgets.',
    subtitle: 'Web Technology Fingerprinting Engine',
    description: [
      'Tech Detector identifies websites and their underlying technology stacks. It recognizes over 1,800 different web components, including Content Management Systems, frontend frameworks, JavaScript libraries, web servers, and framework versions.',
      'Tech Detector combines passive inspection of response headers, cookies, and HTML meta tags with targeted heuristic probes. It uncovers software versions that are vulnerable to known CVEs, identifies obscure internal frameworks, and surfaces misconfigured development libraries.',
      'Use Tech Detector immediately after discovering live HTTP services to map what tech stack powers each host. This informs which specialized scanners should run next.',
    ],
    options: [
      { value: 'stealthy', desc: 'Passive inspection — headers and HTML body inspection only', time: '~15 sec/host', default: true },
      { value: 'aggressive', desc: 'Active plugin querying for precise framework and plugin versioning', time: '~45 sec/host' },
    ],
    finds: [
      'Content Management Systems and core versions (WordPress, Drupal, Shopify)',
      'Frontend and backend frameworks (React, Next.js, Django, Laravel, Spring)',
      'JavaScript libraries with known CVEs (outdated jQuery, Lodash, Angular)',
      'Web server software and operating systems (nginx, Apache, IIS, Ubuntu)',
      'Security headers, tracking scripts, and analytics IDs',
      'Embedded devices, cameras, and IoT management panels',
    ],
    examples: [
      { severity: 'HIGH',   title: 'jQuery 1.12.4 Detected — Known Prototype Pollution Vulnerabilities' },
      { severity: 'MEDIUM', title: 'Outdated PHP 7.3.20 Detected via X-Powered-By Header' },
      { severity: 'LOW',    title: 'Drupal 8.9.0 Detected — Supported Upgrade Path Available' },
      { severity: 'INFO',   title: 'Next.js Frontend with AWS CloudFront CDN Identified' },
    ],
    relatedIds: ['http-prober', 'waf-detector', 'web-scanner', 'wordpress-scanner'],
  },

  'network-intel': {
    id: 'network-intel',
    label: 'Network Intel',
    cat: 'intelligence',
    speed: 'Fast',
    color: '#0ea5e9',
    tagline: 'Passive internet-wide service intelligence — historical banners, open services, and past exposures.',
    subtitle: 'OSINT & Internet-Wide Scanner Intelligence',
    description: [
      'Network Intel continuously monitors the public IPv4 space and maintains an authoritative record of services, daemons, databases, and assets exposed to the public internet.',
      'Pentoolkit integrates Network Intel passively: it queries threat intelligence repositories for historical port data, service banners, and known vulnerabilities associated with your targets. Because this queries existing indices, zero packets or probes are sent to your target server, making it completely undetectable.',
      'Network Intel frequently reveals forgotten services that were online during past months, test databases exposed on non-standard ports (e.g. Redis on 6379, Elasticsearch on 9200), and legacy IP addresses associated with your organization.',
    ],
    finds: [
      'Historical open ports and service banners without active traffic',
      'Exposed databases (MongoDB, Elasticsearch, Redis, PostgreSQL)',
      'Industrial control systems and IoT devices on organization IP ranges',
      'Past CVE vulnerabilities mapped to detected banners',
      'Geographic location, autonomous system numbers (ASN), and ISP details',
      'SSL certificates historically hosted on the target IP',
    ],
    examples: [
      { severity: 'CRITICAL', title: 'Exposed Elasticsearch on Port 9200 Without Authentication (Historical)' },
      { severity: 'HIGH',     title: 'RDP Port 3389 Exposed to Public Internet in Telemetry' },
      { severity: 'MEDIUM',   title: 'Historical CVE-2020-0796 (SMBGhost) Flagged on Host IP' },
      { severity: 'INFO',     title: 'ASN 16509 (Amazon AWS) — 4 Historical Open Services Cataloged' },
    ],
    relatedIds: ['cert-intel', 'port-scanner', 'ip-reputation'],
  },

  'cert-intel': {
    id: 'cert-intel',
    label: 'Certificate Intel',
    cat: 'intelligence',
    speed: 'Fast',
    color: '#06b6d4',
    tagline: 'Comprehensive certificate and attack surface intelligence from continuous internet scans.',
    subtitle: 'Certificate Transparency & Origin Intelligence',
    description: [
      'Certificate Intel aggregates Certificate Transparency logs and global internet telemetry to provide a comprehensive, structured map of internet hosts and certificates. It is one of the premier data sources for attack surface discovery and cloud asset identification.',
      'Pentoolkit leverages Certificate Intel to uncover origin IP addresses hidden behind CDNs (like Cloudflare or Akamai), locate forgotten cloud assets in AWS, Azure, or GCP, and audit certificate validity across all subdomains. Queries are completely passive and leave zero footprint on the target.',
      'Certificate Intel is especially valuable for finding "Shadow IT" — subdomains and web endpoints created by internal development teams that were never registered with the main security team.',
    ],
    finds: [
      'Origin IP addresses bypassing Cloudflare/WAF protections via certificate match',
      'Full Certificate Transparency history and expired cert chains',
      'Unmapped cloud assets across AWS, Google Cloud, and Azure',
      'Cryptographic configuration issues and weak key lengths',
      'Exposed administration panels on secondary ports',
    ],
    examples: [
      { severity: 'CRITICAL', title: 'Origin IP Discovered via TLS Certificate — Bypasses Cloudflare WAF' },
      { severity: 'HIGH',     title: 'Staging Server Certificate Found with Internal Wildcard SAN' },
      { severity: 'MEDIUM',   title: 'Deprecated TLS 1.0 Negotiated on Port 8443' },
      { severity: 'INFO',     title: 'Certificate Intel Indexed 8 Valid Certificates for Target Domain' },
    ],
    relatedIds: ['network-intel', 'ssl-tls-scanner', 'subdomain-scanner'],
  },

  'ip-reputation': {
    id: 'ip-reputation',
    label: 'IP Reputation',
    cat: 'intelligence',
    speed: 'Fast',
    color: '#f59e0b',
    tagline: 'Crowdsourced IP reputation and malicious activity verification across global threat feeds.',
    subtitle: 'IP Threat & Abuse History Analyzer',
    description: [
      'IP Reputation checks global threat repositories to report IP addresses associated with malicious activity, including brute-force login attempts, spamming, DDoS attacks, port scanning, and malware distribution.',
      'When you scan a target, Pentoolkit resolves its IP infrastructure and checks IP Reputation for abuse confidence scores, historical attack reports, reported categories (SSH brute-force, web scrapers, exploits), and country of origin. This identifies whether your target shares an IP with bad actors or has been compromised in the past.',
      'For defenders, checking IP reputation confirms whether your IP is blacklisted by enterprise firewalls or spam monitors, preventing legitimate communication from being dropped.',
    ],
    finds: [
      'Abuse confidence score (0% to 100% risk rating)',
      'Total number of malicious incident reports filed against the IP',
      'Reported attack categories (DDoS, SSH Brute Force, Web Attacks, Spam)',
      'ISP, reverse DNS hostname, and country geolocation',
      'Shared hosting risk (co-located malicious tenants)',
    ],
    examples: [
      { severity: 'HIGH',   title: 'Target IP Has 82% Abuse Confidence Score — 140+ Attack Reports' },
      { severity: 'MEDIUM', title: 'Target IP Reported for SSH Brute-Force Activity Within Last 30 Days' },
      { severity: 'LOW',    title: 'Shared Hosting IP — 15 Other Domains Co-Located on Node' },
      { severity: 'INFO',   title: 'Abuse Confidence Score: 0% — Clean IP Reputation Verified' },
    ],
    relatedIds: ['threat-lookup', 'network-intel', 'dns-scanner'],
  },

  'threat-lookup': {
    id: 'threat-lookup',
    label: 'Threat Lookup',
    cat: 'intelligence',
    speed: 'Fast',
    color: '#3b82f6',
    tagline: 'Multisource domain, URL, and IP reputation lookup aggregating 70+ security vendors.',
    subtitle: 'Global Threat Intelligence Aggregator',
    description: [
      'Threat Lookup aggregates intelligence from over 70 leading security vendors, website scanners, and threat intelligence feeds. It provides an authoritative assessment of whether a domain or IP has hosted malware or phishing campaigns.',
      'Pentoolkit queries Threat Lookup passively to verify your attack surface against global blacklists. If an old subdomain or client target has been hijacked for phishing or blacklisted by antivirus vendors, Pentoolkit alerts you immediately.',
      'This intelligence is critical for brand protection, ensuring your subdomains do not appear on browser warning screens (e.g. "Deceptive site ahead") which can devastate user trust and SEO rankings.',
    ],
    finds: [
      'Blacklist flags across 70+ security vendors',
      'Malware distribution history and associated malicious hashes',
      'Phishing and social engineering flags',
      'Passive DNS historical resolutions',
      'Category classifications (Malicious, Suspicious, Clean)',
    ],
    examples: [
      { severity: 'CRITICAL', title: 'Subdomain Flagged as Malicious by 6 Security Vendors (Phishing)' },
      { severity: 'HIGH',     title: 'Historical Malware Binary Associated with Domain URL Path' },
      { severity: 'MEDIUM',   title: 'Google Safe Browsing Flagged Suspicious Redirection' },
      { severity: 'INFO',     title: '0/72 Detections — Clean Global Vendor Reputation' },
    ],
    relatedIds: ['ip-reputation', 'cert-intel', 'dns-scanner'],
  },

  'breach-monitor': {
    id: 'breach-monitor',
    label: 'Breach Monitor',
    cat: 'intelligence',
    speed: 'Fast',
    color: '#a855f7',
    tagline: 'Dark web and data breach exposure checks detecting corporate email and domain compromises.',
    subtitle: 'Credential Exposure & Dark Web Breach Monitor',
    description: [
      'Data breaches expose billions of corporate credentials every year. Attackers use breached credentials to stage credential-stuffing attacks against internal VPNs, SSO portals, and cloud dashboards.',
      'Pentoolkit\'s Breach Monitor engine passively checks your corporate domain against aggregated breach databases and dark web leak repositories. It identifies which company email addresses have been exposed in public breaches, which breach events occurred, and what data types (plaintext passwords, password hashes, phone numbers) were leaked.',
      'Zero sensitive information is required — you never supply passwords. The scan operates purely by checking domain associations, helping security teams enforce password resets before attackers leverage leaked credentials.',
    ],
    finds: [
      'Exposed employee email addresses associated with the domain',
      'Breach event names, dates, and severity classifications',
      'Exposed data types (passwords, hashes, PII, financial details)',
      'Password reuse vulnerability indicators across corporate accounts',
      'Pastebin and dark web forum leak mentions',
    ],
    examples: [
      { severity: 'CRITICAL', title: '14 Corporate Email Accounts Leaked with Plaintext Passwords in Public Breach' },
      { severity: 'HIGH',     title: 'Executive Email Account Found in Dark Web Combo List' },
      { severity: 'MEDIUM',   title: '28 Email Addresses Exposed in Marketing Provider Breach (No Passwords)' },
      { severity: 'INFO',     title: 'Domain Checked Against 450+ Breach Sources — No Critical Leaks Found' },
    ],
    relatedIds: ['email-security', 'dns-scanner', 'network-intel'],
  },
};

// ─────────────────────────────────────────────────────────────────────────────
// ALIAS MAPPING — Backward Compatibility for CLI/legacy paths
// ─────────────────────────────────────────────────────────────────────────────

const ALIASES: Record<string, string> = {
  nmap:             'port-scanner',
  portscanner:      'port-scanner',
  nuclei:           'vulnerability-scanner',
  vulnscanner:      'vulnerability-scanner',
  nikto:            'web-scanner',
  webscanner:       'web-scanner',
  webaudit:         'web-scanner',
  subfinder:        'subdomain-scanner',
  subdomainscanner: 'subdomain-scanner',
  httpx:            'http-prober',
  httpprobe:        'http-prober',
  tlsinfo:          'ssl-tls-scanner',
  tls:              'ssl-tls-scanner',
  waf:              'waf-detector',
  headers:          'security-headers',
  cors:             'cors-scanner',
  dns:              'dns-scanner',
  takeover:         'subdomain-takeover',
  dmarc:            'email-security',
  email_headers:    'email-security',
  'email-headers':  'email-security',
  wpscan:           'wordpress-scanner',
  dalfox:           'xss-scanner',
  whatweb:          'tech-detector',
  shodan:           'network-intel',
  censys:           'cert-intel',
  abuseipdb:        'ip-reputation',
  virustotal:       'threat-lookup',
  xon:              'breach-monitor',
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
  network:      { bg: 'rgba(0,255,136,0.1)',   color: '#00ff88' },
  web:          { bg: 'rgba(96,165,250,0.1)',  color: '#60a5fa' },
  recon:        { bg: 'rgba(255,200,0,0.1)',   color: '#ffc800' },
  email:        { bg: 'rgba(56,189,248,0.1)',  color: '#38bdf8' },
  cms:          { bg: 'rgba(251,113,133,0.1)', color: '#fb7185' },
  intelligence: { bg: 'rgba(14,165,233,0.1)',  color: '#0ea5e9' },
};

const SPEED_STYLE: Record<Speed, { bg: string; color: string }> = {
  Fast:   { bg: 'rgba(74,222,128,0.1)',  color: '#4ade80' },
  Medium: { bg: 'rgba(255,200,0,0.1)',   color: '#ffc800' },
  Slow:   { bg: 'rgba(255,136,0,0.1)',   color: '#ff8800' },
};

const TOOL_LABELS: Record<string, string> = {
  ...Object.fromEntries(Object.values(TOOLS).map(t => [t.id, t.label])),
  ...Object.fromEntries(Object.entries(ALIASES).map(([alias, targetId]) => [alias, TOOLS[targetId]?.label ?? alias])),
};

// ─────────────────────────────────────────────────────────────────────────────
// PAGE
// ─────────────────────────────────────────────────────────────────────────────

export default async function ToolPage({ params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  const resolvedId = ALIASES[name] ?? name;
  const tool = TOOLS[resolvedId];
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
                  background: 'var(--mk-accent)', color: '#fff',
                  padding: '13px 24px', borderRadius: 6,
                  textDecoration: 'none', whiteSpace: 'nowrap',
                  flexShrink: 0,
                  boxShadow: '0 2px 8px rgba(99,102,241,0.25)',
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
              {/* Overview */}
              <div style={{ marginBottom: 48 }}>
                <div style={{
                  fontFamily: 'var(--mk-mono)', fontSize: 11,
                  letterSpacing: '0.12em', color: 'var(--mk-accent)',
                  textTransform: 'uppercase', marginBottom: 16,
                  display: 'flex', alignItems: 'center', gap: 10,
                }}>
                  <span style={{ display: 'block', width: 18, height: 1, background: 'var(--mk-accent)' }} />
                  Overview
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                  {tool.description.map((p, i) => (
                    <p key={i} style={{
                      fontSize: 15, color: 'var(--mk-text-muted)',
                      lineHeight: 1.75, margin: 0,
                    }}>
                      {p}
                    </p>
                  ))}
                </div>
              </div>

              {/* Options */}
              {tool.options && tool.options.length > 0 && (
                <div style={{ marginBottom: 48 }}>
                  <div style={{
                    fontFamily: 'var(--mk-mono)', fontSize: 11,
                    letterSpacing: '0.12em', color: 'var(--mk-accent)',
                    textTransform: 'uppercase', marginBottom: 16,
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
                        background: opt.default ? 'rgba(99,102,241,0.04)' : 'transparent',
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
                              background: 'rgba(99,102,241,0.12)', color: 'var(--mk-accent)',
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
                          fontFamily: 'var(--mk-mono)', fontSize: 11,
                          color: 'var(--mk-text-dim)', textAlign: 'right',
                        }}>
                          {opt.time}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Example findings */}
              <div>
                <div style={{
                  fontFamily: 'var(--mk-mono)', fontSize: 11,
                  letterSpacing: '0.12em', color: 'var(--mk-accent)',
                  textTransform: 'uppercase', marginBottom: 16,
                  display: 'flex', alignItems: 'center', gap: 10,
                }}>
                  <span style={{ display: 'block', width: 18, height: 1, background: 'var(--mk-accent)' }} />
                  Example findings
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {tool.examples.map((ex, i) => {
                    const sev = SEV_STYLE[ex.severity];
                    return (
                      <div key={i} style={{
                        display: 'flex', alignItems: 'center', gap: 12,
                        padding: '12px 16px',
                        background: 'var(--mk-bg-card)',
                        border: '1px solid var(--mk-border)',
                        borderRadius: 6,
                      }}>
                        <span style={{
                          fontFamily: 'var(--mk-mono)', fontSize: 10, fontWeight: 700,
                          padding: '2px 8px', borderRadius: 2,
                          background: sev.bg, color: sev.color,
                          letterSpacing: '0.08em', flexShrink: 0,
                        }}>
                          {sev.label}
                        </span>
                        <span style={{
                          fontFamily: 'var(--mk-mono)', fontSize: 13,
                          color: 'var(--mk-text)',
                        }}>
                          {ex.title}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* ── Right column / sidebar ─────────────────────────────────── */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 32 }}>

              {/* What it discovers */}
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
                  What it discovers
                </div>
                <ul style={{
                  listStyle: 'none', margin: 0, padding: 0,
                  display: 'flex', flexDirection: 'column', gap: 10,
                }}>
                  {tool.finds.map((f, i) => (
                    <li key={i} style={{
                      display: 'flex', alignItems: 'flex-start', gap: 8,
                      fontSize: 13, color: 'var(--mk-text-muted)',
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
                        padding: '6px 14px', borderRadius: 4,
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
// STATIC PARAMS — Pre-render all canonical names and legacy alias paths
// ─────────────────────────────────────────────────────────────────────────────

export function generateStaticParams() {
  const canonical = Object.keys(TOOLS);
  const aliases   = Object.keys(ALIASES);
  return Array.from(new Set([...canonical, ...aliases])).map(name => ({ name }));
}

export async function generateMetadata({ params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  const resolvedId = ALIASES[name] ?? name;
  const tool = TOOLS[resolvedId];
  if (!tool) return {};
  return {
    title: `${tool.label} — Pentoolkit`,
    description: tool.tagline,
  };
}
