'use client';

import React, { useState } from 'react';
import {
  Globe,
  Network,
  ShieldAlert,
  Server,
  Zap,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  Maximize2,
  Filter,
} from 'lucide-react';

export type NodeCategory = 'all' | 'subdomain' | 'port' | 'vulnerability';

interface GraphNode {
  id: string;
  type: 'root' | 'subdomain' | 'port' | 'vulnerability';
  category: 'subdomain' | 'port' | 'vulnerability';
  label: string;
  sublabel: string;
  risk: 'critical' | 'high' | 'medium' | 'low';
  score: number;
  x: number;
  y: number;
  blastRadius: string;
  remediation: string;
  details: {
    ip?: string;
    tech?: string;
    cvss?: number;
    port?: number;
    service?: string;
  };
}

interface GraphEdge {
  from: string;
  to: string;
  type: 'has_subdomain' | 'exposes_port' | 'has_finding';
  critical?: boolean;
}

const NODES: GraphNode[] = [
  {
    id: 'root',
    type: 'root',
    category: 'subdomain',
    label: 'example.com',
    sublabel: 'Apex Scope · 14 Subdomains',
    risk: 'medium',
    score: 64,
    x: 240,
    y: 175,
    blastRadius: 'Primary domain scope. 14 discovered subdomains, 3 with critical exposures.',
    remediation: 'Review perimeter firewall rules and enforce Cloudflare proxy on all origin IPs.',
    details: { tech: 'DNS Hosted via Cloudflare', ip: '104.21.48.12' },
  },
  {
    id: 'sub_api',
    type: 'subdomain',
    category: 'subdomain',
    label: 'api.example.com',
    sublabel: '198.51.100.24 · nginx 1.18',
    risk: 'critical',
    score: 31,
    x: 120,
    y: 90,
    blastRadius: 'Direct origin IP exposed bypassing WAF. Directly connected to exposed database port 3306.',
    remediation: 'Upgrade nginx to 1.21+ to resolve CVE-2021-23017. Restrict port 3306 to internal VPC only.',
    details: { ip: '198.51.100.24', tech: 'nginx/1.18.0 · Node.js Backend' },
  },
  {
    id: 'sub_admin',
    type: 'subdomain',
    category: 'subdomain',
    label: 'admin.example.com',
    sublabel: '198.51.100.25 · Apache',
    risk: 'high',
    score: 46,
    x: 360,
    y: 90,
    blastRadius: 'Exposes administrative login interface to public internet with basic auth.',
    remediation: 'Enforce SSO / IP allowlisting for admin panel and disable directory listing.',
    details: { ip: '198.51.100.25', tech: 'Apache 2.4.41 · PHP 7.4' },
  },
  {
    id: 'sub_vpn',
    type: 'subdomain',
    category: 'subdomain',
    label: 'vpn.example.com',
    sublabel: '198.51.100.28 · OpenVPN',
    risk: 'medium',
    score: 72,
    x: 100,
    y: 260,
    blastRadius: 'Perimeter gateway. Certificate valid for 42 days. TLS 1.2 enforced.',
    remediation: 'Rotate TLS server certificates and enforce hardware-token 2FA.',
    details: { ip: '198.51.100.28', port: 1194, service: 'OpenVPN Access' },
  },
  {
    id: 'sub_mail',
    type: 'subdomain',
    category: 'subdomain',
    label: 'mail.example.com',
    sublabel: 'MX Record · Postfix',
    risk: 'low',
    score: 89,
    x: 370,
    y: 260,
    blastRadius: 'Email delivery node. SPF and DMARC quarantine policies successfully verified.',
    remediation: 'Upgrade DMARC policy from quarantine to reject (p=reject) for full spoof protection.',
    details: { ip: '198.51.100.30', port: 25, service: 'SMTP Postfix' },
  },
  {
    id: 'port_mysql',
    type: 'port',
    category: 'port',
    label: ':3306 MySQL',
    sublabel: 'Database Exposed to 0.0.0.0/0',
    risk: 'critical',
    score: 18,
    x: 35,
    y: 175,
    blastRadius: 'CRITICAL EXPOSURE: MySQL listening publicly on 0.0.0.0/0. Brute-force and exploit danger.',
    remediation: 'Bind MySQL to 127.0.0.1 immediately and drop public ingress rules in AWS Security Group.',
    details: { port: 3306, service: 'MySQL 5.7.34', ip: '198.51.100.24' },
  },
  {
    id: 'port_ssh',
    type: 'port',
    category: 'port',
    label: ':22 OpenSSH',
    sublabel: 'OpenSSH 7.9p1 Vulnerable',
    risk: 'high',
    score: 42,
    x: 240,
    y: 35,
    blastRadius: 'Publicly reachable SSH daemon with password auth enabled on default port 22.',
    remediation: 'Disable password authentication, enforce SSH keys, and restrict access via VPN.',
    details: { port: 22, service: 'OpenSSH 7.9p1 Debian', ip: '198.51.100.25' },
  },
  {
    id: 'cve_nginx',
    type: 'vulnerability',
    category: 'vulnerability',
    label: 'CVE-2021-23017',
    sublabel: 'nginx 1-byte Memory Overwrite',
    risk: 'critical',
    score: 9.8,
    x: 445,
    y: 175,
    blastRadius: 'Remote Code Execution flaw in nginx resolver module allowing arbitrary memory manipulation.',
    remediation: 'Execute: sudo apt update && sudo apt install --only-upgrade nginx to version 1.21.0+.',
    details: { cvss: 9.8, tech: 'CWE-193: Off-by-one Error', ip: '198.51.100.24' },
  },
];

