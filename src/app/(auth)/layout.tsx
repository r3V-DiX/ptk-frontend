'use client';

import { useEffect } from 'react';
import { useTheme } from '@/lib/theme/ThemeProvider';

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  const { setTheme } = useTheme();

  useEffect(() => {
    setTheme('light');
  }, [setTheme]);

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg-primary)' }}>
      {children}
    </div>
  );
}
