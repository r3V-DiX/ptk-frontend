'use client';

/**
 * src/components/ui/Table.tsx
 *
 * Enterprise semantic Table primitives with WAI-ARIA support, sticky headers,
 * hover states, and pagination controls.
 */

import React from 'react';
import { CaretDown, CaretUp, CaretUpDown, CaretLeft, CaretRight } from '@phosphor-icons/react';
import { cn } from '@/lib/cn';

export interface TableProps extends React.HTMLAttributes<HTMLTableElement> {
  stickyHeader?: boolean;
}

export function Table({ className, stickyHeader = false, ...props }: TableProps) {
  return (
    <div className="relative w-full overflow-auto rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)]">
      <table
        className={cn('w-full caption-bottom text-xs text-left border-collapse', className)}
        {...props}
      />
    </div>
  );
}

export function TableHeader({ className, ...props }: React.HTMLAttributes<HTMLTableSectionElement>) {
  return (
    <thead
      className={cn(
        'border-b border-[var(--border-default)] bg-[var(--bg-elevated)] text-[11px] uppercase tracking-wider text-muted-foreground',
        className
      )}
      {...props}
    />
  );
}

export function TableBody({ className, ...props }: React.HTMLAttributes<HTMLTableSectionElement>) {
  return <tbody className={cn('divide-y divide-[var(--border-default)]', className)} {...props} />;
}

export function TableFooter({ className, ...props }: React.HTMLAttributes<HTMLTableSectionElement>) {
  return (
    <tfoot
      className={cn('border-t border-[var(--border-default)] bg-[var(--bg-elevated)] font-medium text-foreground', className)}
      {...props}
    />
  );
}

export function TableRow({ className, ...props }: React.HTMLAttributes<HTMLTableRowElement>) {
  return (
    <tr
      className={cn(
        'transition-colors duration-150 hover:bg-[var(--bg-hover)] data-[state=selected]:bg-[var(--accent-subtle)]',
        className
      )}
      {...props}
    />
  );
}

export interface TableHeadProps extends React.ThHTMLAttributes<HTMLTableCellElement> {
  sortable?: boolean;
  sortDirection?: 'asc' | 'desc' | null;
  onSort?: () => void;
}

export function TableHead({
  className,
  children,
  sortable = false,
  sortDirection = null,
  onSort,
  ...props
}: TableHeadProps) {
  const isRight = className?.includes('text-right');
  const isCenter = className?.includes('text-center');
  const justifyClass = isRight ? 'justify-end' : isCenter ? 'justify-center' : 'justify-start';

  return (
    <th
      aria-sort={sortDirection === 'asc' ? 'ascending' : sortDirection === 'desc' ? 'descending' : undefined}
      className={cn(
        'h-10 px-4 text-left align-middle font-semibold text-muted-foreground',
        sortable && 'cursor-pointer select-none hover:text-foreground',
        className
      )}
      onClick={sortable ? onSort : undefined}
      {...props}
    >
      <div className={cn('flex items-center gap-1.5 w-full', justifyClass)}>
        <span>{children}</span>
        {sortable && (
          <span className="shrink-0 text-muted-foreground">
            {sortDirection === 'asc' ? (
              <CaretUp size={13} weight="bold" />
            ) : sortDirection === 'desc' ? (
              <CaretDown size={13} weight="bold" />
            ) : (
              <CaretUpDown size={13} />
            )}
          </span>
        )}
      </div>
    </th>
  );
}

export function TableCell({ className, ...props }: React.TdHTMLAttributes<HTMLTableCellElement>) {
  return (
    <td
      className={cn('py-3 px-4 align-middle text-foreground font-sans leading-snug', className)}
      {...props}
    />
  );
}

// ─── Pagination ─────────────────────────────────────────────────────────────

export interface PaginationProps {
  page: number;
  pageSize: number;
  total: number;
  onPageChange: (newPage: number) => void;
  className?: string;
}

export function Pagination({ page, pageSize, total, onPageChange, className }: PaginationProps) {
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const startItem = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const endItem = Math.min(total, page * pageSize);

  return (
    <nav
      aria-label="Table pagination"
      className={cn(
        'flex items-center justify-between border-t border-[var(--border-default)] px-4 py-3 text-xs text-muted-foreground bg-[var(--bg-card)]',
        className
      )}
    >
      <p>
        Showing <span className="font-medium text-foreground">{startItem}</span> to{' '}
        <span className="font-medium text-foreground">{endItem}</span> of{' '}
        <span className="font-medium text-foreground">{total}</span> results
      </p>

      <div className="flex items-center gap-2">
        <button
          type="button"
          disabled={page <= 1}
          aria-label="Previous page"
          onClick={() => onPageChange(page - 1)}
          className="flex h-8 items-center gap-1 rounded-lg border border-[var(--border-default)] bg-[var(--bg-card)] px-2.5 text-xs font-medium text-foreground transition hover:bg-[var(--bg-hover)] disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]"
        >
          <CaretLeft size={14} />
          <span>Prev</span>
        </button>

        <span className="text-xs font-medium px-1">
          {page} / {totalPages}
        </span>

        <button
          type="button"
          disabled={page >= totalPages}
          aria-label="Next page"
          onClick={() => onPageChange(page + 1)}
          className="flex h-8 items-center gap-1 rounded-lg border border-[var(--border-default)] bg-[var(--bg-card)] px-2.5 text-xs font-medium text-foreground transition hover:bg-[var(--bg-hover)] disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]"
        >
          <span>Next</span>
          <CaretRight size={14} />
        </button>
      </div>
    </nav>
  );
}

export default Table;
