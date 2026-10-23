'use client';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import {
  METRIC_DEFINITIONS as METRIC_DEFINITIONS_V3,
  DEFAULT_CVSS_METRICS as DEFAULT_CVSS3_METRICS,
  calculateCvssV3,
  parseCvssVector as parseCvss3Vector,
  CvssMetrics as Cvss3Metrics,
} from '@/lib/cvss/cvss-v3';
import {
  METRIC_DEFINITIONS_V4,
  DEFAULT_CVSS4_METRICS,
  calculateCvssV4,
  parseCvss4Vector,
  Cvss4Metrics,
} from '@/lib/cvss/cvss-v4';
import CvssScoreGauge from './CvssScoreGauge';
import {
  Copy,
  Check,
  ArrowRight,
  ShieldAlert,
  RefreshCw,
  Layers,
  FileCode,
  FileText,
  Share2,
  Sparkles,
  HelpCircle,
  ExternalLink,
  Link2,
  Lock,
  Clock,
  ShieldCheck,
  CheckCircle2,
} from 'lucide-react';

interface CvssCalculatorWidgetProps {
  compact?: boolean;
  showPresets?: boolean;
}

type CvssVersion = 'v4.0' | 'v3.1';
type ExportFormat = 'vector' | 'markdown' | 'jira' | 'json' | 'link';

const PRESETS_V4 = [
  { name: 'Log4Shell (RCE)', cve: 'CVE-2021-44228', vector: 'CVSS:4.0/AV:N/AC:L/AT:N/PR:N/UI:N/VC:H/VI:H/VA:H/SC:H/SI:H/SA:H' },
  { name: 'Critical Isolated', cve: 'Direct CIA (No Spillover)', vector: 'CVSS:4.0/AV:N/AC:L/AT:N/PR:N/UI:N/VC:H/VI:H/VA:H/SC:N/SI:N/SA:N' },
  { name: 'Wi-Fi / LAN Exploit', cve: 'Adjacent Subnet', vector: 'CVSS:4.0/AV:A/AC:L/AT:N/PR:N/UI:N/VC:H/VI:H/VA:H/SC:N/SI:N/SA:N' },
  { name: 'Local Kernel LPE', cve: 'Low Privileges', vector: 'CVSS:4.0/AV:L/AC:L/AT:N/PR:L/UI:N/VC:H/VI:H/VA:H/SC:N/SI:N/SA:N' },
];

const PRESETS_V3 = [
  { name: 'Log4Shell (RCE)', cve: 'CVE-2021-44228', vector: 'CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:C/C:H/I:H/A:H' },
  { name: 'nginx Overwrite', cve: 'CVE-2021-23017', vector: 'CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:U/C:H/I:H/A:H' },
  { name: 'Heartbleed (TLS Leak)', cve: 'CVE-2014-0160', vector: 'CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:U/C:H/I:N/A:N' },
  { name: 'Stored XSS (Admin Panel)', cve: 'OWASP A03', vector: 'CVSS:3.1/AV:N/AC:L/PR:L/UI:R/S:C/C:L/I:L/A:N' },
];

