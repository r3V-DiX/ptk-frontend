import type { Finding } from '@/features/findings/services/findings.service';

export interface ReferenceItem {
  id: string;
  title: string;
  url: string;
  category: 'advisory' | 'knowledge' | 'asset' | 'standard';
  badge: string;
  badgeColor?: { text: string; bg: string; border: string };
  description?: string;
  hostname?: string;
}

export function extractReferencesAndResources(finding: Finding): ReferenceItem[] {
  const items: ReferenceItem[] = [];
  const seenUrls = new Set<string>();

  const addRef = (item: ReferenceItem) => {
    const cleanUrl = item.url.trim();
    if (!cleanUrl || seenUrls.has(cleanUrl)) return;
    seenUrls.add(cleanUrl);
    items.push({ ...item, url: cleanUrl });
  };

  // 1. CVE Advisories (NIST NVD & MITRE CVE)
  if (finding.cve_ids && finding.cve_ids.length > 0) {
    for (const cve of finding.cve_ids) {
      const cleanCve = cve.trim().toUpperCase();
      addRef({
        id: `nvd-${cleanCve}`,
        title: `NIST NVD Advisory (${cleanCve})`,
        url: `https://nvd.nist.gov/vuln/detail/${cleanCve}`,
        category: 'advisory',
        badge: 'NVD NIST',
        badgeColor: { text: 'var(--accent-primary-text)', bg: 'var(--accent-subtle)', border: 'var(--accent-border)' },
        description: 'National Vulnerability Database official metrics, CVSS scoring, and analysis',
      });
      addRef({
        id: `mitre-${cleanCve}`,
        title: `MITRE CVE Record (${cleanCve})`,
        url: `https://cve.mitre.org/cgi-bin/cvename.cgi?name=${cleanCve}`,
        category: 'advisory',
        badge: 'MITRE CVE',
        badgeColor: { text: 'var(--accent-primary-text)', bg: 'var(--accent-subtle)', border: 'var(--accent-border)' },
        description: 'Standardized vulnerability definition and CVE dictionary entry',
      });
      addRef({
        id: `edb-search-${cleanCve}`,
        title: `Exploit-DB Weaponization (${cleanCve})`,
        url: `https://www.exploit-db.com/search?cve=${cleanCve.replace('CVE-', '')}`,
        category: 'advisory',
        badge: 'Exploit-DB',
        badgeColor: { text: 'var(--accent-primary-text)', bg: 'var(--accent-subtle)', border: 'var(--accent-border)' },
        description: 'Public Proof-of-Concept exploits and shellcode modules on Exploit-DB',
      });
    }
  }

  // 1.5 Verified Exploit-DB PoCs from finding intelligence
  const meta = (finding.meta_info || (finding as any).metadata || {}) as Record<string, any>;
  const exploitIntel = meta.exploit_intel;
  if (exploitIntel?.exploits && Array.isArray(exploitIntel.exploits)) {
    for (const exp of exploitIntel.exploits) {
      if (exp.edb_id || exp.source_url) {
        addRef({
          id: `edb-verified-${exp.edb_id || exp.id}`,
          title: `Exploit-DB PoC (EDB-${exp.edb_id || exp.id}) — ${exp.title || 'Verified Exploit'}`,
          url: exp.source_url || `https://www.exploit-db.com/exploits/${exp.edb_id}`,
          category: 'advisory',
          badge: exp.is_cisa_kev ? 'CISA KEV' : 'Exploit-DB',
          badgeColor: exp.is_cisa_kev
            ? { text: '#e11d48', bg: 'rgba(225, 29, 72, 0.1)', border: 'rgba(225, 29, 72, 0.25)' }
            : { text: 'var(--accent-primary-text)', bg: 'var(--accent-subtle)', border: 'var(--accent-border)' },
          description: `Platform: ${exp.platform || 'General'} · Type: ${exp.type || 'Remote'}`,
        });
      }
    }
  }

  // 2. CWE Vulnerability Definitions (MITRE CWE)
  if (finding.cwe_id) {
    const rawCwe = finding.cwe_id.trim();
    const cweNum = rawCwe.replace(/[^0-9]/g, '');
    if (cweNum) {
      addRef({
        id: `cwe-${cweNum}`,
        title: `MITRE CWE-${cweNum} Architecture & Mitigation`,
        url: `https://cwe.mitre.org/data/definitions/${cweNum}.html`,
        category: 'standard',
        badge: 'MITRE CWE',
        badgeColor: { text: 'var(--accent-primary-text)', bg: 'var(--accent-subtle)', border: 'var(--accent-border)' },
        description: 'Common Weakness Enumeration architectural guidelines & code remediations',
      });
    }
  }

  // 3. OWASP Top 10 Framework
  if (finding.owasp_category) {
    addRef({
      id: 'owasp-standard',
      title: `OWASP Standard: ${finding.owasp_category}`,
      url: 'https://owasp.org/Top10/',
      category: 'standard',
      badge: 'OWASP TOP 10',
      badgeColor: { text: 'var(--accent-primary-text)', bg: 'var(--accent-subtle)', border: 'var(--accent-border)' },
      description: 'Open Web Application Security Project guidelines and defense-in-depth controls',
    });
  }

  // 4. Meta Info Explicit References
  if (meta?.references && Array.isArray(meta.references)) {
    for (let i = 0; i < meta.references.length; i++) {
      const r = meta.references[i];
      if (typeof r === 'string' && r.startsWith('http')) {
        addRef({
          id: `meta-ref-${i}`,
          title: `Security Advisory Link ${i + 1}`,
          url: r,
          category: 'knowledge',
          badge: 'Security Advisory',
          badgeColor: { text: 'var(--text-secondary)', bg: 'var(--bg-elevated)', border: 'var(--border-default)' },
          description: 'Technical vulnerability advisory documentation',
        });
      } else if (typeof r === 'object' && r !== null && 'url' in r && typeof (r as { url: unknown }).url === 'string') {
        const obj = r as { url: string; title?: string };
        addRef({
          id: `meta-ref-${i}`,
          title: obj.title || `Advisory Link ${i + 1}`,
          url: obj.url,
          category: 'knowledge',
          badge: 'Reference',
          badgeColor: { text: 'var(--text-secondary)', bg: 'var(--bg-elevated)', border: 'var(--border-default)' },
          description: 'Technical reference documentation',
        });
      }
    }
  }

  if (meta?.reference && typeof meta.reference === 'string' && meta.reference.startsWith('http')) {
    addRef({
      id: 'meta-single-ref',
      title: 'Official Documentation & Reference',
      url: meta.reference,
      category: 'knowledge',
      badge: 'Documentation',
      badgeColor: { text: 'var(--text-secondary)', bg: 'var(--bg-elevated)', border: 'var(--border-default)' },
      description: 'Vendor documentation and remediation specifications',
    });
  }

  // 5. Scan URLs in Evidence / Description
  const rawText = `${finding.description || ''}\n${finding.evidence || ''}`;
  const urlRegex = /https?:\/\/[^\s"'<>]+/g;
  const urlMatches = rawText.match(urlRegex) || [];
  urlMatches.forEach((url, i) => {
    const domain = url.replace(/^https?:\/\//, '').split('/')[0];
    addRef({
      id: `url-parsed-${i}`,
      title: `Target Endpoint: ${domain}`,
      url,
      category: 'knowledge',
      badge: 'Evidence Link',
      badgeColor: { text: 'var(--text-secondary)', bg: 'var(--bg-elevated)', border: 'var(--border-default)' },
      description: 'Target application domain or endpoint referenced in scanner detection trace.',
    });
  });

  // 6. Subdomains / Target Endpoints discovered in Evidence (e.g. Subdomain enumeration)
  if (finding.evidence) {
    const lines = finding.evidence.split('\n').map((l) => l.trim()).filter(Boolean);
    const domainRegex = /^[a-zA-Z0-9][-a-zA-Z0-9]*(\.[a-zA-Z0-9][-a-zA-Z0-9]*)+\.[a-zA-Z]{2,}$/;

    lines.forEach((line, i) => {
      const candidate = line.replace(/^[-*•\s]+/, '').replace(/^https?:\/\//, '').trim();
      if (domainRegex.test(candidate) && !candidate.includes(' ') && candidate.length < 120) {
        addRef({
          id: `asset-${i}`,
          title: candidate,
          hostname: candidate,
          url: `https://${candidate}`,
          category: 'asset',
          badge: 'Discovered Host',
          badgeColor: { text: 'var(--status-success)', bg: 'var(--status-success-bg)', border: 'var(--status-success-border)' },
          description: 'Discovered network subdomain / web service endpoint',
        });
      }
    });
  }

  // 7. Contextual Security Guidance for Specific Tools / Finding Classes
  const titleLower = (finding.title || '').toLowerCase();
  const toolLower = (finding.tool || '').toLowerCase();

  if (titleLower.includes('subdomain') || toolLower.includes('subdomain') || toolLower.includes('sublist3r')) {
    addRef({
      id: 'owasp-subdomain-takeover',
      title: 'OWASP Subdomain & Attack Surface Guide',
      url: 'https://cheatsheetseries.owasp.org/cheatsheets/Subdomain_Takeover_Cheat_Sheet.html',
      category: 'standard',
      badge: 'OWASP Guide',
      description: 'Defensive architecture & DNS risk verification practices',
    });
    addRef({
      id: 'can-i-take-over-xyz',
      title: 'Community Subdomain Takeover Signatures (Can-I-Take-Over-XYZ)',
      url: 'https://github.com/EdOverflow/can-i-take-over-xyz',
      category: 'knowledge',
      badge: 'Community Intel',
      description: 'Vulnerable CNAME signatures and cloud hosting provider takeover documentation',
    });
  }

  if (titleLower.includes('ssl') || titleLower.includes('tls') || titleLower.includes('certificate')) {
    addRef({
      id: 'mozilla-ssl-config',
      title: 'Mozilla Modern SSL/TLS Security Guide',
      url: 'https://ssl-config.mozilla.org/',
      category: 'standard',
      badge: 'Mozilla Security',
      description: 'Recommended cipher suites, TLS parameters, and certificate validation standards',
    });
  }

  if (titleLower.includes('port') || toolLower.includes('nmap') || toolLower.includes('port')) {
    addRef({
      id: 'iana-ports',
      title: 'IANA Port & Service Name Registry',
      url: 'https://www.iana.org/assignments/service-names-port-numbers/service-names-port-numbers.xhtml',
      category: 'standard',
      badge: 'IANA Standard',
      description: 'Standard protocol mapping and default port allocations',
    });
  }

  if (titleLower.includes('cors') || titleLower.includes('header') || titleLower.includes('csp') || titleLower.includes('x-frame')) {
    addRef({
      id: 'owasp-headers',
      title: 'OWASP Secure Headers Project',
      url: 'https://owasp.org/www-project-secure-headers/',
      category: 'standard',
      badge: 'OWASP Guide',
      description: 'Hardening guide for Content-Security-Policy, HSTS, and X-Frame-Options headers',
    });
  }

  return items;
}
