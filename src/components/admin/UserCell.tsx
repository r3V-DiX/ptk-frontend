'use client';

import { PlatformUser } from '@/features/platform-admin/types';

export function getAdminUserInfo(userId: string, map: Map<string, PlatformUser>) {
  const u = map.get(userId);
  const firstName = u?.firstName ?? '';
  const lastName  = u?.lastName  ?? '';
  const fullName  = [firstName, lastName].filter(Boolean).join(' ');
  return {
    displayName: fullName || u?.email || userId.slice(0, 16) + '…',
    email:       u?.email ?? '',
    initials:    fullName
      ? `${firstName[0] ?? ''}${lastName[0] ?? ''}`.toUpperCase()
      : (u?.email?.[0] ?? '?').toUpperCase(),
  };
}

export function UserCell({ userId, map }: {
  userId: string;
  map: Map<string, PlatformUser>;
}) {
  const { displayName, email, initials } = getAdminUserInfo(userId, map);
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
      <div style={{
        width: 26, height: 26, borderRadius: '50%', flexShrink: 0,
        background: 'var(--admin-accent-subtle)',
        border: '1px solid color-mix(in srgb, var(--admin-accent) 18%, transparent)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontSize: 10, fontWeight: 700, color: 'var(--admin-accent-text)',
      }}>
        {initials}
      </div>
      <div style={{ minWidth: 0 }}>
        <div style={{
          color: 'var(--admin-text-primary)', fontWeight: 'var(--font-medium)',
          fontSize: 'var(--text-xs)', overflow: 'hidden', textOverflow: 'ellipsis',
          whiteSpace: 'nowrap',
        }}>
          {displayName}
        </div>
        {email && (
          <div style={{
            color: 'var(--admin-text-faint)', fontSize: 11,
            overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
          }}>
            {email}
          </div>
        )}
      </div>
    </div>
  );
}
