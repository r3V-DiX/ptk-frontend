/**
 * Utility formatters and archetype mappings for Threat Studio.
 */

import React from 'react';
import {
  Globe,
  Cloud,
  Cpu,
  Network,
  Layers,
  type LucideIcon,
} from 'lucide-react';

export interface ArchetypeMeta {
  label: string;
  icon: LucideIcon;
  description: string;
}

export function formatArchetype(archetype: string | null | undefined): ArchetypeMeta {
  const norm = String(archetype || '').trim().toLowerCase();

  switch (norm) {
    case 'three_tier_web':
    case 'three-tier-web':
      return {
        label: 'Three-Tier Web',
        icon: Globe,
        description: 'Web frontend, API application tier, and database/cache stores.',
      };
    case 'cloud_native_microservices':
    case 'cloud-native-microservices':
    case 'microservices':
      return {
        label: 'Cloud-Native Microservices',
        icon: Cloud,
        description: 'API gateway, containerized services, and cloud data stores.',
      };
    case 'iot_embedded_device':
    case 'iot-embedded-device':
    case 'iot':
      return {
        label: 'IoT & Embedded Device',
        icon: Cpu,
        description: 'Edge hardware, local radio/bus interfaces, and firmware.',
      };
    case 'enterprise_corporate_ad':
    case 'enterprise-corporate-ad':
    case 'active_directory':
      return {
        label: 'Enterprise Corporate AD',
        icon: Network,
        description: 'Identity directory, workstations, domain controllers, and SaaS.',
      };
    default:
      return {
        label: archetype ? archetype.replace(/[_-]/g, ' ') : 'Architecture',
        icon: Layers,
        description: 'Custom architecture threat model.',
      };
  }
}

export function timeAgo(isoString: string | null | undefined): string {
  if (!isoString) return 'recently';
  try {
    const date = new Date(isoString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    if (diffMs < 0) return 'just now';

    const diffMins = Math.floor(diffMs / 60000);
    if (diffMins < 1) return 'just now';
    if (diffMins < 60) return `${diffMins}m ago`;

    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return `${diffHours}h ago`;

    const diffDays = Math.floor(diffHours / 24);
    if (diffDays === 1) return 'yesterday';
    if (diffDays < 30) return `${diffDays}d ago`;

    const diffMonths = Math.floor(diffDays / 30);
    if (diffMonths < 12) return `${diffMonths}mo ago`;

    return `${Math.floor(diffMonths / 12)}y ago`;
  } catch {
    return 'recently';
  }
}
