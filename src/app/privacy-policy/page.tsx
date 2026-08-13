'use client';

import Link from 'next/link';

const LAST_UPDATED  = '2 June 2026';
const POLICY_VERSION = '1.0';
const GRIEVANCE_NAME    = 'Santosh Kamane';
const GRIEVANCE_EMAIL   = 'privacy@pentoolkit.com';
const COMPANY_NAME      = 'Pentoolkit | Rivedix Technology Solutions';
const PLATFORM_NAME     = 'Pentoolkit';
const PLATFORM_URL      = 'https://pentoolkit.com';

const mono: React.CSSProperties = { fontFamily: "'JetBrains Mono','Fira Code',monospace" };

function Section({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
    return (
        <section id={id} style={{ marginBottom: 40 }}>
            <h2 style={{ fontSize: 18, fontWeight: 700, color: 'var(--text-primary)', margin: '0 0 12px', paddingBottom: 8, borderBottom: '1px solid var(--border-subtle)' }}>
                {title}
            </h2>
            <div style={{ fontSize: 14, color: 'var(--text-secondary)', lineHeight: 1.8 }}>
                {children}
            </div>
        </section>
    );
}

function Li({ children }: { children: React.ReactNode }) {
    return <li style={{ marginBottom: 6 }}>{children}</li>;
}

export default function PrivacyPolicyPage() {
    return (
        <div style={{ minHeight: '100vh', backgroundColor: 'var(--bg-elevated)' }}>

            {/* Header */}
            <div style={{ backgroundColor: 'var(--bg-card)', borderBottom: '1px solid var(--border-default)', padding: '20px 0' }}>
                <div style={{ maxWidth: 860, margin: '0 auto', padding: '0 24px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
                    <Link href="/" style={{ fontSize: 16, fontWeight: 700, color: 'var(--text-primary)', textDecoration: 'none', ...mono }}>
                        {PLATFORM_NAME}
                    </Link>
                    <Link href="/privacy-center" style={{ fontSize: 13, color: 'var(--accent-primary)', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: 6 }}>
                        My Privacy Center →
                    </Link>
                </div>
            </div>

            <div style={{ maxWidth: 860, margin: '0 auto', padding: '40px 24px 80px' }}>

                {/* Title block */}
                <div style={{ marginBottom: 40 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
                        <span style={{ fontSize: 11, fontWeight: 600, padding: '3px 8px', borderRadius: 4, backgroundColor: 'var(--accent-subtle)', color: 'var(--accent-primary)', border: '1px solid var(--accent-border)', ...mono }}>
                            DPDP Act 2023 Compliant
                        </span>
                        <span style={{ fontSize: 11, color: 'var(--text-muted)', ...mono }}>v{POLICY_VERSION}</span>
                    </div>
                    <h1 style={{ fontSize: 28, fontWeight: 800, color: 'var(--text-primary)', margin: '0 0 8px' }}>
                        Privacy Policy
                    </h1>
                    <p style={{ fontSize: 13, color: 'var(--text-muted)', margin: 0 }}>
                        Last updated: {LAST_UPDATED} · {COMPANY_NAME} · <a href={PLATFORM_URL} style={{ color: 'var(--accent-primary)' }}>{PLATFORM_URL}</a>
                    </p>
                </div>

                {/* TOC */}
                <div style={{ backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-default)', borderRadius: 8, padding: '20px 24px', marginBottom: 40 }}>
                    <p style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em', margin: '0 0 12px' }}>Contents</p>
                    <ol style={{ margin: 0, padding: '0 0 0 18px', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '4px 24px' }}>
                        {[
                            ['#who-we-are',       '1. Who We Are'],
                            ['#data-collected',   '2. Data We Collect'],
                            ['#how-we-use',       '3. How We Use Your Data'],
                            ['#data-sharing',     '4. Data Sharing'],
                            ['#retention',        '5. Data Retention'],
                            ['#your-rights',      '6. Your Rights (DPDP)'],
                            ['#security',         '7. Security Safeguards'],
                            ['#cookies',          '8. Cookies'],
                            ['#children',         '9. Children\'s Privacy'],
                            ['#changes',          '10. Changes to This Policy'],
                            ['#grievance',        '11. Grievance Officer'],
                            ['#contact',          '12. Contact Us'],
                        ].map(([href, label]) => (
                            <li key={href} style={{ marginBottom: 4 }}>
                                <a href={href} style={{ fontSize: 13, color: 'var(--accent-primary)', textDecoration: 'none' }}
                                    onMouseEnter={e => ((e.currentTarget as HTMLElement).style.textDecoration = 'underline')}
                                    onMouseLeave={e => ((e.currentTarget as HTMLElement).style.textDecoration = 'none')}>
                                    {label}
                                </a>
                            </li>
                        ))}
                    </ol>
                </div>

                {/* ── Sections ─────────────────────────────────────────────── */}

                <Section id="who-we-are" title="1. Who We Are">
                    <p>
                        {COMPANY_NAME} (&quot;<strong>we</strong>&quot;, &quot;<strong>us</strong>&quot;, &quot;<strong>our</strong>&quot;) operates {PLATFORM_NAME},
                        a cybersecurity scanning SaaS platform accessible at{' '}
                        <a href={PLATFORM_URL} style={{ color: 'var(--accent-primary)' }}>{PLATFORM_URL}</a>.
                        We are the Data Fiduciary as defined under the Digital Personal Data Protection Act, 2023 (India).
                    </p>
                    <p>
                        This Privacy Policy describes how we collect, use, store, and protect your personal data,
                        and explains your rights under the DPDP Act 2023.
                    </p>
                </Section>

                <Section id="data-collected" title="2. Data We Collect">
                    <p>We collect only the minimum personal data required to provide the service:</p>
                    <ul>
                        <Li><strong>Account data:</strong> First name, last name, and email address. For provider sign-in, we also store the OAuth token from the provider (e.g. Google or Microsoft).</Li>
                        <Li><strong>Usage data:</strong> Scan targets you submit, scan results, findings, and reports you generate.</Li>
                        <Li><strong>Technical data:</strong> IP address, browser user-agent, session identifiers, and access timestamps collected automatically.</Li>
                        <Li><strong>Consent records:</strong> Timestamp, version, and source page of your consent to this policy.</Li>
                        <Li><strong>Communications:</strong> Any messages you send to our support team.</Li>
                    </ul>
                    <p>We do <strong>not</strong> collect payment card data, government ID numbers, biometric data, or health data.</p>
                </Section>

                <Section id="how-we-use" title="3. How We Use Your Data">
                    <p>Your data is used solely for the following purposes:</p>
                    <ul>
                        <Li>Providing and operating the {PLATFORM_NAME} scanning service.</Li>
                        <Li>Authenticating your identity and maintaining account security.</Li>
                        <Li>Generating security reports based on your scan targets.</Li>
                        <Li>Sending transactional notifications (scan completion, critical findings).</Li>
                        <Li>Responding to support requests and privacy inquiries.</Li>
                        <Li>Maintaining audit logs for security and compliance purposes.</Li>
                        <Li>Improving the platform (using aggregated, anonymised analytics only).</Li>
                    </ul>
                    <p>We do <strong>not</strong> sell, rent, or trade your personal data to any third party.</p>
                </Section>

                <Section id="data-sharing" title="4. Data Sharing &amp; Third-Party Processors">
                    <p>We share personal data with the following categories of processors, strictly for service delivery:</p>
                    <ul>
                        <Li><strong>Amazon Web Services (AWS):</strong> Cloud infrastructure (compute, storage, S3 reports). Data resides in AWS us-east-1. AWS is GDPR/SOC 2 certified.</Li>
                        <Li><strong>Anthropic (AWS Bedrock):</strong> AI-powered scan insights — only anonymised finding summaries are sent; no PII is included in AI prompts.</Li>
                        <Li><strong>Redis (Upstash / self-hosted):</strong> Task queue for background scan jobs. No personal data is stored persistently in Redis.</Li>
                    </ul>
                    <p>
                        We may disclose personal data to law enforcement or regulatory authorities when legally required.
                        We will notify you of such disclosures unless prohibited by law.
                    </p>
                </Section>

                <Section id="retention" title="5. Data Retention">
                    <ul>
                        <Li><strong>Account data:</strong> Retained while your account is active and for 90 days after deletion request is processed.</Li>
                        <Li><strong>Scan data &amp; findings:</strong> Retained for the duration of your subscription. Deleted within 30 days of account deletion.</Li>
                        <Li><strong>Audit &amp; consent logs:</strong> Retained for 3 years for legal compliance. These are anonymised after account deletion.</Li>
                        <Li><strong>Support communications:</strong> Retained for 2 years.</Li>
                    </ul>
                    <p>
                        You can request immediate deletion at any time via your{' '}
                        <Link href="/privacy-center" style={{ color: 'var(--accent-primary)' }}>Privacy Center</Link>.
                    </p>
                </Section>

                <Section id="your-rights" title="6. Your Rights Under DPDP Act 2023">
                    <p>As a Data Principal under the DPDP Act 2023, you have the following rights:</p>
                    <ul>
                        <Li>
                            <strong>Right to Access (§11):</strong> Request a copy of all personal data we hold about you.
                            Available immediately via{' '}<Link href="/privacy-center" style={{ color: 'var(--accent-primary)' }}>Privacy Center → Download My Data</Link>.
                        </Li>
                        <Li>
                            <strong>Right to Correction (§12):</strong> Request correction of inaccurate or incomplete personal data.
                        </Li>
                        <Li>
                            <strong>Right to Erasure (§12):</strong> Request deletion of your personal data. We will process within 30 days.
                        </Li>
                        <Li>
                            <strong>Right to Withdraw Consent (§6):</strong> Withdraw your consent at any time.
                            Withdrawal does not affect prior lawful processing.
                        </Li>
                        <Li>
                            <strong>Right to Grievance Redressal (§13):</strong> Lodge a complaint with our Grievance Officer.
                            We respond within 7 business days. You may also approach the Data Protection Board of India.
                        </Li>
                        <Li>
                            <strong>Right to Nominate:</strong> Nominate another person to exercise your rights in the event of death or incapacity.
                        </Li>
                    </ul>
                    <p>
                        Exercise any of these rights from your{' '}
                        <Link href="/privacy-center" style={{ color: 'var(--accent-primary)' }}>Privacy Center</Link>{' '}
                        or by emailing <a href={`mailto:${GRIEVANCE_EMAIL}`} style={{ color: 'var(--accent-primary)' }}>{GRIEVANCE_EMAIL}</a>.
                    </p>
                </Section>

                <Section id="security" title="7. Security Safeguards">
                    <p>We implement the following technical and organisational measures to protect your data:</p>
                    <ul>
                        <Li>All data in transit is encrypted using TLS 1.2+.</Li>
                        <Li>We do not store passwords. Sign-in is verified with one-time codes sent to your email, or through an OAuth provider; credentials are never stored in plain text.</Li>
                        <Li>Session tokens are HTTP-only, Secure cookies with SameSite protection.</Li>
                        <Li>Access to production systems is restricted via RBAC and requires MFA.</Li>
                        <Li>S3 reports are stored in private buckets and accessible only via short-lived presigned URLs.</Li>
                        <Li>Rate limiting and IP-based throttling protect all API endpoints.</Li>
                        <Li>All significant actions are recorded in an immutable audit log.</Li>
                    </ul>
                    <p>
                        In the event of a data breach that is likely to affect your rights,
                        we will notify you within 72 hours of becoming aware of the breach,
                        as required by applicable law.
                    </p>
                </Section>

                <Section id="cookies" title="8. Cookies">
                    <p>We use the following cookies:</p>
                    <ul>
                        <Li><strong>r_suite_session</strong> (Essential): HTTP-only session cookie. Required for authentication. Cannot be disabled.</Li>
                        <Li><strong>__next_hmr_refresh_hash__</strong> (Technical): Next.js development cache — not present in production.</Li>
                    </ul>
                    <p>
                        We do not use advertising, tracking, or third-party analytics cookies.
                        No personal data is shared with advertising networks.
                    </p>
                </Section>

                <Section id="children" title="9. Children's Privacy">
                    <p>
                        {PLATFORM_NAME} is a professional security tool intended for use by individuals aged 18 and above.
                        We do not knowingly collect personal data from children.
                        If you believe a child has provided us personal data, contact us immediately at{' '}
                        <a href={`mailto:${GRIEVANCE_EMAIL}`} style={{ color: 'var(--accent-primary)' }}>{GRIEVANCE_EMAIL}</a>.
                    </p>
                </Section>

                <Section id="changes" title="10. Changes to This Policy">
                    <p>
                        We may update this Privacy Policy from time to time. When we do, we will:
                    </p>
                    <ul>
                        <Li>Update the &quot;Last updated&quot; date at the top of this page.</Li>
                        <Li>Increment the policy version number.</Li>
                        <Li>Notify registered users via email or in-app notification for material changes.</Li>
                        <Li>Require re-consent if the changes affect how we process your data.</Li>
                    </ul>
                    <p>Current version: <strong style={mono}>v{POLICY_VERSION}</strong> — {LAST_UPDATED}</p>
                </Section>

                <Section id="grievance" title="11. Grievance Officer">
                    <p>
                        In accordance with the DPDP Act 2023 (§13) and the IT Act 2000, we have appointed
                        a Grievance Officer to address your data privacy concerns:
                    </p>
                    <div style={{ backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-default)', borderRadius: 8, padding: '20px 24px', marginTop: 16 }}>
                        <p style={{ margin: '0 0 4px', fontWeight: 700, color: 'var(--text-primary)' }}>{GRIEVANCE_NAME}</p>
                        <p style={{ margin: '0 0 4px', color: 'var(--text-secondary)' }}>Grievance Officer — {COMPANY_NAME}</p>
                        <p style={{ margin: '0 0 4px' }}>
                            Email:{' '}
                            <a href={`mailto:${GRIEVANCE_EMAIL}`} style={{ color: 'var(--accent-primary)', ...mono }}>{GRIEVANCE_EMAIL}</a>
                        </p>
                        <p style={{ margin: '0 0 4px', fontSize: 13, color: 'var(--text-muted)' }}>
                            Response time: 7 business days.
                        </p>
                        <p style={{ margin: '8px 0 0', fontSize: 12, color: 'var(--text-muted)', padding: '8px 0 0', borderTop: '1px solid var(--border-subtle)' }}>
                            If your grievance is not resolved to your satisfaction within 30 days, you may approach
                            the <strong>Data Protection Board of India</strong> once constituted under the DPDP Act 2023.
                        </p>
                    </div>
                </Section>

                <Section id="contact" title="12. Contact Us">
                    <p>
                        For any privacy-related questions or to exercise your rights:
                    </p>
                    <ul>
                        <Li>
                            <strong>Privacy Center:</strong>{' '}
                            <Link href="/privacy-center" style={{ color: 'var(--accent-primary)' }}>
                                {PLATFORM_URL}/privacy-center
                            </Link>
                        </Li>
                        <Li>
                            <strong>Email:</strong>{' '}
                            <a href={`mailto:${GRIEVANCE_EMAIL}`} style={{ color: 'var(--accent-primary)', ...mono }}>{GRIEVANCE_EMAIL}</a>
                        </Li>
                    </ul>
                </Section>

            </div>

            {/* Footer */}
            <div style={{ borderTop: '1px solid var(--border-default)', backgroundColor: 'var(--bg-card)', padding: '20px 24px', textAlign: 'center' }}>
                <p style={{ fontSize: 12, color: 'var(--text-muted)', margin: 0 }}>
                    © {new Date().getFullYear()} {COMPANY_NAME} · Privacy Policy v{POLICY_VERSION} ·{' '}
                    <Link href="/privacy-center" style={{ color: 'var(--accent-primary)' }}>Privacy Center</Link>
                </p>
            </div>
        </div>
    );
}