'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Shield, FileText, Scale, ExternalLink, CheckSquare, Square } from 'lucide-react';
import { POLICY_FLAG, REDIRECT_KEY } from '@/lib/auth/policyRedirect';

export default function PolicyPage() {
  const router = useRouter();
  const [accepted, setAccepted] = useState(false);
  const [alreadyAccepted, setAlreadyAccepted] = useState(false);

  useEffect(() => {
    const flag = localStorage.getItem(POLICY_FLAG);
    if (flag === '1') {
      setAlreadyAccepted(true);
      setAccepted(true);
    }
  }, []);

  const handleAccept = () => {
    localStorage.setItem(POLICY_FLAG, '1');
    const dest = sessionStorage.getItem(REDIRECT_KEY) ?? '/dashboard';
    sessionStorage.removeItem(REDIRECT_KEY);
    router.push(dest);
  };

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: 24,
      backgroundColor: 'var(--bg-primary)',
      fontFamily: 'var(--font-sans)',
    }}>
      <div style={{
        width: 'min(720px, 100%)',
        backgroundColor: 'var(--bg-card)',
        border: '1px solid var(--border-default)',
        borderRadius: 'var(--radius-lg)',
        boxShadow: '0 24px 64px rgba(0,0,0,0.08)',
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
        maxHeight: 'calc(100vh - 48px)',
      }}>
        {/* Header */}
        <div style={{
          padding: '0 24px',
          height: 56,
          flexShrink: 0,
          borderBottom: '1px solid var(--border-default)',
          backgroundColor: 'var(--bg-elevated)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{
              width: 28,
              height: 28,
              backgroundColor: 'var(--bg-card)',
              border: '1px solid var(--border-default)',
              borderRadius: 'var(--radius-sm)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}>
              <Shield size={16} strokeWidth={1.5} color="var(--accent-primary)" />
            </div>
            <span style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-primary)' }}>
              Pentoolkit
            </span>
            <div style={{ width: 1, height: 14, backgroundColor: 'var(--border-default)' }} />
            <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
              Privacy Policy
            </span>
          </div>

          {!alreadyAccepted && (
            <span style={{
              backgroundColor: 'var(--status-error-bg)',
              border: '1px solid var(--danger-border)',
              color: 'var(--danger)',
              fontSize: 10,
              fontWeight: 600,
              textTransform: 'uppercase',
              padding: '3px 10px',
              borderRadius: 'var(--radius-sm)',
            }}>
              Required
            </span>
          )}

          {alreadyAccepted && (
            <span style={{
              backgroundColor: 'var(--status-success-bg)',
              border: '1px solid var(--success-border)',
              color: 'var(--status-success)',
              fontSize: 10,
              fontWeight: 600,
              textTransform: 'uppercase',
              padding: '3px 10px',
              borderRadius: 'var(--radius-sm)',
            }}>
              Accepted
            </span>
          )}
        </div>

        {/* Scrollable body */}
        <div style={{
          flex: 1,
          overflowY: 'auto',
          padding: '28px 28px 24px',
        }}>
          {/* Title */}
          <div style={{ marginBottom: 24 }}>
            <h1 style={{
              fontSize: 22,
              fontWeight: 700,
              color: 'var(--text-primary)',
              margin: 0,
            }}>
              Privacy Policy
            </h1>
            <p style={{
              fontSize: 13,
              color: 'var(--text-muted)',
              lineHeight: 1.5,
              margin: '6px 0 0',
            }}>
              Please review our privacy policy and terms before using the platform.
            </p>
          </div>

          {/* Policy link cards */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 24 }}>
            <PolicyCard
              href="https://rivedix.com/privacy-policy-2/"
              icon={<FileText size={14} strokeWidth={1.5} color="var(--accent-primary)" />}
              title="Privacy Policy"
              desc="How we handle your data and scan results"
            />
            <PolicyCard
              href="https://rivedix.com/terms-service/"
              icon={<Scale size={14} strokeWidth={1.5} color="var(--accent-primary)" />}
              title="Terms of Service"
              desc="Authorized use, responsibilities and restrictions"
            />
          </div>

          {/* Policy content */}
          <div style={{
            fontSize: 13,
            lineHeight: 1.7,
            color: 'var(--text-secondary)',
          }}>
            <PolicySection>
              Welcome to <strong style={{ color: 'var(--text-primary)' }}>Pentoolkit</strong> (&quot;Platform&quot;, &quot;Service&quot;, &quot;Website&quot;). This platform is owned, developed, managed, and operated by <strong style={{ color: 'var(--text-primary)' }}>RKavach</strong>. By accessing or using Pentoolkit, you agree to comply with this Privacy Policy, Terms of Use, and all applicable laws and regulations.
            </PolicySection>

            <PolicySection>
              Pentoolkit is a cybersecurity and penetration testing SaaS platform designed to assist security professionals, organizations, and authorized users in performing security assessments, vulnerability analysis, automation, monitoring, and related testing activities. The platform and its services are intended <strong style={{ color: 'var(--text-primary)' }}>strictly for legal, ethical, and authorized security testing purposes only</strong>.
            </PolicySection>

            <PolicySection heading="Authorization & Responsibility">
              Users are solely responsible for ensuring that they have proper authorization, ownership, or explicit written permission before scanning, testing, monitoring, or assessing any domain, application, API, server, network, IP address, cloud environment, or digital asset using this platform. Unauthorized, illegal, malicious, abusive, or unethical scanning and testing activities are <strong style={{ color: 'var(--text-primary)' }}>strictly prohibited</strong>.
            </PolicySection>

            <PolicySection heading="Prohibited Activities">
              Pentoolkit and its owner do not support, encourage, promote, or take responsibility for any illegal activities, unauthorized penetration testing, exploitation attempts, data theft, service disruption, or misuse of the platform. Any user found engaging in unauthorized or malicious activities may have their access suspended or permanently terminated without prior notice and may be reported to the appropriate authorities if required by law.
            </PolicySection>

            <PolicySection heading="Data Ownership">
              All scan targets, uploaded assets, generated reports, configurations, logs, and assessment results submitted or created by users remain the sole property and responsibility of the respective user or organization. Pentoolkit does not claim ownership over user-generated security data. However, limited processing and temporary storage of data may occur for operational, reporting, analytics, debugging, monitoring, scheduling, and security purposes necessary to provide the service.
            </PolicySection>

            <PolicySection heading="Security Disclaimer">
              While Pentoolkit implements reasonable security measures to help protect user information and platform integrity, no internet-based platform or system can guarantee absolute security. Users acknowledge and accept the inherent risks associated with online systems, cybersecurity tools, cloud services, and automated scanning technologies.
            </PolicySection>

            <PolicySection heading="Account Security">
              Users are responsible for maintaining the confidentiality of their accounts, API keys, credentials, tokens, uploaded data, and associated access permissions. Any activity performed through a user account shall be considered the responsibility of the account owner.
            </PolicySection>

            <PolicySection heading="Information Collection">
              The platform may collect limited technical information including IP addresses, browser details, device information, usage logs, timestamps, request metadata, and operational analytics for security monitoring, abuse prevention, troubleshooting, performance optimization, and compliance purposes.
            </PolicySection>

            <PolicySection heading="Platform Monitoring">
              Pentoolkit reserves the right to monitor platform usage, investigate suspicious activities, enforce security controls, limit abusive behavior, and take necessary action to protect the platform, its infrastructure, users, and third-party systems.
            </PolicySection>

            <PolicySection heading="Changes to Service">
              The services, features, pricing, security controls, integrations, policies, and platform functionality may be updated, modified, restricted, or discontinued at any time without prior notice. Continued use of the platform after such changes constitutes acceptance of the updated policies.
            </PolicySection>

            <PolicySection heading="Agreement" last>
              By using Pentoolkit, you acknowledge that you understand and agree that all activities performed through the platform must comply with applicable cybersecurity laws, regulations, contractual obligations, and ethical security testing standards within your jurisdiction.
            </PolicySection>
          </div>
        </div>

        {/* Footer with checkbox */}
        <div style={{
          flexShrink: 0,
          padding: '16px 24px',
          borderTop: '1px solid var(--border-default)',
          backgroundColor: 'var(--bg-elevated)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 16,
        }}>
          {!alreadyAccepted ? (
            <>
              <button
                onClick={() => setAccepted(!accepted)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  padding: 0,
                  fontFamily: 'var(--font-sans)',
                }}
              >
                {accepted
                  ? <CheckSquare size={18} strokeWidth={1.5} color="var(--accent-primary)" />
                  : <Square size={18} strokeWidth={1.5} color="var(--text-muted)" />
                }
                <span style={{
                  fontSize: 13,
                  fontWeight: 500,
                  color: accepted ? 'var(--text-primary)' : 'var(--text-secondary)',
                }}>
                  I have read and accept the Privacy Policy
                </span>
              </button>

              <button
                onClick={handleAccept}
                disabled={!accepted}
                style={{
                  height: 38,
                  padding: '0 20px',
                  borderRadius: 'var(--radius-sm)',
                  fontSize: 13,
                  fontWeight: 600,
                  fontFamily: 'var(--font-sans)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  cursor: accepted ? 'pointer' : 'not-allowed',
                  backgroundColor: accepted ? 'var(--accent-primary)' : 'var(--bg-elevated)',
                  border: accepted ? 'none' : '1px solid var(--border-default)',
                  color: accepted ? 'var(--text-inverse)' : 'var(--text-disabled)',
                  transition: 'all 200ms',
                  flexShrink: 0,
                }}
              >
                Accept & Continue
              </button>
            </>
          ) : (
            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              width: '100%',
            }}>
              <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>
                You have already accepted the privacy policy.
              </span>
              <button
                onClick={() => router.push('/dashboard')}
                style={{
                  height: 38,
                  padding: '0 20px',
                  borderRadius: 'var(--radius-sm)',
                  fontSize: 13,
                  fontWeight: 600,
                  fontFamily: 'var(--font-sans)',
                  cursor: 'pointer',
                  backgroundColor: 'var(--accent-primary)',
                  border: 'none',
                  color: 'var(--text-inverse)',
                  transition: 'all 200ms',
                  flexShrink: 0,
                }}
              >
                Go to Dashboard
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function PolicySection({ heading, children, last }: {
  heading?: string;
  children: React.ReactNode;
  last?: boolean;
}) {
  return (
    <div style={{
      paddingBottom: last ? 0 : 16,
      marginBottom: last ? 0 : 16,
      borderBottom: last ? 'none' : '1px solid var(--border-subtle)',
    }}>
      {heading && (
        <h3 style={{
          fontSize: 14,
          fontWeight: 600,
          color: 'var(--text-primary)',
          margin: '0 0 6px',
        }}>
          {heading}
        </h3>
      )}
      <p style={{ margin: 0 }}>{children}</p>
    </div>
  );
}

function PolicyCard({ href, icon, title, desc }: {
  href: string;
  icon: React.ReactNode;
  title: string;
  desc: string;
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      style={{
        padding: 16,
        backgroundColor: 'var(--bg-elevated)',
        border: '1px solid var(--border-default)',
        borderRadius: 'var(--radius-md)',
        cursor: 'pointer',
        textDecoration: 'none',
        display: 'flex',
        flexDirection: 'column',
        gap: 6,
        transition: 'border-color 200ms',
      }}
      onMouseEnter={e => { (e.currentTarget as HTMLElement).style.borderColor = 'var(--accent-border)'; }}
      onMouseLeave={e => { (e.currentTarget as HTMLElement).style.borderColor = 'var(--border-default)'; }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        {icon}
        <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)', flex: 1 }}>
          {title}
        </span>
        <ExternalLink size={12} strokeWidth={1.5} color="var(--text-muted)" />
      </div>
      <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
        {desc}
      </span>
    </a>
  );
}
