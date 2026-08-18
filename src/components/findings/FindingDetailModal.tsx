// src/components/findings/FindingDetailModal.tsx
'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { Finding, formatDate } from '@/features/findings/services/findings.service';
import { useRouter } from 'next/navigation';
import { AIAnalysisPanel } from '@/components/investigation/AIAnalysisPanel';
import { FindingDetailModalHeader } from './FindingDetailModalHeader';
import { useFocusTrap } from '@/hooks/use-focus-trap';
import {
  ArrowSquareOut,
  Terminal,
  Link as LinkIcon,
  ShieldWarning,
  Tag,
  ArrowSquareUpRight,
  Info,
  Copy,
  Check,
  Globe,
  BookOpen,
  ShieldCheck,
  Browsers,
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
        title: `NIST NVD Security Advisory (${cleanCve})`,
        url: `https://nvd.nist.gov/vuln/detail/${cleanCve}`,
        category: 'advisory',
        badge: 'NVD NIST',
        badgeColor: { text: 'var(--sev-high-text)', bg: 'var(--sev-high-bg)', border: 'var(--sev-high-border)' },
        description: 'National Vulnerability Database official vulnerability metrics & analysis',
      });
      addRef({
        id: `mitre-${cleanCve}`,
        title: `MITRE CVE Dictionary (${cleanCve})`,
        url: `https://cve.mitre.org/cgi-bin/cvename.cgi?name=${cleanCve}`,
        category: 'advisory',
        badge: 'MITRE CVE',
        badgeColor: { text: 'var(--sev-high-text)', bg: 'var(--sev-high-bg)', border: 'var(--sev-high-border)' },
        description: 'Standardized identifier and dictionary record for cyber security vulnerabilities',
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
        title: `MITRE CWE-${cweNum} Classification & Mitigation`,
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
          title: `Vendor / Security Advisory ${i + 1}`,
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
      badge: 'Link in Evidence',
    });
  });

  // 6. Subdomains / Target Endpoints discovered in Evidence (e.g. Subdomain enumeration)
  if (finding.evidence) {
    const lines = finding.evidence.split('\n').map((l) => l.trim()).filter(Boolean);
    const domainRegex = /^[a-zA-Z0-9][-a-zA-Z0-9]*(\.[a-zA-Z0-9][-a-zA-Z0-9]*)+\.[a-zA-Z]{2,}$/;
    
    lines.forEach((line, i) => {
      // Clean possible bullets or prefixes
      const candidate = line.replace(/^[-*•\s]+/, '').replace(/^https?:\/\//, '').trim();
      if (domainRegex.test(candidate) && !candidate.includes(' ') && candidate.length < 120) {
        addRef({
          id: `asset-${i}`,
          title: `Discovered Host: ${candidate}`,
          url: `https://${candidate}`,
          category: 'asset',
          badge: 'Discovered Host',
          badgeColor: { text: 'var(--status-success)', bg: 'var(--status-success-bg)', border: 'var(--status-success-border)' },
          description: 'Active discovered subdomain / network endpoint',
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
      title: 'OWASP Subdomain & Asset Discovery Security Guide',
      url: 'https://cheatsheetseries.owasp.org/cheatsheets/Subdomain_Takeover_Cheat_Sheet.html',
      category: 'standard',
      badge: 'OWASP Guide',
      description: 'Defensive architecture & DNS risk verification practices',
    });
    addRef({
      id: 'can-i-take-over-xyz',
      title: 'Community Guide to Subdomain Takeover Signatures (Can-I-Take-Over-XYZ)',
      url: 'https://github.com/EdOverflow/can-i-take-over-xyz',
      category: 'knowledge',
      badge: 'Community Intel',
      description: 'Comprehensive list of vulnerable CNAME signatures and cloud hosting providers',
    });
  }

  if (titleLower.includes('ssl') || titleLower.includes('tls') || titleLower.includes('certificate')) {
    addRef({
      id: 'mozilla-ssl-config',
      title: 'Mozilla Modern SSL/TLS Security Configuration Guide',
      url: 'https://ssl-config.mozilla.org/',
      category: 'standard',
      badge: 'Mozilla Security',
      description: 'Recommended cipher suites, TLS parameters, and certificate validation standards',
    });
  }

  if (titleLower.includes('port') || toolLower.includes('nmap') || toolLower.includes('port')) {
    addRef({
      id: 'iana-ports',
      title: 'IANA Official Port & Service Name Registry',
      url: 'https://www.iana.org/assignments/service-names-port-numbers/service-names-port-numbers.xhtml',
      category: 'standard',
      badge: 'IANA Standard',
      description: 'Standard protocol mapping and default port allocations',
    });
  }

  if (titleLower.includes('cors') || titleLower.includes('header') || titleLower.includes('csp') || titleLower.includes('x-frame')) {
    addRef({
      id: 'owasp-headers',
      title: 'OWASP Secure Headers Project & Best Practices',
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
      <div className="px-4 py-4">{children}</div>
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
function MetaChips({ finding }: { finding: Finding }) {
  const chips: { label: string; value: string; color: string; bg: string; border: string }[] = [];

  if (finding.cve_ids?.length) {
    for (const cve of finding.cve_ids) {
      chips.push({ label: 'CVE', value: cve, color: 'var(--sev-high-text)', bg: 'var(--sev-high-bg)', border: 'var(--sev-high-border)' });
    }
  }
  if (finding.cvss_score != null) {
    const score = Number(finding.cvss_score).toFixed(1);
    const severity =
      Number(score) >= 9 ? { color: 'var(--sev-critical-text)', bg: 'var(--sev-critical-bg)', border: 'var(--sev-critical-border)' }
      : Number(score) >= 7 ? { color: 'var(--sev-high-text)', bg: 'var(--sev-high-bg)', border: 'var(--sev-high-border)' }
      : Number(score) >= 4 ? { color: 'var(--sev-medium-text)', bg: 'var(--sev-medium-bg)', border: 'var(--sev-medium-border)' }
      : { color: 'var(--sev-low-text)', bg: 'var(--sev-low-bg)', border: 'var(--sev-low-border)' };
    chips.push({ label: 'CVSS', value: score, ...severity });
  }
  if (finding.cwe_id) {
    chips.push({ label: 'CWE', value: finding.cwe_id, color: 'var(--text-secondary)', bg: 'var(--bg-elevated)', border: 'var(--border-default)' });
  }
  if (finding.owasp_category) {
    chips.push({ label: 'OWASP', value: finding.owasp_category, color: 'var(--text-secondary)', bg: 'var(--bg-elevated)', border: 'var(--border-default)' });
  }

  if (!chips.length) return null;

  return (
    <Section icon={<Tag size={13} />} title="Security Identifiers">
      <div className="flex flex-wrap gap-2">
        {chips.map((chip, i) => (
          <span
            key={i}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold"
            style={{ color: chip.color, background: chip.bg, border: `1px solid ${chip.border}` }}
          >
            <span className="opacity-70 text-[10px] font-bold uppercase">{chip.label}</span>
            <span className="font-mono">{chip.value}</span>
          </span>
        ))}
        {finding.cvss_vector && (
          <span className="px-2.5 py-1 rounded-lg text-[10px] font-mono text-[var(--text-muted)] bg-[var(--bg-elevated)] border border-[var(--border-default)] break-all">
            {finding.cvss_vector}
          </span>
        )}
      </div>
    </Section>
  );
}

// ── References & Intelligence Section ─────────────────────────────────────────
function ReferencesSection({ references }: { references: ReferenceItem[] }) {
  const [filterCategory, setFilterCategory] = useState<string>('all');

  const categories = useMemo(() => {
    const counts: Record<string, number> = { all: references.length };
    references.forEach((r) => {
      counts[r.category] = (counts[r.category] || 0) + 1;
    });
    return counts;
  }, [references]);

  const filtered = useMemo(() => {
    if (filterCategory === 'all') return references;
    return references.filter((r) => r.category === filterCategory);
  }, [references, filterCategory]);

  return (
    <Section
      icon={<Globe size={13} />}
      title={`References & Security Intelligence (${references.length})`}
      action={
        <div className="flex items-center gap-1">
          {Object.keys(categories).length > 2 &&
            (['all', 'advisory', 'standard', 'asset', 'knowledge'] as const)
              .filter((cat) => categories[cat] !== undefined)
              .map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setFilterCategory(cat)}
                  className={`px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider rounded transition-all cursor-pointer ${
                    filterCategory === cat
                      ? 'bg-[var(--accent-primary)] text-white'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] bg-transparent'
                  }`}
                >
                  {cat === 'all' ? 'All' : cat} ({categories[cat]})
                </button>
              ))}
        </div>
      }
    >
      <div className="flex flex-col gap-2.5">
        {filtered.map((item) => (
          <div
            key={item.id}
            className="group flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] hover:border-[var(--border-default)] hover:bg-[var(--bg-card)] transition-all"
          >
            <div className="flex items-start gap-2.5 min-w-0 flex-1">
              <div className="mt-0.5 flex-shrink-0 text-[var(--accent-primary)] opacity-80 group-hover:opacity-100 transition-opacity">
                {item.category === 'asset' ? (
                  <Browsers size={15} />
                ) : item.category === 'standard' ? (
                  <ShieldCheck size={15} />
                ) : (
                  <BookOpen size={15} />
                )}
              </div>
              <div className="flex flex-col gap-1 min-w-0 flex-1">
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
                    <ArrowSquareUpRight size={12} className="flex-shrink-0 opacity-70" />
                  </a>
                </div>
                {item.description && (
                  <p className="text-[11px] text-[var(--text-muted)] m-0 leading-relaxed truncate">
                    {item.description}
                  </p>
                )}
                <span className="font-mono text-[10px] text-[var(--text-muted)] opacity-80 break-all select-all">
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
                className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold rounded-md bg-[var(--accent-subtle)] border border-[var(--accent-border)] text-[var(--accent-primary-text)] hover:bg-[var(--accent-primary)] hover:text-white transition-all no-underline shadow-2xs"
              >
                <span>Visit</span>
                <ArrowSquareUpRight size={11} />
              </a>
            </div>
          </div>
        ))}
      </div>
    </Section>
  );
}

export default function FindingDetailModal({ finding, onClose, onStatusChange }: Props) {
  const router = useRouter();
  const [updating, setUpdating] = useState(false);
  const [currentStatus, setCurrentStatus] = useState(finding.status);
  const [statusError, setStatusError] = useState<string | null>(null);
  const [saveOk, setSaveOk] = useState(false);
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
    // Lock background scrolling cleanly across the page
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

  const hasSecurityIds = !!(
    finding.cve_ids?.length ||
    finding.cvss_score != null ||
    finding.cwe_id ||
    finding.owasp_category
  );

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6 animate-fadeIn"
      style={{ zIndex: 1000 }}
    >
      <div
        ref={trapRef as React.RefObject<HTMLDivElement>}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-3xl bg-[var(--bg-primary)] border border-[var(--border-default)] rounded-2xl overflow-hidden flex flex-col shadow-2xl animate-fadeUp font-sans"
        style={{
          maxHeight: 'min(90vh, calc(100vh - 48px))',
        }}
      >
        {/* ── Header ── */}
        <FindingDetailModalHeader
          titleId={titleId}
          finding={finding}
          currentStatus={currentStatus}
          updating={updating}
          onClose={onClose}
          onStatusChange={handleStatusChange}
          onOpenInvestigation={openInFindingsWorkspace}
        />

        {/* ── Body ── */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 flex flex-col gap-4 bg-[var(--bg-primary)]">

          {/* 1. VULNERABILITY DESCRIPTION — first thing a user needs */}
          {finding.description && (
            <Section icon={<Info size={13} />} title="Vulnerability Description">
              <p className="text-sm leading-relaxed text-[var(--text-primary)] m-0 whitespace-pre-wrap">
                {finding.description}
              </p>
            </Section>
          )}

          {/* 2. SECURITY IDENTIFIERS — CVE, CVSS, CWE, OWASP */}
          {hasSecurityIds && <MetaChips finding={finding} />}

          {/* 3. AI REMEDIATION — on-demand, zero token cost until triggered */}
          <div className="rounded-xl border border-[var(--accent-border)] bg-[var(--bg-card)] shadow-2xs overflow-hidden">
            <div className="flex items-center gap-2 px-4 py-2.5 border-b border-[var(--accent-border)] bg-[color-mix(in_srgb,var(--accent-primary)_4%,transparent)]">
              <ShieldWarning size={13} weight="fill" className="text-[var(--accent-primary)]" />
              <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                AI Remediation & Fix Plan
              </span>
              <span className="ml-auto text-[10px] font-mono text-[var(--text-muted)] opacity-70">
                Zero-Token until Triggered
              </span>
            </div>
            <div className="px-4 py-4">
              <AIAnalysisPanel findingId={finding.id} initialData={existingRemediation} compact />
            </div>
          </div>

          {/* 4. RAW EVIDENCE & PROOF OF CONCEPT */}
          {finding.evidence && (
            <Section
              icon={<Terminal size={13} />}
              title="Raw Evidence & Proof of Concept"
              action={<CopyButton text={finding.evidence} label="Copy Evidence" />}
            >
              <pre className="font-mono text-xs leading-relaxed p-3.5 bg-[var(--bg-elevated)] border border-[var(--border-default)] rounded-lg text-[var(--text-primary)] whitespace-pre-wrap break-all overflow-x-auto m-0 max-h-56">
                {finding.evidence}
              </pre>
            </Section>
          )}

          {/* 5. REFERENCES & SECURITY INTELLIGENCE */}
          {references.length > 0 && <ReferencesSection references={references} />}

          {/* 6. ANALYST NOTES */}
          {finding.notes && (
            <Section icon={<Info size={13} />} title="Analyst Notes">
              <p className="text-xs sm:text-sm leading-relaxed m-0 text-[var(--text-secondary)] whitespace-pre-wrap">
                {finding.notes}
              </p>
            </Section>
          )}

          {/* 7. COMPLIANCE FRAMEWORKS */}
          {finding.compliance_tags && finding.compliance_tags.length > 0 && (
            <Section icon={<Tag size={13} />} title="Compliance Frameworks">
              <div className="flex flex-wrap gap-2">
                {finding.compliance_tags.map((tag, i) => (
                  <span
                    key={i}
                    className="px-2.5 py-1 text-xs font-semibold rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-default)] text-[var(--text-secondary)]"
                    title={tag.title || tag.name}
                  >
                    {tag.framework && <span className="opacity-60 mr-1">{tag.framework}·</span>}
                    {tag.name}
                  </span>
                ))}
              </div>
            </Section>
          )}

          {/* Status error */}
          {statusError && (
            <div className="flex items-center gap-2 p-3 text-xs font-semibold text-[var(--sev-high-text)] bg-[var(--sev-high-bg)] border border-[var(--sev-high-border)] rounded-xl">
              {statusError}
            </div>
          )}

          {/* Fixed success banner */}
          {saveOk && currentStatus === 'fixed' && (
            <div className="p-4 rounded-xl bg-[var(--status-success-bg)] border border-[var(--status-success-border)] flex items-center justify-between gap-3 flex-wrap">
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
                  className="px-3.5 py-1.5 text-xs font-bold rounded-lg text-[var(--accent-primary-text)] bg-[var(--bg-card)] border border-[var(--accent-border)] hover:bg-[var(--accent-primary)] hover:text-white transition-all cursor-pointer whitespace-nowrap shadow-2xs"
                >
                  Re-scan target
                </button>
              )}
            </div>
          )}
        </div>

        {/* ── Footer ── */}
        <div className="px-4 sm:px-6 py-3.5 border-t border-[var(--border-default)] bg-[var(--bg-card)] flex items-center justify-between flex-shrink-0 flex-wrap gap-3">
          <div className="flex items-center gap-3 flex-wrap text-xs text-[var(--text-muted)]">
            <p className="m-0">
              Created: {formatDate(finding.created_at)}
              {finding.updated_at && <span> · Updated: {formatDate(finding.updated_at)}</span>}
            </p>
            <button
              type="button"
              onClick={openInFindingsWorkspace}
              className="inline-flex items-center gap-1 bg-transparent border-none text-[var(--accent-primary-text)] hover:underline text-xs font-bold cursor-pointer p-0"
            >
              <ArrowSquareOut size={13} />
              <span>Open in Investigation Console</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-bold rounded-xl text-[var(--text-secondary)] hover:text-[var(--text-primary)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-default)] transition-all cursor-pointer shadow-2xs"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
