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

export interface ChecksecItem {
  id: string;
  name: string;
  shortName: string;
  statusText: string;
  isPassed: boolean;
  statusType: 'success' | 'danger' | 'warning' | 'info';
  flag: string;
  summary: string;
  impact: string;
}

export function getChecksecDetails(m: FirmwareBinaryMitigation): ChecksecItem[] {
  const isPie = Boolean(m.pie && m.pie !== 'No' && m.pie !== 'No PIE');
  const isDso = Boolean(m.pie && (m.pie.includes('DSO') || m.pie.includes('Shared Object')));
  const isFullRelro = Boolean(m.relro && m.relro.toLowerCase().startsWith('full'));
  const isPartialRelro = Boolean(m.relro && m.relro.toLowerCase().startsWith('partial'));

  return [
    {
      id: 'canary',
      name: 'Stack Protection (Canary)',
      shortName: 'Canary',
      statusText: m.canary ? 'Guarded (__stack_chk_fail)' : 'Disabled (No Stack Protector)',
      isPassed: Boolean(m.canary),
      statusType: m.canary ? 'success' : 'danger',
      flag: '-fstack-protector-strong',
      summary: m.canary
        ? 'Stack frame guard canary is verified in symbol table.'
        : 'Binary compiled without stack canary instrumentation.',
      impact: m.canary
        ? 'Stack buffer overflows trigger immediate termination before returning, preventing control flow hijacking.'
        : 'Vulnerable to return address overwrite and deterministic Return-Oriented Programming (ROP) execution.',
    },
    {
      id: 'nx',
      name: 'Non-Executable Stack (NX / DEP)',
      shortName: 'NX / DEP',
      statusText: m.nx ? 'Enabled (PT_GNU_STACK RW-)' : 'Disabled (Executable Stack RWX)',
      isPassed: Boolean(m.nx),
      statusType: m.nx ? 'success' : 'danger',
      flag: '-Wl,-z,noexecstack',
      summary: m.nx
        ? 'Stack memory page mapped as non-executable (W^X).'
        : 'Stack program header contains PF_X permission flag.',
      impact: m.nx
        ? 'Prevents CPU from executing raw shellcode directly in stack memory buffers.'
        : 'Attackers can inject and execute arbitrary shellcode directly within stack memory buffers.',
    },
    {
      id: 'pie',
      name: 'Position Independent Executable (PIE)',
      shortName: 'PIE / ASLR',
      statusText: isPie ? (isDso ? 'Shared Library (DSO)' : 'Enabled (PIE ASLR)') : 'Disabled (Fixed Text Base)',
      isPassed: isPie,
      statusType: isPie ? 'success' : 'warning',
      flag: '-fPIE -pie',
      summary: isPie
        ? (isDso ? 'Dynamic shared library with relocatable symbol offsets.' : 'Binary compiled as position-independent executable.')
        : 'Binary linked with fixed virtual memory load address.',
      impact: isPie
        ? 'Binary code section is randomized at runtime by kernel ASLR, obstructing ROP gadget discovery.'
        : 'Fixed address mapping allows attackers to pre-compute gadget chains without needing an address leak.',
    },
    {
      id: 'relro',
      name: 'Relocation Read-Only (RELRO)',
      shortName: 'RELRO',
      statusText: isFullRelro ? 'Full RELRO (NOW)' : isPartialRelro ? 'Partial RELRO' : 'No RELRO (Writable GOT)',
      isPassed: isFullRelro,
      statusType: isFullRelro ? 'success' : isPartialRelro ? 'warning' : 'danger',
      flag: '-Wl,-z,relro,-z,now',
      summary: isFullRelro
        ? 'Global Offset Table (GOT) mapped read-only after link binding.'
        : isPartialRelro
        ? 'ELF sections reordered, but PLT/GOT remains writable at runtime.'
        : 'No relocation protection; GOT entries remain writable throughout execution.',
      impact: isFullRelro
        ? 'Defeats Global Offset Table overwrite techniques by enforcing write-protection at startup.'
        : 'Attackers can hijack control flow by overwriting unresolved or mutable GOT pointers.',
    },
    {
      id: 'fortify',
      name: 'Source Fortification (Fortify Source)',
      shortName: 'Fortify',
      statusText: m.fortify ? 'Protected (__*_chk linked)' : 'Disabled (_FORTIFY_SOURCE inactive)',
      isPassed: Boolean(m.fortify),
      statusType: m.fortify ? 'success' : 'danger',
      flag: '-D_FORTIFY_SOURCE=2',
      summary: m.fortify
        ? 'Compiler injected runtime buffer bounds checking wrappers (__memcpy_chk, __snprintf_chk).'
        : 'Standard unfortified libc memory and string functions linked.',
      impact: m.fortify
        ? 'Detects and aborts out-of-bounds memory copies and format string mismatches at runtime.'
        : 'Standard C library string/memory functions lack automated compile-time and runtime bounds checks.',
    },
    {
      id: 'rpath',
      name: 'Dynamic Search Path (RPATH / RUNPATH)',
      shortName: 'RPATH',
      statusText: m.rpath ? 'Configured (Inspect DT_RPATH)' : 'Clean (No Insecure RPATH)',
      isPassed: !m.rpath,
      statusType: m.rpath ? 'warning' : 'success',
      flag: 'None (avoid -Wl,-rpath)',
      summary: m.rpath
        ? 'Binary specifies custom dynamic library search path in DT_RPATH/DT_RUNPATH.'
        : 'No custom library load paths configured in ELF header.',
      impact: m.rpath
        ? 'If path points to relative (.) or writable directories, attackers can achieve local privilege escalation via DLL hijack.'
        : 'Standard trusted dynamic linker directories (/lib, /usr/lib) enforced.',
    },
  ];
}

export function getHardeningSummary(m: FirmwareBinaryMitigation) {
  let passed = 0;
  if (m.canary) passed += 1;
  if (m.nx) passed += 1;
  if (m.pie && m.pie !== 'No' && m.pie !== 'No PIE') passed += 1;
  if (m.relro && m.relro.toLowerCase().startsWith('full')) passed += 1;

  if (passed === 4) {
    return {
      passed,
      total: 4,
      label: 'Fully Hardened',
      badge: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30',
      description: 'All 4 standard compiler exploit mitigations are active.',
    };
  }
  if (passed >= 2) {
    return {
      passed,
      total: 4,
      label: `Partially Hardened (${passed}/4)`,
      badge: 'bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 border-indigo-500/30',
      description: `${passed} of 4 core mitigations enabled. Missing key defenses.`,
    };
  }
  return {
    passed,
    total: 4,
    label: `Unhardened (${passed}/4)`,
    badge: 'bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/30',
    description: 'Crucial memory corruption defenses are absent.',
  };
}

