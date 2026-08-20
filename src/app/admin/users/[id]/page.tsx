// Path: src/app/admin/users/[id]/page.tsx
// Authoritative Pentoolkit V2 Platform User Detail & Membership Inspection (FE-V2-PLATFORM-ADMIN-3)

'use client';

import React, { use } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  ShieldCheck,
  Building,
  Calendar,
  Mail,
  User,
  AlertTriangle,
  RefreshCw,
} from 'lucide-react';
import { usePlatformUser } from '@/features/platform-admin/hooks/use-platform-admin';

export default function AdminUserDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params);
  const userId = resolvedParams.id;
  const { data: user, isLoading, error, refetch } = usePlatformUser(userId);

  if (isLoading) {
    return (
      <div className="p-8 max-w-5xl mx-auto flex items-center justify-center min-h-[50vh]">
        <RefreshCw size={24} className="animate-spin text-primary" />
      </div>
    );
  }

  if (error || !user) {
    return (
      <div className="p-8 max-w-5xl mx-auto space-y-4">
        <Link href="/admin/users" className="inline-flex items-center gap-2 text-xs text-text-muted hover:text-text-primary">
          <ArrowLeft size={14} /> Back to Users Directory
        </Link>
        <div className="p-6 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-300 text-sm">
          Failed to load user details: {(error as any)?.message || 'User not found'}
        </div>
      </div>
    );
  }

  const isPlatformAdmin = user.is_platform_admin || user.role === 'ADMIN' || user.platform_role === 'ADMIN';
  const displayName = user.full_name || `${user.first_name || user.firstName || ''} ${user.last_name || user.lastName || ''}`.trim() || user.email;
  const initial = (user.first_name?.[0] || user.firstName?.[0] || displayName[0] || 'U').toUpperCase();

  return (
    <div className="space-y-6 p-6 max-w-5xl mx-auto">
      {/* Back button */}
      <div>
        <Link
          href="/admin/users"
          className="inline-flex items-center gap-2 text-xs text-text-muted hover:text-text-primary transition"
        >
          <ArrowLeft size={14} /> Back to Users Directory
        </Link>
      </div>

      {/* Profile Card */}
      <div className="p-6 rounded-lg border border-border bg-card shadow-sm space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border pb-6">
          <div className="flex items-center gap-4">
            <div className="size-14 rounded-full bg-surface-2 flex items-center justify-center font-bold text-lg text-text-primary">
              {initial}
            </div>
            <div>
              <div className="flex items-center gap-3">
                <h1 className="text-xl font-bold text-text-primary">
                  {displayName}
                </h1>
                {isPlatformAdmin && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded text-xs font-semibold bg-indigo-500/15 text-indigo-400 border border-indigo-500/30">
                    <ShieldCheck size={13} /> Platform Admin
                  </span>
                )}
              </div>
              <p className="text-xs text-text-muted mt-0.5 font-mono">{user.id}</p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto">
            <span className="text-xs uppercase px-2.5 py-1 rounded font-semibold bg-surface-2 text-text-secondary border border-border">
              {user.status}
            </span>
          </div>
        </div>

        {/* Identity Details Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
          <div className="p-3 rounded bg-surface-1 border border-border/50 space-y-1">
            <div className="text-text-muted flex items-center gap-1.5 font-medium">
              <Mail size={13} /> Email Address
            </div>
            <div className="text-text-primary font-medium">{user.email}</div>
          </div>

          <div className="p-3 rounded bg-surface-1 border border-border/50 space-y-1">
            <div className="text-text-muted flex items-center gap-1.5 font-medium">
              <User size={13} /> Account Type
            </div>
            <div className="text-text-primary font-medium capitalize">
              {user.account_type || (isPlatformAdmin ? 'Platform Admin' : 'Standard User')}
            </div>
          </div>

          <div className="p-3 rounded bg-surface-1 border border-border/50 space-y-1">
            <div className="text-text-muted flex items-center gap-1.5 font-medium">
              <Calendar size={13} /> Registration Date
            </div>
            <div className="text-text-primary font-medium">
              {user.created_at ? new Date(user.created_at).toLocaleString() : 'N/A'}
            </div>
          </div>
        </div>

        {/* Organization Memberships Roster */}
        <div className="space-y-3 pt-2">
          <h2 className="text-sm font-semibold text-text-primary flex items-center gap-2">
            <Building size={16} className="text-primary" />
            Associated Organization Memberships ({user.memberships?.length ?? 0})
          </h2>

          {user.memberships && user.memberships.length > 0 ? (
            <div className="rounded-lg border border-border overflow-hidden">
              <table className="w-full text-left text-xs">
                <thead className="bg-surface-1 border-b border-border text-text-secondary uppercase text-[10px] tracking-wider font-semibold">
                  <tr>
                    <th className="py-2.5 px-3">Organization</th>
                    <th className="py-2.5 px-3">Tenant Role</th>
                    <th className="py-2.5 px-3">Membership Status</th>
                    <th className="py-2.5 px-3">Joined Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {user.memberships.map((mem) => (
                    <tr key={mem.org_id} className="hover:bg-surface-1/50 transition">
                      <td className="py-2.5 px-3">
                        <Link
                          href={`/admin/organizations/${mem.org_id}`}
                          className="font-medium text-text-primary hover:text-primary transition"
                        >
                          {mem.org_name || mem.org_slug || mem.org_id}
                        </Link>
                      </td>
                      <td className="py-2.5 px-3 capitalize font-medium">{mem.role}</td>
                      <td className="py-2.5 px-3">
                        <span className="uppercase text-[10px] font-semibold text-text-secondary">
                          {mem.status}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-text-muted text-[11px]">
                        {mem.joined_at ? new Date(mem.joined_at).toLocaleDateString() : 'N/A'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="p-4 text-center rounded border border-border text-xs text-text-muted bg-surface-1">
              This user has no associated customer organization memberships.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
