// Path: src/components/new-scan/components/ScopeIntelligence.tsx
// Exact Scope Intelligence panel matching pentoolkit-target-scope.html

'use client';

import React from 'react';
import { ScopeMap, type ScopeMapItem } from './ScopeMap';
import { cn } from '@/lib/cn';

export interface ScopeIntelligenceProps {
  status: 'empty' | 'validating' | 'ready' | 'error' | 'need2';
  items: ScopeMapItem[];
  totalCount: number;
  validCount: number;
  invalidCount: number;
  isValidating: boolean;
  isScheduled: boolean;
  typeCounts: {
    Domain: number;
    IP: number;
    CIDR: number;
    URL: number;
  };
}

const TY = ['Domain', 'IP', 'CIDR', 'URL'];
const OP = [1, 0.7, 0.45, 0.25];

export function ScopeIntelligence({
  status,
  items,
  totalCount,
  validCount,
  invalidCount,
  isValidating,
  isScheduled,
  typeCounts,
}: ScopeIntelligenceProps) {
  const bad = invalidCount;
  const n = totalCount;

  const MS: Record<string, [string, string, string]> = {
    empty: [
      'Waiting',
      'No targets yet',
      'Add a domain, IP address, CIDR range or URL to begin.',
    ],
    validating: [
      'Validating',
      'Validating scope',
      'Checking target formats and duplicates.',
    ],
    ready: [
      'Validated',
      'Scope validated',
      `${n} target${n > 1 ? 's' : ''} ready for scan profiling.`,
    ],
    error: [
      'Attention',
      'Needs attention',
      n > 500
        ? 'Bulk scans support up to 500 targets.'
        : `${bad} invalid target${bad > 1 ? 's' : ''}. Fix or remove them to continue.`,
    ],
    need2: [
      'Add more',
      'Bulk needs 2 or more targets',
      'Add another target, or switch to Single Target.',
    ],
  };

  const currentMS = MS[status] || MS.empty;
  const validRatio = totalCount > 0 ? validCount / totalCount : 0;

  return (
    <aside
      className={cn('card rv', isValidating && 'busy')}
      id="R"
      data-s={status}
    >
      <div className="ch" style={{ marginBottom: '14px' }}>
        <div className="ttl">
          <span className="gi">
            <svg className="ico" viewBox="0 0 24 24">
              <path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z" />
            </svg>
          </span>
          <div>
            <h2>Scope Intelligence</h2>
            <p>Live pre-flight readiness</p>
          </div>
        </div>
        <span className="rp" id="pill">
          <i />
          <span>{currentMS[0]}</span>
        </span>
      </div>

      <ScopeMap
        items={items}
        status={status}
        isValidating={isValidating}
        isScheduled={isScheduled}
        totalCount={totalCount}
        validRatio={validRatio}
      />

      <div className="sec">
        <h4>Detected asset types</h4>
        <div className="tb" id="tb">
          {TY.map((t, i) => (
            <i
              key={t}
              style={{
                flexGrow: typeCounts[t as keyof typeof typeCounts] || 0,
                opacity: OP[i],
              }}
            />
          ))}
        </div>
        <div className="lg" id="lg">
          {TY.map((t, i) => {
            const count = typeCounts[t as keyof typeof typeCounts] || 0;
            return (
              <div key={t} className={count ? '' : 'z'}>
                <i style={{ opacity: OP[i] }} />
                {t}
                <b>{count}</b>
              </div>
            );
          })}
        </div>
      </div>

      <div className="sec">
        <div className="sc" id="sc">
          <span className="gi">
            <svg className="ico" viewBox="0 0 24 24">
              <path d="M5 12l5 5L19 7" />
            </svg>
          </span>
          <div>
            <b id="scT">{currentMS[1]}</b>
            <span id="scD">{currentMS[2]}</span>
          </div>
        </div>
      </div>

      <div className="sec">
        <h4>Assessment boundaries</h4>
        <ul className="bd">
          <li style={{ '--d': '.5s' } as React.CSSProperties}>
            <svg className="ico" viewBox="0 0 24 24">
              <rect x="5" y="11" width="14" height="9" rx="2" />
              <path d="M8 11V8a4 4 0 0 1 8 0v3" />
            </svg>
            Strict in-scope assessment only
          </li>
          <li style={{ '--d': '.6s' } as React.CSSProperties}>
            <svg className="ico" viewBox="0 0 24 24">
              <circle cx="12" cy="12" r="9" />
              <path d="M3 12h18M12 3a14 14 0 0 1 0 18" />
            </svg>
            Non-destructive discovery by default
          </li>
          <li style={{ '--d': '.7s' } as React.CSSProperties}>
            <svg className="ico" viewBox="0 0 24 24">
              <path d="M3 12h4l3-8 4 16 3-8h4" />
            </svg>
            Real-time audit logging &amp; telemetry
          </li>
        </ul>
      </div>
    </aside>
  );
}

export default ScopeIntelligence;
