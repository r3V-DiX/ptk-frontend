// src/features/assets/table/TablePagination.tsx
// Pagination component for the assets table

'use client';

import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from 'lucide-react';

interface TablePaginationProps {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  onPageSizeChange: (size: number) => void;
}

export function TablePagination({
  page,
  pageSize,
  total,
  totalPages,
  onPageChange,
  onPageSizeChange,
}: TablePaginationProps) {
  const pageSizes = [10, 25, 50, 100];

  const start = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const end = Math.min(page * pageSize, total);

  return (
    <div
      className="asset-table-pagination"
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 12,
        padding: '10px 14px',
        borderTop: '1px solid var(--border-default)',
        backgroundColor: 'var(--bg-elevated)',
        flexShrink: 0,
        flexWrap: 'wrap',
      }}
    >
      {/* Items per page */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <label
          htmlFor="page-size"
          style={{ fontSize: 12, color: 'var(--text-muted)', fontFamily: 'var(--font-sans)' }}
        >
          Show
        </label>
        <select
          id="page-size"
          value={pageSize}
          onChange={e => onPageSizeChange(Number(e.target.value))}
          style={{
            height: 32, padding: '0 28px 0 10px', fontSize: 12,
            fontFamily: 'var(--font-sans)', appearance: 'none',
            backgroundColor: 'var(--bg-primary)',
            border: '1px solid var(--border-default)',
            borderRadius: 'var(--radius-sm)', color: 'var(--text-primary)',
            cursor: 'pointer',
          }}
        >
          {pageSizes.map(size => (
            <option key={size} value={size}>
              {size} / page
            </option>
          ))}
        </select>
      </div>

      {/* Range info */}
      <div style={{
        fontSize: 12, color: 'var(--text-muted)', fontFamily: 'var(--font-sans)',
        flex: 1, textAlign: 'center',
      }}>
        {total > 0 ? `${start}–${end} of ${total}` : 'No assets'}
      </div>

      {/* Page controls */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
        <button
          onClick={() => onPageChange(1)}
          disabled={page === 1}
          aria-label="First page"
          style={{
            padding: '6px', display: 'flex', alignItems: 'center', justifyContent: 'center',
            background: 'none', border: '1px solid var(--border-default)',
            borderRadius: 'var(--radius-sm)', cursor: page === 1 ? 'not-allowed' : 'pointer',
            color: page === 1 ? 'var(--text-muted)' : 'var(--text-secondary)',
            opacity: page === 1 ? 0.5 : 1, transition: 'all 0.12s',
          }}
        >
          <ChevronsLeft size={14} />
        </button>
        <button
          onClick={() => onPageChange(page - 1)}
          disabled={page === 1}
          aria-label="Previous page"
          style={{
            padding: '6px', display: 'flex', alignItems: 'center', justifyContent: 'center',
            background: 'none', border: '1px solid var(--border-default)',
            borderRadius: 'var(--radius-sm)', cursor: page === 1 ? 'not-allowed' : 'pointer',
            color: page === 1 ? 'var(--text-muted)' : 'var(--text-secondary)',
            opacity: page === 1 ? 0.5 : 1, transition: 'all 0.12s',
          }}
        >
          <ChevronLeft size={14} />
        </button>

        {/* Page numbers */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          {getPageNumbers(page, totalPages).map(p => (
            <button
              key={p}
              onClick={() => onPageChange(typeof p === 'number' ? p : page)}
              disabled={typeof p !== 'number'}
              aria-label={typeof p === 'number' ? `Page ${p}` : 'More pages'}
              aria-current={p === page ? 'page' : undefined}
              style={{
                minWidth: 32, height: 32, display: 'flex', alignItems: 'center', justifyContent: 'center',
                padding: '0 8px', fontSize: 12, fontWeight: p === page ? 600 : 500,
                fontFamily: 'var(--font-sans)',
                color: p === page ? 'var(--text-inverse)' : 'var(--text-secondary)',
                backgroundColor: p === page ? 'var(--accent-primary)' : 'transparent',
                border: `1px solid ${p === page ? 'var(--accent-primary)' : 'transparent'}`,
                borderRadius: 'var(--radius-sm)',
                cursor: typeof p === 'number' ? 'pointer' : 'default',
                transition: 'all 0.12s',
              }}
            >
              {typeof p === 'number' ? p : '…'}
            </button>
          ))}
        </div>

        <button
          onClick={() => onPageChange(page + 1)}
          disabled={page === totalPages}
          aria-label="Next page"
          style={{
            padding: '6px', display: 'flex', alignItems: 'center', justifyContent: 'center',
            background: 'none', border: '1px solid var(--border-default)',
            borderRadius: 'var(--radius-sm)', cursor: page === totalPages ? 'not-allowed' : 'pointer',
            color: page === totalPages ? 'var(--text-muted)' : 'var(--text-secondary)',
            opacity: page === totalPages ? 0.5 : 1, transition: 'all 0.12s',
          }}
        >
          <ChevronRight size={14} />
        </button>
        <button
          onClick={() => onPageChange(totalPages)}
          disabled={page === totalPages}
          aria-label="Last page"
          style={{
            padding: '6px', display: 'flex', alignItems: 'center', justifyContent: 'center',
            background: 'none', border: '1px solid var(--border-default)',
            borderRadius: 'var(--radius-sm)', cursor: page === totalPages ? 'not-allowed' : 'pointer',
            color: page === totalPages ? 'var(--text-muted)' : 'var(--text-secondary)',
            opacity: page === totalPages ? 0.5 : 1, transition: 'all 0.12s',
          }}
        >
          <ChevronsRight size={14} />
        </button>
      </div>
    </div>
  );
}

function getPageNumbers(current: number, total: number): (number | 'ellipsis')[] {
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }

  const pages: (number | 'ellipsis')[] = [1];

  if (current > 4) {
    pages.push('ellipsis');
  }

  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);

  for (let i = start; i <= end; i++) {
    pages.push(i);
  }

  if (current < total - 3) {
    pages.push('ellipsis');
  }

  pages.push(total);

  return pages;
}