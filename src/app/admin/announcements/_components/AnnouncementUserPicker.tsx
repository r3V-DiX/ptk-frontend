'use client';

import React, { useState, useMemo } from 'react';
import { Search, CheckSquare, Square, X, Users, Shield, User } from 'lucide-react';
import { usePlatformUsers } from '@/features/platform-admin/hooks/use-platform-admin';
import type { PlatformUser } from '@/features/platform-admin/types';

interface AnnouncementUserPickerProps {
  selectedUserIds: string[];
  onChangeSelectedUserIds: (ids: string[]) => void;
}

export function AnnouncementUserPicker({
  selectedUserIds,
  onChangeSelectedUserIds,
}: AnnouncementUserPickerProps) {
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<'all' | 'admin' | 'user'>('all');

  const { data: usersData, isLoading } = usePlatformUsers({
    limit: 100,
    status: 'ACTIVE',
    search: search.trim() || undefined,
  });

  const users: PlatformUser[] = usersData?.items ?? [];

  const filteredUsers = useMemo(() => {
    return users.filter((u) => {
      if (roleFilter === 'admin' && !u.is_platform_admin) return false;
      if (roleFilter === 'user' && u.is_platform_admin) return false;
      return true;
    });
  }, [users, roleFilter]);

  const handleToggleUser = (userId: string) => {
    if (selectedUserIds.includes(userId)) {
      onChangeSelectedUserIds(selectedUserIds.filter((id) => id !== userId));
    } else {
      onChangeSelectedUserIds([...selectedUserIds, userId]);
    }
  };

  const handleSelectAllFiltered = () => {
    const newIds = new Set(selectedUserIds);
    filteredUsers.forEach((u) => newIds.add(u.id));
    onChangeSelectedUserIds(Array.from(newIds));
  };

  const handleClearAll = () => {
    onChangeSelectedUserIds([]);
  };

  const handleRemoveChip = (userId: string) => {
    onChangeSelectedUserIds(selectedUserIds.filter((id) => id !== userId));
  };

  return (
    <div
      className="space-y-2.5 p-3.5 rounded-xl border"
      style={{
        backgroundColor: 'var(--ann-surface-soft)',
        borderColor: 'var(--border-subtle)',
      }}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Users size={15} style={{ color: 'var(--accent-text)' }} aria-hidden="true" />
          <span className="text-xs font-semibold text-[var(--text-primary)]">
            Select Target Recipients
          </span>
          <span
            className="px-2 py-0.5 rounded-full text-[10px] font-semibold tabular-nums border"
            style={{
              fontFamily: 'var(--font-mono)',
              backgroundColor: 'var(--bg-card)',
              borderColor: 'var(--border-default)',
              color: 'var(--text-secondary)',
            }}
          >
            {selectedUserIds.length} selected
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleSelectAllFiltered}
            className="px-2.5 py-1 text-[11px] font-semibold rounded-lg bg-[var(--bg-card)] border border-[var(--border-default)] hover:bg-[var(--bg-hover)] hover:border-[var(--border-strong)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)] transition-all cursor-pointer"
          >
            Select All Visible
          </button>
          {selectedUserIds.length > 0 && (
            <button
              type="button"
              onClick={handleClearAll}
              className="px-2.5 py-1 text-[11px] font-semibold rounded-lg border transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)]"
              style={{
                backgroundColor: 'var(--sev-critical-bg)',
                borderColor: 'var(--sev-critical-border)',
                color: 'var(--sev-critical-text)',
              }}
            >
              Clear All
            </button>
          )}
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-[200px]">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
          <input
            type="text"
            placeholder="Search active users by name or email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 rounded-lg text-xs bg-[var(--bg-card)] border border-[var(--border-default)] focus:border-[var(--accent-primary)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none transition-all"
          />
        </div>

        <div className="flex items-center rounded-lg bg-[var(--bg-card)] border border-[var(--border-default)] p-0.5">
          <button
            type="button"
            onClick={() => setRoleFilter('all')}
            className={`px-2.5 py-1 rounded text-[11px] font-medium transition-all ${
              roleFilter === 'all'
                ? 'bg-[var(--accent-primary)] text-white'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            All Roles
          </button>
          <button
            type="button"
            onClick={() => setRoleFilter('admin')}
            className={`px-2.5 py-1 rounded text-[11px] font-medium transition-all ${
              roleFilter === 'admin'
                ? 'bg-[var(--accent-primary)] text-white'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            Admins
          </button>
          <button
            type="button"
            onClick={() => setRoleFilter('user')}
            className={`px-2.5 py-1 rounded text-[11px] font-medium transition-all ${
              roleFilter === 'user'
                ? 'bg-[var(--accent-primary)] text-white'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            Users
          </button>
        </div>
      </div>

      {/* Selected Chips */}
      {selectedUserIds.length > 0 && (
        <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto p-2 rounded-lg bg-[var(--bg-card)] border border-[var(--border-subtle)]">
          {selectedUserIds.map((id) => {
            const matched = users.find((u) => u.id === id);
            const label = matched ? (matched.full_name || matched.email) : id;
            return (
              <span
                key={id}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium bg-[var(--bg-elevated)] border border-[var(--border-default)] text-[var(--text-primary)] shadow-2xs"
              >
                <span className="max-w-[160px] truncate">{label}</span>
                <button
                  type="button"
                  aria-label={`Remove ${label}`}
                  onClick={() => handleRemoveChip(id)}
                  className="text-[var(--text-muted)] hover:text-[var(--sev-critical-text)] focus-visible:outline-2 focus-visible:outline-[var(--accent-primary)] rounded transition-colors cursor-pointer"
                >
                  <X size={12} aria-hidden="true" />
                </button>
              </span>
            );
          })}
        </div>
      )}

      {/* User Selection List */}
      <div className="max-h-48 overflow-y-auto rounded-lg border border-[var(--border-default)] bg-[var(--bg-card)] divide-y divide-[var(--border-subtle)]">
        {isLoading ? (
          <div className="p-4 text-center text-xs text-[var(--text-muted)]">Loading platform users...</div>
        ) : filteredUsers.length === 0 ? (
          <div className="p-4 text-center text-xs text-[var(--text-muted)]">No users found matching filter</div>
        ) : (
          filteredUsers.map((user) => {
            const isChecked = selectedUserIds.includes(user.id);
            return (
              <div
                key={user.id}
                onClick={() => handleToggleUser(user.id)}
                className={`flex items-center justify-between px-3 py-2 text-xs transition-colors cursor-pointer select-none ${
                  isChecked ? 'bg-[var(--accent-subtle)]/40' : 'hover:bg-[var(--bg-hover)]'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  {isChecked ? (
                    <CheckSquare size={16} className="text-[var(--accent-primary)] shrink-0" />
                  ) : (
                    <Square size={16} className="text-[var(--text-muted)] shrink-0" />
                  )}
                  <div className="min-w-0">
                    <p className="font-medium text-[var(--text-primary)] truncate">
                      {user.full_name || user.email}
                    </p>
                    <p className="text-[11px] text-[var(--text-muted)] truncate font-mono">{user.email}</p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0 ml-2">
                  {user.is_platform_admin ? (
                    <span
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold border"
                      style={{
                        backgroundColor: 'var(--ann-icon-brand-bg)',
                        borderColor: 'var(--ann-icon-brand-border)',
                        color: 'var(--ann-icon-brand-text)',
                      }}
                    >
                      <Shield size={10} aria-hidden="true" /> Admin
                    </span>
                  ) : (
                    <span
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium border"
                      style={{
                        backgroundColor: 'var(--ann-status-neutral-bg)',
                        borderColor: 'var(--ann-status-neutral-border)',
                        color: 'var(--ann-status-neutral-text)',
                      }}
                    >
                      <User size={10} aria-hidden="true" /> User
                    </span>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
