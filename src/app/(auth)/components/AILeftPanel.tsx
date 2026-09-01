'use client';

import { useEffect, useState } from 'react';
import { Shield, CheckCircle, Globe, Zap, Search, Network, Sparkles } from 'lucide-react';

const TOOLS = [
  { icon: Zap, name: 'Vulnerability Scanner', result: '12 findings', color: 'var(--sev-critical)' },
  { icon: Network, name: 'Port Scanner', result: '3 open ports', color: 'var(--status-warning, #F59E0B)' },
  { icon: Search, name: 'Security Headers', result: '2 issues', color: 'var(--status-warning, #F59E0B)' },
  { icon: Shield, name: 'SSL/TLS Scanner', result: 'Secure', color: 'var(--status-success, #10B981)' },
];

function ScanDemo({ compact = false }: { compact?: boolean }) {
  const [toolsVisible, setToolsVisible] = useState(0);
  const [showSummary, setShowSummary] = useState(false);
  const [showAI, setShowAI] = useState(false); 
  const [scanning, setScanning] = useState(true);

  useEffect(() => {
    function run() {
      setToolsVisible(0);
      setShowSummary(false);
      setShowAI(false);
      setScanning(true);

      setTimeout(() => setToolsVisible(1), 400);
      setTimeout(() => setToolsVisible(2), 1000);
      setTimeout(() => setToolsVisible(3), 1600);
      setTimeout(() => { setToolsVisible(4); setScanning(false); }, 2200);
      setTimeout(() => setShowSummary(true), 2800);
      setTimeout(() => setShowAI(true), 3600);
      setTimeout(() => run(), 9600);
    }

    const t = setTimeout(run, 600);
    return () => clearTimeout(t);
  }, []);

  return (
    <div style={{
      background: 'var(--bg-card, #1E293B)',
      border: '1px solid var(--border-default, rgba(255,255,255,0.08))',
      borderRadius: 12, overflow: 'hidden',
    }}>
      <div style={{
        height: 36, background: 'var(--bg-elevated, #334155)',
        borderBottom: '1px solid var(--border-default, rgba(255,255,255,0.08))',
        padding: '0 12px', display: 'flex', alignItems: 'center', gap: 6,
      }}>
        <div style={{ display: 'flex', gap: 5 }}>
          {[0, 1, 2].map(i => (
            <div key={i} style={{ width: 7, height: 7, borderRadius: '50%', background: 'var(--bg-card, #1E293B)', border: '1px solid var(--border-default, rgba(255,255,255,0.12))' }} />
          ))}
        </div>
        <span style={{ fontFamily: 'var(--font-sans, Inter, sans-serif)', fontSize: 10, fontWeight: 600, color: 'var(--text-muted, #94A3B8)', marginLeft: 6 }}>
          Scan Results
        </span>
      </div>

      <div style={{ padding: compact ? 12 : 14, display: 'flex', flexDirection: 'column', gap: 10 }}>
        {/* Target */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Globe size={12} color="var(--accent-primary, #6366F1)" />
          <span style={{ fontFamily: 'var(--font-mono, JetBrains Mono, monospace)', fontSize: 12, color: 'var(--text-primary, #F1F5F9)' }}>
            api.example.com
          </span>
          <span style={{
            marginLeft: 'auto', display: 'inline-flex', alignItems: 'center', gap: 4,
            padding: '2px 7px', borderRadius: 999, fontSize: 10, fontWeight: 500,
            background: scanning ? 'rgba(99,102,241,0.12)' : 'rgba(16,185,129,0.12)',
            color: scanning ? 'var(--accent-primary, #6366F1)' : 'var(--status-success, #10B981)',
            transition: 'all 0.3s',
          }}>
            {scanning ? 'Scanning' : 'Complete'}
          </span>
        </div>

        {/* Tools */}
        {TOOLS.map((tool, i) => {
          const visible = toolsVisible > i;
          return (
            <div key={tool.name} style={{
              display: 'flex', alignItems: 'center', gap: 8,
              padding: '6px 8px', borderRadius: 4,
              background: visible ? 'rgba(255,255,255,0.02)' : 'transparent',
              opacity: visible ? 1 : 0,
              transform: visible ? 'translateY(0)' : 'translateY(4px)',
              transition: 'all 300ms ease',
            }}>
              <tool.icon size={12} color="var(--text-muted, #94A3B8)" />
              <span style={{ fontFamily: 'var(--font-sans, Inter, sans-serif)', fontSize: 11, color: 'var(--text-muted, #94A3B8)', flex: 1 }}>
                {tool.name}
              </span>
              <span style={{ fontFamily: 'var(--font-sans, Inter, sans-serif)', fontSize: 10, fontWeight: 500, color: tool.color }}>
                {tool.result}
              </span>
            </div>
          );
        })}

        {/* Summary */}
        <div style={{
          borderTop: '1px solid var(--border-default, rgba(255,255,255,0.08))',
          paddingTop: 10, display: 'flex', gap: 6,
          opacity: showSummary ? 1 : 0,
          transition: 'all 300ms ease',
        }}>
          {[
            { label: '2 Critical', color: '#DC2626', bg: 'rgba(220,38,38,0.12)' },
            { label: '10 High', color: '#EA580C', bg: 'rgba(234,88,12,0.12)' },
          ].map(s => (
            <span key={s.label} style={{
              fontSize: 10, fontWeight: 500, color: s.color, background: s.bg,
              padding: '2px 6px', borderRadius: 4,
            }}>{s.label}</span>
          ))}
        </div>

        {/* AI */}
        <div style={{
          background: 'rgba(99,102,241,0.08)',
          border: '1px solid rgba(99,102,241,0.20)',
          borderRadius: 4, padding: '8px 10px',
          display: 'flex', gap: 6,
          opacity: showAI ? 1 : 0,
          transition: 'all 300ms ease',
        }}>
          <Sparkles size={11} color="var(--accent-primary, #6366F1)" style={{ flexShrink: 0, marginTop: 2 }} />
          <span style={{ fontFamily: 'var(--font-sans, Inter, sans-serif)', fontSize: 11, color: '#A5B4FC', lineHeight: 1.4 }}>
            AI identified 2 critical paths requiring immediate attention.
          </span>
        </div>
      </div>
    </div>
  );
}

export function TerminalBackground() {
  return (
    <>
      <div style={{ position: 'fixed', inset: 0, zIndex: 0, background: 'var(--bg-primary, #0F172A)', pointerEvents: 'none' }} />
      <div style={{
        position: 'fixed', inset: 0, zIndex: 1, pointerEvents: 'none',
        display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '0 20px',
        opacity: 0.4,
      }}>
        <div style={{ width: '100%', maxWidth: 340 }}>
          <ScanDemo compact />
        </div>
      </div>
      <div style={{
        position: 'fixed', inset: 0, zIndex: 3, pointerEvents: 'none',
        background: 'radial-gradient(ellipse at center, transparent 25%, rgba(15,23,42,0.6) 65%, rgba(15,23,42,0.85) 100%)',
      }} />
    </>
  );
}

export default function AILeftPanel({ mode }: { mode: 'login' | 'register' }) {
  return (
    <div
      className="ptk-left-panel"
      style={{
        width: 460, flexShrink: 0,
        background: 'var(--bg-primary, #0F172A)',
        display: 'flex', flexDirection: 'column',
        padding: '40px 32px',
        position: 'relative', overflow: 'hidden',
        height: '100vh',
        alignSelf: 'stretch',
      }}
    >
      <div style={{
        position: 'relative', zIndex: 1,
        display: 'flex', flexDirection: 'column',
        height: '100%', gap: 24,
      }}>
        {/* Logo */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexShrink: 0 }}>
          <div style={{
            width: 44, height: 44,
            background: 'rgba(99,102,241,0.12)',
            border: '1px solid rgba(99,102,241,0.25)',
            borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <Shield size={24} color="var(--accent-primary, #6366F1)" />
          </div>
          <span style={{ fontFamily: 'var(--font-sans, Inter, sans-serif)', fontSize: 18, fontWeight: 700, color: 'var(--text-primary, #F1F5F9)' }}>
            Pentoolkit
          </span>
        </div>

        {/* Tagline */}
        <div style={{ flexShrink: 0 }}>
          <h2 style={{
            fontFamily: 'var(--font-sans, Inter, sans-serif)', fontSize: 20, fontWeight: 700,
            color: 'var(--text-primary, #F1F5F9)', lineHeight: 1.3, margin: '0 0 8px',
          }}>
            {mode === 'login'
              ? 'Professional security scanning for modern teams'
              : 'Start scanning in minutes'
            }
          </h2>
          <p style={{ fontFamily: 'var(--font-sans, Inter, sans-serif)', fontSize: 14, color: 'var(--text-muted, #94A3B8)', lineHeight: 1.5, margin: 0 }}>
            Every scan tells you what was found, why it matters, and how to fix it.
          </p>
        </div>

        {/* Features */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12, flexShrink: 0 }}>
          {[
            'Scan with 25+ industry-standard security tools',
            'AI-powered findings and remediation guidance',
            'Real-time results across your entire infrastructure',
          ].map(text => (
            <div key={text} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <CheckCircle size={14} color="var(--status-success, #10B981)" />
              <span style={{ fontFamily: 'var(--font-sans, Inter, sans-serif)', fontSize: 13, color: 'var(--text-secondary, #CBD5E1)' }}>
                {text}
              </span>
            </div>
          ))}
        </div>

        {/* Scan demo */}
        <div style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
          <ScanDemo />
        </div>

        {/* Bottom */}
        <div style={{ flexShrink: 0, textAlign: 'center', paddingBottom: 8 }}>
          <span style={{ fontFamily: 'var(--font-sans, Inter, sans-serif)', fontSize: 11, color: 'var(--text-muted, #94A3B8)' }}>
            Used by security teams worldwide
          </span>
        </div>
      </div>
    </div>
  );
}
