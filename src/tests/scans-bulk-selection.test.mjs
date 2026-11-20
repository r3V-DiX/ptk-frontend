// Path: src/tests/scans-bulk-selection.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('scans-shared exports TABLE_COLS and TABLE_SELECT_COLS with matching dimensions', () => {
  const content = readFileSync('src/features/scans/components/scans-shared.ts', 'utf-8');
  assert.ok(content.includes('export const TABLE_COLS ='));
  assert.ok(content.includes('export const TABLE_SELECT_COLS ='));
  assert.ok(content.includes('40px minmax(180px, 1.2fr)'));
});

test('ScanBadges exports ScanCheckbox component with indeterminate and accessibility support', () => {
  const content = readFileSync('src/features/scans/components/ScanBadges.tsx', 'utf-8');
  assert.ok(content.includes('export function ScanCheckbox('));
  assert.ok(content.includes('indeterminate'));
  assert.ok(content.includes('aria-label={label}'));
  assert.ok(content.includes('type="checkbox"'));
});

test('ScansFilterToolbar includes Select button above table', () => {
  const content = readFileSync('src/app/dashboard/scans/scans-filter-toolbar.tsx', 'utf-8');
  assert.ok(content.includes('isSelectionMode?: boolean;'));
  assert.ok(content.includes('onToggleSelectionMode?: () => void;'));
  assert.ok(content.includes('CheckSquare'));
  assert.ok(content.includes('Select Scans'));
  assert.ok(content.includes("isSelectionMode ? 'Cancel' : 'Select'"));
});

test('ScansTableContainer renders Bulk Selection Bar, count display, Delete Selected, and Cancel Selection', () => {
  const content = readFileSync('src/app/dashboard/scans/scans-table-container.tsx', 'utf-8');
  // Checkbox & Select All / Deselect All
  assert.ok(content.includes('isSelectionMode &&'));
  assert.ok(content.includes('ScanCheckbox'));
  assert.ok(content.includes("allSelected ? 'Deselect All' : 'Select All'"));
  // Record count display
  assert.ok(content.includes('selectedCount'));
  assert.ok(content.includes('selected'));
  // Delete Selected action
  assert.ok(content.includes('Delete Selected'));
  assert.ok(content.includes('onDeleteSelected'));
  // Cancel Selection action
  assert.ok(content.includes('Cancel Selection'));
  assert.ok(content.includes('onCancelSelection'));
  // Header with checkbox column
  assert.ok(content.includes('TABLE_SELECT_COLS'));
});

test('ScanRow supports isSelectionMode, isSelected, and onToggleSelect for both Bulk and Single rows', () => {
  const content = readFileSync('src/features/scans/components/ScanRow.tsx', 'utf-8');
  assert.ok(content.includes('isSelectionMode?: boolean;'));
  assert.ok(content.includes('isSelected?:      boolean;'));
  assert.ok(content.includes('onToggleSelect?:  (key: string) => void;'));
  // Checkbox presence
  assert.ok(content.includes('<ScanCheckbox'));
  // Selection mode conditional columns
  assert.ok(content.includes('isSelectionMode ? TABLE_SELECT_COLS : TABLE_COLS'));
  // Row click toggles selection when in selection mode, pushes href when not
  assert.ok(content.includes('isSelectionMode ? onToggleSelect?.(item.key) : router.push(href)'));
  // Normal hover delete button preserved when not in selection mode
  assert.ok(content.includes('!isSelectionMode && hovered && deleteBtn'));
});

test('use-scans-selection hook provides all selection and deletion controls', () => {
  const content = readFileSync('src/app/dashboard/scans/use-scans-selection.ts', 'utf-8');
  assert.ok(content.includes('export function useScansSelection'));
  assert.ok(content.includes('isSelectionMode'));
  assert.ok(content.includes('selectedKeys'));
  assert.ok(content.includes('toggleSelectAll'));
  assert.ok(content.includes('cancelSelection'));
  assert.ok(content.includes('confirmDeleteSelected'));
  assert.ok(content.includes('bulkScansAPI.delete'));
  assert.ok(content.includes("ptkClient.delete(`/api/v2/scans/${item.single.id}`)"));
  assert.ok(content.includes('fetchInitial()'));
});

test('ScansPage wires up selection and confirmation modal with selected record count', () => {
  const content = readFileSync('src/app/dashboard/scans/page.tsx', 'utf-8');
  assert.ok(content.includes('useScansSelection'));
  assert.ok(content.includes('ActionConfirmModal'));
  assert.ok(content.includes('isSelectionMode={selection.isSelectionMode}'));
  assert.ok(content.includes('onToggleSelectionMode={selection.toggleSelectionMode}'));
  assert.ok(content.includes('onDeleteSelected={selection.promptDeleteSelected}'));
  assert.ok(content.includes('onCancelSelection={selection.cancelSelection}'));
  assert.ok(content.includes('selection.selectedCount'));
});
