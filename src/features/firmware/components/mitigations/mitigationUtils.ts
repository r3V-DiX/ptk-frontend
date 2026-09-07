import type { FirmwareBinaryMitigation } from '../../types';

export interface MitigationStats {
  total: number;
  canaryPass: number;
  nxPass: number;
  piePass: number;
  fullHardened: number;
  totalUnsafeCalls: number;
  binariesWithUnsafeCalls: number;
  avgSafetyScore: number;
}

export function computeMitigationStats(mitigations: FirmwareBinaryMitigation[]): MitigationStats {
  const total = mitigations.length;
  if (total === 0) {
    return {
      total: 0,
      canaryPass: 0,
      nxPass: 0,
      piePass: 0,
      fullHardened: 0,
      totalUnsafeCalls: 0,
      binariesWithUnsafeCalls: 0,
      avgSafetyScore: 0,
    };
  }
  const canaryPass = mitigations.filter((m) => m.canary).length;
  const nxPass = mitigations.filter((m) => m.nx).length;
  const piePass = mitigations.filter((m) => m.pie && m.pie !== 'No' && m.pie !== 'No PIE').length;
  const fullHardened = mitigations.filter(
    (m) => m.canary && m.nx && (m.pie === 'PIE Enabled' || m.pie === 'DSO / Shared Object')
  ).length;

  let totalUnsafeCalls = 0;
  let binariesWithUnsafeCalls = 0;
  let sumSafetyScore = 0;

  mitigations.forEach((m) => {
    const calls =
      m.unsafe_calls_count ||
      (m.dangerous_functions ? m.dangerous_functions.reduce((acc, f) => acc + f.count, 0) : 0);
    totalUnsafeCalls += calls;
    if (calls > 0) binariesWithUnsafeCalls += 1;
    sumSafetyScore += m.memory_safety_score || 0;
  });

  const avgSafetyScore = Math.round(sumSafetyScore / Math.max(1, total));

  return {
    total,
    canaryPass,
    nxPass,
    piePass,
    fullHardened,
    totalUnsafeCalls,
    binariesWithUnsafeCalls,
    avgSafetyScore,
  };
}

export function getSafetyScoreBadge(score: number = 0) {
  if (score >= 75) {
    return {
      label: 'Critical Hazard',
      bg: 'bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/30',
      bar: 'bg-rose-500',
    };
  }
  if (score >= 50) {
    return {
      label: 'High Risk',
      bg: 'bg-orange-500/15 text-orange-600 dark:text-orange-400 border-orange-500/30',
      bar: 'bg-orange-500',
    };
  }
  if (score >= 25) {
    return {
      label: 'Moderate Risk',
      bg: 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30',
      bar: 'bg-amber-500',
    };
  }
  return {
    label: 'Safe Baseline',
    bg: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20',
    bar: 'bg-emerald-500',
  };
}
