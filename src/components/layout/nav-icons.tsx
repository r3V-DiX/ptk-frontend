import type { ReactNode } from 'react';
import {
  SquaresFour,
  Buildings,
  Crosshair,
  Pulse,
  ListBullets,
  Stack,
  CalendarCheck,
  Cpu,
  Robot,
  Wrench,
  Warning,
  Brain,
  Bug,
  ShareNetwork,
  ChartBar,
  ShieldCheck,
} from '@phosphor-icons/react';
import type { NavIconKey, NavLinkConfig } from './nav-config';
import type { NavItem } from './Sidebar-nav';

const ICON_SIZE = 18;

const ICONS: Record<NavIconKey, ReactNode> = {
  dashboard:    <SquaresFour size={ICON_SIZE} weight="regular" />,
  organization: <Buildings   size={ICON_SIZE} weight="regular" />,
  targets:      <Crosshair   size={ICON_SIZE} weight="regular" />,
  scans:        <Pulse       size={ICON_SIZE} weight="regular" />,
  allScans:     <ListBullets size={ICON_SIZE} weight="regular" />,
  bulkScans:    <Stack       size={ICON_SIZE} weight="regular" />,
  scheduled:    <CalendarCheck size={ICON_SIZE} weight="regular" />,
  aiPentest:    <Robot       size={ICON_SIZE} weight="regular" />,
  firmware:     <Cpu         size={ICON_SIZE} weight="regular" />,
  tools:        <Wrench      size={ICON_SIZE} weight="regular" />,
  findings:     <Warning     size={ICON_SIZE} weight="regular" />,
  intelligence: <Brain       size={ICON_SIZE} weight="regular" />,
  exploits:     <Bug         size={ICON_SIZE} weight="regular" />,
  threatGraph:  <ShareNetwork size={ICON_SIZE} weight="regular" />,
  pqc:          <ShieldCheck size={ICON_SIZE} weight="regular" />,
  reports:      <ChartBar    size={ICON_SIZE} weight="regular" />,
};

export function navIcon(key: NavIconKey): ReactNode {
  return ICONS[key];
}

/** Config link → the render-level item NavLink expects. */
export function toNavItem(link: Pick<NavLinkConfig, 'href' | 'label' | 'icon' | 'exact' | 'tour'>): NavItem {
  return { href: link.href, label: link.label, exact: link.exact, icon: navIcon(link.icon), tour: link.tour };
}
