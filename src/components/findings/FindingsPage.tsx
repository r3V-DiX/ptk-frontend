'use client';

import React from 'react';
import FindingsStatsBar from './FindingsStatsBar';
import FindingsFiltersBar from './FindingsFiltersBar';
import FindingInvestigation from './FindingInvestigation';
import FindingsTableList from './FindingsTableList';
import FindingsBatchDock from './FindingsBatchDock';
import FindingsShortcutsModal from './FindingsShortcutsModal';
import { useFindingsPageState } from './hooks/useFindingsPageState';

export default function FindingsPage() {
  const {
    selectedFinding,
    setSelectedFinding,
    activeTab,
    severity,
    toolFilter,
    targetFilter,
    search,
    filtersOpen,
    setFiltersOpen,
    allTools,
    allTargets,
    focusedIndex,
    setFocusedIndex,
    selectedIds,
    setSelectedIds,
    batchLoading,
    showShortcuts,
    setShowShortcuts,
    findings,
    loading,
    findingsError,
    total,
    totalPages,
    page,
    goToPage,
    fetchFindings,
    handleTabChange,
    handleSeverityChange,
    handleToolChange,
    handleTargetChange,
    handleSearch,
    handleStatusChange,
    handleFindingUpdate,
    hasActiveFilters,
    clearAll,
    handleExport,
    toggleSelectFinding,
    selectAll,
    handleBatchStatus,
  } = useFindingsPageState();

  const showInvestigation = selectedFinding !== null;

  return (
    <div
      style={{
        height: 'calc(100vh - var(--topnav-height, 64px))',
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
        background: 'var(--bg-base)',
        fontFamily: 'var(--font-sans)',
        margin: 'calc(-1 * var(--page-padding-x))',
      }}
    >
      <h1
        style={{
          position: 'absolute',
          width: 1,
          height: 1,
          padding: 0,
          margin: -1,
          overflow: 'hidden',
          clip: 'rect(0,0,0,0)',
          whiteSpace: 'nowrap',
          border: 0,
        }}
      >
        Findings Investigation Center
      </h1>

      <FindingsStatsBar
        findings={findings}
        total={total}
        search={search}
        filtersOpen={filtersOpen}
        onSearchChange={handleSearch}
        onToggleFilters={() => setFiltersOpen((v) => !v)}
        onExport={handleExport}
      />

      <FindingsFiltersBar
        activeTab={activeTab}
        severity={severity}
        toolFilter={toolFilter}
        targetFilter={targetFilter}
        allTools={allTools}
        allTargets={allTargets}
        hasActiveFilters={hasActiveFilters}
        activeCount={total}
        filtersOpen={filtersOpen}
        onTabChange={handleTabChange}
        onSeverityChange={handleSeverityChange}
        onToolChange={handleToolChange}
        onTargetChange={handleTargetChange}
        onClearAll={clearAll}
      />

      {/* ── Workspace body ── */}
      <div style={{ flex: 1, display: 'flex', overflow: 'hidden', minHeight: 0 }}>
        <FindingsTableList
          findings={findings}
          loading={loading}
          findingsError={findingsError}
          hasActiveFilters={hasActiveFilters}
          selectedFinding={selectedFinding}
          selectedIds={selectedIds}
          focusedIndex={focusedIndex}
          showInvestigation={showInvestigation}
          page={page}
          totalPages={totalPages}
          onSelectAll={selectAll}
          onToggleSelectFinding={toggleSelectFinding}
          onRowClick={(globalIdx, finding) => {
            setFocusedIndex(globalIdx);
            setSelectedFinding((prev) => (prev?.id === finding.id ? null : finding));
          }}
          onRetry={fetchFindings}
          onClearAll={clearAll}
          onPrevPage={() => goToPage(page - 1)}
          onNextPage={() => goToPage(page + 1)}
        />

        {/* ── Center: Investigation panel ── */}
        {showInvestigation && (
          <div
            style={{
              flex: '1 1 0',
              minWidth: 0,
              overflowY: 'auto',
              display: 'flex',
              flexDirection: 'column',
              background: 'var(--bg-base)',
            }}
          >
            <FindingInvestigation
              finding={selectedFinding!}
              onClose={() => setSelectedFinding(null)}
              onStatusChange={handleStatusChange}
              onFindingUpdate={handleFindingUpdate}
            />
          </div>
        )}
      </div>

      {/* ── Floating Batch Action Dock ── */}
      <FindingsBatchDock
        selectedCount={selectedIds.size}
        batchLoading={batchLoading}
        onBatchStatus={handleBatchStatus}
        onExport={handleExport}
        onClearSelection={() => setSelectedIds(new Set())}
      />

      {/* ── Keyboard Shortcuts Modal ── */}
      {showShortcuts && (
        <FindingsShortcutsModal onClose={() => setShowShortcuts(false)} />
      )}

      <style>{`
        .findings-ghost-btn:hover { background: var(--bg-elevated) !important; color: var(--text-primary) !important; border-color: var(--border-strong) !important; }
        .findings-search-input:focus { border-color: var(--accent-primary) !important; }
        .findings-row:hover { background: var(--bg-elevated) !important; }
        .findings-row:hover .findings-row-accent { opacity: 1 !important; }
        .findings-row--active:hover { background: var(--accent-subtle) !important; }

        @media (max-width: 1199px) { .finv-right-panel { display: none !important; } }
        @media (max-width: 767px) {
          .findings-tbl-hdr { grid-template-columns: 24px 1fr 80px 72px 58px !important; padding: 0 12px !important; }
          .findings-tbl-row { grid-template-columns: 24px 1fr 80px 72px 58px !important; padding: 0 12px !important; }
          .ftbl-col-target { display: none !important; }
          .ftbl-col-tool { display: none !important; }
          .findings-list-pane--split { flex: 0 0 280px !important; }
        }
        @media (max-width: 479px) {
          .ftbl-col-cvss { display: none !important; }
          .findings-tab-bar { padding: 0 12px !important; }
        }
      `}</style>
    </div>
  );
}
