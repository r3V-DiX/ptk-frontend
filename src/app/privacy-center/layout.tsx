'use client';

import { ToastProvider } from '@/contexts/toast-context';

export default function PrivacyCenterLayout({ children }: { children: React.ReactNode }) {
  return <ToastProvider>{children}</ToastProvider>;
}
