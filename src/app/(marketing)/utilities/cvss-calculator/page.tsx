import type { Metadata } from 'next';
import Link from 'next/link';
import Nav from '../../components/Nav';
import Footer from '../../components/Footer';
import CvssCalculatorWidget from '@/components/utilities/CvssCalculatorWidget';
import {
  BookOpen,
  ExternalLink,
  ArrowRight,
  Zap,
  ShieldAlert,
  Layers,
  Cpu,
  UserCheck,
  CheckCircle2,
  HelpCircle,
} from 'lucide-react';

export const metadata: Metadata = {
  title: 'Free CVSS v4.0 & v3.1 Calculator & Vector Parser | Pentoolkit (PTK)',
  description:
    'Free online CVSS v4.0 and v3.1 base score calculator, vector string parser, and severity rating engine. Complies with FIRST.org standards with one-click multi-format exports for Jira, GitHub Markdown, and JSON.',
};

export default function CvssCalculatorPage() {
  return (
    <>
      <Nav />

      <main style={{ paddingTop: 100, paddingBottom: 80, minHeight: '100vh', background: 'var(--mk-bg, #F1F5F9)' }}>
        <div className="mk-container" style={{ maxWidth: 1160, margin: '0 auto', padding: '0 20px' }}>
          
          {/* Breadcrumb & Header */}
          <div style={{ marginBottom: 28 }}>
            <div style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              fontSize: 12,
              fontWeight: 600,
              color: 'var(--mk-text-muted, #64748B)',
              marginBottom: 12,
            }}>
              <Link href="/" style={{ color: 'inherit', textDecoration: 'none' }}>Home</Link>
              <span>/</span>
              <span style={{ color: 'var(--mk-accent, #6366F1)' }}>Free Utilities</span>
              <span>/</span>
              <span style={{ color: 'var(--mk-text, #0F172A)' }}>CVSS v4.0 &amp; v3.1 Calculator</span>
            </div>

            <div style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              background: 'rgba(99, 102, 241, 0.08)',
              border: '1px solid rgba(99, 102, 241, 0.25)',
              padding: '5px 12px',
              borderRadius: 99,
              fontSize: 11,
              fontWeight: 700,
              color: 'var(--mk-accent-text, #4F46E5)',
              textTransform: 'uppercase',
              letterSpacing: '0.06em',
              marginBottom: 14,
            }}>
              <Zap size={12} color="var(--mk-accent, #6366F1)" />
              Free Security Utility · Client-Side Only · No Login Required
            </div>

            <h1 style={{
              fontSize: 'clamp(28px, 3.5vw, 42px)',
              fontWeight: 900,
              letterSpacing: '-0.03em',
              color: 'var(--mk-text, #0F172A)',
              lineHeight: 1.15,
              margin: '0 0 12px 0',
            }}>
              CVSS v4.0 &amp; v3.1 Base Score Calculator &amp; Vector Parser
            </h1>
            <p style={{
              fontSize: 16,
              color: 'var(--mk-text-muted, #64748B)',
              maxWidth: 760,
              lineHeight: 1.6,
              margin: 0,
            }}>
              Calculate official vulnerability severity scores using the FIRST.org Common Vulnerability Scoring System.
              Includes full support for the new <strong>CVSS v4.0 standard</strong> and <strong>CVSS v3.1</strong>, interactive vector string parsing, and one-click remediation exports for Jira, GitHub Markdown, and JSON.
            </p>
          </div>

          {/* Calculator Interactive Widget */}
          <div style={{ marginBottom: 44 }}>
            <CvssCalculatorWidget />
          </div>

          {/* What's New in CVSS v4.0 vs v3.1 */}
          <div style={{
            background: 'var(--mk-bg-card, #FFFFFF)',
            borderRadius: 'var(--mk-radius-lg, 16px)',
            border: '1px solid var(--mk-border, rgba(15, 23, 42, 0.10))',
            padding: '32px 36px',
            boxShadow: 'var(--mk-shadow-sm, 0 1px 3px rgba(0,0,0,0.05))',
            marginBottom: 36,
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
              <Layers size={22} color="var(--mk-accent, #6366F1)" />
              <h2 style={{ fontSize: 20, fontWeight: 800, color: 'var(--mk-text, #0F172A)', margin: 0 }}>
                What&apos;s New in CVSS v4.0 vs CVSS v3.1?
              </h2>
            </div>
            <p style={{ fontSize: 14, color: 'var(--mk-text-muted, #64748B)', lineHeight: 1.6, marginBottom: 24, maxWidth: 840 }}>
              Released by FIRST.org in late 2023, CVSS v4.0 addresses widespread industry criticism of v3.1 score inflation, ambiguous scope boundaries, and oversimplified user interaction metrics.
            </p>

            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
              gap: 16,
              marginBottom: 24,
            }}>
              {[
                {
                  icon: <ShieldAlert size={18} color="#EF4444" />,
                  title: 'Scope Deprecated → Subsequent System Impact',
                  desc: 'CVSS v3.1 "Scope: Changed" caused dramatic score leaps without clarity. v4.0 eliminates Scope and explicitly splits impact into Vulnerable System (VC/VI/VA) vs Subsequent System (SC/SI/SA).',
                },
                {
                  icon: <Cpu size={18} color="#6366F1" />,
                  title: 'Attack Requirements (AT) Metric Added',
                  desc: 'Differentiates intrinsic vulnerability exploit complexity (AC) from external environmental pre-conditions (AT), such as race windows or specific network routing layouts.',
                },
                {
                  icon: <UserCheck size={18} color="#10B981" />,
                  title: 'User Interaction: Passive vs Active',
                  desc: 'CVSS v3.1 only provided None vs Required. v4.0 differentiates Passive interaction (victim merely views a site) from Active interaction (victim clicks, uploads, or runs commands).',
                },
                {
                  icon: <Layers size={18} color="#F59E0B" />,
                  title: 'MacroVector & Equivalence Interpolation',
                  desc: 'Replaces continuous decimal math formulas with 6 MacroVectors (EQ1 to EQ6) and proportional distance interpolation to eliminate rounding anomalies and score inflation.',
                },
              ].map((feature, idx) => (
                <div
                  key={idx}
                  style={{
                    padding: '18px 20px',
                    borderRadius: 10,
                    background: 'var(--mk-bg-elevated, #F8FAFC)',
                    border: '1px solid var(--mk-border, rgba(15, 23, 42, 0.08))',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
                    {feature.icon}
                    <h3 style={{ fontSize: 14, fontWeight: 700, color: 'var(--mk-text, #0F172A)', margin: 0 }}>
                      {feature.title}
                    </h3>
                  </div>
                  <p style={{ fontSize: 13, color: 'var(--mk-text-muted, #64748B)', lineHeight: 1.55, margin: 0 }}>
                    {feature.desc}
                  </p>
                </div>
              ))}
            </div>

            <div style={{
              background: 'rgba(99, 102, 241, 0.04)',
              border: '1px solid rgba(99, 102, 241, 0.15)',
              borderRadius: 8,
              padding: '12px 16px',
              fontSize: 12,
              color: 'var(--mk-text, #0F172A)',
              display: 'flex',
              alignItems: 'center',
              gap: 10,
            }}>
              <HelpCircle size={16} color="var(--mk-accent, #6366F1)" style={{ flexShrink: 0 }} />
              <span>
                <strong>Nomenclature standard in v4.0:</strong> <code>CVSS-B</code> (Base metrics only), <code>CVSS-BT</code> (Base + Threat), <code>CVSS-BE</code> (Base + Environmental), and <code>CVSS-BTE</code> (Full composite score).
              </span>
            </div>
          </div>

          {/* Educational Guide & Reference */}
          <div style={{
            background: 'var(--mk-bg-card, #FFFFFF)',
            borderRadius: 'var(--mk-radius-lg, 16px)',
            border: '1px solid var(--mk-border, rgba(15, 23, 42, 0.10))',
            padding: '36px',
            boxShadow: 'var(--mk-shadow-sm, 0 1px 3px rgba(0,0,0,0.05))',
            marginBottom: 48,
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 18 }}>
              <BookOpen size={20} color="var(--mk-accent, #6366F1)" />
              <h2 style={{ fontSize: 20, fontWeight: 800, color: 'var(--mk-text, #0F172A)', margin: 0 }}>
                Qualitative Severity Rating Scale
              </h2>
            </div>
            <p style={{ fontSize: 14, color: 'var(--mk-text-muted, #64748B)', lineHeight: 1.7, marginBottom: 24 }}>
              Both CVSS v4.0 and CVSS v3.1 map numerical scores (0.0 to 10.0) into five qualitative severity tiers defined by FIRST.org. These ratings help triage engineering priorities, patch windows, and SLA compliance:
            </p>

            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
              gap: 14,
              marginBottom: 28,
            }}>
              {[
                { range: '9.0 – 10.0', rating: 'Critical', color: '#DC2626', bg: '#FEF2F2', border: '#FCA5A5', desc: 'Exploitation yields direct, unauthenticated root/admin takeover across systems. Remediation required immediately (under 24–48 hours).' },
                { range: '7.0 – 8.9', rating: 'High', color: '#EA580C', bg: '#FFF7ED', border: '#FDBA74', desc: 'Substantial compromise of data confidentiality, integrity, or system availability. Priority patch window (within 7 days).' },
                { range: '4.0 – 6.9', rating: 'Medium', color: '#D97706', bg: '#FFFBEB', border: '#FDE68A', desc: 'Exploitation requires non-trivial user interaction, local privileges, or complex conditions. Standard scheduled patch sprint.' },
                { range: '0.1 – 3.9', rating: 'Low', color: '#059669', bg: '#ECFDF5', border: '#A7F3D0', desc: 'Minimal attack surface exposure, limited read-only metadata leak, or high physical access requirements.' },
                { range: '0.0', rating: 'None', color: '#64748B', bg: '#F8FAFC', border: '#E2E8F0', desc: 'Informational observation with no exploitable security vulnerability impact.' },
              ].map((tier) => (
                <div key={tier.rating} style={{
                  background: tier.bg,
                  border: `1px solid ${tier.border}`,
                  borderRadius: 10,
                  padding: '16px',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                }}>
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                      <span style={{ fontSize: 14, fontWeight: 800, color: tier.color }}>{tier.rating}</span>
                      <span style={{ fontSize: 11, fontFamily: 'var(--mk-font-mono, monospace)', fontWeight: 700, color: tier.color }}>{tier.range}</span>
                    </div>
                    <p style={{ fontSize: 12, color: '#334155', margin: 0, lineHeight: 1.5 }}>{tier.desc}</p>
                  </div>
                </div>
              ))}
            </div>

            <div style={{
              borderTop: '1px solid var(--mk-border, rgba(15, 23, 42, 0.08))',
              paddingTop: 20,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: 16,
              fontSize: 13,
              color: 'var(--mk-text-muted, #64748B)',
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <CheckCircle2 size={16} color="#10B981" />
                <span>Verified against official FIRST.org CVSS v4.0 &amp; v3.1 test vectors.</span>
              </div>
              <div style={{ display: 'flex', gap: 18, flexWrap: 'wrap' }}>
                <a
                  href="https://www.first.org/cvss/v4.0/specification-document"
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 4,
                    color: 'var(--mk-accent, #6366F1)',
                    fontWeight: 600,
                    textDecoration: 'none',
                  }}
                >
                  CVSS v4.0 Specification <ExternalLink size={12} />
                </a>
                <a
                  href="https://www.first.org/cvss/v3.1/specification-document"
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 4,
                    color: 'var(--mk-accent, #6366F1)',
                    fontWeight: 600,
                    textDecoration: 'none',
                  }}
                >
                  CVSS v3.1 Specification <ExternalLink size={12} />
                </a>
              </div>
            </div>
          </div>

          {/* DevSecOps FAQ Accordion */}
          <div style={{
            background: 'var(--mk-bg-card, #FFFFFF)',
            borderRadius: 'var(--mk-radius-lg, 16px)',
            border: '1px solid var(--mk-border, rgba(15, 23, 42, 0.10))',
            padding: '36px',
            boxShadow: 'var(--mk-shadow-sm, 0 1px 3px rgba(0,0,0,0.05))',
            marginBottom: 48,
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
              <HelpCircle size={22} color="var(--mk-accent, #6366F1)" />
              <h2 style={{ fontSize: 20, fontWeight: 800, color: 'var(--mk-text, #0F172A)', margin: 0 }}>
                Frequently Asked Questions (FAQ)
              </h2>
            </div>
            <p style={{ fontSize: 14, color: 'var(--mk-text-muted, #64748B)', lineHeight: 1.6, marginBottom: 24, maxWidth: 760 }}>
              Practical answers for security engineers, compliance auditors, and DevSecOps practitioners evaluating vulnerabilities.
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {[
                {
                  q: 'Why was "Scope (S)" deprecated in CVSS v4.0?',
                  a: 'In CVSS v3.1, the "Scope: Changed" metric caused confusing, discontinuous score jumps without clarifying where the compromise landed. CVSS v4.0 explicitly divides impact into the Vulnerable System (VC, VI, VA) and Subsequent Systems (SC, SI, SA), providing exact clarity for microservice breakouts, hypervisor escapes, and downstream database pivots.',
                },
                {
                  q: 'What is the difference between Attack Complexity (AC) and Attack Requirements (AT)?',
                  a: 'Attack Complexity (AC) measures intrinsic engineering barriers and defense evasion required during execution (e.g. defeating memory mitigations like ASLR or winning a race condition). Attack Requirements (AT) measures prerequisite environment configurations beyond the attacker’s control (e.g. requiring a specific network deployment or active man-in-the-middle positioning).',
                },
                {
                  q: 'What is the difference between Passive and Active User Interaction in v4.0?',
                  a: 'CVSS v3.1 offered a binary choice (None vs Required). In v4.0, Passive (P) indicates the victim only needs to navigate to a page or receive data without taking deliberate action. Active (A) requires the victim to perform explicit security-sensitive actions, such as running an untrusted binary or overriding security certificates.',
                },
                {
                  q: 'Is this calculator private? Does Pentoolkit store or log my vectors?',
                  a: 'Yes, 100% private. All scoring logic, vector parsing, and macrovector resolutions execute purely client-side in your local browser memory. No vector strings, CVE identifiers, or vulnerability descriptions are ever transmitted to or logged on our servers.',
                },
                {
                  q: 'How can I share or export my calculated CVSS score?',
                  a: 'Click "Share Link" to copy a permanent deep link (?vector=...) that will recreate your exact score on any machine. You can also export pre-formatted GitHub Markdown tables, Jira ticket markup, or structured JSON payloads directly from the export toolbar.',
                },
              ].map((item, idx) => (
                <details
                  key={idx}
                  style={{
                    background: 'var(--mk-bg-elevated, #F8FAFC)',
                    border: '1px solid var(--mk-border, rgba(15, 23, 42, 0.08))',
                    borderRadius: 10,
                    padding: '16px 20px',
                    cursor: 'pointer',
                  }}
                >
                  <summary style={{
                    fontSize: 14,
                    fontWeight: 700,
                    color: 'var(--mk-text, #0F172A)',
                    outline: 'none',
                    listStyle: 'none',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                  }}>
                    <span>{item.q}</span>
                    <span style={{ color: 'var(--mk-accent, #6366F1)', fontSize: 18, fontWeight: 400 }}>+</span>
                  </summary>
                  <p style={{
                    fontSize: 13,
                    color: 'var(--mk-text-muted, #64748B)',
                    lineHeight: 1.6,
                    marginTop: 12,
                    marginBottom: 0,
                    borderTop: '1px solid rgba(15, 23, 42, 0.06)',
                    paddingTop: 10,
                  }}>
                    {item.a}
                  </p>
                </details>
              ))}
            </div>
          </div>

          {/* Print Stylesheet for Executive One-Pager */}
          <style dangerouslySetInnerHTML={{ __html: `
            @media print {
              * {
                -webkit-print-color-adjust: exact !important;
                print-color-adjust: exact !important;
              }
              nav, footer, .no-print { display: none !important; }
              main { padding: 0 !important; background: #FFFFFF !important; }
              body { background: #FFFFFF !important; color: #000000 !important; }
              .mk-container { max-width: 100% !important; padding: 0 !important; }
            }
          `}} />

          {/* Bottom Call to Action */}
          <div className="no-print" style={{
            background: 'linear-gradient(135deg, #0F172A 0%, #1E1B4B 100%)',
            borderRadius: 'var(--mk-radius-lg, 16px)',
            padding: '36px',
            color: '#FFFFFF',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 24,
            boxShadow: '0 12px 36px rgba(0,0,0,0.15)',
          }}>
            <div>
              <div style={{ fontSize: 11, fontWeight: 700, color: '#A5B4FC', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 6 }}>
                Automated Attack Surface Management
              </div>
              <h3 style={{ fontSize: 22, fontWeight: 800, margin: '0 0 6px 0', color: '#FFFFFF' }}>
                Stop manually calculating CVSS for every CVE.
              </h3>
              <p style={{ fontSize: 14, color: '#CBD5E1', margin: 0, maxWidth: 560, lineHeight: 1.6 }}>
                Pentoolkit continuously scans your external attack surface, tests 7,000+ templates, and automatically computes real-time CVSS scores with verified remediation playbooks.
              </p>
            </div>

            <div style={{ display: 'flex', gap: 12 }}>
              <Link
                href="/register"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 8,
                  background: '#6366F1',
                  color: '#FFFFFF',
                  padding: '12px 24px',
                  borderRadius: 8,
                  fontSize: 14,
                  fontWeight: 700,
                  textDecoration: 'none',
                  boxShadow: '0 4px 14px rgba(99,102,241,0.4)',
                }}
              >
                Start Scanning Free <ArrowRight size={15} />
              </Link>
            </div>
          </div>

        </div>
      </main>

      <Footer />
    </>
  );
}
