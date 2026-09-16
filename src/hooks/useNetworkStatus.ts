'use client';

import { useState, useEffect, useSyncExternalStore } from 'react';

function subscribeOnline(callback: () => void) {
  if (typeof window === 'undefined') return () => {};
  window.addEventListener('online', callback);
  window.addEventListener('offline', callback);
  return () => {
    window.removeEventListener('online', callback);
    window.removeEventListener('offline', callback);
  };
}

function getOnlineSnapshot(): boolean {
  return typeof navigator !== 'undefined' ? navigator.onLine : true;
}

function getServerSnapshot(): boolean {
  return true;
}

export function useNetworkStatus() {
  const isOnline = useSyncExternalStore(
    subscribeOnline,
    getOnlineSnapshot,
    getServerSnapshot
  );

  const [wasOffline, setWasOffline] = useState(false);
  const [isReconnected, setIsReconnected] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    let reconnectTimer: NodeJS.Timeout | null = null;

    const handleOnline = () => {
      setWasOffline((prev) => {
        if (prev) {
          setIsReconnected(true);
          if (reconnectTimer) clearTimeout(reconnectTimer);
          reconnectTimer = setTimeout(() => {
            setIsReconnected(false);
          }, 3500);
        }
        return false;
      });
    };

    const handleOffline = () => {
      setWasOffline(true);
      setIsReconnected(false);
      if (reconnectTimer) clearTimeout(reconnectTimer);
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      if (reconnectTimer) clearTimeout(reconnectTimer);
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  return { isOnline, wasOffline, isReconnected };
}

export default useNetworkStatus;
