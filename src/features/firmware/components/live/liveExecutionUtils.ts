import {
  Cpu,
  Activity,
  Layers,
  ShieldCheck,
  Key,
  Package,
} from 'lucide-react';
import type { FirmwareAudit } from '../../types';

export const STAGES = [
  {
    id: 1,
    shortName: 'INGEST',
    name: 'Ingestion & Integrity',
    desc: 'Verify file headers, magic bytes & calculate SHA-256 checksum',
    icon: Cpu,
    targetPct: 10,
    accentColor: 'indigo',
  },
  {
    id: 2,
    shortName: 'ENTROPY',
    name: 'Shannon Entropy Mapping',
    desc: 'Calculate 1024-byte block entropy curves across binary offsets',
    icon: Activity,
    targetPct: 25,
    accentColor: 'violet',
  },
  {
    id: 3,
    shortName: 'ROOTFS',
    name: 'Filesystem Decompression',
    desc: 'Unpack SquashFS / CramFS / JFFS2 tree into isolated sandbox',
    icon: Layers,
    targetPct: 45,
    accentColor: 'blue',
  },
  {
    id: 4,
    shortName: 'CHECKSEC',
    name: 'Checksec ELF Mitigations',
    desc: 'Audit compiled binaries for NX/DEP, PIE, Stack Canaries, and RELRO',
    icon: ShieldCheck,
    targetPct: 60,
    accentColor: 'emerald',
  },
  {
    id: 5,
    shortName: 'SECRETS',
    name: 'Secret & Credential Hunter',
    desc: 'Scan scripts, configs, and shadow files for leaked keys and passwords',
    icon: Key,
    targetPct: 75,
    accentColor: 'rose',
  },
  {
    id: 6,
    shortName: 'SBOM/RISK',
    name: 'SBOM & Composite Risk Scoring',
    desc: 'Parse package manifests, correlate CVEs, and compute CVSS risk',
    icon: Package,
    targetPct: 100,
    accentColor: 'amber',
  },
];

export function getStageStatus(stage: (typeof STAGES)[0], audit: FirmwareAudit | null, progress: number): 'completed' | 'active' | 'pending' | 'failed' {
  if (audit?.status === 'completed') return 'completed';
  if (audit?.status === 'failed') return 'failed';

  if (progress >= stage.targetPct) {
    return 'completed';
  }
  const prevStageTarget = stage.id === 1 ? 0 : STAGES[stage.id - 2].targetPct;
  if (progress > prevStageTarget && progress < stage.targetPct) {
    return 'active';
  }
  if (stage.id === 1 && progress <= 10) return 'active';
  return 'pending';
}
