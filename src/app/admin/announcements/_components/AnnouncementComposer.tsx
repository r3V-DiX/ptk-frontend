'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  Megaphone,
  Mail,
  Bell,
  Globe,
  Users,
  Send,
  Bold,
  Italic,
  Strikethrough,
  Link as LinkIcon,
  Heading1,
  Heading2,
  ListOrdered,
  List,
  Quote,
  Code,
  Table,
  Eye,
  Maximize2,
  Sparkles,
  ShieldAlert,
  AlertTriangle,
  Info,
  Check,
  Edit3,
  ChevronDown,
  Zap,
  Tag,
  FileCode,
  Loader2,
  LayoutGrid,
  Radar,
  Shield,
  Network,
  Cpu,
  BarChart3,
  Sun,
  Moon,
  Code2,
  CheckCircle2,
  Circle,
  AlertCircle,
} from 'lucide-react';
import { AnnouncementUserPicker } from './AnnouncementUserPicker';
import { AnnouncementExternalEmailInput } from './AnnouncementExternalEmailInput';
import type {
  AnnouncementSeverity,
  AnnouncementTargetType,
  PromoTemplateSummary,
} from '@/features/platform-admin/types';

interface AdvisoryPreset {
  id: string;
  name: string;
  description: string;
  severity: AnnouncementSeverity;
  title: string;
  body: string;
  ctaLabel: string;
  ctaUrl: string;
}

const ADVISORY_PRESETS: AdvisoryPreset[] = [
  {
    id: 'php2shell-advisory',
    name: 'PHP2Shell Critical RCE (CVE-2026-109618)',
    description: 'Critical PHP runtime vulnerability notice with CVSS 9.2, affected versions matrix, and remediation checklist',
    severity: 'security',
    title: 'PHP2Shell: Critical PHP Vulnerabilities Could Enable Remote Code Execution',
    body: `| Assessment Metric | Details |
|---|---|
| **Threat Classification** | Critical Remote Code Execution (RCE) |
| **CVSS v4.0 Score** | **9.2 / 10.0** (Critical Severity) |
| **Target Component** | Core PHP Runtime Engine |
| **Remediation Status** | Official Security Patches Available |

## Executive Summary
PenToolKit Security Research is highlighting two critical vulnerabilities in the PHP runtime, collectively known as **PHP2Shell**.

The vulnerabilities can allow an unauthenticated remote attacker to execute arbitrary code on affected systems. Depending on the deployment and runtime configuration, successful exploitation may lead to server compromise, unauthorised access to sensitive information, or further malicious activity.

Organisations operating PHP-based websites, web applications, and internet-facing services should assess their exposure and prioritise remediation.

## Potential Impact
Successful exploitation may result in:
- **Remote code execution** on vulnerable servers.
- **Compromise of PHP-based web applications** and hosting environments.
- **Exposure of sensitive information** held in PHP process memory.
- **Further compromise** of systems accessible from the affected server.

> *Note: The vulnerabilities affect the PHP runtime itself, so exposure is not limited to a particular content management system.*

## Affected Versions and Remediation
The official PHP project has published fixed releases for supported branches.

| PHP Branch | Fixed Release | Status |
|---|---|---|
| **PHP 8.5.x** | 8.5.12 | Patched |
| **PHP 8.4.x** | 8.4.27 | Patched |
| **PHP 8.3.x** | 8.3.36 | Patched |
| **PHP 8.2.x** | 8.2.35 | Patched |
| **PHP <= 8.1.x** | *End of Life* | Vulnerable / Migrate Immediately |

Older and unsupported branches may also be affected. Consult the official advisory and your distribution's security guidance for applicable patches.

## Recommended Actions
1. **Identify exposed assets:** Inventory PHP applications, internet-facing services, containers, and server deployments. Confirm the exact runtime versions and configurations.
2. **Apply security updates:** Upgrade to the appropriate fixed PHP release. Restart affected services (\`php-fpm\`, Apache, Nginx) and verify that the updated runtime is running.
3. **Investigate suspicious activity:** Review PHP and web server logs for unusual multipart requests, repeated memory errors, unexpected process execution, and unauthorised file changes.
4. **Validate remediation:** Confirm the installed versions, assess any remaining exposure, and investigate potential compromise. Patching alone does not establish that a previously exposed system is clean.

## Official References and Further Reading
- [PHP Security Advisory (GHSA-6wmf-4rv5-p3rp)](https://github.com/php/php-src/security/advisories/GHSA-6wmf-4rv5-p3rp)
- [CVE-2026-109618 — NVD Detail](https://nvd.nist.gov/vuln/detail/CVE-2026-109618)
- [CVE-2026-109619 — NVD Detail](https://nvd.nist.gov/vuln/detail/CVE-2026-109619)
- [Technical Analysis — Wiz Research](https://www.wiz.io/blog/php2shell-php-rce)
- [Additional Guidance — NHS England Digital](https://digital.nhs.uk/cyber-alerts/2026/cc-4875)`,
    ctaLabel: 'View Vendor Advisory (GHSA)',
    ctaUrl: 'https://github.com/php/php-src/security/advisories/GHSA-6wmf-4rv5-p3rp',
  },
  {
    id: 'critical-cve',
    name: 'Critical Security Advisory (CVE / RCE)',
    description: 'Vulnerability notice with CVSS score, affected versions matrix, and mitigation steps',
    severity: 'security',
    title: 'Security Advisory: Critical Remote Code Execution in Apache HTTPD (CVE-2024-4577)',
    body: `**Vulnerability Classification:** Remote Code Execution (CVSS 9.8 Critical)  
**Affects:** Production web server instances operating under CGI execution mode.

## Executive Summary
A critical vulnerability was identified allowing unauthenticated remote attackers to execute arbitrary code via crafted parameter injection.

### Affected Systems Matrix
| Component | Vulnerable Versions | Fixed Release |
|---|---|---|
| HTTP Server | < 2.4.52 | 2.4.52+ |
| Core Runtime | 8.2 < 8.2.20 | 8.2.20 |
| Core Runtime | 8.3 < 8.3.8 | 8.3.8 |

### Indicators of Compromise (IoC)
- HTTP POST requests directed at CGI endpoints containing non-ASCII query strings
- Web server process spawned command shells (\`cmd.exe\` / \`/bin/sh\`)

### Immediate Action Required
1. Apply vendor security updates immediately across all production hosts.
2. Restrict public network exposure to administrative interfaces.
3. Review audit logs for suspicious execution attempts.

For technical questions or emergency assistance, contact our platform security team.`,
    ctaLabel: 'View Full Security Advisory',
    ctaUrl: 'https://pentoolkit.com/advisories/CVE-2024-4577',
  },
  {
    id: 'maintenance',
    name: 'Scheduled Platform Maintenance Window',
    description: 'Scheduled infrastructure maintenance notice with downtime window & service impact',
    severity: 'maintenance',
    title: 'Scheduled Maintenance: Database Engine Upgrades & Scanner Cluster Scaling',
    body: `**Maintenance Window:** Sunday, 02:00 UTC – 04:00 UTC  
**Expected Impact:** Intermittent scan scheduling delays (~15 minutes)

## Maintenance Scope
During this scheduled window, our engineering team will perform rolling database upgrades and scale distributed worker nodes across scanner clusters.

### Service Status Matrix
| Service | Status During Maintenance |
|---|---|
| Web Dashboard | Fully Operational |
| Scheduled Scanners | Queued and Resumed Automatically |
| API Endpoints | Brief 60-second connection reset |

Continuous uptime monitoring is active throughout the maintenance window. Real-time updates will be posted to the system status page.`,
    ctaLabel: 'Check Live System Status',
    ctaUrl: 'https://pentoolkit.com/status',
  },
  {
    id: 'platform-release',
    name: 'Platform & Scanner Fleet Engine Release',
    description: 'Feature release announcement with scanner engine updates and changelog highlights',
    severity: 'update',
    title: 'PenToolKit v2.5 Release: High-Throughput Scanner Fleet & Threat Intelligence Feed',
    body: `We are excited to roll out the latest platform updates to enhance scanner speed, accuracy, and threat discovery across all client deployments.

## Key Highlights
- **Distributed Scanner Fleet:** 3x throughput improvement on subfinder and port discovery runs.
- **Real-Time WebSocket Progress:** Granular real-time telemetry streaming for active scans.
- **SARIF v2.1.0 Export:** Enhanced executive reporting with industry-standard SARIF compliance.

### Updated Engine Capabilities
| Scanner Module | Previous Version | New Version |
|---|---|---|
| Network Mapper | 7.93 | 7.95 |
| Web Surface Crawler | v2.1 | v2.5 High-Concurrency |
| TLS/SSL Analyzer | TLS 1.2+ | Hybrid Post-Quantum Ready |

Visit our documentation center to learn more about the new scanning profiles.`,
    ctaLabel: 'Explore Release Notes',
    ctaUrl: 'https://pentoolkit.com/docs/release-v2.5',
  },
  {
    id: 'key-rotation',
    name: 'Urgent Credential & Secret Key Rotation',
    description: 'Security recommendation for rotating organization API keys and session tokens',
    severity: 'security',
    title: 'Security Recommendation: Mandatory 90-Day API Key & Secret Token Rotation',
    body: `**Action Required:** Rotate existing platform API keys before the upcoming compliance deadline.

## Overview
In compliance with industry security standards (SOC 2 & ISO 27001), all organizations must rotate API credentials every 90 days.

### Rotation Checklist
1. Navigate to **Organization Settings &rarr; API Keys**.
2. Generate a replacement key pair and update your CI/CD integration pipelines.
3. Deprecate and revoke all keys older than 90 days.

Please complete your credential rotation to ensure uninterrupted scan automation.`,
    ctaLabel: 'Manage API Credentials',
    ctaUrl: 'https://pentoolkit.com/settings/api-keys',
  },
];

