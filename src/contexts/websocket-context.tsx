'use client';

/**
 * src/contexts/websocket-context.tsx
 *
 * React Context Provider for Pentoolkit Real-time WebSocket connection.
 * Automatically synchronizes connection with active session & organization context.
 */

import React, { createContext, useContext, useEffect, useState, useCallback, useMemo } from 'react';
import { wsClient, PentoolkitWebSocket } from '@/lib/websocket/websocket-client';
import { sessionStore } from '@/lib/store/sessionStore';
import { orgStore } from '@/lib/store/orgStore';

interface WebSocketContextValue {
  isConnected: boolean;
  subscribe: (channel: string, handler: (data: any) => void) => () => void;
  send: (data: any) => boolean;
  client: PentoolkitWebSocket;
}

const WebSocketContext = createContext<WebSocketContextValue | null>(null);

export function WebSocketProvider({ children }: { children: React.ReactNode }) {
  const [isConnected, setIsConnected] = useState<boolean>(false);

  useEffect(() => {
    const token = sessionStore.getBearerToken();
    const orgId = orgStore.getOrgId() || undefined;

    if (token) {
      wsClient.connect(token, orgId);
    } else {
      wsClient.disconnect();
    }

    const unsubState = wsClient.onStateChange((connected) => {
      setIsConnected(connected);
    });

    return () => {
      unsubState();
    };
  }, []);

  const subscribe = useCallback(
    (channel: string, handler: (data: any) => void) => {
      return wsClient.subscribe(channel, handler);
    },
    []
  );

  const send = useCallback((data: any) => {
    return wsClient.send(data);
  }, []);

  const value = useMemo(
    () => ({
      isConnected,
      subscribe,
      send,
      client: wsClient,
    }),
    [isConnected, subscribe, send]
  );

  return (
    <WebSocketContext.Provider value={value}>
      {children}
    </WebSocketContext.Provider>
  );
}

export function useWebSocket() {
  const context = useContext(WebSocketContext);
  if (!context) {
    // Fallback if rendered outside provider: provide safe no-op interface
    return {
      isConnected: wsClient.isConnected(),
      subscribe: (channel: string, handler: (data: any) => void) =>
        wsClient.subscribe(channel, handler),
      send: (data: any) => wsClient.send(data),
      client: wsClient,
    };
  }
  return context;
}
