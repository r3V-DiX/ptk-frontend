/**
 * CVSS v3.1 Base Score Calculator & Vector Parser
 * Reference: https://www.first.org/cvss/v3.1/specification-document
 * Complies with FIRST.org standards and ptk-backend/app/services/cvss_service.py
 */

export type SeverityRating = 'None' | 'Low' | 'Medium' | 'High' | 'Critical';

export interface CvssMetrics {
  AV: 'N' | 'A' | 'L' | 'P';
  AC: 'L' | 'H';
  PR: 'N' | 'L' | 'H';
  UI: 'N' | 'R';
  S: 'U' | 'C';
  C: 'H' | 'L' | 'N';
  I: 'H' | 'L' | 'N';
  A: 'H' | 'L' | 'N';
}

export interface MetricOption<T extends string> {
  value: T;
  label: string;
  description: string;
  shortDesc?: string;
}

export interface MetricDefinition<K extends keyof CvssMetrics> {
  key: K;
  name: string;
  category: 'Exploitability' | 'Scope' | 'Impact';
  description: string;
  options: MetricOption<CvssMetrics[K]>[];
}

export const METRIC_DEFINITIONS: { [K in keyof CvssMetrics]: MetricDefinition<K> } = {
  AV: {
    key: 'AV',
    name: 'Attack Vector',
    category: 'Exploitability',
    description: 'Reflects the context by which vulnerability exploitation is possible.',
    options: [
      { value: 'N', label: 'Network', description: 'Remotely exploitable from across the internet without physical or adjacent access.', shortDesc: 'Internet / Remote' },
      { value: 'A', label: 'Adjacent', description: 'Requires access to the local subnet or network broadcast domain.', shortDesc: 'Local Subnet' },
      { value: 'L', label: 'Local', description: 'Requires local access or user interaction like running a downloaded file.', shortDesc: 'Local System' },
      { value: 'P', label: 'Physical', description: 'Requires direct physical touch to the hardware, port, or console.', shortDesc: 'Physical Device' },
    ],
  },
  AC: {
    key: 'AC',
    name: 'Attack Complexity',
    category: 'Exploitability',
    description: 'Describes the conditions beyond the attacker’s control that must exist to exploit the vulnerability.',
    options: [
      { value: 'L', label: 'Low', description: 'Specialized access conditions or extenuating circumstances do not exist.', shortDesc: 'Trivial / Repeatable' },
      { value: 'H', label: 'High', description: 'Successful attack depends on conditions beyond attacker control (e.g. race condition).', shortDesc: 'Complex Conditions' },
    ],
  },
  PR: {
    key: 'PR',
    name: 'Privileges Required',
    category: 'Exploitability',
    description: 'The level of privileges an attacker must possess before exploiting the vulnerability.',
    options: [
      { value: 'N', label: 'None', description: 'No authorization or credentials required prior to attack.', shortDesc: 'Unauthenticated' },
      { value: 'L', label: 'Low', description: 'Requires basic user privileges (e.g., standard authenticated member).', shortDesc: 'Standard User' },
      { value: 'H', label: 'High', description: 'Requires administrative, root, or elevated system privileges.', shortDesc: 'Admin / Root' },
    ],
  },
  UI: {
    key: 'UI',
    name: 'User Interaction',
    category: 'Exploitability',
    description: 'Captures the requirement for a human user other than the attacker to participate in the compromise.',
    options: [
      { value: 'N', label: 'None', description: 'The vulnerability can be exploited without any human interaction.', shortDesc: 'Zero Interaction' },
      { value: 'R', label: 'Required', description: 'A user must take action (e.g., click link, open malicious document).', shortDesc: 'Victim Must Click' },
    ],
  },
  S: {
    key: 'S',
    name: 'Scope',
    category: 'Scope',
    description: 'Captures whether an exploited vulnerability affects components beyond its security authority.',
    options: [
      { value: 'U', label: 'Unchanged', description: 'An exploited component can only affect resources managed by the same authority.', shortDesc: 'Same Component' },
      { value: 'C', label: 'Changed', description: 'An attacker can impact resources managed by different security authorities (e.g. VM escape, XSS).', shortDesc: 'Cross-Boundary Impact' },
    ],
  },
  C: {
    key: 'C',
    name: 'Confidentiality Impact',
    category: 'Impact',
    description: 'Measures the impact to the confidentiality of the information resources managed by the component.',
    options: [
      { value: 'H', label: 'High', description: 'Total loss of confidentiality, resulting in all internal data being disclosed.', shortDesc: 'Total Data Breach' },
      { value: 'L', label: 'Low', description: 'Considerable access restriction, but some data disclosure is possible.', shortDesc: 'Partial Disclosure' },
      { value: 'N', label: 'None', description: 'No loss of confidentiality within the impacted component.', shortDesc: 'No Data Leak' },
    ],
  },
  I: {
    key: 'I',
    name: 'Integrity Impact',
    category: 'Impact',
    description: 'Measures the impact to the trustworthiness and veracity of information resources.',
    options: [
      { value: 'H', label: 'High', description: 'Total compromise of system integrity; arbitrary file or database modification.', shortDesc: 'Total Modification' },
      { value: 'L', label: 'Low', description: 'Modification of data is possible, but attacker does not have control over consequences.', shortDesc: 'Partial Modification' },
      { value: 'N', label: 'None', description: 'There is no loss of integrity within the impacted component.', shortDesc: 'No Modification' },
    ],
  },
  A: {
    key: 'A',
    name: 'Availability Impact',
    category: 'Impact',
    description: 'Measures the impact to the availability of the impacted component or system uptime.',
    options: [
      { value: 'H', label: 'High', description: 'Total loss of availability, resulting in persistent downtime or resource depletion.', shortDesc: 'Total Outage' },
      { value: 'L', label: 'Low', description: 'Reduced performance or interruptions, but core services remain operational.', shortDesc: 'Intermittent Lag' },
      { value: 'N', label: 'None', description: 'There is no impact to availability within the impacted component.', shortDesc: 'Zero Downtime' },
    ],
  },
};

