'use client';

import React, { useState } from 'react';
import {
  FileText,
  Download,
  CheckCircle,
  Eye,
  Layers,
  Sparkles,
  Shield,
  Palette,
  X,
  ExternalLink,
} from 'lucide-react';

export function ReportStudioShowcase() {
  const [selectedFormat, setSelectedFormat] = useState<'pdf' | 'csv' | 'json'>('pdf');
  const [showSampleModal, setShowSampleModal] = useState(false);

  return (
    <div style={{
      background: 'var(--mk-bg-card)',
      borderRadius: 'var(--mk-radius-lg)',
      border: '1px solid var(--mk-border)',
      boxShadow: 'var(--mk-shadow-md)',
      overflow: 'hidden',
      display: 'flex',
      flexDirection: 'column',
      height: '100%',
    }}>
      {/* Top Header */}
      <div style={{
        padding: '14px 20px',
        borderBottom: '1px solid var(--mk-border)',
        background: 'var(--mk-bg-elevated)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: 10,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{
            width: 30, height: 30, borderRadius: 8,
            background: 'rgba(16, 185, 129, 0.1)',
            border: '1px solid rgba(16, 185, 129, 0.25)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <FileText size={16} color="#10B981" />
          </div>
          <div>
            <div style={{ fontFamily: 'var(--mk-font-sans)', fontSize: 13, fontWeight: 700, color: 'var(--mk-text)', lineHeight: 1.2 }}>
              Report Studio
            </div>
            <div style={{ fontFamily: 'var(--mk-font-sans)', fontSize: 11, color: 'var(--mk-text-sub)' }}>
              White-label executive deliverables in one click
            </div>
          </div>
        </div>

        {/* Format Selector Pills */}
        <div style={{ display: 'flex', gap: 4, background: 'var(--mk-bg-card)', padding: 3, borderRadius: 8, border: '1px solid var(--mk-border)' }}>
          {(['pdf', 'csv', 'json'] as const).map((fmt) => (
            <button
              key={fmt}
              onClick={() => setSelectedFormat(fmt)}
              style={{
                padding: '3px 10px',
                borderRadius: 5,
                fontSize: 11,
                fontWeight: 700,
                fontFamily: 'var(--mk-font-sans)',
                border: 'none',
                background: selectedFormat === fmt ? 'var(--mk-accent)' : 'transparent',
                color: selectedFormat === fmt ? '#fff' : 'var(--mk-text-muted)',
                cursor: 'pointer',
                transition: 'all 0.15s',
                textTransform: 'uppercase',
              }}
            >
              {fmt}
            </button>
          ))}
        </div>
      </div>

      {/* Main Studio Body Preview */}
      <div style={{ padding: 20, flex: 1, display: 'flex', flexDirection: 'column', gap: 16 }}>
        {/* White-label settings banner */}
        <div style={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          padding: '8px 12px', background: 'var(--mk-bg-elevated)',
          borderRadius: 8, border: '1px solid var(--mk-border-dim)',
          fontSize: 11, color: 'var(--mk-text-muted)',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <Palette size={13} color="var(--mk-accent)" />
            <span>White-Label Branding: <strong style={{ color: 'var(--mk-text)' }}>Active</strong></span>
          </div>
          <span style={{ fontSize: 10, color: 'var(--mk-success)', fontWeight: 600 }}>Custom Logo · Footer · RoE</span>
        </div>

        {/* Mock Report Document Preview */}
        <div style={{
          background: '#FFFFFF',
          border: '1px solid var(--mk-border)',
          borderRadius: 8,
          padding: 16,
          boxShadow: '0 4px 12px rgba(15,23,42,0.04)',
          position: 'relative',
        }}>
          {/* Header row */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--mk-border-dim)', paddingBottom: 10, marginBottom: 12 }}>
            <div>
              <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--mk-text)', fontFamily: 'var(--mk-font-sans)' }}>
                Security Assessment Executive Summary
              </div>
              <div style={{ fontSize: 10, color: 'var(--mk-text-sub)' }}>
                Target: api.example.com · Prepared for Leadership
              </div>
            </div>
            <span style={{
              fontSize: 9, fontWeight: 700, padding: '2px 6px',
              borderRadius: 4, background: 'rgba(99,102,241,0.1)',
              color: 'var(--mk-accent-text)', letterSpacing: '0.06em',
            }}>
              CONFIDENTIAL
            </span>
          </div>

          {/* AI Executive Summary Block */}
          <div style={{
            background: 'var(--mk-accent-dim)',
            border: '1px solid var(--mk-accent-border)',
            borderRadius: 6, padding: '10px 12px', marginBottom: 12,
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 10, fontWeight: 700, color: 'var(--mk-accent-text)', marginBottom: 4 }}>
              <Sparkles size={12} />
              <span>AI EXECUTIVE BRIEFING</span>
            </div>
            <p style={{ fontSize: 11, lineHeight: 1.5, color: 'var(--mk-text)', margin: 0 }}>
              Perimeter evaluation identified <strong>2 Critical</strong> vulnerabilities requiring immediate isolation. Nginx path traversal (CVE-2021-23017) poses remote exposure risk. Remediation commands pre-generated below.
            </p>
          </div>

          {/* Severity Metrics Bar */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 6, marginBottom: 12 }}>
            {[
              { count: '2', label: 'CRIT', color: 'var(--mk-sev-critical)', bg: 'rgba(220,38,38,0.08)' },
              { count: '5', label: 'HIGH', color: 'var(--mk-sev-high)', bg: 'rgba(234,88,12,0.08)' },
              { count: '8', label: 'MED', color: 'var(--mk-sev-medium)', bg: 'rgba(217,119,6,0.08)' },
              { count: '14', label: 'INFO', color: 'var(--mk-text-muted)', bg: 'var(--mk-bg-elevated)' },
            ].map(s => (
              <div key={s.label} style={{ background: s.bg, padding: '6px 4px', borderRadius: 4, textAlign: 'center' }}>
                <div style={{ fontSize: 14, fontWeight: 800, color: s.color, lineHeight: 1 }}>{s.count}</div>
                <div style={{ fontSize: 9, fontWeight: 600, color: s.color, marginTop: 2 }}>{s.label}</div>
              </div>
            ))}
          </div>

          {/* Included Modules list */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 10, color: 'var(--mk-text-muted)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <CheckCircle size={12} color="var(--mk-success)" />
              <span>CVSS v3.1 Vector Analysis & Exploitability Rating</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <CheckCircle size={12} color="var(--mk-success)" />
              <span>Copy-paste Remediation Steps (Docker, Ubuntu, Nginx)</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <CheckCircle size={12} color="var(--mk-success)" />
              <span>Compliance cross-mapping (OWASP Top 10, NIST SP 800)</span>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div style={{ marginTop: 'auto', display: 'flex', gap: 8 }}>
          <button
            onClick={() => setShowSampleModal(true)}
            style={{
              flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
              padding: '9px 12px', borderRadius: 6,
              background: 'var(--mk-bg-elevated)', border: '1px solid var(--mk-border-strong)',
              color: 'var(--mk-text)', fontSize: 12, fontWeight: 600,
              cursor: 'pointer', transition: 'all 0.15s ease',
            }}
          >
            <Eye size={13} />
            <span>Preview Sample PDF</span>
          </button>
          <a
            href="/register"
            style={{
              flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
              padding: '9px 12px', borderRadius: 6,
              background: 'var(--mk-accent)', color: '#fff',
              fontSize: 12, fontWeight: 600, textDecoration: 'none',
              boxShadow: '0 2px 8px rgba(99,102,241,0.25)',
            }}
          >
            <Download size={13} />
            <span>Build custom report</span>
          </a>
        </div>
      </div>

      {/* Sample PDF Preview Modal */}
      {showSampleModal && (
        <div style={{
          position: 'fixed', inset: 0, zIndex: 100,
          background: 'rgba(15, 23, 42, 0.65)', backdropFilter: 'blur(6px)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          padding: 20,
        }}>
          <div style={{
            background: '#FFFFFF',
            borderRadius: 12,
            maxWidth: 620,
            width: '100%',
            maxHeight: '90vh',
            overflow: 'auto',
            border: '1px solid var(--mk-border)',
            boxShadow: '0 20px 48px rgba(15, 23, 42, 0.25)',
            position: 'relative',
            padding: '24px 28px',
          }}>
            {/* Modal Header */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid var(--mk-border)', paddingBottom: 14, marginBottom: 18 }}>
              <div>
                <div style={{ fontSize: 15, fontWeight: 700, color: 'var(--mk-text)' }}>
                  Sample Pentoolkit Assessment Report
                </div>
                <div style={{ fontSize: 12, color: 'var(--mk-text-sub)' }}>
                  Standard Executive Deliverable format (Redacted)
                </div>
              </div>
              <button
                onClick={() => setShowSampleModal(false)}
                style={{
                  background: 'none', border: 'none', cursor: 'pointer',
                  color: 'var(--mk-text-muted)', padding: 4, borderRadius: 6,
                }}
              >
                <X size={18} />
              </button>
            </div>

            {/* Document body */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14, fontSize: 12, color: 'var(--mk-text)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', background: 'var(--mk-bg-elevated)', padding: '10px 14px', borderRadius: 8 }}>
                <span>Organization: <strong>Acme Fintech Inc.</strong></span>
                <span>Scope: <strong>12 External Hosts</strong></span>
                <span>Date: <strong>Q3 Assessment</strong></span>
              </div>

              <div>
                <h5 style={{ fontSize: 13, fontWeight: 700, margin: '0 0 6px 0' }}>1. Executive Risk Summary</h5>
                <p style={{ margin: 0, lineHeight: 1.6, color: 'var(--mk-text-muted)' }}>
                  During the comprehensive external perimeter scan of Acme Fintech, 31 total security findings were recorded across 20 scanner modules. Overall perimeter posture was graded at <strong>71/100 (B-)</strong>. Two findings require critical attention before compliance filing.
                </p>
              </div>

              <div>
                <h5 style={{ fontSize: 13, fontWeight: 700, margin: '0 0 6px 0' }}>2. Critical Vulnerability Breakdown</h5>
                <div style={{ border: '1px solid var(--mk-border)', borderRadius: 6, overflow: 'hidden' }}>
                  <div style={{ background: 'rgba(220,38,38,0.08)', padding: '8px 12px', display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid var(--mk-border)' }}>
                    <span style={{ fontWeight: 700, color: '#DC2626' }}>CRITICAL · CVE-2021-23017</span>
                    <span style={{ fontWeight: 600, color: '#DC2626' }}>CVSS 9.8</span>
                  </div>
                  <div style={{ padding: '10px 12px', fontSize: 11, lineHeight: 1.6, color: 'var(--mk-text-muted)' }}>
                    <div><strong>Target:</strong> api.example.com (nginx 1.18.0)</div>
                    <div><strong>Impact:</strong> 1-byte memory overwrite in nginx DNS resolver allows arbitrary code execution.</div>
                    <div style={{ marginTop: 6, background: 'var(--mk-bg-elevated)', padding: '6px 8px', borderRadius: 4, fontFamily: 'var(--mk-font-mono)', fontSize: 10, color: 'var(--mk-text)' }}>
                      Remediation: sudo apt-get update && sudo apt-get install --only-upgrade nginx
                    </div>
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 10, borderTop: '1px solid var(--mk-border-dim)', paddingTop: 14 }}>
                <button
                  onClick={() => setShowSampleModal(false)}
                  style={{
                    padding: '8px 16px', borderRadius: 6,
                    background: 'var(--mk-bg-elevated)', border: '1px solid var(--mk-border-strong)',
                    fontSize: 12, fontWeight: 600, cursor: 'pointer',
                  }}
                >
                  Close
                </button>
                <a
                  href="/register"
                  style={{
                    padding: '8px 18px', borderRadius: 6,
                    background: 'var(--mk-accent)', color: '#fff',
                    fontSize: 12, fontWeight: 600, textDecoration: 'none',
                  }}
                >
                  Generate Your Report Free
                </a>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
