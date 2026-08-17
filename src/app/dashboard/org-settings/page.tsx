// src/app/dashboard/org-settings/page.tsx
import { Suspense } from 'react';
import OrgSettingsPage from '@/features/orgs/components/OrgSettingsPage';
import { Spinner } from '@/components/ui/design-system';

export default function Page() {
  return (
    <Suspense
      fallback={
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: 320, gap: 12, color: 'var(--text-muted)', fontSize: 13 }}>
          <Spinner size={18} /> Loading organization settings…
        </div>
      }
    >
      <OrgSettingsPage />
    </Suspense>
  );
}
