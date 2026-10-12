'use client';

/**
 * src/contexts/websocket-context.tsx
 *
 * React Context Provider for Pentoolkit Real-time WebSocket connection.
 * Automatically synchronizes connection with active session & organization context.
 */

import React, { createContext, useContext, useEffect, useState, useCallback, useMemo } from 'react';
import { wsClient, PentoolkitWebSocket, type WebSocketConnectionStatus, type WebSocketState } from '@/lib/websocket/websocket-client';
import { sessionStore } from '@/lib/store/sessionStore';
import { orgStore } from '@/lib/store/orgStore';

import { useAuth } from '@/contexts/auth-context';

export interface WebSocketContextValue {
  isConnected: boolean;
  status: WebSocketConnectionStatus;
  state: WebSocketState;
  subscribe: (channel: string, handler: (data: any) => void) => () => void;
  send: (data: any) => boolean;
  client: PentoolkitWebSocket;
}

const WebSocketContext = createContext<WebSocketContextValue | null>(null);

export function WebSocketProvider({ children }: { children: React.ReactNode }) {
  const [wsState, setWsState] = useState<WebSocketState>(wsClient.getState());
  const auth = useAuth();

  useEffect(() => {
    // Register token provider so reconnect attempts always get the latest valid token
    wsClient.setTokenProvider(() => auth.sessionToken || sessionStore.getBearerToken());

    const token = auth.sessionToken || sessionStore.getBearerToken();
    const orgId = auth.activeOrgId || orgStore.getOrgId() || undefined;

    if (auth.isAuthenticated) {
      wsClient.connect(token || undefined, orgId);
    } else if (!auth.isLoading && !auth.isAuthenticated) {
      wsClient.disconnect();
    }

    const unsubState = wsClient.onStateChange((_, state) => {
      if (state) {
        setWsState(state);
      } else {
        setWsState(wsClient.getState());
      }
    });

    return () => {
      unsubState();
    };
  }, [auth.isAuthenticated, auth.sessionToken, auth.activeOrgId, auth.isLoading]);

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
      isConnected: wsState.isConnected,
      status: wsState.status,
      state: wsState,
      subscribe,
      send,
      client: wsClient,
    }),
    [wsState, subscribe, send]
  );

  return (
    <WebSocketContext.Provider value={value}>
      {children}
    </WebSocketContext.Provider>
  );
}

export function useWebSocket(): WebSocketContextValue {
  const context = useContext(WebSocketContext);
  if (!context) {
    // Fallback if rendered outside provider: provide safe no-op interface
    const state = wsClient.getState();
    return {
      isConnected: wsClient.isConnected(),
      status: state.status,
      state,
      subscribe: (channel: string, handler: (data: any) => void) =>
        wsClient.subscribe(channel, handler),
      send: (data: any) => wsClient.send(data),
      client: wsClient,
    };
  }
  return context;
}
