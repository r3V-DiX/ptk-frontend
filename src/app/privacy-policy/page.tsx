'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Shield,
  ShieldCheck,
  FileText,
  Lock,
  Eye,
  Database,
  Cloud,
  Buildings,
  UserCheck,
  Trash,
  DownloadSimple,
  ArrowRight,
  ArrowSquareOut,
  EnvelopeSimple,
  CheckCircle,
  Sparkle,
  Cpu,
  Clock,
  Scales,
} from '@phosphor-icons/react';
import { cn } from '@/lib/cn';

const LAST_UPDATED = '2 June 2026';
const POLICY_VERSION = '1.0';
const GRIEVANCE_NAME = 'Santosh Kamane';
const GRIEVANCE_EMAIL = 'info@rivedix.com';
const COMPANY_NAME = 'Pentoolkit | Rivedix Technology Solutions';
const PLATFORM_NAME = 'Pentoolkit';
const PLATFORM_URL = 'https://pentoolkit.com';

const SECTIONS = [
  { id: 'who-we-are', title: '1. Who We Are', icon: Buildings },
  { id: 'data-collected', title: '2. Data We Collect', icon: Database },
  { id: 'how-we-use', title: '3. How We Use Your Data', icon: Cpu },
  { id: 'data-sharing', title: '4. Third-Party Subprocessors', icon: Cloud },
  { id: 'retention', title: '5. Data Retention Schedule', icon: Clock },
  { id: 'your-rights', title: '6. Your Statutory Rights (DPDP & GDPR)', icon: Scales },
  { id: 'security', title: '7. Security Safeguards & Encryption', icon: Lock },
  { id: 'cookies', title: '8. Cookies & Session Storage', icon: Eye },
  { id: 'children', title: "9. Children's Privacy", icon: UserCheck },
  { id: 'changes', title: '10. Changes to This Policy', icon: FileText },
  { id: 'grievance', title: '11. Grievance Officer', icon: ShieldCheck },
  { id: 'contact', title: '12. Contact Information', icon: EnvelopeSimple },
];

