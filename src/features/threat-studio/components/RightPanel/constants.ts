export const STRIDE_CATEGORIES = [
  'All',
  'Spoofing',
  'Tampering',
  'Repudiation',
  'Information Disclosure',
  'Denial of Service',
  'Elevation of Privilege',
] as const;

export type RightPanelTab = 'register' | 'attack_paths' | 'not_tested';
