// Path: src/app/admin/users/_components/UserTablePagination.tsx
// Authoritative Pentoolkit V2 Platform User Table Pagination (FE-V2-PLATFORM-ADMIN-USERS)

'use client';

import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface UserTablePaginationProps {
  page: number;
  totalPages: number;
  total: number;
  startRecord: number;
  endRecord: number;
  onPageChange: (newPage: number) => void;
}

export function UserTablePagination({
  page,
  totalPages,
  total,
  startRecord,
  endRecord,
  onPageChange,
}: UserTablePaginationProps) {
  if (total === 0) return null;

  return (
    <div className="flex flex-col sm:flex-row items-center justify-between px-5 py-3.5 border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 text-xs text-[var(--text-muted)] gap-3">
      <div>
        Showing <span className="font-bold text-[var(--text-primary)] font-mono">{startRecord}</span>–
        <span className="font-bold text-[var(--text-primary)] font-mono">{endRecord}</span> of{' '}
        <span className="font-bold text-[var(--text-primary)] font-mono">{total}</span> registered users
      </div>
      <div className="flex items-center gap-2">
        <button
          type="button"
          disabled={page === 0}
          onClick={() => onPageChange(Math.max(0, page - 1))}
          className="px-3 py-1.5 rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] disabled:opacity-40 hover:bg-[var(--bg-hover)] transition flex items-center gap-1 font-semibold cursor-pointer shadow-2xs"
        >
          <ChevronLeft size={14} /> Previous
        </button>
        <span className="text-[11px] font-mono font-bold px-2.5 py-1 rounded-lg bg-[var(--bg-elevated)] text-[var(--text-secondary)] border border-[var(--border-subtle)]">
          Page {page + 1} of {totalPages}
        </span>
        <button
          type="button"
          disabled={page + 1 >= totalPages}
          onClick={() => onPageChange(page + 1)}
          className="px-3 py-1.5 rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] disabled:opacity-40 hover:bg-[var(--bg-hover)] transition flex items-center gap-1 font-semibold cursor-pointer shadow-2xs"
        >
          Next <ChevronRight size={14} />
        </button>
      </div>
    </div>
  );
}
