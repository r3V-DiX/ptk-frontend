'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Shield,
  ShieldCheck,
  FileText,
  Lock,
  Buildings,
  ArrowRight,
  ArrowSquareOut,
  EnvelopeSimple,
  CheckCircle,
  Scales,
  WarningOctagon,
  CreditCard,
  Target,
  Gavel,
  Handshake,
} from '@phosphor-icons/react';
import { cn } from '@/lib/cn';

const LAST_UPDATED = '2 June 2026';
const TERMS_VERSION = '1.0';
const GRIEVANCE_NAME = 'Santosh Kamane';
const GRIEVANCE_EMAIL = 'legal@rivedix.com';
const COMPANY_NAME = 'Rivedix Technology Solutions Pvt. Ltd.';
const PLATFORM_NAME = 'Pentoolkit';
const PLATFORM_URL = 'https://pentoolkit.com';

const SECTIONS = [
  { id: 'acceptance', title: '1. Acceptance & Contractual Scope', icon: Handshake },
  { id: 'authorization', title: '2. Authorization & Rules of Engagement', icon: Target },
  { id: 'prohibited-use', title: '3. Prohibited & Unlawful Conduct', icon: WarningOctagon },
  { id: 'platform-services', title: '4. Cloud Scanners & SLA', icon: Shield },
  { id: 'subscriptions', title: '5. Subscriptions, Invoicing & Taxes', icon: CreditCard },
  { id: 'intellectual-property', title: '6. Intellectual Property & Reports', icon: FileText },
  { id: 'privacy-dpdp', title: '7. Data Protection & DPDP Act 2023', icon: Lock },
  { id: 'disclaimers', title: '8. Disclaimers & Warranties', icon: Scales },
  { id: 'liability', title: '9. Limitation of Liability', icon: Gavel },
  { id: 'termination', title: '10. Suspension & Termination', icon: ShieldCheck },
  { id: 'jurisdiction', title: '11. Governing Law & Dispute Resolution', icon: Buildings },
  { id: 'grievance', title: '12. Grievance Redressal & Notices', icon: EnvelopeSimple },
];