// ── Metric Weights ────────────────────────────────────────────────────────────
const AV_WEIGHTS: Record<CvssMetrics['AV'], number> = { N: 0.85, A: 0.62, L: 0.55, P: 0.20 };
const AC_WEIGHTS: Record<CvssMetrics['AC'], number> = { L: 0.77, H: 0.44 };
const PR_WEIGHTS_U: Record<CvssMetrics['PR'], number> = { N: 0.85, L: 0.62, H: 0.27 };
const PR_WEIGHTS_C: Record<CvssMetrics['PR'], number> = { N: 0.85, L: 0.68, H: 0.50 };
const UI_WEIGHTS: Record<CvssMetrics['UI'], number> = { N: 0.85, R: 0.62 };
const CIA_WEIGHTS: Record<'H' | 'L' | 'N', number> = { H: 0.56, L: 0.22, N: 0.00 };

/**
 * CVSS spec-mandated "roundup" (FIRST.org Appendix A).
 * Handles IEEE-754 precision drift by rounding to 5 decimal places before ceiling.
 */
export function roundup(input: number): number {
  if (isNaN(input) || !isFinite(input) || input <= 0) return 0.0;
  const intInput = Math.round(input * 100000);
  if (intInput % 10000 === 0) {
    return intInput / 100000;
  } else {
    return (Math.floor(intInput / 10000) + 1) / 10;
  }
}

export interface CvssCalculationResult {
  baseScore: number;
  severity: SeverityRating;
  impactSubScore: number;
  exploitabilitySubScore: number;
  vectorString: string;
  metrics: CvssMetrics;
  color: string;
  bgColor: string;
  borderColor: string;
}

export const DEFAULT_CVSS_METRICS: CvssMetrics = {
  AV: 'N',
  AC: 'L',
  PR: 'N',
  UI: 'N',
  S: 'U',
  C: 'H',
  I: 'H',
  A: 'H',
};

export function getSeverityRating(score: number): SeverityRating {
  if (score >= 9.0) return 'Critical';
  if (score >= 7.0) return 'High';
  if (score >= 4.0) return 'Medium';
  if (score > 0.0) return 'Low';
  return 'None';
}

export function getSeverityColors(severity: SeverityRating): { color: string; bgColor: string; borderColor: string } {
  switch (severity) {
    case 'Critical':
      return { color: '#DC2626', bgColor: '#FEF2F2', borderColor: '#FCA5A5' };
    case 'High':
      return { color: '#EA580C', bgColor: '#FFF7ED', borderColor: '#FDBA74' };
    case 'Medium':
      return { color: '#D97706', bgColor: '#FFFBEB', borderColor: '#FDE68A' };
    case 'Low':
      return { color: '#2563EB', bgColor: '#EFF6FF', borderColor: '#BFDBFE' };
    case 'None':
    default:
      return { color: '#4B5563', bgColor: '#F3F4F6', borderColor: '#E5E7EB' };
  }
}

/**
 * Calculates CVSS v3.1 base score, sub-scores, and generates vector string.
 */
