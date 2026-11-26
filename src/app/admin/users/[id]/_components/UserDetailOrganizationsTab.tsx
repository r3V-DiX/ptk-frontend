// Path: src/app/admin/users/[id]/_components/UserDetailOrganizationsTab.tsx
// Organization Memberships Tab Panel for User Detail Console

'use client';

import React from 'react';
import Link from 'next/link';
import { Building2, ExternalLink } from 'lucide-react';
import type { PlatformUserMembership } from '@/features/platform-admin/types';
import { formatOrgName } from '@/lib/utils/string';
import { formatDate } from './utils';

interface UserDetailOrganizationsTabProps {
  memberships: PlatformUserMembership[];
}

export function UserDetailOrganizationsTab({ memberships }: UserDetailOrganizationsTabProps) {
  return (
    <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] overflow-hidden shadow-xs">
      <div className="p-4 sm:p-5 border-b border-[var(--border-subtle)] flex items-center justify-between">
        <h2 className="text-sm font-bold text-[var(--text-primary)] m-0 flex items-center gap-2">
          <Building2 size={16} className="text-[var(--accent-primary)]" />
          Organization Memberships
        </h2>
        <span className="text-xs text-[var(--text-muted)] font-mono font-bold">
          {memberships.length} memberships resolved
        </span>
      </div>

      {memberships.length > 0 ? (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="bg-[var(--bg-elevated)]/60 border-b border-[var(--border-subtle)] text-[var(--text-muted)] uppercase text-[11px] tracking-wider font-bold">
              <tr>
                <th className="py-3 px-4 sm:px-5">Organization</th>
                <th className="py-3 px-4">Tenant Role</th>
                <th className="py-3 px-4">Membership Status</th>
                <th className="py-3 px-4">Joined Date</th>
                <th className="py-3 px-4 sm:px-5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {memberships.map((mem) => (
                <tr
                  key={mem.membership_id || mem.org_id}
                  className="hover:bg-[var(--bg-elevated)]/30 transition"
                >
                  <td className="py-3 px-4 sm:px-5">
                    <div className="flex items-center gap-3">
                      <div className="size-8 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)] flex items-center justify-center font-bold text-xs text-[var(--text-primary)] shadow-2xs">
                        <Building2 size={14} className="text-[var(--accent-primary)]" />
                      </div>
                      <div>
                        <Link
                          href={`/admin/organizations/${mem.org_id}`}
                          className="font-bold text-[13px] text-[var(--text-primary)] hover:text-[var(--accent-primary)] transition"
                        >
                          {formatOrgName(mem.org_name) || mem.org_slug || mem.org_id}
                        </Link>
                        {mem.org_slug && (
                          <div className="text-[11px] font-mono text-[var(--text-muted)]">
                            {mem.org_slug}
                          </div>
                        )}
                      </div>
                    </div>
                  </td>

                  <td className="py-3 px-4">
                    <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold capitalize bg-[var(--bg-elevated)] text-[var(--text-secondary)] border border-[var(--border-default)]">
                      {mem.role}
                    </span>
                  </td>

                  <td className="py-3 px-4">
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold uppercase bg-[#D1FAE5] text-[#065F46] border border-[#A7F3D0]">
                      <span className="size-1.5 rounded-full bg-[#047857]" />
                      {mem.status || 'ACTIVE'}
                    </span>
                  </td>

                  <td className="py-3 px-4 text-xs font-mono font-medium text-[var(--text-secondary)]">
                    {formatDate(mem.joined_at)}
                  </td>

                  <td className="py-3 px-4 sm:px-5 text-right">
                    <Link
                      href={`/admin/organizations/${mem.org_id}`}
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--accent-primary)] hover:underline"
                    >
                      <span>Manage Org</span>
                      <ExternalLink size={13} />
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="p-14 text-center text-xs text-[var(--text-muted)] space-y-1.5">
          <Building2 size={32} className="mx-auto mb-2 text-[var(--text-muted)]/50" />
          <p className="font-bold text-sm text-[var(--text-primary)]">No Organization Memberships</p>
          <p>This user is not currently attached to any tenant organization.</p>
        </div>
      )}
    </div>
  );
}
