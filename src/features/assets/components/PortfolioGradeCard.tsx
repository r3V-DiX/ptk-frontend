// src/features/assets/components/PortfolioGradeCard.tsx
// Portfolio grade card with circular progress indicator

'use client';

interface PortfolioGradeCardProps {
  grade: 'A' | 'B' | 'C' | 'D' | 'F';
  score: number;
  totalAssets: number;
  atRiskAssets: number;
  trend?: 'improving' | 'declining' | 'stable';
}

export function PortfolioGradeCard({
  grade,
  score,
  totalAssets,
  atRiskAssets,
  trend = 'stable',
}: PortfolioGradeCardProps) {
  const gradeColor = getGradeColor(grade);
  const gradeBg = getGradeBg(grade);
  const gradeBorder = getGradeBorder(grade);
  const circumference = 2 * Math.PI * 54; // radius 54
  const offset = circumference * (1 - score / 100);

  const trendIcons = {
    improving: <TrendingUp size={14} strokeWidth={2} style={{ color: 'var(--status-success)' }} />,
    declining: <TrendingDown size={14} strokeWidth={2} style={{ color: 'var(--sev-critical)' }} />,
    stable: <Minus size={14} strokeWidth={2} style={{ color: 'var(--text-muted)' }} />,
  };

  const trendLabels = {
    improving: 'Improving',
    declining: 'Declining',
    stable: 'Stable',
  };

  const trendColors = {
    improving: 'var(--status-success)',
    declining: 'var(--sev-critical)',
    stable: 'var(--text-muted)',
  };

  return (
    <div style={{
      padding: '20px 24px',
      backgroundColor: 'var(--bg-primary)',
      borderBottom: '1px solid var(--border-default)',
    }}>
      <div style={{
        display: 'grid',
        gridTemplateColumns: '140px 1fr',
        gap: 24,
        alignItems: 'center',
        maxWidth: 900,
      }}>
        {/* Circular progress */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
          <div style={{ position: 'relative', width: 120, height: 120 }}>
            <svg width="120" height="120" style={{ transform: 'rotate(-90deg)' }}>
              {/* Background circle */}
              <circle
                cx="60" cy="60" r="54"
                fill="none"
                stroke="var(--border-subtle)"
                strokeWidth="12"
              />
              {/* Progress circle */}
              <circle
                cx="60" cy="60" r="54"
                fill="none"
                stroke={gradeColor}
                strokeWidth="12"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={offset}
                style={{ transition: 'stroke-dashoffset 0.5s ease-out' }}
              />
            </svg>
            <div style={{
              position: 'absolute', inset: 0,
              display: 'flex', flexDirection: 'column',
              alignItems: 'center', justifyContent: 'center', gap: 2,
            }}>
              <span style={{
                fontSize: 36, fontWeight: 700, color: gradeColor,
                fontFamily: 'var(--font-sans)', lineHeight: 1,
              }}>
                {grade}
              </span>
              <span style={{
                fontSize: 11, color: 'var(--text-muted)',
                fontFamily: 'var(--font-sans)',
              }}>
                Portfolio Grade
              </span>
            </div>
          </div>
        </div>

        {/* Stats and details */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {/* Score and trend */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
            <div>
              <div style={{
                fontSize: 10, fontWeight: 500, color: 'var(--text-muted)',
                fontFamily: 'var(--font-sans)', textTransform: 'uppercase',
                letterSpacing: '0.05em',
              }}>
                Risk Score
              </div>
              <div style={{
                fontSize: 28, fontWeight: 700, color: 'var(--text-primary)',
                fontFamily: 'var(--font-sans)', lineHeight: 1,
              }}>
                {score}/100
              </div>
            </div>
            <div style={{
              display: 'flex', alignItems: 'center', gap: 6,
              padding: '6px 12px', backgroundColor: gradeBg,
              border: `1px solid ${gradeBorder}`, borderRadius: 'var(--radius-full)',
            }}>
              {trendIcons[trend]}
              <span style={{
                fontSize: 11, fontWeight: 500, color: trendColors[trend],
                fontFamily: 'var(--font-sans)',
              }}>
                {trendLabels[trend]}
              </span>
            </div>
          </div>

          {/* Asset breakdown */}
          <div style={{
            display: 'flex', alignItems: 'center', gap: 24,
            padding: '12px 0', borderTop: '1px solid var(--border-subtle)',
            borderBottom: '1px solid var(--border-subtle)',
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <div style={{
                width: 8, height: 8, borderRadius: '50%',
                backgroundColor: 'var(--sev-critical)',
              }} />
              <div>
                <div style={{
                  fontSize: 16, fontWeight: 600, color: 'var(--sev-critical)',
                  fontFamily: 'var(--font-sans)', lineHeight: 1,
                }}>
                  {atRiskAssets}
                </div>
                <div style={{
                  fontSize: 11, color: 'var(--text-muted)',
                  fontFamily: 'var(--font-sans)',
                }}>
                  At Risk (C+H)
                </div>
              </div>
            </div>
            <div style={{ width: 1, height: 32, backgroundColor: 'var(--border-subtle)' }} />
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <div style={{
                width: 8, height: 8, borderRadius: '50%',
                backgroundColor: 'var(--accent-primary)',
              }} />
              <div>
                <div style={{
                  fontSize: 16, fontWeight: 600, color: 'var(--accent-primary)',
                  fontFamily: 'var(--font-sans)', lineHeight: 1,
                }}>
                  {totalAssets}
                </div>
                <div style={{
                  fontSize: 11, color: 'var(--text-muted)',
                  fontFamily: 'var(--font-sans)',
                }}>
                  Total Assets
                </div>
              </div>
            </div>
            <div style={{ width: 1, height: 32, backgroundColor: 'var(--border-subtle)' }} />
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <div style={{
                width: 8, height: 8, borderRadius: '50%',
                backgroundColor: 'var(--status-success)',
              }} />
              <div>
                <div style={{
                  fontSize: 16, fontWeight: 600, color: 'var(--status-success)',
                  fontFamily: 'var(--font-sans)', lineHeight: 1,
                }}>
                  {totalAssets - atRiskAssets}
                </div>
                <div style={{
                  fontSize: 11, color: 'var(--text-muted)',
                  fontFamily: 'var(--font-sans)',
                }}>
                  Healthy
                </div>
              </div>
            </div>
          </div>

          {/* Grade legend */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
            {(['A', 'B', 'C', 'D', 'F'] as const).map(g => (
              <div
                key={g}
                style={{
                  display: 'flex', alignItems: 'center', gap: 6,
                  padding: '4px 10px', borderRadius: 'var(--radius-sm)',
                  backgroundColor: g === grade ? getGradeBg(g) : 'transparent',
                  border: g === grade ? `1px solid ${getGradeBorder(g)}` : '1px solid var(--border-subtle)',
                }}
              >
                <span style={{
                  fontSize: 12, fontWeight: g === grade ? 700 : 500,
                  color: g === grade ? getGradeColor(g) : 'var(--text-muted)',
                  fontFamily: 'var(--font-sans)',
                }}>
                  {g}
                </span>
                <span style={{
                  fontSize: 10, color: 'var(--text-muted)',
                  fontFamily: 'var(--font-sans)',
                }}>
                  {getGradeRange(g)}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function getGradeColor(grade: string) {
  switch (grade) {
    case 'A': return 'var(--status-success)';
    case 'B': return 'var(--sev-low)';
    case 'C': return 'var(--sev-medium)';
    case 'D': return 'var(--sev-high)';
    case 'F': return 'var(--sev-critical)';
    default: return 'var(--text-muted)';
  }
}

function getGradeBg(grade: string) {
  switch (grade) {
    case 'A': return 'var(--status-success-bg)';
    case 'B': return 'var(--sev-low-bg)';
    case 'C': return 'var(--sev-medium-bg)';
    case 'D': return 'var(--sev-high-bg)';
    case 'F': return 'var(--sev-critical-bg)';
    default: return 'var(--bg-elevated)';
  }
}

function getGradeBorder(grade: string) {
  switch (grade) {
    case 'A': return 'var(--status-success-border)';
    case 'B': return 'var(--sev-low-border)';
    case 'C': return 'var(--sev-medium-border)';
    case 'D': return 'var(--sev-high-border)';
    case 'F': return 'var(--sev-critical-border)';
    default: return 'var(--border-default)';
  }
}

function getGradeRange(grade: string) {
  switch (grade) {
    case 'A': return '0–20';
    case 'B': return '21–40';
    case 'C': return '41–60';
    case 'D': return '61–80';
    case 'F': return '81–100';
    default: return '';
  }
}

// Import icons
import { TrendingUp, TrendingDown, Minus } from 'lucide-react';