const EDGES: GraphEdge[] = [
  { from: 'root', to: 'sub_api', type: 'has_subdomain', critical: true },
  { from: 'root', to: 'sub_admin', type: 'has_subdomain' },
  { from: 'root', to: 'sub_vpn', type: 'has_subdomain' },
  { from: 'root', to: 'sub_mail', type: 'has_subdomain' },
  { from: 'sub_api', to: 'port_mysql', type: 'exposes_port', critical: true },
  { from: 'sub_admin', to: 'port_ssh', type: 'exposes_port' },
  { from: 'sub_api', to: 'cve_nginx', type: 'has_finding', critical: true },
];

const RISK_COLORS = {
  critical: { bg: 'rgba(239, 68, 68, 0.12)', border: '#EF4444', text: '#DC2626', dot: '#EF4444' },
  high:     { bg: 'rgba(249, 115, 22, 0.12)', border: '#F97316', text: '#EA580C', dot: '#F97316' },
  medium:   { bg: 'rgba(245, 158, 11, 0.12)', border: '#F59E0B', text: '#D97706', dot: '#F59E0B' },
  low:      { bg: 'rgba(16, 185, 129, 0.12)', border: '#10B981', text: '#059669', dot: '#10B981' },
};

export function GraphShowcase() {
  const [selectedId, setSelectedId] = useState<string>('cve_nginx');
  const [activeFilter, setActiveFilter] = useState<NodeCategory>('all');

  const selectedNode = NODES.find((n) => n.id === selectedId) ?? NODES[0];

  const filteredNodes = NODES.filter((n) => {
    if (activeFilter === 'all') return true;
    if (n.id === 'root') return true;
    return n.category === activeFilter;
  });

  const nodeLookup = new Map(filteredNodes.map((n) => [n.id, n]));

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
      {/* Top Controls Header */}
      <div style={{
        padding: '14px 20px',
        borderBottom: '1px solid var(--mk-border)',
        background: 'var(--mk-bg-elevated)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: 12,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{
            width: 30, height: 30, borderRadius: 8,
            background: 'var(--mk-accent-dim)',
            border: '1px solid var(--mk-accent-border)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <Network size={16} color="var(--mk-accent)" />
          </div>
          <div>
            <div style={{ fontFamily: 'var(--mk-font-sans)', fontSize: 13, fontWeight: 700, color: 'var(--mk-text)', lineHeight: 1.2 }}>
              Threat Exposure Graph
            </div>
            <div style={{ fontFamily: 'var(--mk-font-sans)', fontSize: 11, color: 'var(--mk-text-sub)' }}>
              Interactive Topology · Click any node to inspect blast radius
            </div>
          </div>
        </div>

        {/* Category Filter Pills */}
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {[
            { id: 'all', label: 'All Entities (8)' },
            { id: 'subdomain', label: 'Subdomains (4)' },
            { id: 'port', label: 'Ports (2)' },
            { id: 'vulnerability', label: 'CVEs (1)' },
          ].map((f) => (
            <button
              key={f.id}
              onClick={() => setActiveFilter(f.id as NodeCategory)}
              style={{
                padding: '4px 10px',
                borderRadius: 6,
                fontSize: 11,
                fontWeight: 600,
                fontFamily: 'var(--mk-font-sans)',
                border: activeFilter === f.id ? '1px solid var(--mk-accent-border)' : '1px solid var(--mk-border)',
                background: activeFilter === f.id ? 'var(--mk-accent-dim)' : 'var(--mk-bg-card)',
                color: activeFilter === f.id ? 'var(--mk-accent-text)' : 'var(--mk-text-muted)',
                cursor: 'pointer',
                transition: 'all 0.15s ease',
              }}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Main Canvas + Inspector Split View */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: '1.4fr 1fr',
        minHeight: 380,
      }} className="mk-graph-split">

        {/* ── Left: Interactive SVG Graph Canvas ── */}
        <div style={{
          position: 'relative',
          background: 'radial-gradient(circle at 50% 50%, rgba(99,102,241,0.04) 0%, transparent 80%), #FAFAFC',
          borderRight: '1px solid var(--mk-border)',
          overflow: 'hidden',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: 12,
        }}>
          {/* Subtle Grid dots */}
          <div style={{
            position: 'absolute', inset: 0,
            backgroundImage: 'radial-gradient(circle, rgba(15,23,42,0.08) 1px, transparent 1px)',
            backgroundSize: '20px 20px',
            pointerEvents: 'none',
          }} />

          {/* SVG Elements */}
          <svg
            viewBox="0 0 480 340"
            style={{ width: '100%', height: '100%', maxHeight: 360, overflow: 'visible', zIndex: 1 }}
          >
            {/* Defs for gradients & markers */}
            <defs>
              <linearGradient id="edgeGradCritical" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#6366F1" stopOpacity="0.6" />
                <stop offset="100%" stopColor="#EF4444" stopOpacity="0.9" />
              </linearGradient>
              <linearGradient id="edgeGradNormal" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#6366F1" stopOpacity="0.4" />
                <stop offset="100%" stopColor="#94A3B8" stopOpacity="0.5" />
              </linearGradient>
            </defs>

            {/* Edges */}
            {EDGES.map((edge, idx) => {
              const src = nodeLookup.get(edge.from);
              const dst = nodeLookup.get(edge.to);
              if (!src || !dst) return null;
              const isSelected = selectedId === src.id || selectedId === dst.id;

              return (
                <g key={idx}>
                  <line
                    x1={src.x}
                    y1={src.y}
                    x2={dst.x}
                    y2={dst.y}
                    stroke={edge.critical ? 'url(#edgeGradCritical)' : 'url(#edgeGradNormal)'}
                    strokeWidth={isSelected ? 2.5 : edge.critical ? 2 : 1.5}
                    strokeDasharray={edge.critical ? '4 3' : undefined}
                    strokeOpacity={isSelected ? 1 : 0.6}
                  />
                  {edge.critical && (
                    <circle
                      r={3}
                      fill="#EF4444"
                      opacity={0.8}
                    >
                      <animateMotion
                        path={`M ${src.x} ${src.y} L ${dst.x} ${dst.y}`}
                        dur="2.4s"
                        repeatCount="indefinite"
                      />
                    </circle>
                  )}
                </g>
              );
            })}

            {/* Nodes */}
            {filteredNodes.map((node) => {
              const isSelected = selectedId === node.id;
              const rc = RISK_COLORS[node.risk];
              const isRoot = node.id === 'root';
              const radius = isRoot ? 26 : 20;

              return (
                <g
                  key={node.id}
                  transform={`translate(${node.x}, ${node.y})`}
                  onClick={() => setSelectedId(node.id)}
                  style={{ cursor: 'pointer' }}
                >
                  {/* Selection Ripple Ring */}
                  {isSelected && (
                    <circle
                      r={radius + 8}
                      fill="none"
                      stroke={rc.border}
                      strokeWidth={1.5}
                      strokeDasharray="3 3"
                      opacity={0.7}
                      className="mk-node-pulse"
                    />
                  )}

                  {/* Node Outer Circle */}
                  <circle
                    r={radius}
                    fill={isSelected ? rc.bg : '#FFFFFF'}
                    stroke={isSelected ? rc.border : 'rgba(15, 23, 42, 0.16)'}
                    strokeWidth={isSelected ? 2.5 : 1.5}
                    filter="drop-shadow(0 2px 5px rgba(15,23,42,0.08))"
                  />

                  {/* Internal Icon or Letter */}
                  {node.type === 'root' ? (
                    <Globe size={18} color="var(--mk-accent)" x={-9} y={-9} />
                  ) : node.type === 'vulnerability' ? (
                    <ShieldAlert size={15} color="#EF4444" x={-7.5} y={-7.5} />
                  ) : node.type === 'port' ? (
                    <Server size={14} color={rc.text} x={-7} y={-7} />
                  ) : (
                    <Network size={14} color="var(--mk-text)" x={-7} y={-7} />
                  )}

                  {/* Risk Badge Mini-Dot */}
                  <circle
                    cx={radius * 0.7}
                    cy={-radius * 0.7}
                    r={4}
                    fill={rc.dot}
                    stroke="#FFFFFF"
                    strokeWidth={1}
                  />

                  {/* Label Text below node */}
                  <text
                    y={radius + 14}
                    textAnchor="middle"
                    fill={isSelected ? 'var(--mk-text)' : 'var(--mk-text-muted)'}
                    fontSize={10}
                    fontWeight={isSelected ? 700 : 500}
                    fontFamily="var(--mk-font-sans)"
                  >
                    {node.label}
                  </text>
                </g>
              );
            })}
          </svg>

          {/* Hint Overlay */}
          <div style={{
            position: 'absolute', bottom: 10, left: 14,
            fontSize: 10, color: 'var(--mk-text-sub)', fontFamily: 'var(--mk-font-sans)',
            display: 'flex', alignItems: 'center', gap: 6,
          }}>
            <span style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--mk-success)' }} />
            <span>Real-time asset telemetry synchronized</span>
          </div>
        </div>

        {/* ── Right: Live Node Inspector Panel ── */}
        <div style={{
          padding: '24px 22px',
          background: 'var(--mk-bg-card)',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
        }}>
          <div>
            {/* Header info */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
              <span style={{
                fontFamily: 'var(--mk-font-sans)', fontSize: 10, fontWeight: 700,
                textTransform: 'uppercase', letterSpacing: '0.08em',
                padding: '2px 8px', borderRadius: 4,
                background: RISK_COLORS[selectedNode.risk].bg,
                color: RISK_COLORS[selectedNode.risk].text,
                border: `1px solid ${RISK_COLORS[selectedNode.risk].border}33`,
              }}>
                {selectedNode.risk} risk · {selectedNode.type}
              </span>

              <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                <span style={{ fontFamily: 'var(--mk-font-sans)', fontSize: 10, color: 'var(--mk-text-sub)' }}>
                  Security Score:
                </span>
                <span style={{
                  fontFamily: 'var(--mk-font-sans)', fontSize: 12, fontWeight: 800,
                  color: selectedNode.score >= 70 ? 'var(--mk-success)' : selectedNode.score >= 40 ? 'var(--mk-warning)' : 'var(--mk-red)',
                }}>
                  {selectedNode.score}/100
                </span>
              </div>
            </div>

            {/* Node Title & Subtitle */}
            <h4 style={{
              fontFamily: 'var(--mk-font-sans)', fontSize: 16, fontWeight: 700,
              color: 'var(--mk-text)', marginBottom: 4, lineHeight: 1.2,
            }}>
              {selectedNode.label}
            </h4>
            <div style={{
              fontFamily: 'var(--mk-font-mono)', fontSize: 11,
              color: 'var(--mk-text-sub)', marginBottom: 16,
            }}>
              {selectedNode.sublabel}
            </div>

            {/* Blast Radius Section */}
            <div style={{
              background: 'var(--mk-bg-elevated)',
              border: '1px solid var(--mk-border)',
              borderRadius: 8,
              padding: '12px 14px',
              marginBottom: 14,
            }}>
              <div style={{
                display: 'flex', alignItems: 'center', gap: 6,
                fontFamily: 'var(--mk-font-sans)', fontSize: 11, fontWeight: 700,
                color: 'var(--mk-text)', marginBottom: 6,
              }}>
                <AlertTriangle size={13} color={RISK_COLORS[selectedNode.risk].text} />
                <span>Blast Radius & Attack Path</span>
              </div>
              <p style={{
                fontFamily: 'var(--mk-font-sans)', fontSize: 12, lineHeight: 1.6,
                color: 'var(--mk-text-muted)', margin: 0,
              }}>
                {selectedNode.blastRadius}
              </p>
            </div>

            {/* AI Remediation Section */}
            <div style={{
              background: 'var(--mk-accent-dim)',
              border: '1px solid var(--mk-accent-border)',
              borderRadius: 8,
              padding: '12px 14px',
            }}>
              <div style={{
                display: 'flex', alignItems: 'center', gap: 6,
                fontFamily: 'var(--mk-font-sans)', fontSize: 11, fontWeight: 700,
                color: 'var(--mk-accent-text)', marginBottom: 6,
              }}>
                <Zap size={13} color="var(--mk-accent)" />
                <span>AI Automated Remediation</span>
              </div>
              <p style={{
                fontFamily: 'var(--mk-font-sans)', fontSize: 12, lineHeight: 1.6,
                color: 'var(--mk-text-muted)', margin: 0,
              }}>
                {selectedNode.remediation}
              </p>
            </div>
          </div>

          {/* Quick Technical Specs & Action */}
          <div style={{ marginTop: 20, paddingTop: 14, borderTop: '1px solid var(--mk-border-dim)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: 'var(--mk-text-sub)', marginBottom: 12 }}>
              <span>IP: <strong style={{ color: 'var(--mk-text)' }}>{selectedNode.details.ip || 'Inherited'}</strong></span>
              <span>CVSS: <strong style={{ color: selectedNode.details.cvss ? '#EF4444' : 'var(--mk-text)' }}>{selectedNode.details.cvss || 'N/A'}</strong></span>
            </div>

            <a
              href="/register"
              style={{
                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
                width: '100%', padding: '9px 14px', borderRadius: 6,
                background: 'var(--mk-accent)', color: '#fff',
                fontFamily: 'var(--mk-font-sans)', fontSize: 12, fontWeight: 600,
                textDecoration: 'none', boxShadow: '0 2px 8px rgba(99,102,241,0.25)',
              }}
            >
              <span>Explore your attack surface in graph</span>
              <ArrowRight size={13} />
            </a>
          </div>
        </div>
      </div>

      <style>{`
        @keyframes mk-pulse-ring {
          0% { transform: scale(1); opacity: 0.8; }
          50% { transform: scale(1.15); opacity: 0.3; }
          100% { transform: scale(1); opacity: 0.8; }
        }
        .mk-node-pulse {
          animation: mk-pulse-ring 2.5s ease-in-out infinite;
          transform-origin: center;
        }
        @media (max-width: 860px) {
          .mk-graph-split {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>
    </div>
  );
}
