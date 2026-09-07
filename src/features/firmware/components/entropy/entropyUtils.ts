import {
  HardDrive,
  Cpu,
  Sparkles,
  Archive,
  FileCode,
  Shield,
  Layers,
} from 'lucide-react';

export function formatHexAddress(offset: number): string {
  return '0x' + Math.max(0, offset).toString(16).toUpperCase().padStart(8, '0');
}

export function formatHumanBytes(bytes: number): string {
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }
  if (bytes >= 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }
  return `${bytes} B`;
}

export function getPartitionColor(type?: string): {
  bg: string;
  border: string;
  text: string;
  badge: string;
  svgFill: string;
} {
  switch (type) {
    case 'filesystem':
      return {
        bg: 'bg-cyan-500/10',
        border: 'border-cyan-500/30',
        text: 'text-cyan-400',
        badge: 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40',
        svgFill: 'rgba(6, 182, 212, 0.12)',
      };
    case 'kernel':
      return {
        bg: 'bg-amber-500/10',
        border: 'border-amber-500/30',
        text: 'text-amber-400',
        badge: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
        svgFill: 'rgba(245, 158, 11, 0.12)',
      };
    case 'bootloader':
      return {
        bg: 'bg-violet-500/10',
        border: 'border-violet-500/30',
        text: 'text-violet-400',
        badge: 'bg-violet-500/20 text-violet-300 border-violet-500/40',
        svgFill: 'rgba(139, 92, 246, 0.12)',
      };
    case 'compressed':
      return {
        bg: 'bg-rose-500/10',
        border: 'border-rose-500/30',
        text: 'text-rose-400',
        badge: 'bg-rose-500/20 text-rose-300 border-rose-500/40',
        svgFill: 'rgba(244, 63, 94, 0.12)',
      };
    case 'archive':
      return {
        bg: 'bg-indigo-500/10',
        border: 'border-indigo-500/30',
        text: 'text-indigo-400',
        badge: 'bg-indigo-500/20 text-indigo-300 border-indigo-500/40',
        svgFill: 'rgba(99, 102, 241, 0.12)',
      };
    case 'device_tree':
      return {
        bg: 'bg-emerald-500/10',
        border: 'border-emerald-500/30',
        text: 'text-emerald-400',
        badge: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
        svgFill: 'rgba(16, 185, 129, 0.12)',
      };
    default:
      return {
        bg: 'bg-blue-500/10',
        border: 'border-blue-500/30',
        text: 'text-blue-400',
        badge: 'bg-blue-500/20 text-blue-300 border-blue-500/40',
        svgFill: 'rgba(59, 130, 246, 0.10)',
      };
  }
}

export function getPartitionIcon(type?: string) {
  switch (type) {
    case 'filesystem':
      return HardDrive;
    case 'kernel':
      return Cpu;
    case 'bootloader':
      return Sparkles;
    case 'compressed':
    case 'archive':
      return Archive;
    case 'device_tree':
    case 'executable':
      return FileCode;
    case 'security':
      return Shield;
    default:
      return Layers;
  }
}
