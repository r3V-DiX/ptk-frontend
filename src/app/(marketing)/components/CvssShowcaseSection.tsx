'use client';

import React from 'react';
import Link from 'next/link';
import { FadeUp } from './motion';
import CvssCalculatorWidget from '@/components/utilities/CvssCalculatorWidget';
import { ShieldAlert, ExternalLink, ArrowRight, Sparkles, CheckCircle2, Zap } from 'lucide-react';

export default function CvssShowcaseSection() {
  return (
    <section id="utilities" className="mk-section" style={{
      background: 'linear-gradient(180deg, #FFFFFF 0%, #F8FAFC 50%, #EEF2FF 100%)',
      borderTop: '1px solid var(--mk-border, rgba(15, 23, 42, 0.08))',
      borderBottom: '1px solid var(--mk-border, rgba(15, 23, 42, 0.08))',
      position: 'relative',
      overflow: 'hidden',
    }}>
      {/* Subtle ambient blur behind the section */}
      <div style={{
        position: 'absolute',
        top: '10%',
        left: '50%',
        transform: 'translateX(-50%)',
        width: 800,
        height: 400,
        background: 'radial-gradient(circle, rgba(99, 102, 241, 0.07) 0%, rgba(168, 85, 247, 0.03) 60%, transparent 80%)',
        filter: 'blur(60px)',
        pointerEvents: 'none',
        zIndex: 0,
      }} />

      <div className="mk-container" style={{ position: 'relative', zIndex: 1 }}>
        
        {/* Section Header */}
        <FadeUp style={{ maxWidth: 880, marginBottom: 32 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 14 }}>
            <div className="mk-label" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <Sparkles size={12} color="var(--mk-accent, #6366F1)" />
              <span>Free Developer &amp; SecOps Utilities</span>
            </div>
            <span style={{
              background: 'rgba(16, 185, 129, 0.12)',
              color: '#059669',
              border: '1px solid rgba(16, 185, 129, 0.25)',
              fontSize: 10,
              fontWeight: 800,
              padding: '2px 8px',
              borderRadius: 4,
              letterSpacing: '0.04em',
            }}>
              ZERO AUTH REQUIRED · RUNS IN BROWSER
            </span>
          </div>

          <h2 style={{
            fontFamily: 'var(--mk-font-sans)',
            fontWeight: 800,
            fontSize: 'clamp(24px, 3vw, 36px)',
            color: 'var(--mk-text, #0F172A)',
            marginBottom: 12,
            letterSpacing: '-0.025em',
            lineHeight: 1.2,
          }}>
            Interactive CVSS v4.0 &amp; v3.1 Calculator &amp; <span className="mk-shimmer-text">Vector Studio</span>
          </h2>

          <p style={{
            fontFamily: 'var(--mk-font-sans)',
            fontSize: 15,
            color: 'var(--mk-text-muted, #64748B)',
            lineHeight: 1.7,
            margin: 0,
            maxWidth: 720,
          }}>
            Assess vulnerability severity with the official <strong>CVSS v4.0 standard (active by default)</strong> or toggle to CVSS v3.1. Features live SVG arc gauge animation, MacroVector resolution, and 1-click formatted exports for Jira, GitHub Markdown, and raw vectors.
          </p>
        </FadeUp>

        {/* Embedded Calculator with Glassmorphic shadow backdrop */}
        <FadeUp delay={60} style={{
          marginBottom: 24,
          borderRadius: 18,
          boxShadow: '0 20px 50px rgba(15, 23, 42, 0.08), 0 1px 3px rgba(15, 23, 42, 0.05)',
        }}>
          <CvssCalculatorWidget />
        </FadeUp>

        {/* Footer Actions & Standards Navigation */}
        <FadeUp delay={100} style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 14,
          paddingTop: 12,
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, color: 'var(--mk-text-muted, #64748B)' }}>
            <span>Need exhaustive metrics documentation?</span>
            <Link
              href="/utilities/cvss-calculator"
              style={{
                color: 'var(--mk-accent, #6366F1)',
                fontWeight: 700,
                textDecoration: 'none',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
              }}
            >
              Open dedicated CVSS Calculator page <ExternalLink size={12} />
            </Link>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 12, color: 'var(--mk-text-muted, #64748B)' }}>
              <CheckCircle2 size={14} color="#10B981" />
              <span>FIRST.org Specification Compliant</span>
            </div>
            <Link
              href="/register"
              style={{
                fontSize: 13,
                fontWeight: 700,
                color: 'var(--mk-accent-text, #4F46E5)',
                textDecoration: 'none',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
              }}
            >
              Scan attack surface automatically <ArrowRight size={13} />
            </Link>
          </div>
        </FadeUp>

      </div>
    </section>
  );
}