export default function TermsAndConditionsPage() {
  const [activeSection, setActiveSection] = useState('acceptance');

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
      const yOffset = -90;
      const y = el.getBoundingClientRect().top + window.pageYOffset + yOffset;
      window.scrollTo({ top: y, behavior: 'smooth' });
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg-primary)] text-[var(--text-primary)] font-sans antialiased selection:bg-indigo-600 selection:text-white">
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
            Terms of Service
          </span>
        </div>

        {/* Essential Actions */}
        <div className="flex items-center gap-2 sm:gap-3">
          <Link
            href="/privacy-policy"
            className="hidden md:inline-flex items-center text-xs font-semibold text-slate-700 hover:text-slate-950 dark:text-slate-200 dark:hover:text-white px-3 py-1.5 rounded-lg transition-colors"
          >
            Privacy Policy
          </Link>

          <Link
            href="/privacy-center"
            className="hidden sm:inline-flex items-center gap-1.5 rounded-xl border border-indigo-500/30 bg-indigo-500/10 px-3.5 py-1.5 text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:bg-indigo-500/20 transition shadow-2xs"
          >
            <span>Privacy Center</span>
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

      {/* Hero Header */}
      <section className="relative border-b border-[var(--border-default)] bg-gradient-to-b from-[var(--bg-card)] via-[var(--bg-card)]/70 to-transparent pt-24 sm:pt-28 pb-14 overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_80%_at_50%_-20%,rgba(99,102,241,0.12),rgba(255,255,255,0))] pointer-events-none" />
        <div className="mx-auto max-w-[1140px] px-4 sm:px-6 relative z-10">
          <div className="max-w-3xl space-y-4">
            <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-md text-xs font-medium bg-[var(--accent-primary)]/10 text-[var(--accent-primary)] border border-[var(--accent-primary)]/20">
              <Scales size={14} weight="bold" />
              <span>Terms of Service v{TERMS_VERSION}</span>
            </div>

            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-foreground">
              Terms &amp; Conditions of Service
            </h1>

            <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
              These Terms of Service govern your access to and usage of the {PLATFORM_NAME} security platform,
              automated scanner engines, threat intelligence feeds, and report deliverables provided by{' '}
              <strong className="text-foreground">{COMPANY_NAME}</strong>.
            </p>

            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-2 text-xs text-muted-foreground font-mono border-t border-[var(--border-subtle)]">
              <span>Last Updated: <strong className="text-foreground">{LAST_UPDATED}</strong></span>
              <span>Governing Entity: <strong className="text-foreground">{COMPANY_NAME}</strong></span>
              <span>Jurisdiction: <strong className="text-foreground">Pune, Maharashtra, India</strong></span>
            </div>
          </div>
        </div>
      </section>

      {/* Main Content Area: 2-Column Grid */}
      <main className="mx-auto w-full max-w-[1140px] flex-1 px-4 sm:px-6 py-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Sticky Sidebar: TOC */}
          <aside className="hidden lg:block lg:col-span-4 sticky top-24 space-y-5">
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

            {/* Quick Contact Card */}
            <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-4 shadow-sm space-y-3">
              <div className="flex items-center gap-2 text-[var(--accent-primary)]">
                <EnvelopeSimple size={18} weight="bold" />
                <h3 className="text-xs font-bold uppercase tracking-wider">Legal Notices</h3>
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Formal legal inquiries or vulnerability reporting inquiries can be addressed directly to our compliance officer.
              </p>
              <a
                href={`mailto:${GRIEVANCE_EMAIL}`}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--accent-primary)] hover:underline"
              >
                {GRIEVANCE_EMAIL} <ArrowSquareOut size={12} />
              </a>
            </div>
          </aside>

          {/* Right Column: Full Terms Document */}
          <div className="lg:col-span-8 space-y-10">
            {/* Section 1 */}
            <section id="acceptance" className="scroll-mt-24 space-y-3 p-6 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-sm">
              <div className="flex items-center gap-2 text-[var(--accent-primary)]">
                <Handshake size={20} weight="bold" />
                <h2 className="text-lg font-bold text-foreground">1. Acceptance &amp; Contractual Scope</h2>
              </div>
              <p className="text-sm text-muted-foreground leading-relaxed">
                By creating an account, clicking &quot;Accept&quot;, accessing our cloud dashboards, initiating an automated scan, or downloading security reports, you represent and warrant that you are at least 18 years of age, possess full legal capacity to enter into binding agreements, and accept these Terms of Service without reservation.
              </p>
              <p className="text-sm text-muted-foreground leading-relaxed">
                If you are accessing or using {PLATFORM_NAME} on behalf of a corporate body, company, or governmental entity (&quot;Organization&quot;), you represent and warrant that you have explicit authority to bind that Organization to these Terms. If you do not agree to these terms, you must immediately cease all access to the platform.
              </p>
            </section>

            {/* Section 2 */}
            <section id="authorization" className="scroll-mt-24 space-y-4 p-6 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-sm">
              <div className="flex items-center gap-2 text-rose-500">
                <Target size={20} weight="bold" />
                <h2 className="text-lg font-bold text-foreground">2. Authorization &amp; Rules of Engagement (RoE)</h2>
              </div>
              <div className="p-3.5 rounded-xl border border-rose-500/20 bg-rose-500/5 text-xs text-rose-600 dark:text-rose-400 font-medium leading-relaxed">
                CRITICAL LEGAL REQUIREMENT: You are strictly prohibited from submitting any target domain, IP address, CIDR range, or infrastructure for which you do not possess verified ownership or express, written authorization.
              </div>
              <p className="text-sm text-muted-foreground leading-relaxed">
                {PLATFORM_NAME} executes active security assessments, including port mapping, web vulnerability probing, HTTP banner grabs, and SSL/TLS cipher evaluation. You acknowledge and covenant that:
              </p>
              <ul className="space-y-2 text-xs sm:text-sm text-muted-foreground list-disc pl-5">
                <li>You own all target infrastructure registered under your account, or possess an active, executed Statement of Work (SOW) or Rules of Engagement (RoE) authorizing offensive testing.</li>
                <li>You will maintain lawful documentation of authorization throughout the term of testing and produce such proof to {COMPANY_NAME} upon reasonable demand.</li>
                <li>Testing shall strictly comply with all relevant laws, including the Indian Information Technology Act, 2000 (and amendments), the United States Computer Fraud and Abuse Act (CFAA), and European cybersecurity legislation.</li>
              </ul>
            </section>

            {/* Section 3 */}
            <section id="prohibited-use" className="scroll-mt-24 space-y-3 p-6 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-sm">
              <div className="flex items-center gap-2 text-amber-500">
                <WarningOctagon size={20} weight="bold" />
                <h2 className="text-lg font-bold text-foreground">3. Prohibited &amp; Unlawful Conduct</h2>
              </div>
              <p className="text-sm text-muted-foreground leading-relaxed">
                You agree not to misuse {PLATFORM_NAME} or assist any third party in doing so. Specifically, you shall not:
              </p>
              <ul className="space-y-2 text-xs sm:text-sm text-muted-foreground list-disc pl-5">
                <li>Deploy denial-of-service (DoS/DDoS) payloads designed to render target applications unavailable or degrade service performance.</li>
                <li>Exploit discovered vulnerabilities to exfiltrate private consumer data, corrupt remote databases, or install persistent backdoors.</li>
                <li>Attempt to reverse-engineer, decompile, or compromise the integrity of {PLATFORM_NAME}&apos;s Celery distributed execution workers or internal Docker sandboxes.</li>
                <li>Resell, sublicense, or share authentication credentials beyond your purchased seat entitlements.</li>
              </ul>
            </section>

            {/* Section 4 */}
            <section id="platform-services" className="scroll-mt-24 space-y-3 p-6 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-sm">
              <div className="flex items-center gap-2 text-[var(--accent-primary)]">
                <Shield size={20} weight="bold" />
                <h2 className="text-lg font-bold text-foreground">4. Cloud Scanners &amp; Service Availability</h2>
              </div>
              <p className="text-sm text-muted-foreground leading-relaxed">
                {PLATFORM_NAME} provides 20+ automated security engines (including Port Scanner, Vulnerability Scanner, Web Scanner, Subdomain Scanner, and passive OSINT threat feeds). We make commercially reasonable efforts to maintain high availability across our cloud infrastructure. However, you acknowledge that scheduled maintenance, zero-day threat updates, and third-party upstream API rate-limits may occasionally affect scan execution times.
              </p>
            </section>

            {/* Section 5 */}
            <section id="subscriptions" className="scroll-mt-24 space-y-3 p-6 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-sm">
              <div className="flex items-center gap-2 text-emerald-500">
                <CreditCard size={20} weight="bold" />
                <h2 className="text-lg font-bold text-foreground">5. Subscriptions, Invoicing &amp; Taxes</h2>
              </div>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Paid tiers (Professional, Business, Enterprise) are billed on a recurring monthly or annual basis via our authorized payment gateways (including Razorpay). All fees are quoted exclusive of applicable statutory taxes (such as Indian GST, VAT, or local sales taxes), which shall be added to your invoice as required by prevailing law.
              </p>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Subscriptions automatically renew unless cancelled through your dashboard prior to the billing cycle renewal date. Refunds are governed by our refund schedule and are granted in cases of verified billing errors.
              </p>
            </section>

            {/* Section 6 */}
            <section id="intellectual-property" className="scroll-mt-24 space-y-3 p-6 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-sm">
              <div className="flex items-center gap-2 text-[var(--accent-primary)]">
                <FileText size={20} weight="bold" />
                <h2 className="text-lg font-bold text-foreground">6. Intellectual Property &amp; Deliverables</h2>
              </div>
              <p className="text-sm text-muted-foreground leading-relaxed">
                <strong>Platform IP:</strong> All proprietary scanner orchestration algorithms, CVSS v3.1 correlation models, AI prompt architectures, and UI code remain the exclusive intellectual property of {COMPANY_NAME}.
              </p>
              <p className="text-sm text-muted-foreground leading-relaxed">
                <strong>Your Deliverables:</strong> All security assessment reports, PDF deliverable exports, vulnerability findings, and threat graphs generated for your authorized targets belong entirely to you. You are granted an irrevocable, perpetual, royalty-free license to use, white-label, and share generated reports with your auditors, clients, and engineering teams.
              </p>
            </section>

            {/* Section 7 */}
            <section id="privacy-dpdp" className="scroll-mt-24 space-y-3 p-6 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-sm">
              <div className="flex items-center gap-2 text-indigo-500">
                <Lock size={20} weight="bold" />
                <h2 className="text-lg font-bold text-foreground">7. Data Protection &amp; DPDP Act 2023 Compliance</h2>
              </div>
              <p className="text-sm text-muted-foreground leading-relaxed">
                We process your personal and organizational data in full compliance with the Digital Personal Data Protection Act, 2023 (India) and the General Data Protection Regulation (GDPR). Detailed information on data fiduciary obligations, retention schedules, and self-service privacy rights is set forth in our <Link href="/privacy-policy" className="text-[var(--accent-primary)] font-medium hover:underline">Privacy Policy</Link> and <Link href="/privacy-center" className="text-[var(--accent-primary)] font-medium hover:underline">Privacy Center</Link>.
              </p>
            </section>

            {/* Section 8 */}
            <section id="disclaimers" className="scroll-mt-24 space-y-3 p-6 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-sm">
              <div className="flex items-center gap-2 text-[var(--accent-primary)]">
                <Scales size={20} weight="bold" />
                <h2 className="text-lg font-bold text-foreground">8. Disclaimers &amp; Warranties</h2>
              </div>
              <p className="text-sm text-muted-foreground leading-relaxed">
                THE PLATFORM, SCANNERS, AND REPORT FINDINGS ARE PROVIDED ON AN &quot;AS IS&quot; AND &quot;AS AVAILABLE&quot; BASIS. TO THE MAXIMUM EXTENT PERMITTED BY APPLICABLE LAW, {COMPANY_NAME} EXPRESSLY DISCLAIMS ALL WARRANTIES, WHETHER EXPRESS, IMPLIED, STATUTORY, OR OTHERWISE.
              </p>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Automated security scanning tools are designed to identify known vulnerability patterns and misconfigurations. No automated scanning tool can guarantee that an application or perimeter is 100% immune from compromise or that all possible security vulnerabilities have been detected.
              </p>
            </section>

            {/* Section 9 */}
            <section id="liability" className="scroll-mt-24 space-y-3 p-6 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-sm">
              <div className="flex items-center gap-2 text-purple-500">
                <Gavel size={20} weight="bold" />
                <h2 className="text-lg font-bold text-foreground">9. Limitation of Liability &amp; Indemnity</h2>
              </div>
              <p className="text-sm text-muted-foreground leading-relaxed">
                IN NO EVENT SHALL {COMPANY_NAME}, ITS DIRECTORS, EMPLOYEES, OR ADVISORS BE LIABLE FOR INDIRECT, INCIDENTAL, SPECIAL, CONSEQUENTIAL, OR PUNITIVE DAMAGES (INCLUDING LOSS OF PROFITS, DATA LOSS, OR SYSTEM INTERRUPTION) ARISING OUT OF YOUR SCANNING ACTIVITIES.
              </p>
              <p className="text-sm text-muted-foreground leading-relaxed">
                You agree to defend, indemnify, and hold harmless {COMPANY_NAME} from and against any third-party claims, liabilities, damages, and legal costs arising from your failure to obtain proper authorization for scanned targets or your violation of applicable cyber laws.
              </p>
            </section>

            {/* Section 10 */}
            <section id="termination" className="scroll-mt-24 space-y-3 p-6 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-sm">
              <div className="flex items-center gap-2 text-[var(--accent-primary)]">
                <ShieldCheck size={20} weight="bold" />
                <h2 className="text-lg font-bold text-foreground">10. Suspension &amp; Termination</h2>
              </div>
              <p className="text-sm text-muted-foreground leading-relaxed">
                We reserve the right to immediately suspend or terminate your account without notice if we detect scanning against unauthorized targets, abuse of Celery task queues, violation of third-party IP rights, or upon request by law enforcement authorities.
              </p>
            </section>

            {/* Section 11 */}
            <section id="jurisdiction" className="scroll-mt-24 space-y-3 p-6 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-sm">
              <div className="flex items-center gap-2 text-[var(--accent-primary)]">
                <Buildings size={20} weight="bold" />
                <h2 className="text-lg font-bold text-foreground">11. Governing Law &amp; Dispute Jurisdiction</h2>
              </div>
              <p className="text-sm text-muted-foreground leading-relaxed">
                These Terms of Service, and any disputes arising out of or related thereto, shall be governed by and construed in accordance with the substantive laws of India, without regard to its conflict of law principles.
              </p>
              <p className="text-sm text-muted-foreground leading-relaxed">
                The courts and tribunals located in <strong>Pune, Maharashtra, India</strong> shall have exclusive territorial and subject-matter jurisdiction to hear and determine any action, suit, or proceeding arising under or in connection with these Terms.
              </p>
            </section>

            {/* Section 12 */}
            <section id="grievance" className="scroll-mt-24 space-y-4 p-6 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-sm">
              <div className="flex items-center gap-2 text-[var(--accent-primary)]">
                <EnvelopeSimple size={20} weight="bold" />
                <h2 className="text-lg font-bold text-foreground">12. Grievance Redressal &amp; Official Contact</h2>
              </div>
              <p className="text-sm text-muted-foreground leading-relaxed">
                In compliance with the Information Technology Act, 2000 and the Digital Personal Data Protection Act, 2023, the contact details of our designated Grievance Officer are set forth below:
              </p>
              <div className="p-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-xs space-y-1.5 font-mono">
                <div><strong>Officer:</strong> {GRIEVANCE_NAME}</div>
                <div><strong>Designation:</strong> Chief Grievance Officer · Rivedix Technology Solutions</div>
                <div><strong>Email:</strong> <a href={`mailto:${GRIEVANCE_EMAIL}`} className="text-[var(--accent-primary)] underline">{GRIEVANCE_EMAIL}</a></div>
                <div><strong>Phone:</strong> +91 87880 89916</div>
                <div><strong>Headquarters:</strong> Pune, Maharashtra, India</div>
              </div>
            </section>
          </div>
        </div>
      </main>

      {/* Simple Footer */}
      <footer className="border-t border-[var(--border-default)] bg-[var(--bg-card)] py-6 text-center text-xs text-muted-foreground">
        <div className="mx-auto max-w-[1140px] px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-3">
          <span>&copy; 2026 {COMPANY_NAME} · All rights reserved.</span>
          <div className="flex items-center gap-4">
            <Link href="/privacy-policy" className="hover:text-foreground transition-colors">Privacy Policy</Link>
            <Link href="/terms-and-conditions" className="text-foreground font-semibold">Terms of Service</Link>
            <Link href="/privacy-center" className="hover:text-foreground transition-colors">Privacy Center</Link>
            <Link href="/" className="hover:text-foreground transition-colors">Home</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