export default function PrivacyPolicyPage() {
  const [activeSection, setActiveSection] = useState('who-we-are');

  useEffect(() => {
    const handleScroll = () => {
      const scrollPosition = window.scrollY + 140;
      for (const section of SECTIONS) {
        const el = document.getElementById(section.id);
        if (el) {
          const top = el.offsetTop;
          const height = el.offsetHeight;
          if (scrollPosition >= top && scrollPosition < top + height) {
            setActiveSection(section.id);
            break;
          }
        }
      }
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const scrollTo = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      const top = el.getBoundingClientRect().top + window.pageYOffset - 90;
      window.scrollTo({ top, behavior: 'smooth' });
    }
  };

  return (
    <div className="min-h-screen bg-[var(--bg-primary)] text-foreground flex flex-col selection:bg-[var(--accent-primary)] selection:text-white">
      {/* Floating Pill Navbar (Matching Landing Page Floating Style) */}
      <nav
        className="fixed top-3 left-1/2 -translate-x-1/2 z-50 flex items-center justify-between px-5 sm:px-6 h-16 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white/95 dark:bg-[#0c1322]/95 backdrop-blur-xl shadow-lg shadow-slate-950/5 transition-all"
        style={{
          width: 'calc(100% - 32px)',
          maxWidth: 1140,
        }}
      >
        {/* Logo & Category */}
        <div className="flex items-center gap-3">
          <Link href="/" className="flex items-center no-underline hover:opacity-90 transition-opacity">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/logo.svg"
              alt="Pentoolkit"
              width={140}
              height={40}
              className="h-8 sm:h-9 w-auto object-contain dark:hidden"
            />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/logo-white.svg"
              alt="Pentoolkit"
              width={140}
              height={40}
              className="h-8 sm:h-9 w-auto object-contain hidden dark:block"
            />
          </Link>
          <span className="hidden sm:inline-block text-xs font-semibold text-slate-500 dark:text-slate-400 border-l border-slate-200 dark:border-slate-700 pl-3 font-mono">
            Privacy &amp; DPDP 2023
          </span>
        </div>

        {/* Essential Navigation Actions */}
        <div className="flex items-center gap-2 sm:gap-3">
          <Link
            href="/terms-and-conditions"
            className="hidden md:inline-flex items-center text-xs font-semibold text-slate-700 hover:text-slate-950 dark:text-slate-200 dark:hover:text-white px-3 py-1.5 rounded-lg transition-colors"
          >
            Terms
          </Link>

          <Link
            href="/privacy-center"
            className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-500/30 bg-indigo-500/10 px-3.5 py-1.5 text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:bg-indigo-500/20 transition-all shadow-2xs"
          >
            <span>Privacy Center</span>
            <ArrowRight size={13} weight="bold" />
          </Link>

          <Link
            href="/dashboard"
            className="hidden sm:inline-flex items-center text-xs font-semibold text-slate-700 hover:text-slate-950 dark:text-slate-200 dark:hover:text-white px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 transition"
          >
            Dashboard
          </Link>

          <Link
            href="/login"
            className="inline-flex items-center px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-md shadow-indigo-500/20 transition-all hover:-translate-y-0.5"
          >
            Sign In
          </Link>
        </div>
      </nav>

      {/* Hero Banner */}
      <section className="relative border-b border-[var(--border-default)] bg-gradient-to-b from-[var(--bg-card)] via-[var(--bg-card)]/60 to-[var(--bg-primary)] pt-24 sm:pt-28 pb-12 sm:pb-16">
        <div className="mx-auto max-w-[1140px] px-4 sm:px-6">
          <div className="max-w-3xl space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-[11px] font-semibold text-emerald-400 font-mono">
                <Sparkle size={12} weight="fill" />
                DPDP Act 2023 Compliant
              </span>
              <span className="inline-flex items-center gap-1 rounded-md border border-[var(--border-default)] bg-[var(--bg-elevated)] px-2.5 py-1 text-[11px] font-semibold text-muted-foreground font-mono">
                GDPR Ready
              </span>
              <span className="inline-flex items-center gap-1 rounded-md border border-[var(--border-default)] bg-[var(--bg-elevated)] px-2.5 py-1 text-[11px] font-semibold text-muted-foreground font-mono">
                Policy v{POLICY_VERSION}
              </span>
            </div>

            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-foreground">
              Privacy Policy &amp; Data Protection
            </h1>

            <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
              This policy outlines how Pentoolkit (&quot;we&quot;, &quot;our&quot;) collects, safeguards, and processes
              telemetry data when you perform security evaluations, alongside your statutory rights under the Digital
              Personal Data Protection Act, 2023.
            </p>

            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-2 text-xs text-muted-foreground font-mono border-t border-[var(--border-subtle)]">
              <span>Last Updated: <strong className="text-foreground">{LAST_UPDATED}</strong></span>
              <span>Data Fiduciary: <strong className="text-foreground">{COMPANY_NAME}</strong></span>
              <span>Jurisdiction: <strong className="text-foreground">India / Global</strong></span>
            </div>
          </div>
        </div>
      </section>

      {/* Main Content Area: 2-Column Grid */}
      <main className="mx-auto w-full max-w-[1140px] flex-1 px-4 sm:px-6 py-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Sticky Sidebar: TOC & Action Card */}
          <aside className="hidden lg:block lg:col-span-4 sticky top-24 space-y-5">
            {/* TOC Nav */}
            <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)]/80 p-4 backdrop-blur-md shadow-sm">
              <div className="flex items-center justify-between pb-3 mb-2 border-b border-[var(--border-subtle)]">
                <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  Table of Contents
                </span>
                <span className="text-[10px] font-mono text-muted-foreground">{SECTIONS.length} Sections</span>
              </div>
              <nav className="space-y-1 max-h-[calc(100vh-320px)] overflow-y-auto pr-1">
                {SECTIONS.map((sec) => {
                  const Icon = sec.icon;
                  const isActive = activeSection === sec.id;
                  return (
                    <button
                      key={sec.id}
                      type="button"
                      onClick={() => scrollTo(sec.id)}
                      className={cn(
                        'w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-left text-xs transition-all font-medium',
                        isActive
                          ? 'bg-[var(--accent-primary)] text-white shadow-sm font-semibold'
                          : 'text-muted-foreground hover:text-foreground hover:bg-[var(--bg-hover)]'
                      )}
                    >
                      <Icon size={15} weight={isActive ? 'bold' : 'regular'} className="shrink-0" />
                      <span className="truncate">{sec.title}</span>
                    </button>
                  );
                })}
              </nav>
            </div>

            {/* Quick Rights Card */}
            <div className="rounded-2xl border border-[var(--accent-border)] bg-[var(--accent-subtle)]/40 p-4 backdrop-blur-md space-y-3">
              <div className="flex items-center gap-2 text-[var(--accent-primary)]">
                <ShieldCheck size={20} weight="duotone" />
                <h3 className="text-xs font-bold uppercase tracking-wider">Exercise Your Rights</h3>
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">
                You can download an encrypted JSON copy of your personal data or request immediate erasure from your self-service portal.
              </p>
              <div className="space-y-2 pt-1">
                <Link
                  href="/privacy-center"
                  className="flex items-center justify-center gap-2 w-full py-2 px-3 rounded-xl bg-[var(--accent-primary)] text-white text-xs font-semibold shadow-md hover:opacity-90 transition"
                >
                  <DownloadSimple size={15} weight="bold" />
                  <span>Download My Data (JSON)</span>
                </Link>
                <Link
                  href="/privacy-center"
                  className="flex items-center justify-center gap-2 w-full py-2 px-3 rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-[var(--bg-hover)] transition"
                >
                  <span>Manage Consent & Preferences</span>
                </Link>
              </div>
            </div>

            {/* Grievance Quick Card */}
            <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-4 space-y-2 text-xs">
              <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                Statutory Grievance Officer
              </span>
              <p className="font-semibold text-foreground">{GRIEVANCE_NAME}</p>
              <p className="text-muted-foreground">{COMPANY_NAME}</p>
              <a
                href={`mailto:${GRIEVANCE_EMAIL}`}
                className="inline-flex items-center gap-1 text-[var(--accent-primary)] font-mono hover:underline text-[11px]"
              >
                <EnvelopeSimple size={13} />
                <span>{GRIEVANCE_EMAIL}</span>
              </a>
            </div>
          </aside>

          {/* Right Content Column */}
          <div className="lg:col-span-8 space-y-8">
            {/* Section 1 */}
            <article id="who-we-are" className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-6 sm:p-7 space-y-4">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--accent-subtle)] text-[var(--accent-primary)] border border-[var(--accent-border)]">
                  <Buildings size={18} weight="bold" />
                </div>
                <h2 className="text-lg font-bold text-foreground">1. Who We Are</h2>
              </div>
              <div className="space-y-3 text-xs sm:text-sm text-muted-foreground leading-relaxed">
                <p>
                  <strong>{COMPANY_NAME}</strong> (&quot;we&quot;, &quot;us&quot;, &quot;our&quot;) operates <strong>{PLATFORM_NAME}</strong>,
                  an autonomous offensive security engineering platform accessible at{' '}
                  <a href={PLATFORM_URL} target="_blank" rel="noopener noreferrer" className="text-[var(--accent-primary)] hover:underline font-mono">
                    {PLATFORM_URL}
                  </a>.
                  We act as the <strong>Data Fiduciary</strong> as defined under the Digital Personal Data Protection Act, 2023 (India) and Data Controller under the EU GDPR.
                </p>
                <p>
                  This Privacy Policy establishes how we collect, process, isolate, and secure data submitted by security researchers, enterprise teams, and individual engineers.
                </p>
              </div>
            </article>

            {/* Section 2 */}
            <article id="data-collected" className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-6 sm:p-7 space-y-4">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--accent-subtle)] text-[var(--accent-primary)] border border-[var(--accent-border)]">
                  <Database size={18} weight="bold" />
                </div>
                <h2 className="text-lg font-bold text-foreground">2. Data We Collect</h2>
              </div>
              <div className="space-y-4 text-xs sm:text-sm text-muted-foreground leading-relaxed">
                <p>We adhere to strict data minimization principles, collecting only what is strictly necessary to conduct authorized vulnerability testing:</p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="p-3 rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)]/60">
                    <span className="font-semibold text-foreground text-xs block mb-1">Identity & Account Data</span>
                    <p className="text-xs text-muted-foreground">Name, primary email address, linked OAuth IDs (Google / Microsoft), and active workspace tenant IDs.</p>
                  </div>
                  <div className="p-3 rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)]/60">
                    <span className="font-semibold text-foreground text-xs block mb-1">Target & Scope Telemetry</span>
                    <p className="text-xs text-muted-foreground">Domain names, IP addresses, subdomains, CIDR ranges, and port configuration verified for testing.</p>
                  </div>
                  <div className="p-3 rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)]/60">
                    <span className="font-semibold text-foreground text-xs block mb-1">Security Findings & Reports</span>
                    <p className="text-xs text-muted-foreground">Vulnerability details, CVE mappings, reproduction evidence, risk scores, and generated audit artifacts.</p>
                  </div>
                  <div className="p-3 rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)]/60">
                    <span className="font-semibold text-foreground text-xs block mb-1">Audit & Access Logs</span>
                    <p className="text-xs text-muted-foreground">IP address, user-agent, session fingerprints, API key identifiers, and consent timestamp history.</p>
                  </div>
                </div>

                <div className="p-3 rounded-xl border border-emerald-500/20 bg-emerald-500/5 flex items-start gap-2.5 text-xs text-emerald-300">
                  <CheckCircle size={18} className="shrink-0 text-emerald-400 mt-0.5" />
                  <span>
                    <strong>Excluded Categories:</strong> We do not store raw passwords, payment card numbers (processed exclusively by Stripe / payment gateway), government IDs, biometric data, or health records.
                  </span>
                </div>
              </div>
            </article>

            {/* Section 3 */}
            <article id="how-we-use" className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-6 sm:p-7 space-y-4">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--accent-subtle)] text-[var(--accent-primary)] border border-[var(--accent-border)]">
                  <Cpu size={18} weight="bold" />
                </div>
                <h2 className="text-lg font-bold text-foreground">3. How We Use Your Data</h2>
              </div>
              <div className="space-y-3 text-xs sm:text-sm text-muted-foreground leading-relaxed">
                <p>Data provided to Pentoolkit is strictly isolated and used exclusively for:</p>
                <ul className="list-disc pl-5 space-y-1.5">
                  <li>Executing automated vulnerability scans and continuous attack surface monitoring.</li>
                  <li>Authenticating user sessions and enforcing multi-tenant organization boundaries.</li>
                  <li>Synthesizing executive summary reports (PDF, HTML, DOCX, JSON).</li>
                  <li>Dispatching real-time notifications for critical severity vulnerability alerts.</li>
                  <li>Statutory compliance and audit logging required under cybersecurity regulations.</li>
                </ul>
                <p className="font-semibold text-foreground pt-1">
                  We will never sell, lease, or monetize your scan findings or target architectures to any third party.
                </p>
              </div>
            </article>

            {/* Section 4 */}
            <article id="data-sharing" className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-6 sm:p-7 space-y-4">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--accent-subtle)] text-[var(--accent-primary)] border border-[var(--accent-border)]">
                  <Cloud size={18} weight="bold" />
                </div>
                <h2 className="text-lg font-bold text-foreground">4. Third-Party Subprocessors</h2>
              </div>
              <div className="space-y-4 text-xs sm:text-sm text-muted-foreground leading-relaxed">
                <p>We engage vetted subprocessors who comply with SOC 2 Type II, ISO 27001, and GDPR standards:</p>

                <div className="overflow-x-auto rounded-xl border border-[var(--border-default)]">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-[var(--bg-elevated)] border-b border-[var(--border-default)] text-foreground font-semibold">
                        <th className="p-3">Subprocessor</th>
                        <th className="p-3">Purpose</th>
                        <th className="p-3">Data Location</th>
                        <th className="p-3">Certifications</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border-default)]">
                      <tr>
                        <td className="p-3 font-medium text-foreground">Amazon Web Services (AWS)</td>
                        <td className="p-3">Core cloud compute, database, encrypted S3 object storage</td>
                        <td className="p-3 font-mono">us-east-1 / Global</td>
                        <td className="p-3">SOC 1/2/3, ISO 27001</td>
                      </tr>
                      <tr>
                        <td className="p-3 font-medium text-foreground">Anthropic (AWS Bedrock)</td>
                        <td className="p-3">AI Finding Remediation (Anonymized finding descriptors only; Zero PII)</td>
                        <td className="p-3 font-mono">AWS VPC Isolated</td>
                        <td className="p-3">Zero Data Retention</td>
                      </tr>
                      <tr>
                        <td className="p-3 font-medium text-foreground">Upstash / Redis</td>
                        <td className="p-3">Ephemeral message queues for background worker orchestration</td>
                        <td className="p-3 font-mono">In-memory / Ephemeral</td>
                        <td className="p-3">TLS 1.3 In-transit</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            </article>

            {/* Section 5 */}
            <article id="retention" className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-6 sm:p-7 space-y-4">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--accent-subtle)] text-[var(--accent-primary)] border border-[var(--accent-border)]">
                  <Clock size={18} weight="bold" />
                </div>
                <h2 className="text-lg font-bold text-foreground">5. Data Retention Schedule</h2>
              </div>
              <div className="space-y-3 text-xs sm:text-sm text-muted-foreground leading-relaxed">
                <ul className="space-y-2">
                  <li className="flex items-start gap-2">
                    <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent-primary)] mt-2 shrink-0" />
                    <span><strong>Active Account Data:</strong> Retained while your workspace remains active, and for 90 days following explicit deletion requests to allow rollback.</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent-primary)] mt-2 shrink-0" />
                    <span><strong>Scan Findings & Telemetry:</strong> Retained across active subscriptions. Permanently shredded within 30 days of workspace termination.</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent-primary)] mt-2 shrink-0" />
                    <span><strong>Statutory Consent & Audit Logs:</strong> Maintained for 3 years to comply with statutory DPDP §13 audit compliance.</span>
                  </li>
                </ul>
              </div>
            </article>

            {/* Section 6 */}
            <article id="your-rights" className="rounded-2xl border border-[var(--accent-border)] bg-[var(--accent-subtle)]/20 p-6 sm:p-7 space-y-4">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--accent-primary)] text-white shadow-sm">
                  <Scales size={18} weight="bold" />
                </div>
                <h2 className="text-lg font-bold text-foreground">6. Your Statutory Rights (DPDP Act 2023 & GDPR)</h2>
              </div>
              <div className="space-y-3 text-xs sm:text-sm text-muted-foreground leading-relaxed">
                <p>As a Data Principal, you possess statutory rights enforceable directly via our self-service portal:</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <div className="p-3 rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)]">
                    <span className="font-semibold text-foreground text-xs block mb-1">Right to Access (§11 DPDP)</span>
                    <p className="text-xs text-muted-foreground">Download a complete structured JSON export of all personal information and scan records.</p>
                  </div>
                  <div className="p-3 rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)]">
                    <span className="font-semibold text-foreground text-xs block mb-1">Right to Correction (§12 DPDP)</span>
                    <p className="text-xs text-muted-foreground">Request real-time rectification of inaccurate profile data, corporate email, or billing contacts.</p>
                  </div>
                  <div className="p-3 rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)]">
                    <span className="font-semibold text-foreground text-xs block mb-1">Right to Erasure / Forgotten</span>
                    <p className="text-xs text-muted-foreground">Request permanent account and telemetry purging, finalized within statutory 30-day timelines.</p>
                  </div>
                  <div className="p-3 rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)]">
                    <span className="font-semibold text-foreground text-xs block mb-1">Right to Withdraw Consent (§6)</span>
                    <p className="text-xs text-muted-foreground">Revoke data processing consent at any time without punitive measures.</p>
                  </div>
                </div>
              </div>
            </article>

            {/* Section 7 */}
            <article id="security" className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-6 sm:p-7 space-y-4">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--accent-subtle)] text-[var(--accent-primary)] border border-[var(--accent-border)]">
                  <Lock size={18} weight="bold" />
                </div>
                <h2 className="text-lg font-bold text-foreground">7. Security Safeguards & Encryption</h2>
              </div>
              <div className="space-y-3 text-xs sm:text-sm text-muted-foreground leading-relaxed">
                <p>Pentoolkit employs enterprise-grade cryptographic controls:</p>
                <ul className="list-disc pl-5 space-y-1.5">
                  <li><strong>In-Transit:</strong> Mandatory TLS 1.3 / HTTPS encryption with strict HSTS policies.</li>
                  <li><strong>At-Rest:</strong> AES-256 encryption across all databases, backups, and S3 scan report artifacts.</li>
                  <li><strong>Zero-Password Authentication:</strong> Cryptographic passwordless Email OTP and verified OAuth 2.0 PKCE.</li>
                  <li><strong>Isolation:</strong> Multi-tenant database row-level separation with isolated organization UUID scopes.</li>
                </ul>
              </div>
            </article>

            {/* Section 11 - Grievance */}
            <article id="grievance" className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-6 sm:p-7 space-y-4">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--accent-subtle)] text-[var(--accent-primary)] border border-[var(--accent-border)]">
                  <ShieldCheck size={18} weight="bold" />
                </div>
                <h2 className="text-lg font-bold text-foreground">11. Grievance Redressal Officer</h2>
              </div>
              <div className="space-y-3 text-xs sm:text-sm text-muted-foreground leading-relaxed">
                <p>
                  In compliance with Section 13 of the Digital Personal Data Protection Act, 2023, you may address any concerns or formal complaints directly to our designated Grievance Officer:
                </p>
                <div className="p-4 rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] space-y-1 font-mono text-xs">
                  <p><strong className="text-foreground">Officer Name:</strong> {GRIEVANCE_NAME}</p>
                  <p><strong className="text-foreground">Designation:</strong> Data Protection & Grievance Officer</p>
                  <p><strong className="text-foreground">Email:</strong> <a href={`mailto:${GRIEVANCE_EMAIL}`} className="text-[var(--accent-primary)] hover:underline">{GRIEVANCE_EMAIL}</a></p>
                  <p><strong className="text-foreground">SLA Response Window:</strong> Within 7 business days</p>
                  <p><strong className="text-foreground">Appellate Authority:</strong> Data Protection Board of India</p>
                </div>
              </div>
            </article>

            {/* Section 12 - Contact */}
            <article id="contact" className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-6 sm:p-7 space-y-4">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--accent-subtle)] text-[var(--accent-primary)] border border-[var(--accent-border)]">
                  <EnvelopeSimple size={18} weight="bold" />
                </div>
                <h2 className="text-lg font-bold text-foreground">12. Contact Information</h2>
              </div>
              <div className="space-y-2 text-xs sm:text-sm text-muted-foreground leading-relaxed">
                <p>For general inquiries or privacy policy clarification, contact us at:</p>
                <p className="font-mono text-foreground font-semibold">
                  Rivedix Technology Solutions Private Limited<br />
                  Email: <a href="mailto:info@rivedix.com" className="text-[var(--accent-primary)] hover:underline">info@rivedix.com</a>
                </p>
              </div>
            </article>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-[var(--border-default)] bg-[var(--bg-card)] py-8 mt-16">
        <div className="mx-auto max-w-[1140px] px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-muted-foreground">
          <p>© 2026 {COMPANY_NAME}. All rights reserved.</p>
          <div className="flex items-center gap-4">
            <Link href="/privacy-center" className="hover:text-foreground hover:underline">Privacy Center</Link>
            <a href="https://www.rivedix.com/terms-and-conditions" target="_blank" rel="noopener noreferrer" className="hover:text-foreground hover:underline">Terms &amp; Conditions</a>
            <Link href="/dashboard" className="hover:text-foreground hover:underline">Dashboard</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}