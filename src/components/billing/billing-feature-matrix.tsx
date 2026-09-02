'use client';
// src/components/billing/billing-feature-matrix.tsx
// Authoritative Pentoolkit V2 Feature Comparison Matrix

import React, { useState } from 'react';
import { CaretDown, CaretRight, Check, X, Shield } from '@phosphor-icons/react';

interface BillingFeatureMatrixProps {
  isOrgWorkspace: boolean;
}

export function BillingFeatureMatrix({ isOrgWorkspace }: BillingFeatureMatrixProps) {
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({
    scanners: true,
    capacity: true,
    intelligence: true,
    security: false,
  });

  const toggleSection = (key: string) => {
    setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const sections = [
    {
      key: 'scanners',
      title: 'Security Scanner Engines & Toolchains',
      rows: [
        { name: 'Core Port & Service Discovery (Port Scanner)', free: true, pro: true, biz: true, ent: true },
        { name: 'Vulnerability Scanning (Vulnerability Scanner)', free: true, pro: true, biz: true, ent: true },
        { name: 'Web Server Misconfiguration Audit (Web Scanner)', free: true, pro: true, biz: true, ent: true },
        { name: 'SSL/TLS Cipher Audit (SSL/TLS Scanner)', free: true, pro: true, biz: true, ent: true },
        { name: 'CMS & WordPress Scanner Engine', free: false, pro: true, biz: true, ent: true },
        { name: 'Subdomain Attack Surface Discovery (Subdomain Scanner)', free: false, pro: true, biz: true, ent: true },
        { name: 'Custom Tool Chains & Private Runners', free: false, free_val: '—', pro: false, pro_val: '—', biz: 'Add-on', ent: 'Dedicated' },
      ],
    },
    {
      key: 'capacity',
      title: 'Scan Quotas & Asset Capacity',
      rows: [
        { name: 'Daily Scan Executions', free: '3 / day', pro: '20 / day', biz: '50 / day', ent: 'Unlimited' },
        { name: 'Monthly Scan Pool', free: '20 / mo', pro: '500 / mo', biz: '1,000 / mo', ent: 'Unlimited' },
        { name: 'Target Inventory Slots', free: '2 targets', pro: '25 targets', biz: '50 targets', ent: 'Unlimited' },
        { name: 'Concurrent Scan Executions', free: '1 scan', pro: '3 scans', biz: '10 scans', ent: 'Unlimited' },
        { name: 'Automated Scan Scheduling (Cron)', free: false, pro: true, biz: true, ent: true },
      ],
    },
    {
      key: 'intelligence',
      title: 'Reporting, AI Insights & Compliance',
      rows: [
        { name: 'Interactive Live HTML Reports', free: true, pro: true, biz: true, ent: true },
        { name: 'Executive PDF Audit Reports', free: false, pro: true, biz: true, ent: true },
        { name: 'CSV & JSON Telemetry Data Export', free: true, pro: true, biz: true, ent: true },
        { name: 'AI Findings Remediation Guidance', free: false, pro: true, biz: true, ent: true },
        { name: 'Threat Graph & Attack Surface Map', free: false, pro: true, biz: true, ent: true },
      ],
    },
    {
      key: 'security',
      title: 'Team Collaboration & Governance',
      rows: [
        { name: 'Workspace Member Seats', free: '1 seat', pro: '1 seat', biz: '5 seats', ent: 'Unlimited' },
        { name: 'Role-Based Access Control (RBAC)', free: false, pro: false, biz: true, ent: true },
        { name: 'DPDP Act 2023 Compliance Center', free: true, pro: true, biz: true, ent: true },
        { name: 'SAML 2.0 / Okta SSO & SCIM Sync', free: false, pro: false, biz: false, ent: true },
        { name: 'Dedicated Security Architect SLA', free: 'Community', pro: 'Priority Email', biz: 'Business SLA', ent: '24/7 Dedicated' },
      ],
    },
  ];

  return (
    <div className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] p-6 sm:p-7 shadow-xs space-y-5">
      <div>
        <h2 className="text-base font-bold text-[var(--text-primary)] m-0 flex items-center gap-2">
          <Shield size={18} className="text-indigo-400" />
          <span>Complete Feature &amp; Capability Matrix</span>
        </h2>
        <p className="text-xs text-[var(--text-muted)] mt-1 m-0">
          Compare specifications and entitlements across all subscription tiers
        </p>
      </div>

      <div className="space-y-4">
        {sections.map((sec) => (
          <div
            key={sec.key}
            className="rounded-xl border border-[var(--border-default)] overflow-hidden bg-[var(--bg-card)]"
          >
            <button
              type="button"
              onClick={() => toggleSection(sec.key)}
              className="w-full p-4 bg-[var(--bg-elevated)] flex items-center justify-between text-left cursor-pointer border-none"
            >
              <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-primary)]">
                {sec.title}
              </span>
              {openSections[sec.key] ? (
                <CaretDown size={16} className="text-[var(--text-muted)]" />
              ) : (
                <CaretRight size={16} className="text-[var(--text-muted)]" />
              )}
            </button>

            {openSections[sec.key] && (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-[var(--border-subtle)] text-[11px] font-bold text-[var(--text-muted)]">
                      <th className="p-3.5 pl-4 w-1/3">Feature</th>
                      <th className="p-3.5 text-center">Free Plan</th>
                      <th className="p-3.5 text-center">Pentoolkit Pro</th>
                      <th className="p-3.5 text-center">Pentoolkit SMB</th>
                      <th className="p-3.5 text-center pr-4">Pentoolkit Enterprise</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-subtle)]">
                    {sec.rows.map((r, rIdx) => (
                      <tr key={rIdx} className="hover:bg-[var(--bg-elevated)]/50 transition-colors">
                        <td className="p-3.5 pl-4 font-medium text-[var(--text-primary)]">{r.name}</td>
                        <td className="p-3.5 text-center font-mono">
                          {typeof r.free === 'boolean' ? (
                            r.free ? (
                              <Check size={16} className="text-emerald-400 mx-auto" weight="bold" />
                            ) : (
                              <span className="text-[var(--text-muted)]">—</span>
                            )
                          ) : (
                            <span className="text-[var(--text-secondary)]">{r.free}</span>
                          )}
                        </td>
                        <td className="p-3.5 text-center font-mono">
                          {typeof r.pro === 'boolean' ? (
                            r.pro ? (
                              <Check size={16} className="text-emerald-400 mx-auto" weight="bold" />
                            ) : (
                              <span className="text-[var(--text-muted)]">—</span>
                            )
                          ) : (
                            <span className="font-bold text-indigo-400">{r.pro}</span>
                          )}
                        </td>
                        <td className="p-3.5 text-center font-mono">
                          {typeof r.biz === 'boolean' ? (
                            r.biz ? (
                              <Check size={16} className="text-emerald-400 mx-auto" weight="bold" />
                            ) : (
                              <span className="text-[var(--text-muted)]">—</span>
                            )
                          ) : (
                            <span className="font-bold text-[var(--text-primary)]">{r.biz}</span>
                          )}
                        </td>
                        <td className="p-3.5 text-center pr-4 font-mono">
                          {typeof r.ent === 'boolean' ? (
                            r.ent ? (
                              <Check size={16} className="text-emerald-400 mx-auto" weight="bold" />
                            ) : (
                              <span className="text-[var(--text-muted)]">—</span>
                            )
                          ) : (
                            <span className="font-bold text-violet-400">{r.ent}</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
