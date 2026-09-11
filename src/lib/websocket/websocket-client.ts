/**
 * src/lib/websocket/websocket-client.ts
 *
 * Resilient, enterprise-grade WebSocket client for Pentoolkit.
 * Features:
 *  - Automatic reconnection with exponential backoff & jitter
 *  - Heartbeat keepalive (ping/pong every 25s)
 *  - Channel-based pub/sub listener multiplexing
 *  - Connection lifecycle state observers
 */

import { getApiBaseUrl } from '@/lib/api/client';
import { logger } from '@/lib/utils/logger';

type MessageHandler = (data: any) => void;
type ConnectionStateListener = (isConnected: boolean) => void;

export class PentoolkitWebSocket {
  private ws: WebSocket | null = null;
  private url: string;
  private token: string | null = null;
  private orgId: string | null = null;
  private handlers = new Map<string, Set<MessageHandler>>();
  private stateListeners = new Set<ConnectionStateListener>();
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 10;
  private reconnectTimeout: NodeJS.Timeout | null = null;
  private pingInterval: NodeJS.Timeout | null = null;
  private explicitClose = false;

  constructor(baseUrl?: string) {
    if (baseUrl) {
      this.url = baseUrl;
    } else if (typeof window !== 'undefined') {
      const apiBase = getApiBaseUrl();
      const wsBase = apiBase.replace(/^http/, 'ws');
      this.url = `${wsBase.replace(/\/$/, '')}/api/v2/ws`;
    } else {
      const fallbackUrl = process.env.NEXT_PUBLIC_PTK_URL || process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';
      const wsBase = fallbackUrl.replace(/^http/, 'ws');
      this.url = `${wsBase.replace(/\/$/, '')}/api/v2/ws`;
    }
  }

  public connect(token: string, orgId?: string): void {
    if (typeof window === 'undefined') return;

    this.token = token;
    this.orgId = orgId || null;
    this.explicitClose = false;

    const apiBase = getApiBaseUrl();
    const wsBase = apiBase.replace(/^http/, 'ws');
    this.url = `${wsBase.replace(/\/$/, '')}/api/v2/ws`;

    const params = new URLSearchParams();
    if (token) params.set('token', token);
    if (orgId) params.set('org_id', orgId);

    const fullUrl = `${this.url}?${params.toString()}`;

    if (
      this.ws &&
      (this.ws.readyState === WebSocket.OPEN ||
        this.ws.readyState === WebSocket.CONNECTING)
    ) {
      if (this.ws.url === fullUrl) {
        return;
      }
      this.explicitClose = true;
      this.ws.close();
      this.explicitClose = false;
    }

    try {
      this.ws = new WebSocket(fullUrl);

      this.ws.onopen = () => {
        this.reconnectAttempts = 0;
        this.notifyState(true);
        this.startHeartbeat();

        // Resubscribe active channels after connection / reconnection
        this.handlers.forEach((_, ch) => {
          if (ch !== '*' && !ch.startsWith('notif:')) {
            this.send({ action: 'subscribe', channel: ch });
          }
        });
      };

      this.ws.onmessage = (event: MessageEvent) => {
        try {
          const payload = JSON.parse(event.data);
          const channel = payload.channel;
          const data = payload.data !== undefined ? payload.data : payload;

          // Dispatch to specific channel subscribers
          if (channel && this.handlers.has(channel)) {
            this.handlers.get(channel)?.forEach((fn) => fn(data));
          }

          // Dispatch to wildcard subscribers
          if (this.handlers.has('*')) {
            this.handlers.get('*')?.forEach((fn) => fn(payload));
          }
        } catch (err) {
          logger.warn('[WS] Parse error or non-JSON frame', err);
        }
      };

      this.ws.onclose = () => {
        this.notifyState(false);
        this.stopHeartbeat();
        if (!this.explicitClose) {
          this.scheduleReconnect();
        }
      };

      this.ws.onerror = (event) => {
        logger.warn('[WS] Socket error encountered', event);
        this.notifyState(false);
      };
    } catch (err) {
      logger.warn('[WS] Connection error', err);
      this.scheduleReconnect();
    }
  }

  public disconnect(): void {
    this.explicitClose = true;
    this.stopHeartbeat();
    if (this.reconnectTimeout) {
      clearTimeout(this.reconnectTimeout);
      this.reconnectTimeout = null;
    }
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
    this.notifyState(false);
  }

  public subscribe(channel: string, handler: MessageHandler): () => void {
    if (!this.handlers.has(channel)) {
      this.handlers.set(channel, new Set());
    }
    this.handlers.get(channel)!.add(handler);

    // Notify server of custom topic subscription if socket is open
    if (
      this.ws &&
      this.ws.readyState === WebSocket.OPEN &&
      channel !== '*' &&
      !channel.startsWith('notif:')
    ) {
      this.send({ action: 'subscribe', channel });
    }

    return () => {
      this.handlers.get(channel)?.delete(handler);
      if (this.handlers.get(channel)?.size === 0) {
        this.handlers.delete(channel);
        if (
          this.ws &&
          this.ws.readyState === WebSocket.OPEN &&
          channel !== '*' &&
          !channel.startsWith('notif:')
        ) {
          this.send({ action: 'unsubscribe', channel });
        }
      }
    };
  }

  public onStateChange(listener: ConnectionStateListener): () => void {
    this.stateListeners.add(listener);
    listener(this.isConnected());
    return () => {
      this.stateListeners.delete(listener);
    };
  }

  public isConnected(): boolean {
    return Boolean(this.ws && this.ws.readyState === WebSocket.OPEN);
  }

  public send(data: any): boolean {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(typeof data === 'string' ? data : JSON.stringify(data));
      return true;
    }
    return false;
  }

  private startHeartbeat(): void {
    this.stopHeartbeat();
    this.pingInterval = setInterval(() => {
      if (this.isConnected()) {
        this.send({ action: 'ping', timestamp: Date.now() });
      }
    }, 25000);
  }

  private stopHeartbeat(): void {
    if (this.pingInterval) {
      clearInterval(this.pingInterval);
      this.pingInterval = null;
    }
  }

  private scheduleReconnect(): void {
    if (this.reconnectAttempts >= this.maxReconnectAttempts || this.explicitClose) {
      return;
    }

    const jitter = Math.random() * 1000;
    const delay = Math.min(1000 * 2 ** this.reconnectAttempts + jitter, 30000);
    this.reconnectAttempts++;

    this.reconnectTimeout = setTimeout(() => {
      if (this.token) {
        this.connect(this.token, this.orgId || undefined);
      }
    }, delay);
  }

  private notifyState(connected: boolean): void {
    this.stateListeners.forEach((fn) => fn(connected));
  }
}

// Global WebSocket Singleton instance
export const wsClient = new PentoolkitWebSocket();