export default function CvssCalculatorWidget({ compact = false, showPresets = true }: CvssCalculatorWidgetProps) {
  // Default to CVSS v4.0 (Latest standard)
  const [version, setVersion] = useState<CvssVersion>('v4.0');

  // State for v4.0 & v3.1
  const [metricsV4, setMetricsV4] = useState<Cvss4Metrics>(DEFAULT_CVSS4_METRICS);
  const [metricsV3, setMetricsV3] = useState<Cvss3Metrics>(DEFAULT_CVSS3_METRICS);

  const [vectorInput, setVectorInput] = useState('');
  const [vectorError, setVectorError] = useState('');
  const [copiedFormat, setCopiedFormat] = useState<ExportFormat | null>(null);

  // Compute scores based on active version
  const resultV4 = useMemo(() => calculateCvssV4(metricsV4), [metricsV4]);
  const resultV3 = useMemo(() => calculateCvssV3(metricsV3), [metricsV3]);

  const activeScore = version === 'v4.0' ? resultV4.score : resultV3.baseScore;
  const activeSeverity = version === 'v4.0' ? resultV4.severity : resultV3.severity;
  const activeVector = version === 'v4.0' ? resultV4.vector : resultV3.vectorString;
  const activeMacroVector = version === 'v4.0' ? resultV4.macroVector : undefined;

  // Deep-linking / URL Parameter & Hash vector auto-loader
  React.useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      let hash = '';
      try {
        hash = window.location.hash ? decodeURIComponent(window.location.hash.replace(/^#/, '')) : '';
      } catch {
        hash = window.location.hash ? window.location.hash.replace(/^#/, '') : '';
      }
      const params = new URLSearchParams(window.location.search);
      const urlVector = params.get('vector') || params.get('v') || hash;
      if (urlVector) {
        const clean = urlVector.trim().replace(/^[`"'\s]+|[`"'\s;,]+$/g, '');
        if (clean.includes('4.0') || clean.includes('/VC:') || clean.includes('/SC:')) {
          const p4 = parseCvss4Vector(clean);
          if (p4) {
            setVersion('v4.0');
            setMetricsV4(p4);
            setVectorInput(clean);
            return;
          }
        }
        if (clean.includes('3.1') || clean.includes('3.0') || clean.includes('/S:') || clean.includes('/C:')) {
          const p3 = parseCvss3Vector(clean);
          if (p3) {
            setVersion('v3.1');
            setMetricsV3(p3);
            setVectorInput(clean);
            return;
          }
        }
      }
    } catch {
      // Ignore URL parsing errors
    }
  }, []);

  const handleMetricChangeV4 = <K extends keyof Cvss4Metrics>(key: K, value: Cvss4Metrics[K]) => {
    setMetricsV4((prev) => ({ ...prev, [key]: value }));
    setVectorError('');
  };

  const handleMetricChangeV3 = <K extends keyof Cvss3Metrics>(key: K, value: Cvss3Metrics[K]) => {
    setMetricsV3((prev) => ({ ...prev, [key]: value }));
    setVectorError('');
  };

  const handleVectorSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    let clean = vectorInput.trim().replace(/^[`"'\s]+|[`"'\s;,]+$/g, '');
    if (!clean) return;

    // Check if user pasted a full URL with vector in hash or query
    if (clean.includes('#CVSS:') || clean.includes('?vector=') || clean.includes('&vector=')) {
      const match = clean.match(/CVSS:[^&\s]+/i);
      if (match) clean = match[0];
    }

    if (clean.toUpperCase().includes('4.0') || clean.toUpperCase().includes('/VC:') || clean.toUpperCase().includes('/SC:')) {
      const parsed4 = parseCvss4Vector(clean);
      if (parsed4) {
        setVersion('v4.0');
        setMetricsV4(parsed4);
        setVectorError('');
        return;
      }
    }

    if (clean.toUpperCase().includes('3.1') || clean.toUpperCase().includes('3.0') || clean.toUpperCase().includes('/S:') || clean.toUpperCase().includes('/C:')) {
      const parsed3 = parseCvss3Vector(clean);
      if (parsed3) {
        setVersion('v3.1');
        setMetricsV3(parsed3);
        setVectorError('');
        return;
      }
    }

    // Try parsing in current active version
    if (version === 'v4.0') {
      const parsed4 = parseCvss4Vector(clean);
      if (parsed4) {
        setMetricsV4(parsed4);
        setVectorError('');
        return;
      }
    } else {
      const parsed3 = parseCvss3Vector(clean);
      if (parsed3) {
        setMetricsV3(parsed3);
        setVectorError('');
        return;
      }
    }

    setVectorError(
      version === 'v4.0'
        ? 'Invalid CVSS v4.0 vector string (e.g. CVSS:4.0/AV:N/AC:L/AT:N/PR:N/UI:N/VC:H/VI:H/VA:H/SC:N/SI:N/SA:N)'
        : 'Invalid CVSS v3.1 vector string (e.g. CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:U/C:H/I:H/A:H)'
    );
  };

  const loadPreset = (vector: string) => {
    if (version === 'v4.0') {
      const parsed = parseCvss4Vector(vector);
      if (parsed) {
        setMetricsV4(parsed);
        setVectorInput(vector);
        setVectorError('');
      }
    } else {
      const parsed = parseCvss3Vector(vector);
      if (parsed) {
        setMetricsV3(parsed);
        setVectorInput(vector);
        setVectorError('');
      }
    }
  };

  const resetMetrics = () => {
    if (version === 'v4.0') {
      setMetricsV4(DEFAULT_CVSS4_METRICS);
    } else {
      setMetricsV3(DEFAULT_CVSS3_METRICS);
    }
    setVectorInput('');
    setVectorError('');
  };

  // Safe clipboard helper with execCommand fallback
  const copyToClipboard = (text: string, onSuccess: () => void) => {
    if (typeof navigator !== 'undefined' && navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      navigator.clipboard
        .writeText(text)
        .then(onSuccess)
        .catch(() => {
          fallbackCopy(text, onSuccess);
        });
    } else {
      fallbackCopy(text, onSuccess);
    }
  };

  const fallbackCopy = (text: string, onSuccess: () => void) => {
    try {
      const textArea = document.createElement('textarea');
      textArea.value = text;
      textArea.style.position = 'fixed';
      textArea.style.top = '-9999px';
      textArea.style.left = '-9999px';
      textArea.style.opacity = '0';
      document.body.appendChild(textArea);
      textArea.focus();
      textArea.select();
      const success = document.execCommand('copy');
      document.body.removeChild(textArea);
      if (success) onSuccess();
    } catch {
      // Ignore fallback copy error
    }
  };

  const handleCopy = (format: ExportFormat) => {
    let payload = '';

    if (format === 'vector') {
      payload = activeVector;
    } else if (format === 'markdown') {
      payload = `### Vulnerability Severity Assessment (${version})
| Metric | Value |
| :--- | :--- |
| **Score** | **${activeScore.toFixed(1)} / 10.0** |
| **Severity** | **${activeSeverity}** |
| **Vector** | \`${activeVector}\` |
${version === 'v4.0' ? `| **MacroVector** | \`${resultV4.macroVector}\` |\n` : `| **Exploitability** | ${resultV3.exploitabilitySubScore.toFixed(1)} / 3.9 |\n| **Impact** | ${resultV3.impactSubScore.toFixed(1)} / 6.0 |\n`}
*Calculated via [Pentoolkit Free CVSS Utility](https://pentoolkit.com/utilities/cvss-calculator)*`;
    } else if (format === 'jira') {
      payload = `{panel:title=CVSS ${version} Severity Assessment|borderStyle=solid|borderColor=#6366F1|bgColor=#F8FAFC}
*Base Score:* *${activeScore.toFixed(1)}* (${activeSeverity})
*Vector String:* {{${activeVector}}}
${version === 'v4.0' ? `*MacroVector:* {{${resultV4.macroVector}}}` : `*Exploitability:* ${resultV3.exploitabilitySubScore.toFixed(1)} | *Impact:* ${resultV3.impactSubScore.toFixed(1)}`}
{panel}`;
    } else if (format === 'json') {
      payload = JSON.stringify(
        version === 'v4.0'
          ? {
              version: '4.0',
              score: activeScore,
              severity: activeSeverity,
              vector: activeVector,
              macroVector: resultV4.macroVector,
              metrics: metricsV4,
            }
          : {
              version: '3.1',
              score: activeScore,
              severity: activeSeverity,
              vector: activeVector,
              exploitabilitySubScore: resultV3.exploitabilitySubScore,
              impactSubScore: resultV3.impactSubScore,
              metrics: metricsV3,
            },
        null,
        2
      );
    } else if (format === 'link') {
      const origin = typeof window !== 'undefined' && window.location.origin
        ? window.location.origin
        : 'https://pentoolkit.com';
      payload = `${origin}/utilities/cvss-calculator?vector=${encodeURIComponent(activeVector)}`;
    }

    copyToClipboard(payload, () => {
      setCopiedFormat(format);
      setTimeout(() => setCopiedFormat(null), 2200);
    });
  };

  // Helper for enterprise remediation SLAs
  const getRemediationSLA = (score: number) => {
    if (score >= 9.0) {
      return {
        sla: '24 – 48 Hours',
        priority: 'P0 Emergency Hotfix',
        policy: 'CISA KEV Priority · SOC 2 High Risk Flag · PCI-DSS 4.0 Req 6.3.3',
        color: '#DC2626',
        bg: '#FEF2F2',
        border: '#FCA5A5',
      };
    }
    if (score >= 7.0) {
      return {
        sla: '7 – 14 Days',
        priority: 'P1 Prioritized Sprint',
        policy: 'FedRAMP High SLA · SOC 2 Priority Patching Window',
        color: '#EA580C',
        bg: '#FFF7ED',
        border: '#FDBA74',
      };
    }
    if (score >= 4.0) {
      return {
        sla: '30 Days',
        priority: 'P2 Scheduled Release',
        policy: 'Quarterly Assessment Scope · Standard Sprint Backlog',
        color: '#D97706',
        bg: '#FFFBEB',
        border: '#FDE68A',
      };
    }
    if (score > 0.0) {
      return {
        sla: '90 Days',
        priority: 'P3 Minor / Accepted Risk',
        policy: 'Documented in Risk Register · Monitored in Periodic Audit',
        color: '#059669',
        bg: '#ECFDF5',
        border: '#A7F3D0',
      };
    }
    return {
      sla: 'No Action Required',
      priority: 'Informational / Observation',
      policy: 'Risk rating zero · Audit logged without remediation requirement',
      color: '#64748B',
      bg: '#F8FAFC',
      border: '#E2E8F0',
    };
  };

  // Human-readable vector breakdown tokens
  const vectorTokens = useMemo(() => {
    if (version === 'v4.0') {
      return [
        { key: 'AV', tag: `AV:${metricsV4.AV}`, desc: METRIC_DEFINITIONS_V4.AV.options.find((o) => o.value === metricsV4.AV)?.label || metricsV4.AV, threat: metricsV4.AV === 'N' },
        { key: 'AC', tag: `AC:${metricsV4.AC}`, desc: METRIC_DEFINITIONS_V4.AC.options.find((o) => o.value === metricsV4.AC)?.label || metricsV4.AC, threat: false },
        { key: 'AT', tag: `AT:${metricsV4.AT}`, desc: METRIC_DEFINITIONS_V4.AT.options.find((o) => o.value === metricsV4.AT)?.label || metricsV4.AT, threat: metricsV4.AT === 'N' },
        { key: 'PR', tag: `PR:${metricsV4.PR}`, desc: METRIC_DEFINITIONS_V4.PR.options.find((o) => o.value === metricsV4.PR)?.label || metricsV4.PR, threat: metricsV4.PR === 'N' },
        { key: 'UI', tag: `UI:${metricsV4.UI}`, desc: METRIC_DEFINITIONS_V4.UI.options.find((o) => o.value === metricsV4.UI)?.label || metricsV4.UI, threat: metricsV4.UI === 'N' },
        { key: 'VC', tag: `VC:${metricsV4.VC}`, desc: `${METRIC_DEFINITIONS_V4.VC.options.find((o) => o.value === metricsV4.VC)?.label} Conf`, threat: metricsV4.VC === 'H' },
        { key: 'VI', tag: `VI:${metricsV4.VI}`, desc: `${METRIC_DEFINITIONS_V4.VI.options.find((o) => o.value === metricsV4.VI)?.label} Integ`, threat: metricsV4.VI === 'H' },
        { key: 'VA', tag: `VA:${metricsV4.VA}`, desc: `${METRIC_DEFINITIONS_V4.VA.options.find((o) => o.value === metricsV4.VA)?.label} Avail`, threat: metricsV4.VA === 'H' },
        { key: 'SC', tag: `SC:${metricsV4.SC}`, desc: `${METRIC_DEFINITIONS_V4.SC.options.find((o) => o.value === metricsV4.SC)?.label} Sub-C`, threat: metricsV4.SC === 'H' },
        { key: 'SI', tag: `SI:${metricsV4.SI}`, desc: `${METRIC_DEFINITIONS_V4.SI.options.find((o) => o.value === metricsV4.SI)?.label} Sub-I`, threat: metricsV4.SI === 'H' },
        { key: 'SA', tag: `SA:${metricsV4.SA}`, desc: `${METRIC_DEFINITIONS_V4.SA.options.find((o) => o.value === metricsV4.SA)?.label} Sub-A`, threat: metricsV4.SA === 'H' },
      ];
    } else {
      return [
        { key: 'AV', tag: `AV:${metricsV3.AV}`, desc: METRIC_DEFINITIONS_V3.AV.options.find((o) => o.value === metricsV3.AV)?.label || metricsV3.AV, threat: metricsV3.AV === 'N' },
        { key: 'AC', tag: `AC:${metricsV3.AC}`, desc: METRIC_DEFINITIONS_V3.AC.options.find((o) => o.value === metricsV3.AC)?.label || metricsV3.AC, threat: false },
        { key: 'PR', tag: `PR:${metricsV3.PR}`, desc: METRIC_DEFINITIONS_V3.PR.options.find((o) => o.value === metricsV3.PR)?.label || metricsV3.PR, threat: metricsV3.PR === 'N' },
        { key: 'UI', tag: `UI:${metricsV3.UI}`, desc: METRIC_DEFINITIONS_V3.UI.options.find((o) => o.value === metricsV3.UI)?.label || metricsV3.UI, threat: metricsV3.UI === 'N' },
        { key: 'S', tag: `S:${metricsV3.S}`, desc: METRIC_DEFINITIONS_V3.S.options.find((o) => o.value === metricsV3.S)?.label || metricsV3.S, threat: metricsV3.S === 'C' },
        { key: 'C', tag: `C:${metricsV3.C}`, desc: `${METRIC_DEFINITIONS_V3.C.options.find((o) => o.value === metricsV3.C)?.label} Conf`, threat: metricsV3.C === 'H' },
        { key: 'I', tag: `I:${metricsV3.I}`, desc: `${METRIC_DEFINITIONS_V3.I.options.find((o) => o.value === metricsV3.I)?.label} Integ`, threat: metricsV3.I === 'H' },
        { key: 'A', tag: `A:${metricsV3.A}`, desc: `${METRIC_DEFINITIONS_V3.A.options.find((o) => o.value === metricsV3.A)?.label} Avail`, threat: metricsV3.A === 'H' },
      ];
    }
  }, [version, metricsV4, metricsV3]);

  // Helper for threat color dots
  const getThreatDot = (val: string, key: string) => {
    if (['H', 'N'].includes(val) && ['AV', 'PR', 'UI', 'AT'].includes(key)) {
      if (val === 'N') return '#EF4444'; // Zero barriers = Red
    }
    if (['H'].includes(val) && ['VC', 'VI', 'VA', 'SC', 'SI', 'SA', 'C', 'I', 'A'].includes(key)) {
      return '#DC2626'; // High impact = Crimson
    }
    if (['L'].includes(val)) {
      return '#F59E0B'; // Low / partial = Amber
    }
    return 'transparent';
  };

  const currentPresets = version === 'v4.0' ? PRESETS_V4 : PRESETS_V3;

  return (
    <div style={{
      background: 'var(--mk-bg-card, #FFFFFF)',
      borderRadius: 'var(--mk-radius-lg, 16px)',
      border: '1px solid var(--mk-border, rgba(15, 23, 42, 0.12))',
      boxShadow: 'var(--mk-shadow-md, 0 8px 30px rgba(0,0,0,0.06))',
      overflow: 'hidden',
    }}>
      <style dangerouslySetInnerHTML={{ __html: `
        .cvss-calc-layout {
          display: grid;
          grid-template-columns: ${compact ? '1fr' : '1.35fr 1fr'};
          gap: 0;
          width: 100%;
          min-width: 0;
        }
        .cvss-calc-left-col {
          padding: 24px;
          border-right: ${compact ? 'none' : '1px solid var(--mk-border, rgba(15, 23, 42, 0.10))'};
          display: flex;
          flex-direction: column;
          gap: 24px;
          min-width: 0;
        }
        .cvss-calc-right-col {
          padding: 24px;
          background: var(--mk-bg-elevated, #F8FAFC);
          min-width: 0;
        }
        .cvss-calc-sticky-panel {
          position: sticky;
          top: 96px;
          display: flex;
          flex-direction: column;
          gap: 20px;
        }
        .cvss-pill-group {
          display: flex;
          background: var(--mk-bg-elevated, #F8FAFC);
          padding: 3px;
          border-radius: 8px;
          border: 1px solid var(--mk-border, rgba(15, 23, 42, 0.08));
          gap: 2px;
          flex-wrap: wrap;
        }
        @media (max-width: 1024px) {
          .cvss-calc-layout {
            grid-template-columns: 1fr !important;
          }
          .cvss-calc-left-col {
            border-right: none !important;
            border-bottom: 1px solid var(--mk-border, rgba(15, 23, 42, 0.10)) !important;
            padding: 20px 16px !important;
          }
          .cvss-calc-right-col {
            padding: 20px 16px !important;
          }
          .cvss-calc-sticky-panel {
            position: static !important;
          }
        }
      `}} />

      {/* ── Top Header / Quick Paste Bar ── */}
      <div style={{
        padding: '16px 20px',
        borderBottom: '1px solid var(--mk-border, rgba(15, 23, 42, 0.10))',
        background: 'var(--mk-bg-elevated, #F8FAFC)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: 14,
      }}>
        {/* Left: Branding & Tag */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{
            width: 38,
            height: 38,
            borderRadius: 10,
            background: 'linear-gradient(135deg, rgba(99, 102, 241, 0.18), rgba(168, 85, 247, 0.18))',
            border: '1px solid rgba(99, 102, 241, 0.25)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}>
            <ShieldAlert size={20} color="var(--mk-accent, #6366F1)" />
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ fontSize: 15, fontWeight: 800, color: 'var(--mk-text, #0F172A)' }}>
                CVSS Calculator &amp; Vector Studio
              </span>
              <span style={{
                background: 'rgba(16, 185, 129, 0.12)',
                color: '#059669',
                border: '1px solid rgba(16, 185, 129, 0.25)',
                fontSize: 10,
                fontWeight: 800,
                padding: '2px 7px',
                borderRadius: 4,
                letterSpacing: '0.04em',
              }}>
                FREE UTILITY
              </span>
            </div>
            <div style={{ fontSize: 11, color: 'var(--mk-text-muted, #64748B)', marginTop: 1 }}>
              Official FIRST.org specification · Real-time MacroVector resolution
            </div>
          </div>
        </div>

        {/* Center: Version Selector Tabs */}
        <div style={{
          display: 'inline-flex',
          background: 'rgba(15, 23, 42, 0.06)',
          padding: 3,
          borderRadius: 8,
          gap: 2,
        }}>
          <button
            type="button"
            onClick={() => { setVersion('v4.0'); setVectorError(''); }}
            style={{
              padding: '6px 14px',
              fontSize: 12,
              fontWeight: 700,
              borderRadius: 6,
              border: 'none',
              cursor: 'pointer',
              background: version === 'v4.0' ? '#FFFFFF' : 'transparent',
              color: version === 'v4.0' ? 'var(--mk-accent, #6366F1)' : 'var(--mk-text-muted, #64748B)',
              boxShadow: version === 'v4.0' ? '0 1px 4px rgba(0,0,0,0.08)' : 'none',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              transition: 'all 0.15s ease',
            }}
          >
            <span>CVSS v4.0</span>
            <span style={{
              fontSize: 9,
              fontWeight: 800,
              background: version === 'v4.0' ? 'rgba(99, 102, 241, 0.15)' : 'rgba(100, 116, 139, 0.15)',
              color: version === 'v4.0' ? 'var(--mk-accent, #6366F1)' : '#64748B',
              padding: '1px 5px',
              borderRadius: 3,
            }}>
              LATEST / DEFAULT
            </span>
          </button>
          <button
            type="button"
            onClick={() => { setVersion('v3.1'); setVectorError(''); }}
            style={{
              padding: '6px 14px',
              fontSize: 12,
              fontWeight: 700,
              borderRadius: 6,
              border: 'none',
              cursor: 'pointer',
              background: version === 'v3.1' ? '#FFFFFF' : 'transparent',
              color: version === 'v3.1' ? 'var(--mk-accent, #6366F1)' : 'var(--mk-text-muted, #64748B)',
              boxShadow: version === 'v3.1' ? '0 1px 4px rgba(0,0,0,0.08)' : 'none',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              transition: 'all 0.15s ease',
            }}
          >
            <span>CVSS v3.1</span>
            <span style={{
              fontSize: 9,
              fontWeight: 700,
              color: '#64748B',
            }}>
              LEGACY
            </span>
          </button>
        </div>

        {/* Right: Quick Paste Form */}
        <form onSubmit={handleVectorSubmit} style={{ display: 'flex', gap: 6, flex: '1 1 240px', maxWidth: 380, minWidth: 0 }}>
          <input
            type="text"
            placeholder={version === 'v4.0' ? 'Paste vector (CVSS:4.0/AV:N...)' : 'Paste vector (CVSS:3.1/AV:N...)'}
            value={vectorInput}
            onChange={(e) => setVectorInput(e.target.value)}
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="off"
            spellCheck={false}
            style={{
              flex: 1,
              height: 36,
              padding: '0 12px',
              fontFamily: 'var(--mk-font-mono, monospace)',
              fontSize: 11,
              background: '#FFFFFF',
              border: '1px solid var(--mk-border, rgba(15, 23, 42, 0.15))',
              borderRadius: 8,
              color: 'var(--mk-text, #0F172A)',
              outline: 'none',
              transition: 'border-color 0.15s ease',
            }}
          />
          <button
            type="submit"
            style={{
              height: 36,
              padding: '0 14px',
              fontSize: 11,
              fontWeight: 700,
              background: 'var(--mk-accent, #6366F1)',
              color: '#FFFFFF',
              border: 'none',
              borderRadius: 8,
              cursor: 'pointer',
              whiteSpace: 'nowrap',
              boxShadow: '0 2px 6px rgba(99,102,241,0.25)',
            }}
          >
            Parse
          </button>
        </form>
      </div>

      {vectorError && (
        <div style={{
          background: 'var(--danger-dim, #FEF2F2)',
          borderBottom: '1px solid var(--danger-border, #FCA5A5)',
          padding: '9px 20px',
          fontSize: 12,
          fontWeight: 600,
          color: 'var(--danger-text, #DC2626)',
          display: 'flex',
          alignItems: 'center',
          gap: 7,
        }}>
          <span style={{
            display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
            width: 16, height: 16, borderRadius: 999,
            background: 'var(--danger, #DC2626)', color: '#fff', fontSize: 10, lineHeight: 1,
          }}>!</span>
          {vectorError}
        </div>
      )}

      {/* ── Presets bar ── */}
      {showPresets && (
        <div style={{
          padding: '10px 20px',
          background: '#FFFFFF',
          borderBottom: '1px solid var(--mk-border, rgba(15, 23, 42, 0.08))',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 10,
        }}>
          <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
            <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--mk-text-muted, #64748B)', whiteSpace: 'nowrap' }}>
              Quick {version} Presets:
            </span>
            {currentPresets.map((p) => (
              <button
                key={p.name}
                type="button"
                onClick={() => loadPreset(p.vector)}
                style={{
                  background: 'var(--mk-bg-elevated, #F8FAFC)',
                  border: '1px solid var(--mk-border, rgba(15, 23, 42, 0.10))',
                  borderRadius: 99,
                  padding: '4px 12px',
                  fontSize: 11,
                  fontWeight: 600,
                  color: 'var(--mk-text-secondary, #334155)',
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  transition: 'all 0.15s ease',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.borderColor = 'var(--mk-accent, #6366F1)';
                  e.currentTarget.style.background = '#FFFFFF';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.borderColor = 'var(--mk-border, rgba(15, 23, 42, 0.10))';
                  e.currentTarget.style.background = 'var(--mk-bg-elevated, #F8FAFC)';
                }}
              >
                <span style={{ color: 'var(--mk-accent, #6366F1)', fontSize: 8 }}>●</span>
                {p.name}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={resetMetrics}
            style={{
              background: 'transparent',
              border: 'none',
              fontSize: 11,
              color: 'var(--mk-text-muted, #64748B)',
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 4,
            }}
          >
            <RefreshCw size={11} /> Reset Defaults
          </button>
        </div>
      )}

      {/* ── Human-Readable Vector Breakdown Ribbon ── */}
      <div style={{
        padding: '10px 20px',
        background: 'var(--mk-bg-elevated, #F8FAFC)',
        borderBottom: '1px solid var(--mk-border, rgba(15, 23, 42, 0.08))',
        display: 'flex',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: 8,
      }}>
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: 5,
          fontSize: 10,
          fontWeight: 800,
          color: 'var(--mk-text-muted, #64748B)',
          textTransform: 'uppercase',
          letterSpacing: '0.06em',
          whiteSpace: 'nowrap',
          flexShrink: 0,
        }}>
          <ShieldCheck size={12} color="var(--mk-accent, #6366F1)" />
          Decoded Vector:
        </div>

        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {vectorTokens.map((tok) => (
            <button
              key={tok.key}
              type="button"
              onClick={() => {
                const target = document.getElementById(`metric-group-${tok.key}`);
                if (target) {
                  target.scrollIntoView({ behavior: 'smooth', block: 'center' });
                }
              }}
              title={`Jump to ${tok.tag} (${tok.desc}) metric selector`}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
                background: '#FFFFFF',
                border: '1px solid var(--mk-border, rgba(15, 23, 42, 0.10))',
                borderRadius: 6,
                padding: '3px 8px',
                fontSize: 10,
                boxShadow: '0 1px 2px rgba(0,0,0,0.02)',
                cursor: 'pointer',
                transition: 'border-color 0.15s ease, background 0.15s ease',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.borderColor = 'var(--mk-accent, #6366F1)';
                e.currentTarget.style.background = 'rgba(99, 102, 241, 0.04)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.borderColor = 'var(--mk-border, rgba(15, 23, 42, 0.10))';
                e.currentTarget.style.background = '#FFFFFF';
              }}
            >
              <span style={{
                fontFamily: 'var(--mk-font-mono, monospace)',
                fontWeight: 800,
                color: tok.threat ? '#DC2626' : 'var(--mk-accent, #6366F1)',
              }}>
                {tok.tag}
              </span>
              <span style={{ color: 'var(--mk-text-muted, #64748B)', fontSize: 9 }}>·</span>
              <span style={{ color: 'var(--mk-text, #0F172A)', fontWeight: 600 }}>
                {tok.desc}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* ── Main Layout: Controls + Live Score Card ── */}
      <div className="cvss-calc-layout">
        {/* Left: Metric Selectors */}
        <div className="cvss-calc-left-col">
          {version === 'v4.0' ? (
            /* ═══════════════ CVSS v4.0 Metrics View ═══════════════ */
            <>
              {/* 1. Exploitability Metrics */}
              <div>
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginBottom: 12,
                  paddingBottom: 6,
                  borderBottom: '1px solid rgba(15, 23, 42, 0.06)',
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <span style={{ fontSize: 11, fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--mk-accent, #6366F1)' }}>
                      1. Exploitability Metrics
                    </span>
                    <span style={{
                      fontSize: 10,
                      fontWeight: 700,
                      background: 'rgba(99, 102, 241, 0.1)',
                      color: 'var(--mk-accent, #6366F1)',
                      padding: '1px 6px',
                      borderRadius: 4,
                    }}>
                      5 Metrics
                    </span>
                  </div>
                  <span style={{ fontSize: 11, color: 'var(--mk-text-muted, #64748B)' }}>Prerequisites &amp; Access</span>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                  {(['AV', 'AC', 'AT', 'PR', 'UI'] as const).map((key) => {
                    const def = METRIC_DEFINITIONS_V4[key];
                    return (
                      <div key={key} id={`metric-group-${key}`}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                          <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--mk-text, #0F172A)' }}>
                            {def.name} <span style={{ color: 'var(--mk-accent, #6366F1)', fontFamily: 'monospace' }}>({def.key})</span>
                          </span>
                          <span style={{ fontSize: 11, color: 'var(--mk-text-muted, #64748B)' }}>
                            {def.options.find((o) => o.value === metricsV4[key])?.shortDesc}
                          </span>
                        </div>

                        {/* Segmented Pill Group */}
                        <div className="cvss-pill-group">
                          {def.options.map((opt) => {
                            const isSelected = metricsV4[key] === opt.value;
                            const threatDot = getThreatDot(opt.value, key);
                            return (
                              <button
                                key={opt.value}
                                type="button"
                                onClick={() => handleMetricChangeV4(key, opt.value as any)}
                                title={opt.description}
                                style={{
                                  flex: '1 1 auto',
                                  minWidth: 'fit-content',
                                  padding: '6px 8px',
                                  fontSize: 11,
                                  fontWeight: 700,
                                  borderRadius: 6,
                                  border: 'none',
                                  background: isSelected ? '#FFFFFF' : 'transparent',
                                  color: isSelected ? 'var(--mk-text, #0F172A)' : 'var(--mk-text-muted, #64748B)',
                                  boxShadow: isSelected ? '0 1px 4px rgba(0,0,0,0.08)' : 'none',
                                  cursor: 'pointer',
                                  transition: 'all 0.15s ease',
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  gap: 5,
                                  whiteSpace: 'nowrap',
                                }}
                              >
                                {threatDot !== 'transparent' && (
                                  <span style={{
                                    width: 5,
                                    height: 5,
                                    borderRadius: '50%',
                                    background: threatDot,
                                    display: 'inline-block',
                                  }} />
                                )}
                                {opt.label}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* 2. Vulnerable System Impact */}
              <div>
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginBottom: 12,
                  paddingBottom: 6,
                  borderBottom: '1px solid rgba(15, 23, 42, 0.06)',
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <span style={{ fontSize: 11, fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--mk-accent, #6366F1)' }}>
                      2. Vulnerable System Impact
                    </span>
                    <span style={{
                      fontSize: 10,
                      fontWeight: 700,
                      background: 'rgba(239, 68, 68, 0.1)',
                      color: '#DC2626',
                      padding: '1px 6px',
                      borderRadius: 4,
                    }}>
                      Direct CIA
                    </span>
                  </div>
                  <span style={{ fontSize: 11, color: 'var(--mk-text-muted, #64748B)' }}>Target Component Loss</span>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                  {(['VC', 'VI', 'VA'] as const).map((key) => {
                    const def = METRIC_DEFINITIONS_V4[key];
                    return (
                      <div key={key} id={`metric-group-${key}`}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                          <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--mk-text, #0F172A)' }}>
                            {def.name} <span style={{ color: 'var(--mk-accent, #6366F1)', fontFamily: 'monospace' }}>({def.key})</span>
                          </span>
                          <span style={{ fontSize: 11, color: 'var(--mk-text-muted, #64748B)' }}>
                            {def.options.find((o) => o.value === metricsV4[key])?.shortDesc}
                          </span>
                        </div>

                        {/* Segmented Pill Group */}
                        <div className="cvss-pill-group">
                          {def.options.map((opt) => {
                            const isSelected = metricsV4[key] === opt.value;
                            const threatDot = getThreatDot(opt.value, key);
                            return (
                              <button
                                key={opt.value}
                                type="button"
                                onClick={() => handleMetricChangeV4(key, opt.value as any)}
                                title={opt.description}
                                style={{
                                  flex: '1 1 auto',
                                  minWidth: 'fit-content',
                                  padding: '6px 8px',
                                  fontSize: 11,
                                  fontWeight: 700,
                                  borderRadius: 6,
                                  border: 'none',
                                  background: isSelected ? '#FFFFFF' : 'transparent',
                                  color: isSelected ? 'var(--mk-text, #0F172A)' : 'var(--mk-text-muted, #64748B)',
                                  boxShadow: isSelected ? '0 1px 4px rgba(0,0,0,0.08)' : 'none',
                                  cursor: 'pointer',
                                  transition: 'all 0.15s ease',
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  gap: 5,
                                }}
                              >
                                {threatDot !== 'transparent' && (
                                  <span style={{
                                    width: 5,
                                    height: 5,
                                    borderRadius: '50%',
                                    background: threatDot,
                                    display: 'inline-block',
                                  }} />
                                )}
                                {opt.label}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* 3. Subsequent System Impact */}
              <div>
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginBottom: 12,
                  paddingBottom: 6,
                  borderBottom: '1px solid rgba(15, 23, 42, 0.06)',
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <span style={{ fontSize: 11, fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--mk-accent, #6366F1)' }}>
                      3. Subsequent System Impact
                    </span>
                    <span style={{
                      fontSize: 10,
                      fontWeight: 700,
                      background: 'rgba(234, 88, 12, 0.1)',
                      color: '#EA580C',
                      padding: '1px 6px',
                      borderRadius: 4,
                    }}>
                      Downstream / Host CIA
                    </span>
                  </div>
                  <span style={{ fontSize: 11, color: 'var(--mk-text-muted, #64748B)' }}>Secondary Blast Radius</span>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                  {(['SC', 'SI', 'SA'] as const).map((key) => {
                    const def = METRIC_DEFINITIONS_V4[key];
                    return (
                      <div key={key} id={`metric-group-${key}`}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                          <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--mk-text, #0F172A)' }}>
                            {def.name} <span style={{ color: 'var(--mk-accent, #6366F1)', fontFamily: 'monospace' }}>({def.key})</span>
                          </span>
                          <span style={{ fontSize: 11, color: 'var(--mk-text-muted, #64748B)' }}>
                            {def.options.find((o) => o.value === metricsV4[key])?.shortDesc}
                          </span>
                        </div>

                        {/* Segmented Pill Group */}
                        <div className="cvss-pill-group">
                          {def.options.map((opt) => {
                            const isSelected = metricsV4[key] === opt.value;
                            const threatDot = getThreatDot(opt.value, key);
                            return (
                              <button
                                key={opt.value}
                                type="button"
                                onClick={() => handleMetricChangeV4(key, opt.value as any)}
                                title={opt.description}
                                style={{
                                  flex: '1 1 auto',
                                  minWidth: 'fit-content',
                                  padding: '6px 8px',
                                  fontSize: 11,
                                  fontWeight: 700,
                                  borderRadius: 6,
                                  border: 'none',
                                  background: isSelected ? '#FFFFFF' : 'transparent',
                                  color: isSelected ? 'var(--mk-text, #0F172A)' : 'var(--mk-text-muted, #64748B)',
                                  boxShadow: isSelected ? '0 1px 4px rgba(0,0,0,0.08)' : 'none',
                                  cursor: 'pointer',
                                  transition: 'all 0.15s ease',
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  gap: 5,
                                }}
                              >
                                {threatDot !== 'transparent' && (
                                  <span style={{
                                    width: 5,
                                    height: 5,
                                    borderRadius: '50%',
                                    background: threatDot,
                                    display: 'inline-block',
                                  }} />
                                )}
                                {opt.label}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </>
          ) : (
            /* ═══════════════ CVSS v3.1 Metrics View ═══════════════ */
            <>
              {/* Exploitability Metrics */}
              <div>
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginBottom: 12,
                  paddingBottom: 6,
                  borderBottom: '1px solid rgba(15, 23, 42, 0.06)',
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <span style={{ fontSize: 11, fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--mk-accent, #6366F1)' }}>
                      1. Exploitability Metrics
                    </span>
                    <span style={{
                      fontSize: 10,
                      fontWeight: 700,
                      background: 'rgba(99, 102, 241, 0.1)',
                      color: 'var(--mk-accent, #6366F1)',
                      padding: '1px 6px',
                      borderRadius: 4,
                    }}>
                      v3.1 Standard
                    </span>
                  </div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                  {(['AV', 'AC', 'PR', 'UI'] as const).map((key) => {
                    const def = METRIC_DEFINITIONS_V3[key];
                    return (
                      <div key={key} id={`metric-group-${key}`}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                          <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--mk-text, #0F172A)' }}>
                            {def.name} <span style={{ color: 'var(--mk-accent, #6366F1)', fontFamily: 'monospace' }}>({def.key})</span>
                          </span>
                          <span style={{ fontSize: 11, color: 'var(--mk-text-muted, #64748B)' }}>
                            {def.options.find((o) => o.value === metricsV3[key])?.shortDesc}
                          </span>
                        </div>

                        <div className="cvss-pill-group">
                          {def.options.map((opt) => {
                            const isSelected = metricsV3[key] === opt.value;
                            return (
                              <button
                                key={opt.value}
                                type="button"
                                onClick={() => handleMetricChangeV3(key, opt.value as any)}
                                title={opt.description}
                                style={{
                                  flex: '1 1 auto',
                                  minWidth: 'fit-content',
                                  padding: '6px 8px',
                                  fontSize: 11,
                                  fontWeight: 700,
                                  borderRadius: 6,
                                  border: 'none',
                                  background: isSelected ? '#FFFFFF' : 'transparent',
                                  color: isSelected ? 'var(--mk-text, #0F172A)' : 'var(--mk-text-muted, #64748B)',
                                  boxShadow: isSelected ? '0 1px 4px rgba(0,0,0,0.08)' : 'none',
                                  cursor: 'pointer',
                                  transition: 'all 0.15s ease',
                                }}
                              >
                                {opt.label}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Scope Metric */}
              <div>
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginBottom: 12,
                  paddingBottom: 6,
                  borderBottom: '1px solid rgba(15, 23, 42, 0.06)',
                }}>
                  <span style={{ fontSize: 11, fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--mk-accent, #6366F1)' }}>
                    2. Scope Metric
                  </span>
                </div>

                <div id="metric-group-S">
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                    <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--mk-text, #0F172A)' }}>
                      {METRIC_DEFINITIONS_V3.S.name} <span style={{ color: 'var(--mk-accent, #6366F1)', fontFamily: 'monospace' }}>(S)</span>
                    </span>
                    <span style={{ fontSize: 11, color: 'var(--mk-text-muted, #64748B)' }}>
                      {METRIC_DEFINITIONS_V3.S.options.find((o) => o.value === metricsV3.S)?.shortDesc}
                    </span>
                  </div>

                  <div className="cvss-pill-group">
                    {METRIC_DEFINITIONS_V3.S.options.map((opt) => {
                      const isSelected = metricsV3.S === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => handleMetricChangeV3('S', opt.value as any)}
                          title={opt.description}
                          style={{
                            flex: '1 1 auto',
                            minWidth: 'fit-content',
                            padding: '6px 12px',
                            fontSize: 11,
                            fontWeight: 700,
                            borderRadius: 6,
                            border: 'none',
                            background: isSelected ? '#FFFFFF' : 'transparent',
                            color: isSelected ? 'var(--mk-text, #0F172A)' : 'var(--mk-text-muted, #64748B)',
                            boxShadow: isSelected ? '0 1px 4px rgba(0,0,0,0.08)' : 'none',
                            cursor: 'pointer',
                            transition: 'all 0.15s ease',
                          }}
                        >
                          {opt.label} ({opt.value})
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Impact Metrics */}
              <div>
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginBottom: 12,
                  paddingBottom: 6,
                  borderBottom: '1px solid rgba(15, 23, 42, 0.06)',
                }}>
                  <span style={{ fontSize: 11, fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--mk-accent, #6366F1)' }}>
                    3. Impact Metrics (CIA)
                  </span>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                  {(['C', 'I', 'A'] as const).map((key) => {
                    const def = METRIC_DEFINITIONS_V3[key];
                    return (
                      <div key={key} id={`metric-group-${key}`}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                          <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--mk-text, #0F172A)' }}>
                            {def.name} <span style={{ color: 'var(--mk-accent, #6366F1)', fontFamily: 'monospace' }}>({def.key})</span>
                          </span>
                          <span style={{ fontSize: 11, color: 'var(--mk-text-muted, #64748B)' }}>
                            {def.options.find((o) => o.value === metricsV3[key])?.shortDesc}
                          </span>
                        </div>

                        <div className="cvss-pill-group">
                          {def.options.map((opt) => {
                            const isSelected = metricsV3[key] === opt.value;
                            return (
                              <button
                                key={opt.value}
                                type="button"
                                onClick={() => handleMetricChangeV3(key, opt.value as any)}
                                title={opt.description}
                                style={{
                                  flex: '1 1 auto',
                                  minWidth: 'fit-content',
                                  padding: '6px 8px',
                                  fontSize: 11,
                                  fontWeight: 700,
                                  borderRadius: 6,
                                  border: 'none',
                                  background: isSelected ? '#FFFFFF' : 'transparent',
                                  color: isSelected ? 'var(--mk-text, #0F172A)' : 'var(--mk-text-muted, #64748B)',
                                  boxShadow: isSelected ? '0 1px 4px rgba(0,0,0,0.08)' : 'none',
                                  cursor: 'pointer',
                                  transition: 'all 0.15s ease',
                                }}
                              >
                                {opt.label} ({opt.value})
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </>
          )}
        </div>

        {/* Right: Live Interactive Gauge & Action Studio */}
        <div className="cvss-calc-right-col">
          <div className="cvss-calc-sticky-panel">
            <div>
              {/* Visual Arc Gauge Container */}
            <div style={{
              background: '#FFFFFF',
              borderRadius: 14,
              padding: '22px 18px 16px 18px',
              border: '1px solid var(--mk-border, rgba(15, 23, 42, 0.08))',
              marginBottom: 16,
              boxShadow: '0 4px 16px rgba(0,0,0,0.03)',
            }}>
              <CvssScoreGauge
                score={activeScore}
                severity={activeSeverity}
                version={version}
                macroVector={activeMacroVector}
                size={230}
              />
            </div>

            {/* Breakdown & Telemetry Card */}
            <div style={{
              background: '#FFFFFF',
              borderRadius: 12,
              padding: '14px 16px',
              border: '1px solid var(--mk-border, rgba(15, 23, 42, 0.08))',
              marginBottom: 16,
            }}>
              <div style={{
                fontSize: 11,
                fontWeight: 800,
                color: 'var(--mk-text-muted, #64748B)',
                marginBottom: 10,
                textTransform: 'uppercase',
                letterSpacing: '0.06em',
                display: 'flex',
                alignItems: 'center',
                gap: 5,
              }}>
                <Layers size={12} color="var(--mk-accent, #6366F1)" />
                {version === 'v4.0' ? 'MacroVector Architecture' : 'Score Composition'}
              </div>

              {version === 'v4.0' ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
                    <span style={{ color: 'var(--mk-text-muted, #64748B)' }}>Nomenclature</span>
                    <span style={{ fontWeight: 800, color: 'var(--mk-accent, #6366F1)' }}>CVSS-B (Base Metrics)</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
                    <span style={{ color: 'var(--mk-text-muted, #64748B)' }}>Equivalence Vector</span>
                    <span style={{ fontWeight: 800, fontFamily: 'monospace', color: '#0F172A' }}>
                      {resultV4.macroVector}
                    </span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
                    <span style={{ color: 'var(--mk-text-muted, #64748B)' }}>Blast Radius</span>
                    <span style={{
                      fontWeight: 700,
                      color: metricsV4.SC !== 'N' || metricsV4.SI !== 'N' || metricsV4.SA !== 'N' ? '#DC2626' : '#059669',
                    }}>
                      {metricsV4.SC !== 'N' || metricsV4.SI !== 'N' || metricsV4.SA !== 'N'
                        ? 'Downstream / Host Compromise'
                        : 'Contained to Target System'}
                    </span>
                  </div>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
                    <span style={{ color: 'var(--mk-text-muted, #64748B)' }}>Exploitability Subscore</span>
                    <span style={{ fontWeight: 700, color: 'var(--mk-text, #0F172A)' }}>
                      {resultV3.exploitabilitySubScore.toFixed(1)} / 3.9
                    </span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
                    <span style={{ color: 'var(--mk-text-muted, #64748B)' }}>Impact Subscore</span>
                    <span style={{ fontWeight: 700, color: 'var(--mk-text, #0F172A)' }}>
                      {resultV3.impactSubScore.toFixed(1)} / 6.0
                    </span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
                    <span style={{ color: 'var(--mk-text-muted, #64748B)' }}>Scope Boundary</span>
                    <span style={{ fontWeight: 700, color: metricsV3.S === 'C' ? '#DC2626' : '#059669' }}>
                      {metricsV3.S === 'C' ? 'Changed (Cross-Boundary)' : 'Unchanged (Isolated)'}
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* Dynamic Remediation SLA & Compliance Card */}
            {(() => {
              const slaInfo = getRemediationSLA(activeScore);
              return (
                <div style={{
                  background: slaInfo.bg,
                  borderRadius: 12,
                  padding: '14px 16px',
                  border: `1px solid ${slaInfo.border}`,
                  marginBottom: 16,
                  transition: 'all 0.3s ease',
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 5 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <Clock size={13} color={slaInfo.color} />
                      <span style={{ fontSize: 11, fontWeight: 800, color: slaInfo.color, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                        Remediation SLA
                      </span>
                    </div>
                    <span style={{
                      fontSize: 11,
                      fontWeight: 800,
                      color: slaInfo.color,
                      fontFamily: 'var(--mk-font-mono, monospace)',
                    }}>
                      {slaInfo.sla}
                    </span>
                  </div>

                  <div style={{ fontSize: 13, fontWeight: 800, color: '#0F172A', marginBottom: 4 }}>
                    {slaInfo.priority}
                  </div>

                  <div style={{ fontSize: 11, color: '#475569', lineHeight: 1.45 }}>
                    {slaInfo.policy}
                  </div>
                </div>
              );
            })()}

            {/* Vector String & Multi-Format Export Studio */}
            <div style={{
              background: '#FFFFFF',
              borderRadius: 12,
              padding: '14px',
              border: '1px solid var(--mk-border, rgba(15, 23, 42, 0.08))',
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                <span style={{ fontSize: 10, fontWeight: 800, textTransform: 'uppercase', color: 'var(--mk-text-muted, #64748B)', letterSpacing: '0.04em' }}>
                  Canonical Vector String
                </span>
                <span style={{ fontSize: 10, color: 'var(--mk-text-muted, #64748B)', fontFamily: 'monospace' }}>
                  {activeVector.length} chars
                </span>
              </div>

              {/* Vector display box */}
              <div style={{
                fontFamily: 'var(--mk-font-mono, monospace)',
                fontSize: 11,
                color: 'var(--mk-text, #0F172A)',
                background: 'var(--mk-bg-elevated, #F8FAFC)',
                padding: '9px 12px',
                borderRadius: 7,
                wordBreak: 'break-all',
                border: '1px solid var(--mk-border, rgba(15, 23, 42, 0.08))',
                marginBottom: 10,
                lineHeight: 1.5,
              }}>
                {activeVector}
              </div>

              {/* Multi-Format Export Buttons (including Share Link) */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(105px, 1fr))', gap: 6 }}>
                <button
                  type="button"
                  onClick={() => handleCopy('vector')}
                  style={{
                    padding: '6px 8px',
                    fontSize: 11,
                    fontWeight: 700,
                    borderRadius: 6,
                    border: '1px solid var(--mk-border, rgba(15, 23, 42, 0.12))',
                    background: copiedFormat === 'vector' ? 'rgba(16, 185, 129, 0.1)' : '#FFFFFF',
                    color: copiedFormat === 'vector' ? '#059669' : 'var(--mk-text, #0F172A)',
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 5,
                    transition: 'all 0.15s ease',
                  }}
                >
                  {copiedFormat === 'vector' ? <Check size={12} /> : <Copy size={12} />}
                  <span>{copiedFormat === 'vector' ? 'Copied' : 'Vector'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleCopy('markdown')}
                  style={{
                    padding: '6px 8px',
                    fontSize: 11,
                    fontWeight: 700,
                    borderRadius: 6,
                    border: '1px solid var(--mk-border, rgba(15, 23, 42, 0.12))',
                    background: copiedFormat === 'markdown' ? 'rgba(16, 185, 129, 0.1)' : '#FFFFFF',
                    color: copiedFormat === 'markdown' ? '#059669' : 'var(--mk-text, #0F172A)',
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 5,
                    transition: 'all 0.15s ease',
                  }}
                >
                  {copiedFormat === 'markdown' ? <Check size={12} /> : <FileText size={12} />}
                  <span>{copiedFormat === 'markdown' ? 'Copied' : 'Markdown'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleCopy('jira')}
                  style={{
                    padding: '6px 8px',
                    fontSize: 11,
                    fontWeight: 700,
                    borderRadius: 6,
                    border: '1px solid var(--mk-border, rgba(15, 23, 42, 0.12))',
                    background: copiedFormat === 'jira' ? 'rgba(16, 185, 129, 0.1)' : '#FFFFFF',
                    color: copiedFormat === 'jira' ? '#059669' : 'var(--mk-text, #0F172A)',
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 5,
                    transition: 'all 0.15s ease',
                  }}
                >
                  {copiedFormat === 'jira' ? <Check size={12} /> : <Share2 size={12} />}
                  <span>{copiedFormat === 'jira' ? 'Copied' : 'Jira'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleCopy('json')}
                  style={{
                    padding: '6px 8px',
                    fontSize: 11,
                    fontWeight: 700,
                    borderRadius: 6,
                    border: '1px solid var(--mk-border, rgba(15, 23, 42, 0.12))',
                    background: copiedFormat === 'json' ? 'rgba(16, 185, 129, 0.1)' : '#FFFFFF',
                    color: copiedFormat === 'json' ? '#059669' : 'var(--mk-text, #0F172A)',
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 5,
                    transition: 'all 0.15s ease',
                  }}
                >
                  {copiedFormat === 'json' ? <Check size={12} /> : <FileCode size={12} />}
                  <span>{copiedFormat === 'json' ? 'Copied' : 'JSON'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleCopy('link')}
                  title="Copy permanent shareable calculator deep link"
                  style={{
                    padding: '6px 8px',
                    fontSize: 11,
                    fontWeight: 700,
                    borderRadius: 6,
                    border: '1px solid rgba(99, 102, 241, 0.3)',
                    background: copiedFormat === 'link' ? 'rgba(16, 185, 129, 0.1)' : 'rgba(99, 102, 241, 0.08)',
                    color: copiedFormat === 'link' ? '#059669' : 'var(--mk-accent-text, #4F46E5)',
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 5,
                    transition: 'all 0.15s ease',
                  }}
                >
                  {copiedFormat === 'link' ? <Check size={12} /> : <Link2 size={12} />}
                  <span>{copiedFormat === 'link' ? 'Link Copied!' : 'Share Link'}</span>
                </button>
              </div>
            </div>
          </div>

          {/* Quick PTK Integration CTA */}
          <div style={{
            background: 'linear-gradient(135deg, rgba(99, 102, 241, 0.08), rgba(168, 85, 247, 0.08))',
            border: '1px solid rgba(99, 102, 241, 0.18)',
            borderRadius: 12,
            padding: '16px',
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
              <Sparkles size={14} color="var(--mk-accent, #6366F1)" />
              <span style={{ fontSize: 12, fontWeight: 800, color: 'var(--mk-text, #0F172A)' }}>
                Continuous CVSS Scanning &amp; Triage
              </span>
            </div>
            <p style={{ fontSize: 11, color: 'var(--mk-text-muted, #64748B)', margin: '0 0 12px 0', lineHeight: 1.5 }}>
              Scan your assets automatically. Pentoolkit verifies vulnerabilities, calculates real-time CVSS scores, and supplies ready-to-execute patch scripts.
            </p>
            <Link
              href="/register"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
                fontSize: 11,
                fontWeight: 700,
                color: 'var(--mk-accent-text, #4F46E5)',
                textDecoration: 'none',
              }}
            >
              Start Free Assessment <ArrowRight size={12} />
            </Link>
          </div>
        </div>
      </div>
    </div>

      {/* ── Zero-Telemetry Trust Footer ── */}
      <div style={{
        padding: '12px 20px',
        background: 'var(--mk-bg-elevated, #F8FAFC)',
        borderTop: '1px solid var(--mk-border, rgba(15, 23, 42, 0.08))',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: 12,
        fontSize: 11,
        color: 'var(--mk-text-muted, #64748B)',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <Lock size={13} color="#10B981" />
          <span><strong>100% Client-Side Engine:</strong> Your vulnerability metrics, vectors, and notes never leave your browser. Zero telemetry or server logging.</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <span style={{ fontSize: 10, fontFamily: 'var(--mk-font-mono, monospace)', color: 'var(--mk-text-sub, #94A3B8)' }}>
            FIRST.org CVSS v4.0 &amp; v3.1 Compliant
          </span>
        </div>
      </div>
    </div>
  );
}
