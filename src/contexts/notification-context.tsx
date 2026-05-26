'use client';

import { createContext, useContext, ReactNode } from 'react';
import { useNotifications } from '@/hooks/use-notifications';
import ToastNotification from '@/components/ui/ToastNotification';

type NotificationContextValue = ReturnType<typeof useNotifications>;

const NotificationContext = createContext<NotificationContextValue | null>(null);

export function NotificationProvider({ children }: { children: ReactNode }) {
  const value = useNotifications();

  return (
    <NotificationContext.Provider value={value}>
      {children}
      {value.newNotification && (
        <ToastNotification
          notification={value.newNotification}
          onDismiss={value.dismissToast}
        />
      )}
    </NotificationContext.Provider>
  );
}

export function useNotificationContext() {
  const ctx = useContext(NotificationContext);
  if (!ctx) throw new Error('useNotificationContext must be used inside NotificationProvider');
  return ctx;
}
