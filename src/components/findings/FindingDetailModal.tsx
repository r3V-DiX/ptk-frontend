// src/components/findings/FindingDetailModal.tsx
'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { Finding, formatDate } from '@/features/findings/services/findings.service';
import { useRouter } from 'next/navigation';
import { AIAnalysisPanel } from '@/components/investigation/AIAnalysisPanel';
import { FindingDetailModalHeader, FindingDetailTab } from './FindingDetailModalHeader';
import { useFocusTrap } from '@/hooks/use-focus-trap';
import {
  ArrowSquareOut,
  Terminal,
  Link as LinkIcon,
  Tag,
  ArrowSquareUpRight,
  Info,
  Copy,
  Check,
  Globe,
  BookOpen,
  ShieldCheck,
  Browsers,
  Sparkle,
  WarningCircle,
  FileCode,
} from '@phosphor-icons/react';

interface Props {
  finding: Finding;
  onClose: () => void;
  onStatusChange: (id: string, status: Finding['status']) => Promise<{ success: boolean; error?: string }>;
}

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

// ── Smart Reference & Intelligence Extractor ─────────────────────────────────
function extractReferencesAndResources(finding: Finding): ReferenceItem[] {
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
        badgeColor: { text: 'var(--sev-high-text)', bg: 'var(--sev-high-bg)', border: 'var(--sev-high-border)' },
        description: 'National Vulnerability Database official metrics, CVSS scoring, and analysis',
      });
      addRef({
        id: `mitre-${cleanCve}`,
        title: `MITRE CVE Record (${cleanCve})`,
        url: `https://cve.mitre.org/cgi-bin/cvename.cgi?name=${cleanCve}`,
        category: 'advisory',
        badge: 'MITRE CVE',
        badgeColor: { text: 'var(--sev-high-text)', bg: 'var(--sev-high-bg)', border: 'var(--sev-high-border)' },
        description: 'Standardized vulnerability definition and CVE dictionary entry',
      });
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
      badgeColor: { text: 'var(--sev-medium-text)', bg: 'var(--sev-medium-bg)', border: 'var(--sev-medium-border)' },
      description: 'Open Web Application Security Project guidelines and defense-in-depth controls',
    });
  }

  // 4. Meta Info Explicit References
  const meta = finding.meta_info as Record<string, unknown> | null;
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
        });
      } else if (typeof r === 'object' && r !== null && 'url' in r && typeof (r as { url: unknown }).url === 'string') {
        const obj = r as { url: string; title?: string };
        addRef({
          id: `meta-ref-${i}`,
          title: obj.title || `Advisory Link ${i + 1}`,
          url: obj.url,
          category: 'knowledge',
          badge: 'Reference',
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
    });
  }

  // 5. Scan URLs in Evidence / Description
  const rawText = `${finding.description || ''}\n${finding.evidence || ''}`;
  const urlRegex = /https?:\/\/[^\s"'<>]+/g;
  const urlMatches = rawText.match(urlRegex) || [];
  urlMatches.forEach((url, i) => {
    addRef({
      id: `url-parsed-${i}`,
      title: url.replace(/^https?:\/\//, '').split('/')[0] + (url.length > 50 ? '...' : ''),
      url,
      category: 'knowledge',
      badge: 'Evidence Link',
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

// ── Section Wrapper ───────────────────────────────────────────────────────────
function Section({
  icon,
  title,
  action,
  accent,
  children,
}: {
  icon: React.ReactNode;
  title: string;
  action?: React.ReactNode;
  accent?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div
      className={`rounded-xl border shadow-2xs overflow-hidden transition-all ${
        accent
          ? 'border-[var(--accent-border)] bg-[var(--bg-card)]'
          : 'border-[var(--border-default)] bg-[var(--bg-card)]'
      }`}
    >
      <div
        className={`flex items-center justify-between gap-2 px-4 py-2.5 border-b ${
          accent
            ? 'border-[var(--accent-border)] bg-[color-mix(in_srgb,var(--accent-primary)_4%,transparent)]'
            : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)]'
        }`}
      >
        <div className="flex items-center gap-2">
          <span className={accent ? 'text-[var(--accent-primary)]' : 'text-[var(--text-muted)]'}>{icon}</span>
          <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">{title}</span>
        </div>
        {action}
      </div>
      <div className="px-4 py-3.5">{children}</div>
    </div>
  );
}

// ── Copy Button Component ─────────────────────────────────────────────────────
function CopyButton({ text, label = 'Copy' }: { text: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  const handleCopy = async (e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* ignore */
    }
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      title="Copy to clipboard"
      className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-semibold rounded-md text-[var(--text-secondary)] hover:text-[var(--text-primary)] bg-[var(--bg-card)] hover:bg-[var(--bg-hover)] border border-[var(--border-default)] transition-all cursor-pointer shadow-2xs"
    >
      {copied ? <Check size={12} weight="bold" className="text-[var(--status-success)]" /> : <Copy size={12} />}
      <span>{copied ? 'Copied' : label}</span>
    </button>
  );
}

// ── Meta chips (CVE, CVSS, CWE, OWASP) ───────────────────────────────────────
function MetaChips({ finding, inline }: { finding: Finding; inline?: boolean }) {
  const validCves = (finding.cve_ids || []).filter((c) => Boolean(c && typeof c === 'string' && c.trim().length > 0));
  const hasCve = validCves.length > 0;
  const hasCvss = finding.cvss_score != null && !isNaN(Number(finding.cvss_score));
  const hasCwe = Boolean(finding.cwe_id && typeof finding.cwe_id === 'string' && finding.cwe_id.trim().length > 0);
  const hasOwasp = Boolean(finding.owasp_category && typeof finding.owasp_category === 'string' && finding.owasp_category.trim().length > 0);
  const hasVector = Boolean(finding.cvss_vector && typeof finding.cvss_vector === 'string' && finding.cvss_vector.trim().length > 0);

  if (!hasCve && !hasCvss && !hasCwe && !hasOwasp && !hasVector) return null;

  const score = hasCvss ? Number(finding.cvss_score).toFixed(1) : null;
  const scoreNum = score ? Number(score) : 0;
  const cvssSeverity =
    scoreNum >= 9 ? { color: 'var(--sev-critical-text)', bg: 'var(--sev-critical-bg)', border: 'var(--sev-critical-border)' }
    : scoreNum >= 7 ? { color: 'var(--sev-high-text)', bg: 'var(--sev-high-bg)', border: 'var(--sev-high-border)' }
    : scoreNum >= 4 ? { color: 'var(--sev-medium-text)', bg: 'var(--sev-medium-bg)', border: 'var(--sev-medium-border)' }
    : { color: 'var(--sev-low-text)', bg: 'var(--sev-low-bg)', border: 'var(--sev-low-border)' };

  const content = (
    <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
      {score !== null && (
        <span
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold"
          style={{ color: cvssSeverity.color, background: cvssSeverity.bg, border: `1px solid ${cvssSeverity.border}` }}
        >
          <span className="opacity-75 text-[10px] font-bold uppercase tracking-wider">CVSS</span>
          <span className="font-mono font-bold">{score}</span>
        </span>
      )}

      {validCves.map((cve, i) => (
        <span
          key={i}
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold"
          style={{ color: 'var(--sev-high-text)', background: 'var(--sev-high-bg)', border: '1px solid var(--sev-high-border)' }}
        >
          <span className="font-mono font-bold">{cve.toUpperCase()}</span>
        </span>
      ))}

      {hasCwe && (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold bg-[var(--bg-elevated)] border border-[var(--border-default)] text-[var(--text-secondary)]">
          <span className="opacity-75 text-[10px] font-bold uppercase text-[var(--accent-primary-text)]">CWE</span>
          <span className="font-mono font-bold">
            {finding.cwe_id!.replace(/^CWE-?/i, '')}
          </span>
        </span>
      )}

      {hasOwasp && (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold bg-[var(--bg-elevated)] border border-[var(--border-default)] text-[var(--text-secondary)]">
          <span className="opacity-75 text-[10px] font-bold uppercase text-[var(--sev-medium-text)]">OWASP</span>
          <span className="font-mono font-semibold">
            {finding.owasp_category!.replace(/^OWASP-?/i, '')}
          </span>
        </span>
      )}

      {hasVector && (
        <span className="px-2.5 py-1 rounded-md text-[10px] font-mono text-[var(--text-muted)] bg-[var(--bg-elevated)] border border-[var(--border-default)] break-all">
          {finding.cvss_vector}
        </span>
      )}
    </div>
  );

  if (inline) {
    return content;
  }

  return (
    <Section icon={<Tag size={14} weight="bold" />} title="Security Identifiers">
      {content}
    </Section>
  );
}

// ── References & Intelligence Tab View ────────────────────────────────────────
function ReferencesTabView({ references }: { references: ReferenceItem[] }) {
  const [filterCategory, setFilterCategory] = useState<string>('all');

  const assets = useMemo(() => references.filter((r) => r.category === 'asset'), [references]);
  const standardsAndGuides = useMemo(() => references.filter((r) => r.category !== 'asset'), [references]);

  const categories = useMemo(() => {
    const counts: Record<string, number> = { all: references.length };
    references.forEach((r) => {
      counts[r.category] = (counts[r.category] || 0) + 1;
    });
    return counts;
  }, [references]);

  return (
    <div className="flex flex-col gap-3.5">
      {/* Category Filter Pills Header */}
      <div className="flex items-center justify-between gap-2 p-2.5 sm:p-3 bg-[var(--bg-card)] border border-[var(--border-default)] rounded-xl flex-wrap">
        <div className="flex items-center gap-2">
          <Globe size={15} className="text-[var(--accent-primary)]" />
          <span className="text-xs font-bold text-[var(--text-primary)]">
            Intelligence Sources ({references.length})
          </span>
        </div>

        <div className="flex items-center gap-1 flex-wrap">
          {(['all', 'asset', 'standard', 'advisory', 'knowledge'] as const)
            .filter((cat) => categories[cat] !== undefined)
            .map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setFilterCategory(cat)}
                className={`px-2.5 py-1 text-[11px] font-semibold rounded-md transition-all cursor-pointer ${
                  filterCategory === cat
                    ? 'bg-[var(--accent-primary)] text-white shadow-2xs'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] bg-[var(--bg-elevated)] border border-[var(--border-default)]'
                }`}
              >
                {cat === 'all'
                  ? 'All'
                  : cat === 'asset'
                  ? 'Discovered Hosts'
                  : cat === 'standard'
                  ? 'Standards'
                  : cat === 'advisory'
                  ? 'Advisories'
                  : 'Knowledge'}{' '}
                <span className="opacity-75 font-mono text-[10px]">({categories[cat]})</span>
              </button>
            ))}
        </div>
      </div>

      {/* Discovered Target Hosts (Grid Layout) */}
      {(filterCategory === 'all' || filterCategory === 'asset') && assets.length > 0 && (
        <Section
          icon={<Browsers size={14} />}
          title={`Discovered Target Subdomains & Endpoints (${assets.length})`}
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {assets.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between gap-2.5 p-2.5 sm:p-3 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] hover:border-[var(--border-default)] hover:bg-[var(--bg-card)] transition-all"
              >
                <div className="flex items-center gap-2 min-w-0 flex-1">
                  <div className="w-2 h-2 rounded-full bg-[var(--status-success)] flex-shrink-0" />
                  <div className="flex flex-col min-w-0 flex-1">
                    <span className="font-mono font-semibold text-xs text-[var(--text-primary)] truncate">
                      {item.hostname || item.title}
                    </span>
                    <span className="text-[10px] font-mono text-[var(--text-muted)] truncate">
                      {item.url}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 flex-shrink-0">
                  <CopyButton text={item.url} label="Copy" />
                  <a
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold rounded-md bg-[var(--accent-subtle)] border border-[var(--accent-border)] text-[var(--accent-primary-text)] hover:bg-[var(--accent-primary)] hover:text-white transition-all no-underline shadow-2xs"
                  >
                    <span>Visit</span>
                    <ArrowSquareUpRight size={11} />
                  </a>
                </div>
              </div>
            ))}
          </div>
        </Section>
      )}

      {/* Standards & Security Intelligence (List Layout) */}
      {(filterCategory === 'all' || filterCategory !== 'asset') && standardsAndGuides.length > 0 && (
        <Section
          icon={<BookOpen size={14} />}
          title="Security Knowledge, Standards & Advisories"
        >
          <div className="flex flex-col gap-2">
            {standardsAndGuides
              .filter((r) => filterCategory === 'all' || r.category === filterCategory)
              .map((item) => (
                <div
                  key={item.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 p-3 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] hover:border-[var(--border-default)] hover:bg-[var(--bg-card)] transition-all"
                >
                  <div className="flex items-start gap-2.5 min-w-0 flex-1">
                    <div className="mt-0.5 text-[var(--accent-primary)] flex-shrink-0">
                      {item.category === 'standard' ? <ShieldCheck size={15} /> : <BookOpen size={15} />}
                    </div>
                    <div className="flex flex-col gap-0.5 min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span
                          className="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider whitespace-nowrap"
                          style={{
                            color: item.badgeColor?.text || 'var(--text-secondary)',
                            background: item.badgeColor?.bg || 'var(--bg-card)',
                            border: `1px solid ${item.badgeColor?.border || 'var(--border-default)'}`,
                          }}
                        >
                          {item.badge}
                        </span>
                        <a
                          href={item.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-semibold text-xs text-[var(--text-primary)] hover:text-[var(--accent-primary)] hover:underline inline-flex items-center gap-1 truncate"
                        >
                          <span>{item.title}</span>
                          <ArrowSquareUpRight size={11} className="flex-shrink-0 opacity-70" />
                        </a>
                      </div>
                      {item.description && (
                        <p className="text-[11px] text-[var(--text-muted)] m-0 leading-relaxed">
                          {item.description}
                        </p>
                      )}
                      <span className="font-mono text-[10px] text-[var(--text-muted)] opacity-75 break-all select-all">
                        {item.url}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 self-end sm:self-center flex-shrink-0">
                    <CopyButton text={item.url} label="Copy Link" />
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold rounded-md bg-[var(--accent-subtle)] border border-[var(--accent-border)] text-[var(--accent-primary-text)] hover:bg-[var(--accent-primary)] hover:text-white transition-all no-underline shadow-2xs"
                    >
                      <span>Open</span>
                      <ArrowSquareUpRight size={11} />
                    </a>
                  </div>
                </div>
              ))}
          </div>
        </Section>
      )}
    </div>
  );
}

export default function FindingDetailModal({ finding, onClose, onStatusChange }: Props) {
  const router = useRouter();
  const [updating, setUpdating] = useState(false);
  const [currentStatus, setCurrentStatus] = useState(finding.status);
  const [statusError, setStatusError] = useState<string | null>(null);
  const [saveOk, setSaveOk] = useState(false);
  const [activeTab, setActiveTab] = useState<FindingDetailTab>('overview');
  const trapRef = useFocusTrap(true);
  const titleId = 'finding-modal-title';

  const raw = finding.ai_remediation as Record<string, unknown> | null;
  const existingRemediation =
    raw && !raw.__error__
      ? (raw as unknown as Parameters<typeof AIAnalysisPanel>[0]['initialData'])
      : null;

  // Extract smart references & external intelligence
  const references = useMemo(() => extractReferencesAndResources(finding), [finding]);

  // ── Keyboard handler + background scroll lock ─────────────────────────────
  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    const prevPaddingRight = document.body.style.paddingRight;
    const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;
    document.body.style.overflow = 'hidden';
    if (scrollbarWidth > 0) {
      document.body.style.paddingRight = `${scrollbarWidth}px`;
    }

    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handler);

    return () => {
      document.body.style.overflow = prevOverflow;
      document.body.style.paddingRight = prevPaddingRight;
      window.removeEventListener('keydown', handler);
    };
  }, [onClose]);

  const handleStatusChange = async (newStatus: Finding['status']) => {
    if (updating || currentStatus === newStatus) return;
    setUpdating(true);
    setStatusError(null);
    setSaveOk(false);
    const result = await onStatusChange(finding.id, newStatus);
    if (result.success) {
      setCurrentStatus(newStatus);
      setSaveOk(true);
      if (newStatus !== 'fixed') setTimeout(() => setSaveOk(false), 2000);
    } else {
      setStatusError(result.error || 'Failed to update status');
    }
    setUpdating(false);
  };

  const openInFindingsWorkspace = () => {
    onClose();
    router.push(`/dashboard/findings?search=${encodeURIComponent(finding.title)}`);
  };

  const cleanDescription = (finding.description || '').trim();

  const hasSecurityIds = Boolean(
    (finding.cve_ids || []).some((c) => Boolean(c && typeof c === 'string' && c.trim().length > 0)) ||
    (finding.cvss_score != null && !isNaN(Number(finding.cvss_score))) ||
    (finding.cwe_id && typeof finding.cwe_id === 'string' && finding.cwe_id.trim().length > 0) ||
    (finding.owasp_category && typeof finding.owasp_category === 'string' && finding.owasp_category.trim().length > 0) ||
    (finding.cvss_vector && typeof finding.cvss_vector === 'string' && finding.cvss_vector.trim().length > 0)
  );

  const hasRemediationLoaded = Boolean(
    existingRemediation && (
      existingRemediation.what_it_means ||
      (existingRemediation.steps && existingRemediation.steps.length > 0) ||
      existingRemediation.verify ||
      existingRemediation.text
    )
  );

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 bg-slate-950/50 dark:bg-black/65 backdrop-blur-[3px] flex items-center justify-center p-3 sm:p-6 animate-fadeIn"
      style={{ zIndex: 1000 }}
    >
      <div
        ref={trapRef as React.RefObject<HTMLDivElement>}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-4xl bg-[var(--bg-primary)] border border-[var(--border-default)] rounded-2xl overflow-hidden flex flex-col shadow-2xl animate-fadeUp font-sans"
        style={{
          height: 'min(90vh, 840px)',
          maxHeight: 'min(90vh, 840px)',
        }}
      >
        {/* ── Header with Navigation Tabs ── */}
        <FindingDetailModalHeader
          titleId={titleId}
          finding={finding}
          currentStatus={currentStatus}
          updating={updating}
          activeTab={activeTab}
          onTabChange={setActiveTab}
          referencesCount={references.length}
          hasEvidence={!!finding.evidence}
          onClose={onClose}
          onStatusChange={handleStatusChange}
          onOpenInvestigation={openInFindingsWorkspace}
        />

        {/* ── Body (Tabbed Views with Smooth Independent Scrolling) ── */}
        <div
          className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-5 flex flex-col gap-4 bg-[var(--bg-primary)] overscroll-contain"
          style={{
            scrollbarWidth: 'thin',
            scrollbarColor: 'var(--border-default) transparent',
          }}
        >
          {/* TAB 1: OVERVIEW & REMEDIATION */}
          {activeTab === 'overview' && (
            <>
              {/* 1. Integrated Vulnerability Context Card (Description + Identifiers) */}
              {(cleanDescription.length > 0 || hasSecurityIds) && (
                <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] p-4 shadow-2xs flex flex-col gap-3">
                  {/* Top bar with Identifiers */}
                  {hasSecurityIds && (
                    <div className="flex items-center justify-between gap-3 pb-2.5 border-b border-[var(--border-subtle)] flex-wrap">
                      <div className="flex items-center gap-1.5 text-[var(--text-muted)]">
                        <Tag size={13} weight="bold" />
                        <span className="text-[10px] font-bold uppercase tracking-wider">Security Metrics &amp; IDs</span>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <MetaChips finding={finding} inline />
                      </div>
                    </div>
                  )}

                  {/* Description */}
                  {cleanDescription.length > 0 && (
                    <div>
                      <div className="flex items-center gap-1.5 mb-1.5 text-[var(--text-muted)]">
                        <Info size={13} weight="bold" />
                        <span className="text-[10px] font-bold uppercase tracking-wider">Vulnerability Overview</span>
                      </div>
                      <p className="text-xs sm:text-[13px] leading-relaxed text-[var(--text-primary)] m-0 whitespace-pre-wrap">
                        {cleanDescription}
                      </p>
                    </div>
                  )}
                </div>
              )}

              {/* 2. AI Remediation Fix Plan (Scrollable Container) */}
              <div className="rounded-xl border border-[var(--accent-border)] bg-[var(--bg-card)] shadow-2xs overflow-hidden flex flex-col">
                <div className="flex items-center gap-2 px-4 py-2.5 border-b border-[var(--accent-border)] bg-[color-mix(in_srgb,var(--accent-primary)_4%,transparent)] flex-shrink-0">
                  <Sparkle size={14} weight="fill" className="text-[var(--accent-primary)]" />
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                    AI Remediation &amp; Fix Plan
                  </span>
                  <span className="ml-auto text-[10px] font-mono text-[var(--text-muted)] flex items-center gap-1.5 font-medium">
                    {hasRemediationLoaded ? (
                      <span className="inline-flex items-center gap-1 text-[var(--status-success)] font-bold">
                        <span className="w-1.5 h-1.5 rounded-full bg-[var(--status-success)]" />
                        Analysis Ready
                      </span>
                    ) : (
                      'On-Demand · Zero-Token'
                    )}
                  </span>
                </div>
                <div
                  className="px-4 py-4 overflow-y-auto max-h-[320px] sm:max-h-[380px] overscroll-contain"
                  style={{
                    scrollbarWidth: 'thin',
                    scrollbarColor: 'var(--border-default) transparent',
                  }}
                >
                  <AIAnalysisPanel findingId={finding.id} initialData={existingRemediation} compact />
                </div>
              </div>

              {/* 4. Analyst Notes */}
              {finding.notes && (
                <Section icon={<Info size={14} />} title="Analyst Notes">
                  <p className="text-xs sm:text-[13px] leading-relaxed m-0 text-[var(--text-secondary)] whitespace-pre-wrap">
                    {finding.notes}
                  </p>
                </Section>
              )}

              {/* 5. Compliance Frameworks */}
              {finding.compliance_tags && finding.compliance_tags.length > 0 && (
                <Section icon={<Tag size={14} />} title="Compliance Frameworks">
                  <div className="flex flex-wrap gap-2">
                    {finding.compliance_tags.map((tag, i) => (
                      <span
                        key={i}
                        className="px-2.5 py-1 text-xs font-semibold rounded-md bg-[var(--bg-elevated)] border border-[var(--border-default)] text-[var(--text-secondary)]"
                        title={tag.title || tag.name}
                      >
                        {tag.framework && <span className="opacity-60 mr-1">{tag.framework}·</span>}
                        {tag.name}
                      </span>
                    ))}
                  </div>
                </Section>
              )}
            </>
          )}

          {/* TAB 2: RAW EVIDENCE & POC */}
          {activeTab === 'evidence' && finding.evidence && (
            <Section
              icon={<Terminal size={14} weight="bold" />}
              title="Raw Evidence &amp; Proof of Concept"
              action={<CopyButton text={finding.evidence} label="Copy Full Evidence" />}
            >
              <pre className="font-mono text-xs leading-relaxed p-3.5 sm:p-4 bg-[var(--bg-elevated)] border border-[var(--border-default)] rounded-lg text-[var(--text-primary)] whitespace-pre-wrap break-all overflow-x-auto m-0 max-h-[520px]">
                {finding.evidence}
              </pre>
            </Section>
          )}

          {/* TAB 3: INTELLIGENCE & REFERENCES */}
          {activeTab === 'references' && <ReferencesTabView references={references} />}

          {/* Status error */}
          {statusError && (
            <div className="flex items-center gap-2 p-3 text-xs font-semibold text-[var(--sev-high-text)] bg-[var(--sev-high-bg)] border border-[var(--sev-high-border)] rounded-xl">
              {statusError}
            </div>
          )}

          {/* Fixed success banner */}
          {saveOk && currentStatus === 'fixed' && (
            <div className="p-3.5 rounded-xl bg-[var(--status-success-bg)] border border-[var(--status-success-border)] flex items-center justify-between gap-3 flex-wrap">
              <span className="text-xs sm:text-sm text-[var(--status-success)] font-semibold">
                Marked as fixed — re-scan to verify remediation.
              </span>
              {finding.scan_info?.target && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    router.push(
                      `/dashboard/scans/new?target=${encodeURIComponent(finding.scan_info!.target!)}&preset=quick`
                    );
                  }}
                  className="px-3 py-1.5 text-xs font-bold rounded-lg text-[var(--accent-primary-text)] bg-[var(--bg-card)] border border-[var(--accent-border)] hover:bg-[var(--accent-primary)] hover:text-white transition-all cursor-pointer whitespace-nowrap shadow-2xs"
                >
                  Re-scan target
                </button>
              )}
            </div>
          )}
        </div>

        {/* ── Footer ── */}
        <div className="px-4 sm:px-5 py-3 border-t border-[var(--border-default)] bg-[var(--bg-card)] flex items-center justify-between flex-shrink-0 flex-wrap gap-3">
          <div className="flex items-center gap-3 flex-wrap text-xs text-[var(--text-muted)]">
            <p className="m-0">
              Created: {formatDate(finding.created_at)}
              {finding.updated_at && <span> · Updated: {formatDate(finding.updated_at)}</span>}
            </p>
            <button
              type="button"
              onClick={openInFindingsWorkspace}
              className="inline-flex items-center gap-1 bg-transparent border-none text-[var(--accent-primary-text)] hover:underline text-xs font-semibold cursor-pointer p-0"
            >
              <ArrowSquareOut size={13} />
              <span>Open in Investigation Console</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 text-xs font-semibold rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-default)] transition-all cursor-pointer shadow-2xs"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