export function calculateCvssV3(metrics: CvssMetrics): CvssCalculationResult {
  const { AV, AC, PR, UI, S, C, I, A } = metrics;

  const avWeight = AV_WEIGHTS[AV] ?? 0.85;
  const acWeight = AC_WEIGHTS[AC] ?? 0.77;
  const prWeight = S === 'C' ? (PR_WEIGHTS_C[PR] ?? 0.85) : (PR_WEIGHTS_U[PR] ?? 0.85);
  const uiWeight = UI_WEIGHTS[UI] ?? 0.85;

  const cWeight = CIA_WEIGHTS[C] ?? 0.0;
  const iWeight = CIA_WEIGHTS[I] ?? 0.0;
  const aWeight = CIA_WEIGHTS[A] ?? 0.0;

  // Impact Sub-Score (ISS)
  const iss = 1.0 - ((1.0 - cWeight) * (1.0 - iWeight) * (1.0 - aWeight));

  let impact: number;
  if (S === 'U') {
    impact = 6.42 * iss;
  } else {
    impact = 7.52 * (iss - 0.029) - 3.25 * Math.pow(iss - 0.02, 15);
  }

  const exploitability = 8.22 * avWeight * acWeight * prWeight * uiWeight;

  let baseScore = 0.0;
  if (impact > 0) {
    if (S === 'U') {
      baseScore = roundup(Math.min(impact + exploitability, 10.0));
    } else {
      baseScore = roundup(Math.min(1.08 * (impact + exploitability), 10.0));
    }
  }

  // Bound to 0.0 - 10.0
  if (isNaN(baseScore) || baseScore < 0) baseScore = 0.0;
  if (baseScore > 10.0) baseScore = 10.0;

  const severity = getSeverityRating(baseScore);
  const colors = getSeverityColors(severity);

  const vectorString = `CVSS:3.1/AV:${AV}/AC:${AC}/PR:${PR}/UI:${UI}/S:${S}/C:${C}/I:${I}/A:${A}`;

  return {
    baseScore,
    severity,
    impactSubScore: Math.round(impact * 10) / 10,
    exploitabilitySubScore: Math.round(exploitability * 10) / 10,
    vectorString,
    metrics,
    ...colors,
  };
}

/**
 * Parses a raw CVSS vector string e.g. "CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:U/C:H/I:H/A:H"
 * Robust against URL wrappers, surrounding quotes, markdown, and lowercase input.
 * Returns parsed CvssMetrics or null if invalid.
 */
export function parseCvssVector(vector: string): CvssMetrics | null {
  try {
    if (!vector || typeof vector !== 'string') return null;

    let clean = vector.trim().replace(/^[`"'\s]+|[`"'\s;,]+$/g, '');
    try {
      if (clean.includes('%')) {
        clean = decodeURIComponent(clean);
      }
    } catch {
      // Ignore URI decode errors and proceed with raw string
    }

    // Extract vector substring if inside URL or preceded by label
    const cvssIndex = clean.search(/CVSS:3\.[01]\//i);
    if (cvssIndex !== -1) {
      clean = clean.substring(cvssIndex);
    }

    if (clean.toUpperCase().startsWith('CVSS:3.1/') || clean.toUpperCase().startsWith('CVSS:3.0/')) {
      clean = clean.substring(clean.indexOf('/') + 1);
    } else if (clean.toUpperCase().startsWith('3.1/') || clean.toUpperCase().startsWith('3.0/')) {
      clean = clean.substring(clean.indexOf('/') + 1);
    }

    const segments = clean.split('/');
    const map: Partial<Record<keyof CvssMetrics, string>> = {};

    for (const seg of segments) {
      const [k, v] = seg.split(':');
      if (k && v) {
        map[k.toUpperCase() as keyof CvssMetrics] = v.toUpperCase();
      }
    }

    const validKeys: (keyof CvssMetrics)[] = ['AV', 'AC', 'PR', 'UI', 'S', 'C', 'I', 'A'];
    for (const key of validKeys) {
      if (!map[key]) return null;
    }

    // Validate enum values to prevent NaN in weights
    const AV = map.AV as CvssMetrics['AV'];
    const AC = map.AC as CvssMetrics['AC'];
    const PR = map.PR as CvssMetrics['PR'];
    const UI = map.UI as CvssMetrics['UI'];
    const S = map.S as CvssMetrics['S'];
    const C = map.C as CvssMetrics['C'];
    const I = map.I as CvssMetrics['I'];
    const A = map.A as CvssMetrics['A'];

    if (!['N', 'A', 'L', 'P'].includes(AV)) return null;
    if (!['L', 'H'].includes(AC)) return null;
    if (!['N', 'L', 'H'].includes(PR)) return null;
    if (!['N', 'R'].includes(UI)) return null;
    if (!['U', 'C'].includes(S)) return null;
    if (!['H', 'L', 'N'].includes(C)) return null;
    if (!['H', 'L', 'N'].includes(I)) return null;
    if (!['H', 'L', 'N'].includes(A)) return null;

    return { AV, AC, PR, UI, S, C, I, A };
  } catch {
    return null;
  }
}

