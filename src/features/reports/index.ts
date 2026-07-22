// src/features/reports/index.ts
export type { ReportDocument, ReportSection, ReportBranding, ReportAISummary, ReportTemplateId, ReportStatus, BuilderTab, SeverityCount, ChartSeries } from './types';
export { DEFAULT_BRANDING } from './types';
export { REPORT_TEMPLATES, ALL_SECTIONS, buildSections, templateToSections, getTemplate } from './templates';
export { createReport, loadAllDrafts, saveDraft, deleteDraft, loadDraft } from './store';
export { useReportBuilder } from './hooks/useReportBuilder';
export { SeverityDonut, SeverityBars, SeverityLegend, RiskGauge, SeriesBarChart, SEV_COLORS } from './charts/ReportCharts';
export { ReportTemplateGrid } from './components/ReportTemplateGrid';
export { SectionSidebar } from './components/SectionSidebar';
export { BrandingPanel } from './components/BrandingPanel';
export { AIWriterPanel } from './components/AIWriterPanel';
export { LivePreview } from './components/LivePreview';
export { ReportExportPanel } from './components/ReportExportPanel';