interface AnnouncementComposerProps {
  title: string;
  setTitle: (v: string) => void;
  body: string;
  setBody: (v: string) => void;
  severity: AnnouncementSeverity;
  setSeverity: (v: AnnouncementSeverity) => void;
  targetType: AnnouncementTargetType;
  setTargetType: (v: AnnouncementTargetType) => void;
  selectedUserIds: string[];
  setSelectedUserIds: (ids: string[]) => void;
  externalEmails: string[];
  setExternalEmails: (emails: string[]) => void;
  sendEmail: boolean;
  setSendEmail: (v: boolean) => void;
  sendInApp: boolean;
  setSendInApp: (v: boolean) => void;
  ctaLabel: string;
  setCtaLabel: (v: string) => void;
  ctaUrl: string;
  setCtaUrl: (v: string) => void;
  promoTemplates?: PromoTemplateSummary[];
  templateId: string;
  setTemplateId: (v: string) => void;
  templateTheme: 'light' | 'dark';
  setTemplateTheme: (v: 'light' | 'dark') => void;
  onOpenConfirm: () => void;
  onSendTest?: () => void;
  isSendingTest?: boolean;
  externalSummary?: {
    valid_external_count?: number;
    suppressed_external_count?: number;
    invalid_external_count?: number;
  } | null;
  activeUsersCount?: number;
}

function getPromoTemplateIcon(id: string, name: string) {
  const key = `${id} ${name}`.toLowerCase();
  if (key.includes('recon')) return Radar;
  if (key.includes('web')) return Shield;
  if (key.includes('network') || key.includes('infra')) return Network;
  if (key.includes('ai') || key.includes('finding') || key.includes('analysis')) return Cpu;
  if (key.includes('report') || key.includes('studio')) return BarChart3;
  if (key.includes('platform')) return LayoutGrid;
  return Sparkles;
}

function getShortTemplateLabel(name: string): string {
  return name
    .replace(/\s*\([^)]*\)\s*/g, '')
    .replace(/^Pentoolkit\s+/i, '')
    .trim();
}

function TemplateThumbnail({
  theme,
  icon: Icon,
  isSelected,
}: {
  theme: 'light' | 'dark';
  icon: React.ComponentType<{ size?: number; className?: string }>;
  isSelected: boolean;
}) {
  const isDark = theme === 'dark';
  return (
    <div
      aria-hidden="true"
      className="w-9 h-9 rounded-lg border shrink-0 flex items-center justify-center transition-colors"
      style={{
        borderColor: isSelected
          ? 'var(--accent-border)'
          : isDark
          ? 'var(--border-strong)'
          : 'var(--border-default)',
        backgroundColor: isDark
          ? 'var(--text-primary)'
          : isSelected
          ? 'var(--bg-card)'
          : 'var(--bg-elevated)',
        color: isDark
          ? 'var(--text-inverse)'
          : isSelected
          ? 'var(--accent-text)'
          : 'var(--text-secondary)',
      }}
    >
      <Icon size={16} />
    </div>
  );
}

interface ComposerSectionProps {
  step: number;
  title: string;
  summary?: string;
  complete?: boolean;
  isOpen: boolean;
  onToggle: () => void;
  action?: React.ReactNode;
  children: React.ReactNode;
}

function ComposerSection({
  step,
  title,
  summary,
  complete = false,
  isOpen,
  onToggle,
  action,
  children,
}: ComposerSectionProps) {
  return (
    <section
      id={`composer-section-${step}`}
      className="pt-4 border-t border-[var(--border-subtle)] first:pt-0 first:border-t-0"
    >
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={isOpen}
          aria-controls={`composer-section-body-${step}`}
          className="flex flex-1 items-center gap-2.5 text-left min-w-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)] rounded-md py-1"
        >
          <span className="w-5 h-5 rounded-full text-[11px] font-semibold flex items-center justify-center shrink-0 border"
            style={
              complete
                ? {
                    backgroundColor: 'var(--ann-status-sent-bg)',
                    borderColor: 'var(--ann-status-sent-border)',
                    color: 'var(--ann-status-sent-text)',
                  }
                : {
                    fontFamily: 'var(--font-mono)',
                    backgroundColor: 'var(--accent-subtle)',
                    borderColor: 'var(--accent-border)',
                    color: 'var(--accent-text)',
                  }
            }
            aria-hidden="true"
          >
            {complete ? <Check size={11} strokeWidth={3} /> : step}
          </span>
          <div className="min-w-0 flex-1">
            <span className="text-[14px] font-semibold tracking-[-0.01em] text-[var(--text-primary)] block leading-tight truncate">
              {title}
            </span>
            {!isOpen && summary && (
              <span className="text-[12.5px] text-[var(--text-secondary)] block truncate mt-0.5">
                {summary}
              </span>
            )}
          </div>
          <span className="inline-flex items-center gap-1 text-[12.5px] font-medium text-[var(--text-muted)] shrink-0">
            <span className="hidden sm:inline">{isOpen ? 'Hide' : 'Edit'}</span>
            <ChevronDown
              size={14}
              className={`transition-transform duration-150 ${isOpen ? 'rotate-180' : ''}`}
              aria-hidden="true"
            />
          </span>
        </button>
        {isOpen && action && <div className="shrink-0">{action}</div>}
      </div>
      {isOpen && (
        <div
          id={`composer-section-body-${step}`}
          className="pt-3 space-y-3 animate-fadeIn"
        >
          {children}
        </div>
      )}
    </section>
  );
}

