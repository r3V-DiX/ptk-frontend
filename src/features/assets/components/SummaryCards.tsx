// src/features/assets/components/SummaryCards.tsx
// Summary cards with key metrics

'use client';

import { AlertTriangle, Shield, Activity, Clock } from 'lucide-react';

interface SummaryCardsProps {
  totalAssets: number;
  criticalAssets: number;
  highAssets: number;
  averageRiskScore: number;
  lastScanTime: string | null;
}

export function SummaryCards({
  totalAssets,
  criticalAssets,
  highAssets,
  averageRiskScore,
  lastScanTime,
}: SummaryCardsProps) {
  const cards = [
    {
      title: 'Total Assets',
      value: totalAssets,
      icon: <Shield size={18} strokeWidth={2} style={{ color: 'var(--accent-primary)' }} />,
      bgColor: 'var(--accent-primary-muted)',
      borderColor: 'var(--accent-primary)',
    },
    {
      title: 'Critical',
      value: criticalAssets,
      icon: <AlertTriangle size={18} strokeWidth={2} style={{ color: 'var(--sev-critical)' }} />,
      bgColor: 'var(--sev-critical-bg)',
      borderColor: 'var(--sev-critical)',
    },
    {
      title: 'High',
      value: highAssets,
      icon: <AlertTriangle size={18} strokeWidth={2} style={{ color: 'var(--sev-high)' }} />,
      bgColor: 'var(--sev-high-bg)',
      borderColor: 'var(--sev-high)',
    },
    {
      title: 'Avg Risk Score',
      value: Math.round(averageRiskScore),
      icon: <Activity size={18} strokeWidth={2} style={{ color: getRiskColor(averageRiskScore) }} />,
      bgColor: getRiskBg(averageRiskScore),
      borderColor: getRiskBorder(averageRiskScore),
    },
    {
      title: 'Last Scanned',
      value: lastScanTime || 'Never',
      icon: <Clock size={18} strokeWidth={2} style={{ color: 'var(--text-muted)' }} />,
      bgColor: 'var(--bg-elevated)',
      borderColor: 'var(--border-default)',
    },
  ];

  return (
    <div style={{
      display: 'grid',
      gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
      gap: 12,
      padding: '16px 24px',
      backgroundColor: 'var(--bg-primary)',
      borderBottom: '1px solid var(--border-default)',
    }}>
      {cards.map((card, index) => (
        <div
          key={index}
          style={{
            padding: '14px 16px',
            backgroundColor: 'var(--bg-elevated)',
            border: '1px solid var(--border-default)',
            borderRadius: 'var(--radius-md)',
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            transition: 'all 0.12s',
            cursor: 'default',
          }}
          onMouseEnter={e => {
            e.currentTarget.style.borderColor = card.borderColor;
            e.currentTarget.style.boxShadow = `0 0 0 1px ${card.borderColor}`;
          }}
          onMouseLeave={e => {
            e.currentTarget.style.borderColor = 'var(--border-default)';
            e.currentTarget.style.boxShadow = 'none';
          }}
        >
          <div style={{
            width: 36, height: 36, borderRadius: 'var(--radius-sm)',
            backgroundColor: card.bgColor,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            flexShrink: 0,
          }}>
            {card.icon}
          </div>
          <div style={{ minWidth: 0 }}>
            <div style={{
              fontSize: 10, fontWeight: 500, color: 'var(--text-muted)',
              fontFamily: 'var(--font-sans)', textTransform: 'uppercase',
              letterSpacing: '0.05em',
            }}>
              {card.title}
            </div>
            <div style={{
              fontSize: 20, fontWeight: 600, color: 'var(--text-primary)',
              fontFamily: 'var(--font-sans)', lineHeight: 1.2,
              marginTop: 2,
            }}>
              {typeof card.value === 'number' ? card.value.toLocaleString() : card.value}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

function getRiskColor(score: number) {
  if (score >= 80) return 'var(--sev-critical)';
  if (score >= 60) return 'var(--sev-high)';
  if (score >= 40) return 'var(--sev-medium)';
  if (score >= 20) return 'var(--sev-low)';
  return 'var(--sev-info)';
}

function getRiskBg(score: number) {
  if (score >= 80) return 'var(--sev-critical-bg)';
  if (score >= 60) return 'var(--sev-high-bg)';
  if (score >= 40) return 'var(--sev-medium-bg)';
  if (score >= 20) return 'var(--sev-low-bg)';
  return 'var(--sev-info-bg)';
}

function getRiskBorder(score: number) {
  if (score >= 80) return 'var(--sev-critical-border)';
  if (score >= 60) return 'var(--sev-high-border)';
  if (score >= 40) return 'var(--sev-medium-border)';
  if (score >= 20) return 'var(--sev-low-border)';
  return 'var(--sev-info-border)';
}