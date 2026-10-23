'use client';

import React, { useRef, useState } from 'react';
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
} from 'lucide-react';
import { AnnouncementUserPicker } from './AnnouncementUserPicker';
import type { AnnouncementSeverity, AnnouncementTargetType } from '@/features/platform-admin/types';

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
  sendEmail: boolean;
  setSendEmail: (v: boolean) => void;
  sendInApp: boolean;
  setSendInApp: (v: boolean) => void;
  ctaLabel: string;
  setCtaLabel: (v: string) => void;
  ctaUrl: string;
  setCtaUrl: (v: string) => void;
  onOpenConfirm: () => void;
  activeUsersCount?: number;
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
  sendEmail,
  setSendEmail,
  sendInApp,
  setSendInApp,
  ctaLabel,
  setCtaLabel,
  ctaUrl,
  setCtaUrl,
  onOpenConfirm,
  activeUsersCount = 55,
}: AnnouncementComposerProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [presetMenuOpen, setPresetMenuOpen] = useState(false);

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

  const isFormValid =
    title.trim().length >= 2 &&
    body.trim().length >= 2 &&
    (sendEmail || sendInApp) &&
    (targetType === 'ALL_USERS' || selectedUserIds.length > 0);

  const channelsCount = (sendEmail ? 1 : 0) + (sendInApp ? 1 : 0);
  const channelsList = [sendEmail ? 'Email' : null, sendInApp ? 'In-App' : null]
    .filter(Boolean)
    .join(', ');

  return (
    <div id="announcement-composer" className="space-y-6 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] p-6 shadow-xs">
      {/* Header with Preset Selector & Category Pills */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[var(--border-default)] pb-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-purple-500/10 border border-purple-500/20 flex items-center justify-center text-purple-500 shrink-0">
            <Megaphone size={18} />
          </div>
          <div>
            <h2 className="text-base font-bold text-[var(--text-primary)] flex items-center gap-2">
              Compose Announcement
            </h2>
            <p className="text-xs text-[var(--text-secondary)] mt-0.5">
              Create and broadcast administrative notices across email and in-app channels.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 self-start sm:self-auto">
          {/* Preset Templates Dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setPresetMenuOpen((prev) => !prev)}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-purple-500/10 hover:bg-purple-500/15 text-purple-600 dark:text-purple-400 border border-purple-500/25 transition-all cursor-pointer shadow-2xs"
            >
              <Zap size={13} className="text-purple-500" />
              <span>Insert Preset</span>
              <ChevronDown size={12} className={`transition-transform duration-150 ${presetMenuOpen ? 'rotate-180' : ''}`} />
            </button>

            {presetMenuOpen && (
              <>
                <div
                  className="fixed inset-0 z-40"
                  onClick={() => setPresetMenuOpen(false)}
                />
                <div className="absolute right-0 top-full mt-1.5 w-80 rounded-xl bg-[var(--bg-card)] border border-[var(--border-default)] shadow-xl p-2 z-50 space-y-1 animate-fadeIn">
                <div className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)] border-b border-[var(--border-subtle)] pb-1.5 mb-1">
                  Advisory Preset Templates
                </div>
                {ADVISORY_PRESETS.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => handleSelectPreset(p)}
                    className="w-full text-left p-2.5 rounded-lg hover:bg-[var(--bg-elevated)] transition-colors group cursor-pointer border border-transparent hover:border-[var(--border-default)]"
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-xs font-bold text-[var(--text-primary)] group-hover:text-purple-600 dark:group-hover:text-purple-400">
                        {p.name}
                      </span>
                      <span
                        className={`text-[9px] uppercase px-1.5 py-0.5 rounded font-bold ${
                          p.severity === 'security'
                            ? 'bg-red-500/10 text-red-500'
                            : p.severity === 'maintenance'
                            ? 'bg-amber-500/10 text-amber-500'
                            : 'bg-purple-500/10 text-purple-400'
                        }`}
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
        </div>
      </div>

      {/* Target Audience Controls */}
      <div className="space-y-2.5">
        <label className="block text-[11px] font-bold uppercase tracking-wider text-[var(--text-primary)]">
          Target Audience
        </label>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          {/* Option 1: Broadcast to All Users */}
          <button
            type="button"
            onClick={() => setTargetType('ALL_USERS')}
            className={`relative flex items-start gap-3.5 p-4 rounded-xl border text-left transition-all cursor-pointer ${
              targetType === 'ALL_USERS'
                ? 'bg-purple-50/60 dark:bg-purple-950/20 border-purple-500/60 shadow-xs ring-1 ring-purple-500/30'
                : 'bg-[var(--bg-elevated)] border-[var(--border-default)] hover:border-[var(--border-strong)]'
            }`}
          >
            <div className="w-8 h-8 rounded-lg bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0 mt-0.5">
              <Globe size={16} />
            </div>
            <div className="pr-6">
              <p className="text-xs font-bold text-[var(--text-primary)]">Broadcast to All Users</p>
              <p className="text-[11px] text-[var(--text-secondary)] mt-0.5 leading-relaxed">
                Delivers to all {activeUsersCount} registered active users across the platform.
              </p>
            </div>
            {targetType === 'ALL_USERS' && (
              <div className="absolute top-3.5 right-3.5 w-5 h-5 rounded-full bg-purple-600 text-white flex items-center justify-center shadow-xs">
                <Check size={12} strokeWidth={3} />
              </div>
            )}
          </button>

          {/* Option 2: Select Specific Users */}
          <button
            type="button"
            onClick={() => setTargetType('SPECIFIC_USERS')}
            className={`relative flex items-start gap-3.5 p-4 rounded-xl border text-left transition-all cursor-pointer ${
              targetType === 'SPECIFIC_USERS'
                ? 'bg-purple-50/60 dark:bg-purple-950/20 border-purple-500/60 shadow-xs ring-1 ring-purple-500/30'
                : 'bg-[var(--bg-elevated)] border-[var(--border-default)] hover:border-[var(--border-strong)]'
            }`}
          >
            <div className="w-8 h-8 rounded-lg bg-purple-500/10 text-purple-600 dark:text-purple-400 flex items-center justify-center shrink-0 mt-0.5">
              <Users size={16} />
            </div>
            <div className="pr-6">
              <p className="text-xs font-bold text-[var(--text-primary)]">Select Specific Users</p>
              <p className="text-[11px] text-[var(--text-secondary)] mt-0.5 leading-relaxed">
                Choose individual users, search by email, or filter by platform role.
              </p>
            </div>
            {targetType === 'SPECIFIC_USERS' && (
              <div className="absolute top-3.5 right-3.5 w-5 h-5 rounded-full bg-purple-600 text-white flex items-center justify-center shadow-xs">
                <Check size={12} strokeWidth={3} />
              </div>
            )}
          </button>
        </div>

        {/* User Picker when SPECIFIC_USERS */}
        {targetType === 'SPECIFIC_USERS' && (
          <div className="pt-2 animate-fadeIn">
            <AnnouncementUserPicker
              selectedUserIds={selectedUserIds}
              onChangeSelectedUserIds={setSelectedUserIds}
            />
          </div>
        )}
      </div>

      {/* Delivery Channels */}
      <div className="space-y-2.5">
        <label className="block text-[11px] font-bold uppercase tracking-wider text-[var(--text-primary)]">
          Delivery Channels
        </label>
        <div className="flex flex-wrap gap-4">
          <label className={`flex items-center gap-2.5 px-4 py-2.5 rounded-xl border transition-all cursor-pointer ${
            sendEmail
              ? 'bg-emerald-50/50 dark:bg-emerald-950/20 border-emerald-500/40 text-[var(--text-primary)]'
              : 'bg-[var(--bg-elevated)] border-[var(--border-default)] text-[var(--text-secondary)]'
          }`}>
            <input
              type="checkbox"
              checked={sendEmail}
              onChange={(e) => setSendEmail(e.target.checked)}
              className="rounded border-[var(--border-strong)] text-emerald-500 focus:ring-0 w-4 h-4 cursor-pointer"
            />
            <div className="flex items-center gap-1.5 text-xs font-semibold">
              <Mail size={15} className="text-emerald-500" />
              Branded Email Broadcast (Resend)
            </div>
          </label>

          <label className={`flex items-center gap-2.5 px-4 py-2.5 rounded-xl border transition-all cursor-pointer ${
            sendInApp
              ? 'bg-blue-50/50 dark:bg-blue-950/20 border-blue-500/40 text-[var(--text-primary)]'
              : 'bg-[var(--bg-elevated)] border-[var(--border-default)] text-[var(--text-secondary)]'
          }`}>
            <input
              type="checkbox"
              checked={sendInApp}
              onChange={(e) => setSendInApp(e.target.checked)}
              className="rounded border-[var(--border-strong)] text-blue-500 focus:ring-0 w-4 h-4 cursor-pointer"
            />
            <div className="flex items-center gap-1.5 text-xs font-semibold">
              <Bell size={15} className="text-blue-500" />
              In-App Notification (TopNav Bell)
            </div>
          </label>
        </div>
      </div>

      {/* Announcement Category & Severity Badge Selector */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <label className="block text-[11px] font-bold uppercase tracking-wider text-[var(--text-primary)]">
            Category & Severity Badge
          </label>
          <span className="text-[10px] text-[var(--text-muted)]">
            Controls email header badge & priority indicator
          </span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {(
            [
              { key: 'info', label: 'General', subtitle: 'Platform Broadcast', icon: Info, color: 'text-blue-500', activeBg: 'bg-blue-500/10 border-blue-500/50 text-blue-600 dark:text-blue-400 ring-1 ring-blue-500/20' },
              { key: 'maintenance', label: 'Maintenance', subtitle: 'Maintenance Notice', icon: AlertTriangle, color: 'text-amber-500', activeBg: 'bg-amber-500/10 border-amber-500/50 text-amber-600 dark:text-amber-400 ring-1 ring-amber-500/20' },
              { key: 'security', label: 'Security', subtitle: 'Security Advisory', icon: ShieldAlert, color: 'text-red-500', activeBg: 'bg-red-500/10 border-red-500/50 text-red-600 dark:text-red-400 ring-1 ring-red-500/20' },
              { key: 'update', label: 'Update', subtitle: 'Platform Release', icon: Sparkles, color: 'text-purple-500', activeBg: 'bg-purple-500/10 border-purple-500/50 text-purple-600 dark:text-purple-400 ring-1 ring-purple-500/20' },
            ] as const
          ).map((item) => {
            const isSelected = severity === item.key;
            const ItemIcon = item.icon;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setSeverity(item.key)}
                className={`flex flex-col items-start p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                  isSelected
                    ? `${item.activeBg} shadow-2xs font-bold`
                    : 'bg-[var(--bg-elevated)] border-[var(--border-default)] hover:border-[var(--border-strong)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <div className="flex items-center gap-1.5 text-xs font-semibold">
                  <ItemIcon size={13} className={item.color} />
                  <span>{item.label}</span>
                </div>
                <span className="text-[10px] text-[var(--text-muted)] mt-0.5 font-normal">
                  {item.subtitle}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Subject Line */}
      <div className="space-y-1.5">
        <label className="block text-[11px] font-bold uppercase tracking-wider text-[var(--text-primary)]">
          Subject Line / Headline <span className="text-red-500">*</span>
        </label>
        <input
          type="text"
          placeholder="e.g., Scheduled Platform Maintenance & Engine Upgrades on Sunday"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="w-full px-3.5 py-2.5 rounded-xl text-xs bg-[var(--bg-elevated)] border border-[var(--border-default)] focus:border-purple-500 text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none transition-all font-medium"
        />
      </div>

      {/* Main Announcement Content with Full Rich Toolbar */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <label className="block text-[11px] font-bold uppercase tracking-wider text-[var(--text-primary)]">
            Main Announcement Content <span className="text-red-500">*</span>
          </label>
          <div className="flex items-center gap-2 text-[11px] text-[var(--text-muted)]">
            {wordsCount > 0 && (
              <span className="font-mono text-[10px] text-purple-600 dark:text-purple-400 font-medium bg-purple-500/10 px-2 py-0.5 rounded">
                {wordsCount} words • ~{readTime} min read
              </span>
            )}
            <span>Markdown supported</span>
          </div>
        </div>

        {/* Toolbar matching mockup */}
        <div className="flex flex-wrap items-center gap-1 p-2 rounded-t-xl bg-[var(--bg-elevated)] border border-b-0 border-[var(--border-default)] text-[var(--text-secondary)]">
          <button
            type="button"
            onClick={() => handleInsertMarkdown('**', '**')}
            title="Bold"
            className="p-1.5 rounded hover:bg-[var(--bg-card)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
          >
            <Bold size={14} />
          </button>
          <button
            type="button"
            onClick={() => handleInsertMarkdown('*', '*')}
            title="Italic"
            className="p-1.5 rounded hover:bg-[var(--bg-card)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
          >
            <Italic size={14} />
          </button>
          <button
            type="button"
            onClick={() => handleInsertMarkdown('~~', '~~')}
            title="Strikethrough"
            className="p-1.5 rounded hover:bg-[var(--bg-card)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
          >
            <Strikethrough size={14} />
          </button>
          <button
            type="button"
            onClick={() => handleInsertMarkdown('[Link Text](', 'https://example.com)')}
            title="Link"
            className="p-1.5 rounded hover:bg-[var(--bg-card)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
          >
            <LinkIcon size={14} />
          </button>

          <span className="w-px h-4 bg-[var(--border-default)] mx-1" />

          <button
            type="button"
            onClick={() => handleInsertMarkdown('\n# ', '')}
            title="Heading 1"
            className="p-1.5 rounded hover:bg-[var(--bg-card)] hover:text-[var(--text-primary)] transition-colors cursor-pointer text-xs font-bold font-mono"
          >
            H1
          </button>
          <button
            type="button"
            onClick={() => handleInsertMarkdown('\n## ', '')}
            title="Heading 2"
            className="p-1.5 rounded hover:bg-[var(--bg-card)] hover:text-[var(--text-primary)] transition-colors cursor-pointer text-xs font-bold font-mono"
          >
            H2
          </button>
          <button
            type="button"
            onClick={() => handleInsertMarkdown('\n1. ', '')}
            title="Numbered List"
            className="p-1.5 rounded hover:bg-[var(--bg-card)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
          >
            <ListOrdered size={14} />
          </button>
          <button
            type="button"
            onClick={() => handleInsertMarkdown('\n- ', '')}
            title="Bullet List"
            className="p-1.5 rounded hover:bg-[var(--bg-card)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
          >
            <List size={14} />
          </button>
          <button
            type="button"
            onClick={() => handleInsertMarkdown('\n> ', '')}
            title="Quote"
            className="p-1.5 rounded hover:bg-[var(--bg-card)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
          >
            <Quote size={14} />
          </button>
          <button
            type="button"
            onClick={() => handleInsertMarkdown('`', '`')}
            title="Code block"
            className="p-1.5 rounded hover:bg-[var(--bg-card)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
          >
            <Code size={14} />
          </button>
          <button
            type="button"
            onClick={() => handleInsertMarkdown('\n| Column 1 | Column 2 |\n|---|---|\n| Item 1 | Item 2 |\n', '')}
            title="Table"
            className="p-1.5 rounded hover:bg-[var(--bg-card)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
          >
            <Table size={14} />
          </button>

          <span className="w-px h-4 bg-[var(--border-default)] mx-1" />

          {/* Quick Cybersecurity Helpers */}
          <button
            type="button"
            onClick={() => handleInsertMarkdown('CVE-2026-', '')}
            title="Insert CVE Tag"
            className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-purple-500/10 hover:bg-purple-500/20 text-purple-600 dark:text-purple-400 border border-purple-500/20 transition-colors cursor-pointer"
          >
            + CVE
          </button>
          <button
            type="button"
            onClick={() => handleInsertMarkdown('\n| Component | Affected | Fixed |\n|---|---|---|\n| Core Engine | < 1.4.0 | 1.4.0 |\n', '')}
            title="Insert Impact / CVSS Table"
            className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-red-500/10 hover:bg-red-500/20 text-red-600 dark:text-red-400 border border-red-500/20 transition-colors cursor-pointer"
          >
            + CVSS Table
          </button>
          <button
            type="button"
            onClick={() => handleInsertMarkdown('\n```bash\n# Verify exploit indicator / IOC check\ncurl -s -I https://target.local/\n```\n', '')}
            title="Insert Proof of Concept / IOC Block"
            className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-blue-500/10 hover:bg-blue-500/20 text-blue-600 dark:text-blue-400 border border-blue-500/20 transition-colors cursor-pointer"
          >
            + PoC
          </button>

          <span className="w-px h-4 bg-[var(--border-default)] mx-1 ml-auto" />

          <button
            type="button"
            onClick={() => {
              if (textareaRef.current) textareaRef.current.focus();
            }}
            title="Focus Editor"
            className="p-1.5 rounded hover:bg-[var(--bg-card)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
          >
            <Eye size={14} />
          </button>
        </div>

        <textarea
          ref={textareaRef}
          rows={7}
          placeholder={`Write your announcement message here...\n\nExample:\nWe are excited to announce our upcoming security scanner upgrades.\n\n- Improved accuracy & lower false positives\n- Fast vulnerability detection`}
          value={body}
          onChange={(e) => setBody(e.target.value)}
          className="w-full p-3.5 rounded-b-xl text-xs bg-[var(--bg-elevated)] border border-[var(--border-default)] focus:border-purple-500 text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none transition-all font-mono leading-relaxed resize-y"
        />
      </div>

      {/* CTA Button Label & Link URL (Side-by-side) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <label className="block text-[11px] font-bold uppercase tracking-wider text-[var(--text-primary)]">
            CTA Button Label <span className="text-[10px] text-[var(--text-muted)] font-normal">(Optional)</span>
          </label>
          <input
            type="text"
            placeholder="e.g., View Status Dashboard"
            value={ctaLabel}
            onChange={(e) => setCtaLabel(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl text-xs bg-[var(--bg-elevated)] border border-[var(--border-default)] focus:border-purple-500 text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none transition-all"
          />
        </div>

        <div className="space-y-1.5">
          <label className="block text-[11px] font-bold uppercase tracking-wider text-[var(--text-primary)]">
            CTA Link URL <span className="text-[10px] text-[var(--text-muted)] font-normal">(Optional)</span>
          </label>
          <input
            type="text"
            placeholder="e.g., https://pentoolkit.com/status"
            value={ctaUrl}
            onChange={(e) => setCtaUrl(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl text-xs bg-[var(--bg-elevated)] border border-[var(--border-default)] focus:border-purple-500 text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none transition-all"
          />
        </div>
      </div>

      {/* Bottom Action Footer */}
      <div className="pt-4 border-t border-[var(--border-default)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-purple-500/10 text-purple-600 dark:text-purple-400 flex items-center justify-center shrink-0">
            <Users size={15} />
          </div>
          <div>
            <p className="text-xs font-semibold text-[var(--text-primary)]">
              Broadcasting to <span className="font-bold">{targetType === 'ALL_USERS' ? `all ${activeUsersCount} active users` : `${selectedUserIds.length} selected users`}</span>
            </p>
            <p className="text-[11px] text-[var(--text-muted)]">
              via {channelsCount} channel(s): {channelsList || 'None selected'}
            </p>
          </div>
        </div>

        <button
          type="button"
          disabled={!isFormValid}
          onClick={onOpenConfirm}
          className={`flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl text-xs font-bold tracking-wide transition-all shadow-sm ${
            isFormValid
              ? 'bg-purple-600 hover:bg-purple-700 text-white cursor-pointer hover:shadow-md active:scale-[0.99]'
              : 'bg-[var(--bg-elevated)] text-[var(--text-muted)] border border-[var(--border-default)] cursor-not-allowed opacity-60'
          }`}
        >
          <Send size={14} /> Broadcast Announcement
        </button>
      </div>
    </div>
  );
}
