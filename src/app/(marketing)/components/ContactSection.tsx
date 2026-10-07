'use client';

import React, { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import {
  Mail,
  Phone,
  MapPin,
  Clock,
  ShieldCheck,
  Send,
  CheckCircle2,
  AlertCircle,
  Loader2,
  ExternalLink,
  Sparkles,
  Lock,
} from 'lucide-react';
import { FadeUp } from './motion';
import { getApiBaseUrl } from '@/lib/api/client';

declare global {
  interface Window {
    turnstile?: {
      render: (
        container: string | HTMLElement,
        options: {
          sitekey: string;
          action?: string;
          cData?: string;
          callback?: (token: string) => void;
          'error-callback'?: () => void;
          'expired-callback'?: () => void;
          theme?: 'light' | 'dark' | 'auto';
          size?: 'normal' | 'flexible' | 'compact';
        }
      ) => string;
      reset: (widgetId?: string) => void;
      remove: (widgetId?: string) => void;
      getResponse: (widgetId?: string) => string | undefined;
    };
  }
}

const SERVICE_OPTIONS = [
  'Enterprise Attack Surface Monitoring',
  'Custom Scanner Integration & API Access',
  'Penetration Testing & VAPT Services',
  'DPDP Act 2023 & ISO 27001 Readiness',
  'vCISO Advisory & Security Governance',
  'Other / Partnership Inquiry',
];

export default function ContactSection() {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    company: '',
    phone: '',
    service: SERVICE_OPTIONS[0],
    target: '',
    message: '',
    consent: false,
    honeypot: '',
  });

  const [turnstileToken, setTurnstileToken] = useState<string>('');
  const turnstileWidgetId = useRef<string | null>(null);
  const turnstileContainerRef = useRef<HTMLDivElement>(null);

  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [errorMessage, setErrorMessage] = useState('');

  const resetTurnstile = () => {
    setTurnstileToken('');
    if (turnstileWidgetId.current && typeof window !== 'undefined' && window.turnstile) {
      try {
        window.turnstile.reset(turnstileWidgetId.current);
      } catch (err) {
        console.warn('[Turnstile] Reset failed:', err);
      }
    }
  };

  useEffect(() => {
    let isMounted = true;
    const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || '0x4AAAAAAFPOLA69R-ccC9fv';
    if (!siteKey) return;

    const renderWidget = () => {
      if (!isMounted || !turnstileContainerRef.current || !window.turnstile) return;
      if (turnstileWidgetId.current) {
        try {
          window.turnstile.remove(turnstileWidgetId.current);
        } catch {}
        turnstileWidgetId.current = null;
      }
      turnstileContainerRef.current.innerHTML = '';
      try {
        const id = window.turnstile.render(turnstileContainerRef.current, {
          sitekey: siteKey,
          action: 'contact',
          theme: 'auto',
          callback: (token: string) => {
            if (isMounted) setTurnstileToken(token);
          },
          'expired-callback': () => {
            if (isMounted) setTurnstileToken('');
          },
          'error-callback': () => {
            if (isMounted) setTurnstileToken('');
          },
        });
        turnstileWidgetId.current = id;
      } catch (err) {
        console.warn('[Turnstile] Render failed:', err);
      }
    };

    if (typeof window !== 'undefined') {
      if (window.turnstile) {
        renderWidget();
      } else {
        const scriptId = 'cloudflare-turnstile-script';
        let script = document.getElementById(scriptId) as HTMLScriptElement | null;
        if (!script) {
          script = document.createElement('script');
          script.id = scriptId;
          script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
          script.async = true;
          script.defer = true;
          script.onload = () => {
            if (isMounted) renderWidget();
          };
          document.head.appendChild(script);
        } else {
          script.addEventListener('load', renderWidget);
        }
      }
    }

    return () => {
      isMounted = false;
      if (turnstileWidgetId.current && typeof window !== 'undefined' && window.turnstile) {
        try {
          window.turnstile.remove(turnstileWidgetId.current);
        } catch {}
        turnstileWidgetId.current = null;
      }
    };
  }, [status]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.consent) {
      setStatus('error');
      setErrorMessage('Please consent to our data processing policy to submit.');
      return;
    }

    if (!turnstileToken) {
      setStatus('error');
      setErrorMessage('Please complete the security verification challenge.');
      return;
    }

    setStatus('loading');
    setErrorMessage('');

    try {
      const backendUrl = getApiBaseUrl();
      let res: Response | null = null;
      const submissionPayload = {
        ...formData,
        turnstile_token: turnstileToken,
        'cf-turnstile-response': turnstileToken,
      };

      // 1. Attempt direct backend V2 endpoint first (same origin/port as client API calls)
      try {
        const directRes = await fetch(`${backendUrl}/api/v2/contact/inquiry`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(submissionPayload),
        });
        res = directRes;
      } catch {
        // Fall back to Next.js server proxy route
      }

      // 2. Fallback to Next.js API proxy route
      if (!res) {
        res = await fetch('/api/contact', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(submissionPayload),
        });
      }

      const data = await res.json();
      if (!res.ok) {
        if (res.status === 429) {
          throw new Error('You have submitted multiple inquiries recently. Please wait a few minutes before submitting again.');
        }
        throw new Error(data.error?.detail || data.error?.message || data.error || data.message || data.detail || 'Failed to submit inquiry.');
      }

      setStatus('success');
      resetTurnstile();
      setFormData({
        name: '',
        email: '',
        company: '',
        phone: '',
        service: SERVICE_OPTIONS[0],
        target: '',
        message: '',
        consent: false,
        honeypot: '',
      });
    } catch (err: unknown) {
      resetTurnstile();
      setStatus('error');
      setErrorMessage(
        err instanceof Error
          ? err.message
          : 'Something went wrong. Please email info@rivedix.com directly.'
      );
    }
  };

  return (
    <section id="contact" className="mk-section" style={{ background: 'var(--mk-bg)' }}>
      <div className="mk-container">
        {/* Section Header */}
        <FadeUp>
          <div style={{ textAlign: 'center', marginBottom: 28 }}>
            <div
              style={{
                fontFamily: 'var(--mk-font-sans)',
                fontSize: 11,
                fontWeight: 700,
                letterSpacing: '0.12em',
                color: 'var(--mk-accent)',
                textTransform: 'uppercase',
                marginBottom: 10,
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '4px 12px',
                borderRadius: 20,
                background: 'rgba(99, 102, 241, 0.08)',
                border: '1px solid var(--mk-accent-border)',
              }}
            >
              <Sparkles size={13} color="var(--mk-accent)" />
              Direct Engagement &amp; Office Headquarters
            </div>
            <h2
              style={{
                fontFamily: 'var(--mk-font-sans)',
                fontWeight: 800,
                fontSize: 'clamp(24px, 3.2vw, 36px)',
                color: 'var(--mk-text)',
                letterSpacing: '-0.025em',
                marginBottom: 10,
                lineHeight: 1.2,
              }}
            >
              Connect with our security team.
            </h2>
            <p
              style={{
                fontFamily: 'var(--mk-font-sans)',
                fontSize: 16,
                color: 'var(--mk-text-muted)',
                maxWidth: 620,
                margin: '0 auto',
                lineHeight: 1.65,
              }}
            >
              Have questions about enterprise attack surface management, custom API pipelines, or VAPT consulting? Send us an inquiry or visit our Pune headquarters.
            </p>
          </div>
        </FadeUp>

        {/* 2-Column Responsive Layout: Form (Left) & Headquarters Card (Right) */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'minmax(0, 1.25fr) minmax(0, 1fr)',
            gap: 28,
            alignItems: 'start',
            marginBottom: 40,
          }}
          className="mk-contact-grid"
        >
          {/* LEFT: Professional Security Contact Form */}
          <div
            style={{
              background: 'var(--mk-bg-card)',
              border: '1px solid var(--mk-border)',
              borderRadius: 'var(--mk-radius-lg)',
              padding: 'clamp(24px, 4vw, 36px)',
              boxShadow: 'var(--mk-shadow-md)',
            }}
          >
            <div style={{ marginBottom: 24 }}>
              <h3
                style={{
                  fontFamily: 'var(--mk-font-sans)',
                  fontSize: 18,
                  fontWeight: 700,
                  color: 'var(--mk-text)',
                  marginBottom: 6,
                }}
              >
                Send an Inquiry
              </h3>
              <p style={{ fontFamily: 'var(--mk-font-sans)', fontSize: 13, color: 'var(--mk-text-muted)', margin: 0 }}>
                We reply within 4 business hours. Every initial conversation is covered under mutual NDA.
              </p>
            </div>

            {status === 'success' ? (
              <div
                style={{
                  background: 'rgba(16, 185, 129, 0.08)',
                  border: '1px solid rgba(16, 185, 129, 0.25)',
                  borderRadius: 'var(--mk-radius-md)',
                  padding: '28px 24px',
                  textAlign: 'center',
                }}
              >
                <CheckCircle2 size={44} color="#10B981" style={{ margin: '0 auto 14px' }} />
                <h4
                  style={{
                    fontFamily: 'var(--mk-font-sans)',
                    fontSize: 17,
                    fontWeight: 700,
                    color: 'var(--mk-text)',
                    marginBottom: 8,
                  }}
                >
                  Inquiry Received Successfully
                </h4>
                <p
                  style={{
                    fontFamily: 'var(--mk-font-sans)',
                    fontSize: 14,
                    color: 'var(--mk-text-muted)',
                    lineHeight: 1.6,
                    maxWidth: 440,
                    margin: '0 auto 20px',
                  }}
                >
                  Thank you for contacting Pentoolkit &amp; Rivedix. Our security engineering team has received your message and will follow up shortly at your work email.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setStatus('idle');
                    resetTurnstile();
                  }}
                  style={{
                    padding: '8px 18px',
                    borderRadius: 'var(--mk-radius-sm)',
                    background: 'var(--mk-accent)',
                    color: '#fff',
                    border: 'none',
                    fontSize: 13,
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  Send Another Inquiry
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                {/* Error Banner */}
                {status === 'error' && (
                  <div
                    style={{
                      background: 'rgba(239, 68, 68, 0.08)',
                      border: '1px solid rgba(239, 68, 68, 0.25)',
                      borderRadius: 'var(--mk-radius-sm)',
                      padding: '10px 14px',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 10,
                      fontSize: 13,
                      color: '#EF4444',
                    }}
                  >
                    <AlertCircle size={16} style={{ flexShrink: 0 }} />
                    <span>{errorMessage || 'Failed to submit. Please check required fields.'}</span>
                  </div>
                )}

                {/* Row 1: Full Name & Work Email */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 14 }}>
                  <div>
                    <label style={{ display: 'block', fontFamily: 'var(--mk-font-sans)', fontSize: 12, fontWeight: 600, color: 'var(--mk-text)', marginBottom: 6 }}>
                      Full Name <span style={{ color: '#EF4444' }}>*</span>
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Santosh Kamane"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      style={{
                        width: '100%',
                        boxSizing: 'border-box',
                        padding: '10px 14px',
                        borderRadius: 'var(--mk-radius-sm)',
                        border: '1px solid var(--mk-border-strong)',
                        background: 'var(--mk-bg)',
                        color: 'var(--mk-text)',
                        fontFamily: 'var(--mk-font-sans)',
                        fontSize: 13.5,
                        outline: 'none',
                      }}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontFamily: 'var(--mk-font-sans)', fontSize: 12, fontWeight: 600, color: 'var(--mk-text)', marginBottom: 6 }}>
                      Work Email <span style={{ color: '#EF4444' }}>*</span>
                    </label>
                    <input
                      type="email"
                      required
                      placeholder="name@company.com"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      style={{
                        width: '100%',
                        boxSizing: 'border-box',
                        padding: '10px 14px',
                        borderRadius: 'var(--mk-radius-sm)',
                        border: '1px solid var(--mk-border-strong)',
                        background: 'var(--mk-bg)',
                        color: 'var(--mk-text)',
                        fontFamily: 'var(--mk-font-sans)',
                        fontSize: 13.5,
                        outline: 'none',
                      }}
                    />
                  </div>
                </div>

                {/* Row 2: Company Name & Phone */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 14 }}>
                  <div>
                    <label style={{ display: 'block', fontFamily: 'var(--mk-font-sans)', fontSize: 12, fontWeight: 600, color: 'var(--mk-text)', marginBottom: 6 }}>
                      Organization / Company <span style={{ color: '#EF4444' }}>*</span>
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Acme Technologies"
                      value={formData.company}
                      onChange={(e) => setFormData({ ...formData, company: e.target.value })}
                      style={{
                        width: '100%',
                        boxSizing: 'border-box',
                        padding: '10px 14px',
                        borderRadius: 'var(--mk-radius-sm)',
                        border: '1px solid var(--mk-border-strong)',
                        background: 'var(--mk-bg)',
                        color: 'var(--mk-text)',
                        fontFamily: 'var(--mk-font-sans)',
                        fontSize: 13.5,
                        outline: 'none',
                      }}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontFamily: 'var(--mk-font-sans)', fontSize: 12, fontWeight: 600, color: 'var(--mk-text)', marginBottom: 6 }}>
                      Phone / Mobile
                    </label>
                    <input
                      type="tel"
                      placeholder="+91 98765 43210"
                      value={formData.phone}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                      style={{
                        width: '100%',
                        boxSizing: 'border-box',
                        padding: '10px 14px',
                        borderRadius: 'var(--mk-radius-sm)',
                        border: '1px solid var(--mk-border-strong)',
                        background: 'var(--mk-bg)',
                        color: 'var(--mk-text)',
                        fontFamily: 'var(--mk-font-sans)',
                        fontSize: 13.5,
                        outline: 'none',
                      }}
                    />
                  </div>
                </div>

                {/* Row 3: Primary Area of Interest */}
                <div>
                  <label style={{ display: 'block', fontFamily: 'var(--mk-font-sans)', fontSize: 12, fontWeight: 600, color: 'var(--mk-text)', marginBottom: 6 }}>
                    Primary Area of Interest
                  </label>
                  <select
                    value={formData.service}
                    onChange={(e) => setFormData({ ...formData, service: e.target.value })}
                    style={{
                      width: '100%',
                      boxSizing: 'border-box',
                      padding: '10px 14px',
                      borderRadius: 'var(--mk-radius-sm)',
                      border: '1px solid var(--mk-border-strong)',
                      background: 'var(--mk-bg)',
                      color: 'var(--mk-text)',
                      fontFamily: 'var(--mk-font-sans)',
                      fontSize: 13.5,
                      outline: 'none',
                      cursor: 'pointer',
                    }}
                  >
                    {SERVICE_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Row 4: Target Scope or Domain (Optional) */}
                <div>
                  <label style={{ display: 'block', fontFamily: 'var(--mk-font-sans)', fontSize: 12, fontWeight: 600, color: 'var(--mk-text)', marginBottom: 6 }}>
                    Target Domain or Scope <span style={{ fontSize: 11, color: 'var(--mk-text-sub)', fontWeight: 400 }}>(optional)</span>
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. company.com or primary IP / ASN"
                    value={formData.target}
                    onChange={(e) => setFormData({ ...formData, target: e.target.value })}
                    style={{
                      width: '100%',
                      boxSizing: 'border-box',
                      padding: '10px 14px',
                      borderRadius: 'var(--mk-radius-sm)',
                      border: '1px solid var(--mk-border-strong)',
                      background: 'var(--mk-bg)',
                      color: 'var(--mk-text)',
                      fontFamily: 'var(--mk-font-mono, monospace)',
                      fontSize: 13,
                      outline: 'none',
                    }}
                  />
                </div>

                {/* Row 5: Message */}
                <div>
                  <label style={{ display: 'block', fontFamily: 'var(--mk-font-sans)', fontSize: 12, fontWeight: 600, color: 'var(--mk-text)', marginBottom: 6 }}>
                    Inquiry Details / Message <span style={{ color: '#EF4444' }}>*</span>
                  </label>
                  <textarea
                    required
                    rows={4}
                    placeholder="Tell us about your security goals, external perimeter scope, or required scanning integrations..."
                    value={formData.message}
                    onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                    style={{
                      width: '100%',
                      boxSizing: 'border-box',
                      padding: '10px 14px',
                      borderRadius: 'var(--mk-radius-sm)',
                      border: '1px solid var(--mk-border-strong)',
                      background: 'var(--mk-bg)',
                      color: 'var(--mk-text)',
                      fontFamily: 'var(--mk-font-sans)',
                      fontSize: 13.5,
                      lineHeight: 1.6,
                      resize: 'vertical',
                      outline: 'none',
                    }}
                  />
                </div>

                {/* Consent Checkbox */}
                <label
                  style={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: 10,
                    cursor: 'pointer',
                    userSelect: 'none',
                    marginTop: 2,
                  }}
                >
                  <input
                    type="checkbox"
                    checked={formData.consent}
                    onChange={(e) => setFormData({ ...formData, consent: e.target.checked })}
                    style={{
                      marginTop: 3,
                      width: 15,
                      height: 15,
                      accentColor: 'var(--mk-accent)',
                      cursor: 'pointer',
                      flexShrink: 0,
                    }}
                  />
                  <span
                    style={{
                      fontFamily: 'var(--mk-font-sans)',
                      fontSize: 12.5,
                      color: 'var(--mk-text-muted)',
                      lineHeight: 1.5,
                    }}
                  >
                    I consent to the collection and processing of my business contact data in accordance with the{' '}
                    <Link
                      href="/privacy-policy"
                      target="_blank"
                      style={{ color: 'var(--mk-accent)', textDecoration: 'underline', fontWeight: 600 }}
                    >
                      Privacy Policy
                    </Link>{' '}
                    and Indian DPDP Act 2023.
                  </span>
                </label>

                {/* Honeypot field for spam bot deterrence */}
                <div style={{ position: 'absolute', left: '-9999px', width: 1, height: 1, overflow: 'hidden' }} aria-hidden="true">
                  <input
                    tabIndex={-1}
                    autoComplete="new-password"
                    value={formData.honeypot}
                    onChange={(e) => setFormData({ ...formData, honeypot: e.target.value })}
                  />
                </div>

                {/* Cloudflare Turnstile Bot Verification */}
                <div style={{ minHeight: 65, display: 'flex', alignItems: 'center' }}>
                  <div ref={turnstileContainerRef} id="cf-turnstile-container" />
                </div>

                {/* Submit Action */}
                <button
                  type="submit"
                  disabled={status === 'loading'}
                  style={{
                    marginTop: 8,
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 8,
                    height: 44,
                    padding: '0 24px',
                    borderRadius: 'var(--mk-radius-sm)',
                    background: 'var(--mk-accent)',
                    color: '#FFFFFF',
                    fontFamily: 'var(--mk-font-sans)',
                    fontSize: 14,
                    fontWeight: 600,
                    border: 'none',
                    cursor: status === 'loading' ? 'not-allowed' : 'pointer',
                    opacity: status === 'loading' ? 0.75 : 1,
                    transition: 'all 0.15s ease',
                    boxShadow: '0 2px 10px rgba(99, 102, 241, 0.25)',
                  }}
                >
                  {status === 'loading' ? (
                    <>
                      <Loader2 size={16} className="animate-spin" />
                      Sending Inquiry...
                    </>
                  ) : (
                    <>
                      <Send size={15} />
                      Send Inquiry &amp; Request Discovery Call
                    </>
                  )}
                </button>
              </form>
            )}
          </div>

          {/* RIGHT: Corporate Headquarters & Direct Contact Card */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            {/* Office Card */}
            <div
              style={{
                background: 'var(--mk-bg-card)',
                border: '1px solid var(--mk-border)',
                borderRadius: 'var(--mk-radius-lg)',
                padding: '30px 26px',
                boxShadow: 'var(--mk-shadow-md)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16 }}>
                <span
                  style={{
                    fontSize: 10,
                    fontWeight: 700,
                    letterSpacing: '0.08em',
                    textTransform: 'uppercase',
                    padding: '3px 9px',
                    borderRadius: 4,
                    background: 'rgba(99, 102, 241, 0.1)',
                    color: 'var(--mk-accent)',
                    border: '1px solid var(--mk-accent-border)',
                  }}
                >
                  Global Corporate HQ
                </span>
                <span style={{ fontSize: 12, color: 'var(--mk-text-sub)' }}>· Pune, India</span>
              </div>

              <h3
                style={{
                  fontFamily: 'var(--mk-font-sans)',
                  fontSize: 20,
                  fontWeight: 700,
                  color: 'var(--mk-text)',
                  marginBottom: 6,
                  letterSpacing: '-0.02em',
                }}
              >
                Rivedix Technology Solutions
              </h3>
              <p
                style={{
                  fontFamily: 'var(--mk-font-sans)',
                  fontSize: 13.5,
                  color: 'var(--mk-text-muted)',
                  lineHeight: 1.5,
                  marginBottom: 24,
                }}
              >
                Engineered by Rivedix Technology Solutions Pvt. Ltd. Serving 50+ mid-market and enterprise organizations across India, North America, Europe, and the UAE.
              </p>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 16, borderTop: '1px solid var(--mk-border-dim)', paddingTop: 20 }}>
                {/* Email (Priority to info@rivedix.com, plus support@pentoolkit.com) */}
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
                  <div
                    style={{
                      width: 34,
                      height: 34,
                      borderRadius: 8,
                      background: 'rgba(99, 102, 241, 0.08)',
                      border: '1px solid var(--mk-accent-border)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                      marginTop: 2,
                    }}
                  >
                    <Mail size={16} color="var(--mk-accent)" />
                  </div>
                  <div>
                    <div style={{ fontFamily: 'var(--mk-font-sans)', fontSize: 11, fontWeight: 700, color: 'var(--mk-text-sub)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                      Email Inquiries
                    </div>
                    {/* Primary Email */}
                    <div style={{ marginTop: 3 }}>
                      <a
                        href="mailto:info@rivedix.com"
                        style={{
                          fontFamily: 'var(--mk-font-sans)',
                          fontSize: 14,
                          fontWeight: 600,
                          color: 'var(--mk-accent)',
                          textDecoration: 'none',
                        }}
                      >
                        info@rivedix.com
                      </a>
                      <span
                        style={{
                          marginLeft: 6,
                          fontSize: 10,
                          fontWeight: 700,
                          padding: '1px 6px',
                          borderRadius: 3,
                          background: 'rgba(99, 102, 241, 0.12)',
                          color: 'var(--mk-accent)',
                        }}
                      >
                        Primary
                      </span>
                    </div>
                    {/* Product & Technical Support Email */}
                    <div style={{ marginTop: 3 }}>
                      <a
                        href="mailto:support@pentoolkit.com"
                        style={{
                          fontFamily: 'var(--mk-font-sans)',
                          fontSize: 13,
                          fontWeight: 500,
                          color: 'var(--mk-text-muted)',
                          textDecoration: 'none',
                        }}
                      >
                        support@pentoolkit.com
                      </a>
                      <span
                        style={{
                          marginLeft: 6,
                          fontSize: 10,
                          fontWeight: 600,
                          padding: '1px 6px',
                          borderRadius: 3,
                          background: 'var(--mk-bg-elevated)',
                          color: 'var(--mk-text-sub)',
                        }}
                      >
                        Product Support
                      </span>
                    </div>
                  </div>
                </div>

                {/* Phone */}
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
                  <div
                    style={{
                      width: 34,
                      height: 34,
                      borderRadius: 8,
                      background: 'rgba(16, 185, 129, 0.08)',
                      border: '1px solid rgba(16, 185, 129, 0.2)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                      marginTop: 2,
                    }}
                  >
                    <Phone size={16} color="#10B981" />
                  </div>
                  <div>
                    <div style={{ fontFamily: 'var(--mk-font-sans)', fontSize: 11, fontWeight: 700, color: 'var(--mk-text-sub)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                      Direct Phone / WhatsApp
                    </div>
                    <div style={{ marginTop: 3 }}>
                      <a
                        href="tel:+918788089916"
                        style={{
                          fontFamily: 'var(--mk-font-sans)',
                          fontSize: 14,
                          fontWeight: 600,
                          color: 'var(--mk-text)',
                          textDecoration: 'none',
                        }}
                      >
                        +91 87880 89916
                      </a>
                    </div>
                  </div>
                </div>

                {/* Location */}
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
                  <div
                    style={{
                      width: 34,
                      height: 34,
                      borderRadius: 8,
                      background: 'rgba(245, 158, 11, 0.08)',
                      border: '1px solid rgba(245, 158, 11, 0.2)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                      marginTop: 2,
                    }}
                  >
                    <MapPin size={16} color="#F59E0B" />
                  </div>
                  <div>
                    <div style={{ fontFamily: 'var(--mk-font-sans)', fontSize: 11, fontWeight: 700, color: 'var(--mk-text-sub)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                      Office Address
                    </div>
                    <div style={{ fontFamily: 'var(--mk-font-sans)', fontSize: 13.5, color: 'var(--mk-text)', marginTop: 2, lineHeight: 1.5 }}>
                      Rivedix Technology Solutions<br />
                      Pune, Maharashtra, India
                    </div>
                    <a
                      href="https://maps.google.com/?q=Rivedix+Technology+Solutions+Pune+Maharashtra+India"
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 4,
                        fontFamily: 'var(--mk-font-sans)',
                        fontSize: 12,
                        fontWeight: 600,
                        color: 'var(--mk-accent)',
                        textDecoration: 'none',
                        marginTop: 4,
                      }}
                    >
                      Open in Google Maps <ExternalLink size={11} />
                    </a>
                  </div>
                </div>

                {/* Business Hours */}
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
                  <div
                    style={{
                      width: 34,
                      height: 34,
                      borderRadius: 8,
                      background: 'rgba(139, 92, 246, 0.08)',
                      border: '1px solid rgba(139, 92, 246, 0.2)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                      marginTop: 2,
                    }}
                  >
                    <Clock size={16} color="#8B5CF6" />
                  </div>
                  <div>
                    <div style={{ fontFamily: 'var(--mk-font-sans)', fontSize: 11, fontWeight: 700, color: 'var(--mk-text-sub)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                      Availability
                    </div>
                    <div style={{ fontFamily: 'var(--mk-font-sans)', fontSize: 13, color: 'var(--mk-text)', marginTop: 2 }}>
                      Monday – Friday: 9:00 AM – 6:30 PM IST
                    </div>
                    <div style={{ fontFamily: 'var(--mk-font-sans)', fontSize: 12, color: 'var(--mk-text-muted)' }}>
                      Global automated scanning engines: 24/7/365 active
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Enterprise Assurances Strip */}
            <div
              style={{
                background: 'var(--mk-bg-elevated)',
                border: '1px solid var(--mk-border-dim)',
                borderRadius: 'var(--mk-radius-md)',
                padding: '16px 20px',
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: 12,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Lock size={15} color="var(--mk-accent)" />
                <span style={{ fontFamily: 'var(--mk-font-sans)', fontSize: 12, fontWeight: 600, color: 'var(--mk-text)' }}>
                  100% NDA Protected
                </span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <ShieldCheck size={15} color="#10B981" />
                <span style={{ fontFamily: 'var(--mk-font-sans)', fontSize: 12, fontWeight: 600, color: 'var(--mk-text)' }}>
                  DPDP Act 2023 Ready
                </span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Clock size={15} color="#F59E0B" />
                <span style={{ fontFamily: 'var(--mk-font-sans)', fontSize: 12, fontWeight: 600, color: 'var(--mk-text)' }}>
                  &lt; 4h Response Time
                </span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Sparkles size={15} color="#8B5CF6" />
                <span style={{ fontFamily: 'var(--mk-font-sans)', fontSize: 12, fontWeight: 600, color: 'var(--mk-text)' }}>
                  Direct Security Engineers
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* BOTTOM: Interactive Embedded Google Map */}
        <div
          style={{
            background: 'var(--mk-bg-card)',
            border: '1px solid var(--mk-border)',
            borderRadius: 'var(--mk-radius-lg)',
            overflow: 'hidden',
            boxShadow: 'var(--mk-shadow-md)',
          }}
        >
          <div
            style={{
              padding: '14px 20px',
              borderBottom: '1px solid var(--mk-border-dim)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: 10,
              background: 'var(--mk-bg-elevated)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <MapPin size={16} color="var(--mk-accent)" />
              <span style={{ fontFamily: 'var(--mk-font-sans)', fontSize: 13, fontWeight: 700, color: 'var(--mk-text)' }}>
                Rivedix Office Location — Pune, Maharashtra, India
              </span>
            </div>
            <a
              href="https://maps.google.com/?q=Rivedix+Technology+Solutions+Pune+Maharashtra+India"
              target="_blank"
              rel="noopener noreferrer"
              style={{
                fontFamily: 'var(--mk-font-sans)',
                fontSize: 12,
                fontWeight: 600,
                color: 'var(--mk-accent)',
                textDecoration: 'none',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
              }}
            >
              Get Directions <ExternalLink size={12} />
            </a>
          </div>

          <div style={{ width: '100%', height: 380, position: 'relative' }}>
            <iframe
              src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3783.1895816937235!2d73.9177194!3d18.520333100000002!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3bc2c1c74d38dbf9%3A0x58b93c5952957025!2sRivedix%20Technology%20Solutions!5e0!3m2!1sen!2sin!4v1778653255036!5m2!1sen!2sin"
              width="100%"
              height="100%"
              style={{ border: 0, display: 'block' }}
              allowFullScreen={true}
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              title="Rivedix Technology Solutions office location map"
            />
          </div>
        </div>
      </div>

      <style>{`
        @media (max-width: 900px) {
          .mk-contact-grid {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>
    </section>
  );
}