export function AnnouncementComposer({
  title,
  setTitle,
  body,
  setBody,
  severity,
  setSeverity,
  targetType,
  setTargetType,
  selectedUserIds,
  setSelectedUserIds,
  externalEmails,
  setExternalEmails,
  sendEmail,
  setSendEmail,
  sendInApp,
  setSendInApp,
  ctaLabel,
  setCtaLabel,
  ctaUrl,
  setCtaUrl,
  promoTemplates = [],
  templateId,
  setTemplateId,
  templateTheme,
  setTemplateTheme,
  onOpenConfirm,
  onSendTest,
  isSendingTest = false,
  externalSummary = null,
  activeUsersCount = 55,
}: AnnouncementComposerProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [presetMenuOpen, setPresetMenuOpen] = useState(false);
  const [contentMode, setContentMode] = useState<'markdown' | 'template'>(
    templateId ? 'template' : 'markdown'
  );
  // Start with Section 1 collapsed (it defaults to a valid audience + channels)
  // so admins immediately see Message Design & Message Details without clutter.
  const [openSections, setOpenSections] = useState<Record<number, boolean>>({
    1: false,
    2: true,
    3: true,
  });
  const [showCtaFields, setShowCtaFields] = useState(Boolean(ctaLabel.trim() || ctaUrl.trim()));

  // Auto-expand CTA fields if a preset or cloned announcement populates them
  useEffect(() => {
    if (ctaLabel.trim() || ctaUrl.trim()) {
      setShowCtaFields(true);
    }
  }, [ctaLabel, ctaUrl]);

  // Sync mode when parent sets or clears templateId (e.g. cloning Markdown vs Promo, or post-send reset)
  const prevTemplateIdRef = useRef(templateId);
  useEffect(() => {
    const prev = prevTemplateIdRef.current;
    prevTemplateIdRef.current = templateId;
    if (templateId) {
      setContentMode('template');
    } else if (prev && !templateId) {
      setContentMode('markdown');
    }
  }, [templateId]);

  const toggleSection = (step: number) => {
    setOpenSections((prev) => ({ ...prev, [step]: !prev[step] }));
  };

  const focusSection = (step: number) => {
    setOpenSections((prev) => ({ ...prev, [step]: true }));
    setTimeout(() => {
      const el = document.getElementById(`composer-section-${step}`);
      el?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }, 40);
  };

  const wordsCount = body.trim() ? body.trim().split(/\s+/).length : 0;
  const readTime = Math.max(1, Math.ceil(wordsCount / 200));

  const handleSelectPreset = (preset: AdvisoryPreset) => {
    if (
      (title.trim().length > 5 || body.trim().length > 20) &&
      (title.trim() !== preset.title.trim() || body.trim() !== preset.body.trim())
    ) {
      const confirmed = window.confirm(
        'Replace your current announcement draft with this template? Any unsaved edits will be lost.'
      );
      if (!confirmed) {
        setPresetMenuOpen(false);
        return;
      }
    }
    setTitle(preset.title);
    setBody(preset.body);
    setSeverity(preset.severity);
    setCtaLabel(preset.ctaLabel);
    setCtaUrl(preset.ctaUrl);
    setPresetMenuOpen(false);
  };

  const handleInsertMarkdown = (prefix: string, suffix: string = '') => {
    if (!textareaRef.current) return;
    const el = textareaRef.current;
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const selected = body.substring(start, end);
    const replacement = `${prefix}${selected || 'text'}${suffix}`;
    const newBody = body.substring(0, start) + replacement + body.substring(end);
    setBody(newBody);

    setTimeout(() => {
      el.focus();
      el.setSelectionRange(start + prefix.length, start + prefix.length + (selected.length || 4));
    }, 0);
  };

  const isExternalOnly = targetType === 'EXTERNAL_EMAILS';
  const hasPromoTemplate = Boolean(templateId);

  const deliverableExternalCount =
    externalSummary && typeof externalSummary.valid_external_count === 'number'
      ? externalSummary.valid_external_count
      : externalEmails.length;
  const suppressedExternalCount = externalSummary?.suppressed_external_count ?? 0;

  const isTestValid = title.trim().length >= 1 && (hasPromoTemplate || body.trim().length >= 2);

  const isFormValid =
    title.trim().length >= 2 &&
    (hasPromoTemplate || body.trim().length >= 2) &&
    (isExternalOnly ? deliverableExternalCount > 0 : (sendEmail || sendInApp)) &&
    (targetType === 'ALL_USERS' ||
      (targetType === 'SPECIFIC_USERS' && selectedUserIds.length > 0) ||
      (targetType === 'EXTERNAL_EMAILS' && deliverableExternalCount > 0));

  const effectiveEmail = isExternalOnly ? true : sendEmail;
  const effectiveInApp = isExternalOnly ? false : sendInApp;
  const channelsCount = (effectiveEmail ? 1 : 0) + (effectiveInApp ? 1 : 0);
  const channelsList = [effectiveEmail ? 'Email' : null, effectiveInApp ? 'In-App' : null]
    .filter(Boolean)
    .join(', ');

  const audienceCount =
    targetType === 'ALL_USERS'
      ? activeUsersCount
      : targetType === 'EXTERNAL_EMAILS'
      ? deliverableExternalCount
      : selectedUserIds.length;

  const readinessChecks = [
    {
      label: 'Subject',
      section: 3,
      ok: title.trim().length >= 2,
    },
    {
      label: contentMode === 'template' ? 'Template' : 'Message',
      section: contentMode === 'template' ? 2 : 3,
      ok: contentMode === 'template' ? Boolean(templateId) : body.trim().length >= 2,
    },
    {
      label: 'Audience',
      section: 1,
      ok: audienceCount > 0,
    },
    {
      label: 'Channels',
      section: 1,
      ok: isExternalOnly ? deliverableExternalCount > 0 : sendEmail || sendInApp,
    },
  ];
  const passedCount = readinessChecks.filter((c) => c.ok).length;
  const allPassed = passedCount === readinessChecks.length;
  const readinessPct = Math.round((passedCount / readinessChecks.length) * 100);

  return (
    <div
      id="announcement-composer"
      className="relative overflow-hidden space-y-5 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] p-5"
      style={{ boxShadow: 'var(--ann-card-shadow)' }}
    >
      {/* Subtle 2px live readiness hairline across top edge */}
      <div
        aria-hidden="true"
        className="absolute top-0 left-0 right-0 h-[3px]"
        style={{ backgroundColor: 'var(--border-subtle)' }}
      >
        <div
          className="h-full transition-all duration-300 ease-out"
          style={{
            width: `${readinessPct}%`,
            backgroundColor: allPassed ? 'var(--status-success)' : 'var(--accent-primary)',
          }}
        />
      </div>

      {/* Card Header with Preset Selector */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
        <div className="flex items-center gap-2 min-w-0">
          <Edit3 size={15} className="text-[var(--text-muted)] shrink-0" aria-hidden="true" />
          <h2 className="text-[15px] font-semibold tracking-[-0.015em] text-[var(--text-primary)] leading-tight truncate">
            Compose announcement
          </h2>
        </div>

        {contentMode === 'markdown' && (
          <div className="relative">
            <button
              type="button"
              onClick={() => setPresetMenuOpen((prev) => !prev)}
              aria-expanded={presetMenuOpen}
              aria-haspopup="menu"
              className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg text-[12.5px] font-semibold border transition-all cursor-pointer active:scale-[0.98] hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)]"
              style={{
                backgroundColor: 'var(--accent-subtle)',
                borderColor: 'var(--accent-border)',
                color: 'var(--accent-text)',
              }}
            >
              <Zap size={13} aria-hidden="true" />
              <span>Insert Preset</span>
              <ChevronDown
                size={12}
                className={`transition-transform duration-150 ${presetMenuOpen ? 'rotate-180' : ''}`}
                aria-hidden="true"
              />
            </button>

            {presetMenuOpen && (
              <>
                <div
                  className="fixed inset-0 z-40"
                  onClick={() => setPresetMenuOpen(false)}
                />
                <div
                  role="menu"
                  className="absolute right-0 top-full mt-2 w-80 rounded-xl bg-[var(--bg-card)] border border-[var(--border-default)] p-2 z-50 space-y-1 animate-fadeIn"
                  style={{ boxShadow: 'var(--shadow-dropdown)' }}
                >
                  <div className="px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--text-muted)] border-b border-[var(--border-subtle)] pb-1.5 mb-1">
                    Advisory Preset Templates
                  </div>
                  {ADVISORY_PRESETS.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      role="menuitem"
                      onClick={() => handleSelectPreset(p)}
                      className="w-full text-left p-2.5 rounded-lg hover:bg-[var(--bg-hover)] transition-colors group cursor-pointer border border-transparent hover:border-[var(--border-default)] focus-visible:outline-2 focus-visible:outline-[var(--accent-primary)]"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[13px] font-semibold text-[var(--text-primary)] group-hover:text-[var(--accent-text)] truncate">
                          {p.name}
                        </span>
                        <span
                          className="text-[11px] uppercase px-1.5 py-0.5 rounded font-semibold shrink-0"
                          style={{
                            backgroundColor:
                              p.severity === 'security'
                                ? 'var(--sev-critical-bg)'
                                : p.severity === 'maintenance'
                                ? 'var(--sev-medium-bg)'
                                : 'var(--accent-subtle)',
                            color:
                              p.severity === 'security'
                                ? 'var(--sev-critical-text)'
                                : p.severity === 'maintenance'
                                ? 'var(--sev-medium-text)'
                                : 'var(--accent-text)',
                          }}
                        >
                          {p.severity}
                        </span>
                      </div>
                      <p className="text-[11px] text-[var(--text-muted)] mt-0.5 line-clamp-2">
                        {p.description}
                      </p>
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>
        )}
      </div>

      {/* Section 1: Audience & Delivery */}
      <ComposerSection
        step={1}
        title="Audience & Delivery"
        complete={
          (targetType === 'ALL_USERS'
            ? activeUsersCount > 0
            : targetType === 'EXTERNAL_EMAILS'
            ? deliverableExternalCount > 0
            : selectedUserIds.length > 0) &&
          (isExternalOnly ? deliverableExternalCount > 0 : sendEmail || sendInApp)
        }
        summary={`${
          targetType === 'ALL_USERS'
            ? `All Users (${activeUsersCount.toLocaleString()})`
            : targetType === 'EXTERNAL_EMAILS'
            ? `External Emails (${deliverableExternalCount.toLocaleString()})`
            : `Specific Users (${selectedUserIds.length.toLocaleString()})`
        } · ${channelsList || 'No channel'}`}
        isOpen={openSections[1]}
        onToggle={() => toggleSection(1)}
      >
        <div
          role="group"
          aria-label="Target audience"
          className="relative grid grid-cols-3 p-[3px] rounded-[10px]"
          style={
            {
              backgroundColor: 'var(--bg-subtle)',
              '--n': 3,
              '--idx':
                targetType === 'SPECIFIC_USERS'
                  ? 1
                  : targetType === 'EXTERNAL_EMAILS'
                  ? 2
                  : 0,
            } as React.CSSProperties
          }
        >
          <span className="ann-seg-pill" aria-hidden="true" />
          <button
            type="button"
            aria-pressed={targetType === 'ALL_USERS'}
            onClick={() => setTargetType('ALL_USERS')}
            className="relative z-10 inline-flex items-center justify-center gap-1.5 h-8 px-2 rounded-lg text-[13px] font-semibold transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)] min-w-0"
            style={{
              color:
                targetType === 'ALL_USERS'
                  ? 'var(--accent-text)'
                  : 'var(--text-secondary)',
            }}
          >
            <Users size={13} aria-hidden="true" className="shrink-0" />
            <span className="truncate">All Users</span>
            <span
              className="hidden sm:inline text-[11px] tabular-nums opacity-75 shrink-0"
              style={{ fontFamily: 'var(--font-mono)' }}
            >
              {activeUsersCount.toLocaleString()}
            </span>
          </button>

          <button
            type="button"
            aria-pressed={targetType === 'SPECIFIC_USERS'}
            onClick={() => setTargetType('SPECIFIC_USERS')}
            className="relative z-10 inline-flex items-center justify-center gap-1.5 h-8 px-2 rounded-lg text-[13px] font-semibold transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)] min-w-0"
            style={{
              color:
                targetType === 'SPECIFIC_USERS'
                  ? 'var(--accent-text)'
                  : 'var(--text-secondary)',
            }}
          >
            <Globe size={13} aria-hidden="true" className="shrink-0" />
            <span className="truncate">Specific</span>
            {selectedUserIds.length > 0 && (
              <span
                className="text-[11px] tabular-nums opacity-75 shrink-0"
                style={{ fontFamily: 'var(--font-mono)' }}
              >
                {selectedUserIds.length}
              </span>
            )}
          </button>

          <button
            type="button"
            aria-pressed={targetType === 'EXTERNAL_EMAILS'}
            onClick={() => {
              setTargetType('EXTERNAL_EMAILS');
              setSendEmail(true);
              setSendInApp(false);
            }}
            className="relative z-10 inline-flex items-center justify-center gap-1.5 h-8 px-2 rounded-lg text-[13px] font-semibold transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)] min-w-0"
            style={{
              color:
                targetType === 'EXTERNAL_EMAILS'
                  ? 'var(--accent-text)'
                  : 'var(--text-secondary)',
            }}
          >
            <Mail size={13} aria-hidden="true" className="shrink-0" />
            <span className="truncate">External</span>
            {externalEmails.length > 0 && (
              <span
                className="text-[11px] tabular-nums opacity-75 shrink-0"
                style={{ fontFamily: 'var(--font-mono)' }}
              >
                {externalEmails.length}
              </span>
            )}
          </button>
        </div>

        {/* User Picker when SPECIFIC_USERS */}
        {targetType === 'SPECIFIC_USERS' && (
          <div className="animate-fadeIn">
            <AnnouncementUserPicker
              selectedUserIds={selectedUserIds}
              onChangeSelectedUserIds={setSelectedUserIds}
            />
          </div>
        )}

        {/* External Email Input when EXTERNAL_EMAILS */}
        {targetType === 'EXTERNAL_EMAILS' && (
          <div className="animate-fadeIn">
            <AnnouncementExternalEmailInput
              emails={externalEmails}
              onChangeEmails={setExternalEmails}
            />
          </div>
        )}

        {/* Delivery Channels */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap items-center gap-4">
            <label
              className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer select-none"
              style={{ color: sendEmail ? 'var(--text-primary)' : 'var(--text-secondary)' }}
            >
              <input
                type="checkbox"
                checked={sendEmail}
                onChange={(e) => setSendEmail(e.target.checked)}
                className="w-4 h-4 rounded border-[var(--border-strong)] accent-[var(--accent-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)] cursor-pointer"
              />
              <span>
                Email <span className="text-[var(--text-muted)]">(Resend)</span>
              </span>
            </label>

            <label
              className={`inline-flex items-center gap-2 text-xs font-medium select-none ${
                isExternalOnly ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'
              }`}
              style={{
                color:
                  !isExternalOnly && effectiveInApp
                    ? 'var(--text-primary)'
                    : 'var(--text-secondary)',
              }}
              title={isExternalOnly ? 'Not available for external email recipients' : undefined}
            >
              <input
                type="checkbox"
                disabled={isExternalOnly}
                checked={effectiveInApp}
                onChange={(e) => setSendInApp(e.target.checked)}
                className="w-4 h-4 rounded border-[var(--border-strong)] accent-[var(--accent-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)] disabled:cursor-not-allowed cursor-pointer"
              />
              <span>
                In-App{' '}
                {isExternalOnly && (
                  <span className="text-[var(--text-muted)]">(unavailable)</span>
                )}
              </span>
            </label>
          </div>

          {/* Inline validation hint for Section 1 */}
          <span className="text-[11px] text-[var(--text-muted)] tabular-nums">
            {targetType === 'SPECIFIC_USERS' && selectedUserIds.length === 0 ? (
              <span style={{ color: 'var(--sev-medium-text)' }}>Select at least 1 user</span>
            ) : targetType === 'EXTERNAL_EMAILS' && deliverableExternalCount === 0 ? (
              <span style={{ color: 'var(--sev-medium-text)' }}>Add at least 1 valid email</span>
            ) : !isExternalOnly && !sendEmail && !sendInApp ? (
              <span style={{ color: 'var(--sev-medium-text)' }}>Enable at least 1 channel</span>
            ) : (
              <>
                {suppressedExternalCount > 0 && (
                  <span style={{ color: 'var(--sev-medium-text)' }}>
                    {suppressedExternalCount} suppressed ·{' '}
                  </span>
                )}
                {channelsList || 'No channel'}
              </>
            )}
          </span>
        </div>
      </ComposerSection>

      {/* Section 2: Message Design */}
      <ComposerSection
        step={2}
        title="Message Design"
        complete={contentMode === 'markdown' || Boolean(templateId)}
        summary={
          contentMode === 'template'
            ? templateId
              ? `${getShortTemplateLabel(
                  promoTemplates.find((t) => t.id === templateId)?.name || 'HTML Template'
                )} · ${templateTheme === 'dark' ? 'Dark Hero' : 'Light Theme'}`
              : 'Promotional HTML Template (none selected)'
            : 'Custom Markdown Message'
        }
        isOpen={openSections[2]}
        onToggle={() => toggleSection(2)}
      >
        {/* Content Type Switch (clean filled track matching Target Audience) */}
        <div
          role="group"
          aria-label="Content type"
          className="relative grid grid-cols-2 p-[3px] rounded-[10px]"
          style={
            {
              backgroundColor: 'var(--bg-subtle)',
              '--n': 2,
              '--idx': contentMode === 'template' ? 1 : 0,
            } as React.CSSProperties
          }
        >
          <span className="ann-seg-pill" aria-hidden="true" />
          <button
            type="button"
            aria-pressed={contentMode === 'markdown'}
            onClick={() => {
              setContentMode('markdown');
              setTemplateId('');
            }}
            className="relative z-10 inline-flex items-center justify-center gap-1.5 h-8 px-3 rounded-lg text-xs font-semibold transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)]"
            style={{
              color:
                contentMode === 'markdown'
                  ? 'var(--accent-text)'
                  : 'var(--text-secondary)',
            }}
          >
            <Code2 size={13} aria-hidden="true" />
            <span className="truncate">Custom Markdown</span>
          </button>

          <button
            type="button"
            aria-pressed={contentMode === 'template'}
            disabled={promoTemplates.length === 0}
            onClick={() => {
              setContentMode('template');
              if (!templateId && promoTemplates.length > 0) {
                const first = promoTemplates[0];
                setTemplateId(first.id);
                if (!title.trim()) {
                  setTitle(first.default_subject);
                }
                setSendEmail(true);
              }
            }}
            className="relative z-10 inline-flex items-center justify-center gap-1.5 h-8 px-3 rounded-lg text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)]"
            style={{
              color:
                contentMode === 'template'
                  ? 'var(--accent-text)'
                  : 'var(--text-secondary)',
            }}
          >
            <LayoutGrid size={13} aria-hidden="true" />
            <span className="truncate">Promotional HTML</span>
          </button>
        </div>

        {/* Template Gallery (only in Promotional HTML mode) */}
        {contentMode === 'template' && promoTemplates.length > 0 && (
          <div className="space-y-2.5 animate-fadeIn">
            <div className="flex items-center justify-between gap-2 pt-1">
              <span className="text-xs font-semibold text-[var(--text-secondary)]">
                Choose a template
              </span>

              <div
                role="group"
                aria-label="Template theme"
                className="relative inline-grid grid-cols-2 p-[3px] rounded-[10px]"
                style={
                  {
                    backgroundColor: 'var(--bg-subtle)',
                    '--n': 2,
                    '--idx': templateTheme === 'dark' ? 1 : 0,
                  } as React.CSSProperties
                }
              >
                <span className="ann-seg-pill" aria-hidden="true" />
                <button
                  type="button"
                  aria-pressed={templateTheme === 'light'}
                  onClick={() => setTemplateTheme('light')}
                  className="relative z-10 inline-flex items-center justify-center gap-1 h-7 px-2.5 rounded-md text-[11px] font-semibold transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--accent-primary)] whitespace-nowrap"
                  style={{
                    color:
                      templateTheme === 'light'
                        ? 'var(--accent-text)'
                        : 'var(--text-secondary)',
                  }}
                >
                  <Sun size={11} aria-hidden="true" />
                  <span>Light</span>
                </button>
                <button
                  type="button"
                  aria-pressed={templateTheme === 'dark'}
                  onClick={() => setTemplateTheme('dark')}
                  className="relative z-10 inline-flex items-center justify-center gap-1 h-7 px-2.5 rounded-md text-[11px] font-semibold transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--accent-primary)] whitespace-nowrap"
                  style={{
                    color:
                      templateTheme === 'dark'
                        ? 'var(--accent-text)'
                        : 'var(--text-secondary)',
                  }}
                >
                  <Moon size={11} aria-hidden="true" />
                  <span>Dark Hero</span>
                </button>
              </div>
            </div>

            <div
              role="group"
              aria-label="Promotional HTML templates"
              className="grid grid-cols-1 sm:grid-cols-2 gap-2.5"
            >
              {promoTemplates.map((tpl) => {
                const Icon = getPromoTemplateIcon(tpl.id, tpl.name);
                const isSelected = templateId === tpl.id;
                return (
                  <button
                    key={tpl.id}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => {
                      setTemplateId(tpl.id);
                      if (!title.trim()) {
                        setTitle(tpl.default_subject);
                      }
                      setSendEmail(true);
                    }}
                    className="relative flex items-start gap-3 p-3 rounded-xl border text-left transition-all cursor-pointer active:scale-[0.98] hover:border-[var(--border-strong)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)]"
                    style={
                      isSelected
                        ? {
                            backgroundColor: 'var(--accent-subtle)',
                            borderColor: 'var(--accent-primary)',
                          }
                        : {
                            backgroundColor: 'var(--bg-card)',
                            borderColor: 'var(--border-default)',
                          }
                    }
                  >
                    <TemplateThumbnail
                      theme={templateTheme}
                      icon={Icon}
                      isSelected={isSelected}
                    />
                    <div className="min-w-0 flex-1 pr-5">
                      <p
                        className="text-xs font-semibold leading-tight"
                        style={{
                          color: isSelected ? 'var(--accent-text)' : 'var(--text-primary)',
                        }}
                      >
                        {getShortTemplateLabel(tpl.name)}
                      </p>
                      <p className="text-[11px] text-[var(--text-secondary)] mt-1 leading-relaxed">
                        {tpl.description}
                      </p>
                    </div>
                    {isSelected && (
                      <span
                        className="absolute top-2.5 right-2.5 w-4 h-4 rounded-full flex items-center justify-center"
                        style={{
                          backgroundColor: 'var(--accent-primary)',
                          color: 'var(--text-inverse)',
                        }}
                        aria-hidden="true"
                      >
                        <Check size={10} strokeWidth={3} />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </ComposerSection>

      {/* Section 3: Message Details */}
      <ComposerSection
        step={3}
        title="Message Details"
        complete={
          title.trim().length >= 2 &&
          (contentMode === 'template' ? Boolean(templateId) : body.trim().length >= 2)
        }
        summary={
          title.trim()
            ? title.trim()
            : contentMode === 'template'
            ? 'Add a subject line'
            : 'Add subject & message content'
        }
        isOpen={openSections[3]}
        onToggle={() => toggleSection(3)}
      >
      {/* Announcement Category & Severity Badge Selector (Custom Markdown only) */}
      {!hasPromoTemplate && (
      <div className="space-y-1.5">
        <span className="block text-xs font-semibold text-[var(--text-primary)]">
          Category &amp; severity
        </span>
        <div
          role="group"
          aria-label="Announcement category and severity"
          className="relative grid grid-cols-4 p-[3px] rounded-[10px]"
          style={
            {
              backgroundColor: 'var(--bg-subtle)',
              '--n': 4,
              '--idx':
                severity === 'maintenance'
                  ? 1
                  : severity === 'security'
                  ? 2
                  : severity === 'update'
                  ? 3
                  : 0,
            } as React.CSSProperties
          }
        >
          <span className="ann-seg-pill" aria-hidden="true" />
          {(
            [
              {
                key: 'info',
                label: 'General',
                icon: Info,
                activeText: 'var(--ann-icon-users-text)',
                iconColor: 'var(--status-info)',
              },
              {
                key: 'maintenance',
                label: 'Maintenance',
                icon: AlertTriangle,
                activeText: 'var(--sev-medium-text)',
                iconColor: 'var(--sev-medium)',
              },
              {
                key: 'security',
                label: 'Security',
                icon: ShieldAlert,
                activeText: 'var(--sev-critical-text)',
                iconColor: 'var(--sev-critical)',
              },
              {
                key: 'update',
                label: 'Update',
                icon: Sparkles,
                activeText: 'var(--ann-icon-inapp-text)',
                iconColor: 'var(--ann-icon-inapp-text)',
              },
            ] as const
          ).map((item) => {
            const isSelected = severity === item.key;
            const ItemIcon = item.icon;
            return (
              <button
                key={item.key}
                type="button"
                aria-pressed={isSelected}
                onClick={() => setSeverity(item.key)}
                className="relative z-10 inline-flex items-center justify-center gap-1.5 h-8 px-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)] min-w-0"
                style={{
                  color: isSelected ? item.activeText : 'var(--text-secondary)',
                }}
              >
                <ItemIcon
                  size={13}
                  className="shrink-0"
                  style={{ color: item.iconColor }}
                  aria-hidden="true"
                />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>
      )}

      {/* Subject Line */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <label
            htmlFor="announcement-subject-input"
            className="text-xs font-semibold text-[var(--text-primary)]"
          >
            Subject <span style={{ color: 'var(--status-error)' }}>*</span>
          </label>
          {title.length > 0 && (
            <span
              className="text-[11px] text-[var(--text-muted)] tabular-nums"
              style={{ fontFamily: 'var(--font-mono)' }}
            >
              {title.length} chars
            </span>
          )}
        </div>
        <input
          id="announcement-subject-input"
          type="text"
          placeholder="Enter announcement subject..."
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="w-full h-9 px-3 rounded-lg text-[13px] bg-[var(--bg-input)] border border-[var(--border-default)] hover:border-[var(--border-strong)] focus:border-[var(--accent-primary)] focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-[var(--accent-primary)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] transition-all font-medium"
        />
      </div>

      {/* Active Promo Template Summary Strip */}
      {hasPromoTemplate && (() => {
        const activeTpl = promoTemplates.find((t) => t.id === templateId);
        if (!activeTpl) return null;
        const ActiveIcon = getPromoTemplateIcon(activeTpl.id, activeTpl.name);
        return (
          <div
            className="flex items-start gap-3 p-3.5 rounded-xl border"
            style={{
              backgroundColor: 'var(--ann-surface-soft)',
              borderColor: 'var(--border-subtle)',
            }}
          >
            <span
              className="w-8 h-8 rounded-lg border flex items-center justify-center shrink-0 mt-0.5"
              style={{
                backgroundColor: 'var(--ann-icon-brand-bg)',
                borderColor: 'var(--ann-icon-brand-border)',
                color: 'var(--ann-icon-brand-text)',
              }}
              aria-hidden="true"
            >
              <ActiveIcon size={15} />
            </span>
            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-semibold text-[var(--text-primary)]">
                  {activeTpl.name}
                </p>
                <span
                  className="text-[11px] font-semibold px-2 py-0.5 rounded-full border"
                  style={{
                    backgroundColor: 'var(--bg-card)',
                    borderColor: 'var(--border-default)',
                    color: 'var(--text-secondary)',
                    fontFamily: 'var(--font-mono)',
                  }}
                >
                  {templateTheme === 'dark' ? 'Dark Hero' : 'Light Theme'}
                </span>
              </div>
              <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed">
                {activeTpl.description}
              </p>
              <p className="text-[11px] text-[var(--text-muted)]">
                Delivered as responsive HTML with plain-text fallback and signed one-click unsubscribe links.
              </p>
            </div>
          </div>
        );
      })()}

      {/* Main Announcement Content with Rich Toolbar (Custom Markdown only) */}
      {!hasPromoTemplate && (
      <>
      <div className="space-y-1.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label
            htmlFor="announcement-body-input"
            className="text-xs font-semibold text-[var(--text-primary)]"
          >
            Message Content <span style={{ color: 'var(--status-error)' }}>*</span>
          </label>
          <div className="flex items-center gap-2 text-[11px] text-[var(--text-muted)]">
            {wordsCount > 0 && (
              <span
                className="text-[11px] font-medium px-2 py-0.5 rounded-md tabular-nums"
                style={{
                  fontFamily: 'var(--font-mono)',
                  backgroundColor: 'var(--accent-subtle)',
                  color: 'var(--accent-text)',
                }}
              >
                {wordsCount} words · ~{readTime} min
              </span>
            )}
          </div>
        </div>

        <div className="rounded-xl border border-[var(--border-default)] overflow-hidden focus-within:border-[var(--accent-primary)] focus-within:ring-2 focus-within:ring-[var(--accent-primary)]/20 transition-all">
          {/* Toolbar */}
          <div className="flex flex-wrap items-center gap-1 px-2 py-1.5 bg-[var(--bg-elevated)] border-b border-[var(--border-default)] text-[var(--text-secondary)]">
            <button
              type="button"
              onClick={() => handleInsertMarkdown('**', '**')}
              title="Bold"
              aria-label="Bold"
              className="p-1.5 rounded-md hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] focus-visible:outline-2 focus-visible:outline-[var(--accent-primary)] transition-colors cursor-pointer"
            >
              <Bold size={14} />
            </button>
            <button
              type="button"
              onClick={() => handleInsertMarkdown('*', '*')}
              title="Italic"
              aria-label="Italic"
              className="p-1.5 rounded-md hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] focus-visible:outline-2 focus-visible:outline-[var(--accent-primary)] transition-colors cursor-pointer"
            >
              <Italic size={14} />
            </button>
            <button
              type="button"
              onClick={() => handleInsertMarkdown('~~', '~~')}
              title="Strikethrough"
              aria-label="Strikethrough"
              className="p-1.5 rounded-md hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] focus-visible:outline-2 focus-visible:outline-[var(--accent-primary)] transition-colors cursor-pointer"
            >
              <Strikethrough size={14} />
            </button>
            <button
              type="button"
              onClick={() => handleInsertMarkdown('[Link Text](', 'https://example.com)')}
              title="Insert link"
              aria-label="Insert link"
              className="p-1.5 rounded-md hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] focus-visible:outline-2 focus-visible:outline-[var(--accent-primary)] transition-colors cursor-pointer"
            >
              <LinkIcon size={14} />
            </button>

            <span className="w-px h-4 bg-[var(--border-default)] mx-1" aria-hidden="true" />

            <button
              type="button"
              onClick={() => handleInsertMarkdown('\n# ', '')}
              title="Heading 1"
              aria-label="Heading 1"
              className="px-1.5 py-1 rounded-md hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] focus-visible:outline-2 focus-visible:outline-[var(--accent-primary)] transition-colors cursor-pointer text-[11px] font-bold"
              style={{ fontFamily: 'var(--font-mono)' }}
            >
              H1
            </button>
            <button
              type="button"
              onClick={() => handleInsertMarkdown('\n## ', '')}
              title="Heading 2"
              aria-label="Heading 2"
              className="px-1.5 py-1 rounded-md hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] focus-visible:outline-2 focus-visible:outline-[var(--accent-primary)] transition-colors cursor-pointer text-[11px] font-bold"
              style={{ fontFamily: 'var(--font-mono)' }}
            >
              H2
            </button>
            <button
              type="button"
              onClick={() => handleInsertMarkdown('\n1. ', '')}
              title="Numbered List"
              aria-label="Numbered List"
              className="p-1.5 rounded-md hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] focus-visible:outline-2 focus-visible:outline-[var(--accent-primary)] transition-colors cursor-pointer"
            >
              <ListOrdered size={14} />
            </button>
            <button
              type="button"
              onClick={() => handleInsertMarkdown('\n- ', '')}
              title="Bullet List"
              aria-label="Bullet List"
              className="p-1.5 rounded-md hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] focus-visible:outline-2 focus-visible:outline-[var(--accent-primary)] transition-colors cursor-pointer"
            >
              <List size={14} />
            </button>
            <button
              type="button"
              onClick={() => handleInsertMarkdown('\n> ', '')}
              title="Quote"
              aria-label="Quote"
              className="p-1.5 rounded-md hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] focus-visible:outline-2 focus-visible:outline-[var(--accent-primary)] transition-colors cursor-pointer"
            >
              <Quote size={14} />
            </button>
            <button
              type="button"
              onClick={() => handleInsertMarkdown('`', '`')}
              title="Inline code"
              aria-label="Inline code"
              className="p-1.5 rounded-md hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] focus-visible:outline-2 focus-visible:outline-[var(--accent-primary)] transition-colors cursor-pointer"
            >
              <Code size={14} />
            </button>
            <button
              type="button"
              onClick={() => handleInsertMarkdown('\n| Column 1 | Column 2 |\n|---|---|\n| Item 1 | Item 2 |\n', '')}
              title="Insert Table"
              aria-label="Insert Table"
              className="p-1.5 rounded-md hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] focus-visible:outline-2 focus-visible:outline-[var(--accent-primary)] transition-colors cursor-pointer"
            >
              <Table size={14} />
            </button>

            {/* Quick Cybersecurity Helpers (right-aligned neutral chips) */}
            <div className="flex items-center gap-1 ml-auto">
              <button
                type="button"
                onClick={() => handleInsertMarkdown('CVE-2026-', '')}
                title="Insert CVE Tag"
                className="px-2 py-0.5 rounded-md text-[11px] font-medium border border-[var(--border-default)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--accent-primary)]"
                style={{ fontFamily: 'var(--font-mono)' }}
              >
                + CVE
              </button>
              <button
                type="button"
                onClick={() => handleInsertMarkdown('\n| Component | Affected | Fixed |\n|---|---|---|\n| Core Engine | < 1.4.0 | 1.4.0 |\n', '')}
                title="Insert Impact / CVSS Table"
                className="px-2 py-0.5 rounded-md text-[11px] font-medium border border-[var(--border-default)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--accent-primary)]"
                style={{ fontFamily: 'var(--font-mono)' }}
              >
                + CVSS Table
              </button>
              <button
                type="button"
                onClick={() => handleInsertMarkdown('\n```bash\n# Verify exploit indicator / IOC check\ncurl -s -I https://target.local/\n```\n', '')}
                title="Insert Proof of Concept / IOC Block"
                className="px-2 py-0.5 rounded-md text-[11px] font-medium border border-[var(--border-default)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--accent-primary)]"
                style={{ fontFamily: 'var(--font-mono)' }}
              >
                + PoC
              </button>
            </div>
          </div>

          <textarea
            id="announcement-body-input"
            ref={textareaRef}
            rows={7}
            placeholder="Write your message in Markdown..."
            value={body}
            onChange={(e) => setBody(e.target.value)}
            className="w-full p-3.5 text-[13px] bg-[var(--bg-input)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none leading-relaxed resize-y block"
          />
        </div>
      </div>

      {/* Collapsible Optional Call-to-Action */}
      {showCtaFields ? (
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[var(--text-primary)]">
              Call-to-action button{' '}
              <span className="text-[11px] text-[var(--text-muted)] font-normal">(Optional)</span>
            </span>
            {!ctaLabel.trim() && !ctaUrl.trim() && (
              <button
                type="button"
                onClick={() => setShowCtaFields(false)}
                className="text-[11px] font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                Remove
              </button>
            )}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              id="announcement-cta-label"
              type="text"
              aria-label="CTA Label"
              placeholder="Button label, e.g., View Status"
              value={ctaLabel}
              onChange={(e) => setCtaLabel(e.target.value)}
              className="w-full h-9 px-3 rounded-lg text-[13px] bg-[var(--bg-input)] border border-[var(--border-default)] hover:border-[var(--border-strong)] focus:border-[var(--accent-primary)] focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-[var(--accent-primary)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] transition-all"
            />
            <input
              id="announcement-cta-url"
              type="text"
              aria-label="CTA Link URL"
              placeholder="https://pentoolkit.com/status"
              value={ctaUrl}
              onChange={(e) => setCtaUrl(e.target.value)}
              className="w-full h-9 px-3 rounded-lg text-[13px] bg-[var(--bg-input)] border border-[var(--border-default)] hover:border-[var(--border-strong)] focus:border-[var(--accent-primary)] focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-[var(--accent-primary)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] transition-all"
            />
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setShowCtaFields(true)}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--accent-text)] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)] rounded-md"
        >
          <span>+ Add call-to-action button (optional)</span>
        </button>
      )}
      </>
      )}
      </ComposerSection>

      {/* Single-Line Broadcast Command Bar (no duplicate validation text) */}
      <div className="pt-4 border-t border-[var(--border-subtle)] space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-3" role="group" aria-label="Broadcast readiness checks">
            {readinessChecks.map((c) => (
              <button
                key={c.label}
                type="button"
                onClick={() => !c.ok && focusSection(c.section)}
                className={`inline-flex items-center gap-1.5 text-[11px] font-medium transition-colors ${
                  c.ok
                    ? 'px-2 py-0.5 rounded-full border cursor-default font-semibold'
                    : 'text-[var(--text-muted)] hover:text-[var(--accent-text)] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)] rounded-md'
                }`}
                style={
                  c.ok
                    ? {
                        backgroundColor: 'var(--ann-status-sent-bg)',
                        borderColor: 'var(--ann-status-sent-border)',
                        color: 'var(--ann-status-sent-text)',
                      }
                    : undefined
                }
                title={c.ok ? `${c.label} ready` : `Jump to ${c.label}`}
              >
                {c.ok ? (
                  <CheckCircle2 size={11} aria-hidden="true" />
                ) : (
                  <Circle size={11} aria-hidden="true" />
                )}
                <span>{c.label}</span>
              </button>
            ))}
          </div>

          <span
            className="text-[11px] font-bold tabular-nums"
            style={{
              fontFamily: 'var(--font-mono)',
              color: allPassed ? 'var(--ann-status-sent-text)' : 'var(--text-muted)',
            }}
          >
            {allPassed ? 'Ready · 4/4' : `${passedCount}/4 ready`}
          </span>
        </div>

        {/* Recipient Summary + Action Buttons */}
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs text-[var(--text-secondary)] min-w-0">
            <Users
              size={14}
              className="shrink-0"
              style={{ color: 'var(--accent-text)' }}
              aria-hidden="true"
            />
            <p className="truncate">
              <span
                className="font-semibold text-[var(--text-primary)] tabular-nums"
                style={{ fontFamily: 'var(--font-mono)' }}
              >
                {audienceCount.toLocaleString()}
              </span>{' '}
              {targetType === 'EXTERNAL_EMAILS' ? 'deliverable' : 'recipient'}
              {audienceCount === 1 || targetType === 'EXTERNAL_EMAILS' ? '' : 's'}
              {targetType === 'EXTERNAL_EMAILS' && suppressedExternalCount > 0 && (
                <span
                  className="ml-1.5 font-medium tabular-nums"
                  style={{ color: 'var(--sev-medium-text)' }}
                >
                  · {suppressedExternalCount} suppressed
                </span>
              )}
              <span className="ml-1.5 text-[var(--text-muted)]">
                · {channelsCount} channel{channelsCount === 1 ? '' : 's'}
                {channelsList ? ` (${channelsList})` : ''}
              </span>
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {onSendTest && (
              <button
                type="button"
                disabled={!isTestValid || isSendingTest}
                onClick={onSendTest}
                className="inline-flex items-center justify-center gap-1.5 h-9 px-4 rounded-lg text-xs font-semibold bg-[var(--bg-card)] border border-[var(--border-default)] hover:bg-[var(--bg-hover)] hover:border-[var(--border-strong)] text-[var(--text-primary)] active:scale-[0.98] transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)]"
              >
                {isSendingTest ? (
                  <>
                    <Loader2 size={14} className="animate-spin" aria-hidden="true" />
                    <span>Sending…</span>
                  </>
                ) : (
                  <>
                    <Send size={13} aria-hidden="true" />
                    <span>Send Test</span>
                  </>
                )}
              </button>
            )}
            <button
              type="button"
              disabled={!isFormValid}
              onClick={onOpenConfirm}
              className="inline-flex items-center justify-center gap-1.5 h-9 px-4 rounded-lg text-xs font-semibold transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)] active:scale-[0.98] hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:opacity-60 cursor-pointer"
              style={
                isFormValid
                  ? {
                      backgroundColor: 'var(--accent-primary)',
                      color: 'var(--text-inverse)',
                    }
                  : {
                      backgroundColor: 'var(--bg-elevated)',
                      color: 'var(--text-muted)',
                      border: '1px solid var(--border-default)',
                    }
              }
            >
              <Megaphone size={13} aria-hidden="true" />
              <span>Broadcast Announcement</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
