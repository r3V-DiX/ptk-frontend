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

  const btn =
    'h-8 px-3 rounded-lg border border-[#D7E0EA] bg-white text-[#334155] text-xs font-semibold flex items-center gap-1 shadow-2xs transition cursor-pointer hover:bg-[#F1F5F9] hover:text-[#172033] disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-white focus-visible:outline-2 focus-visible:outline-[#5B4BDB]';

  return (
    <div className="flex flex-col sm:flex-row items-center justify-between px-5 py-3 border-t border-[#E2E8F0] bg-[#F8FAFC] rounded-b-2xl text-xs text-[#64748B] gap-3">
      <div>
        Showing <span className="font-semibold text-[#172033] tabular-nums">{startRecord}</span>–
        <span className="font-semibold text-[#172033] tabular-nums">{endRecord}</span> of{' '}
        <span className="font-semibold text-[#172033] tabular-nums">{total}</span>{' '}
        {total === 1 ? 'registered user' : 'registered users'}
      </div>
      <nav className="flex items-center gap-2" aria-label="Users pagination">
        <button
          type="button"
          disabled={page === 0}
          onClick={() => onPageChange(Math.max(0, page - 1))}
          className={btn}
        >
          <ChevronLeft size={14} /> Previous
        </button>
        <span
          className="h-8 inline-flex items-center px-3 rounded-lg bg-[#EEF2FF] text-[#3730A3] border border-[#C7D2FE] text-xs font-semibold tabular-nums"
          aria-current="page"
        >
          Page {page + 1} of {totalPages}
        </span>
        <button
          type="button"
          disabled={page + 1 >= totalPages}
          onClick={() => onPageChange(page + 1)}
          className={btn}
        >
          Next <ChevronRight size={14} />
        </button>
      </nav>
    </div>
  );
}
