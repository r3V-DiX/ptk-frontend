// src/components/ui/ptk/index.ts
// Enterprise Design System — barrel export
// Import CSS once at the app root: import '@/components/ui/ptk/ptk-ds.css'

// ── Tokens ────────────────────────────────────────────────────────────────────
export * from './tokens/index';

// ── Hooks ─────────────────────────────────────────────────────────────────────
export { useResizable } from './hooks/useResizable';

// ── Layout ────────────────────────────────────────────────────────────────────
export { AppPanel } from './layout/AppPanel';
export { SplitLayout, SplitHandle } from './layout/SplitLayout';
export { ResizablePanel, ResizeHandle } from './layout/ResizablePanel';

// ── Navigation ────────────────────────────────────────────────────────────────
export { SidebarSection } from './navigation/SidebarSection';
export { SectionTabs } from './navigation/SectionTabs';
export { Breadcrumb } from './navigation/Breadcrumb';
export { ViewSwitcher } from './navigation/ViewSwitcher';

// ── Panels ────────────────────────────────────────────────────────────────────
export { PropertyGrid } from './panels/PropertyGrid';
export { MetadataList } from './panels/MetadataList';

// ── Cards ─────────────────────────────────────────────────────────────────────
export { InfoCard } from './cards/InfoCard';
export { MetricCard } from './cards/MetricCard';

// ── Forms ─────────────────────────────────────────────────────────────────────
export { SearchBar } from './forms/SearchBar';
export { FilterBar } from './forms/FilterBar';

// ── Feedback ──────────────────────────────────────────────────────────────────
export { EmptyState } from './feedback/EmptyState';
export { LoadingState } from './feedback/LoadingState';
export { ErrorState } from './feedback/ErrorState';

// ── Typography / chrome ───────────────────────────────────────────────────────
export { PageHeader } from './typography/PageHeader';
export { SectionHeader } from './typography/SectionHeader';
export { Toolbar, ToolbarGroup, ToolbarSep, ActionBar } from './typography/Toolbar';
export { StickyHeader } from './typography/StickyHeader';

// ── Badges ────────────────────────────────────────────────────────────────────
export { RiskBadge } from './badges/RiskBadge';
export type { RiskLevel } from './badges/RiskBadge';
export { RoleBadge, PlanBadge } from './badges/OrgBadges';

// ── Org Primitives ────────────────────────────────────────────────────────────
export { OrgAvatar } from './OrgAvatar';

// ── Tables / Timeline ─────────────────────────────────────────────────────────
export { Timeline, TimelineItem } from './tables/TimelineItem';

// ── Overlays ──────────────────────────────────────────────────────────────────
export { ContextMenu } from './overlays/ContextMenu';
export { FloatingToolbar } from './overlays/FloatingToolbar';

// ── Editor ────────────────────────────────────────────────────────────────────
export { EditorCanvas } from './editor/EditorCanvas';
export { OutlinePanel } from './editor/OutlinePanel';
