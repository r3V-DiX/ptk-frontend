// src/components/foundation/layout/index.ts
// F1 Layout Foundation — barrel.
//
// PageHeader / PageToolbar are re-exported from the ptk design
// system (not reimplemented) so every page composes from one chrome
// vocabulary. PageLayout/PageContent/PageSection/PageGrid/PageCard/
// PageContainer are foundation-owned composites.

// ── Foundation-owned composites ────────────────────────────────
export { PageLayout } from './PageLayout';
export { PageContainer, type PageContainerSize } from './PageContainer';
export { PageContent } from './PageContent';
export { PageSection } from './PageSection';
export { PageGrid } from './PageGrid';
export { PageCard } from './PageCard';

// ── Re-exported ptk chrome (canonical, not duplicated) ─────────
export { PageHeader } from '@/components/ui/ptk';
export { Toolbar as PageToolbar } from '@/components/ui/ptk';
export { ToolbarGroup as PageToolbarGroup } from '@/components/ui/ptk';
export { ToolbarSep as PageToolbarSep } from '@/components/ui/ptk';
export { ActionBar as PageActionBar } from '@/components/ui/ptk';
export { SectionHeader } from '@/components/ui/ptk';
