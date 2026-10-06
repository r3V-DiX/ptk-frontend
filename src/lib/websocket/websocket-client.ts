/**
 * src/lib/websocket/websocket-client.ts
 *
 * Resilient, enterprise-grade WebSocket client for Pentoolkit.
 * Features:
 *  - Automatic reconnection with exponential backoff & jitter
 *  - Heartbeat keepalive (ping/pong every 25s)
 *  - Close code classification (auth failure 4001/4401 vs transient 1006 vs normal 1000)
 *  - Fast-path fallback / restoration awareness
 *  - Server-pushed error frame interception
 *  - Dynamic token provider for fresh auth tokens on reconnect
 *  - Channel-based pub/sub listener multiplexing
 *  - Rich connection lifecycle state observers
 */

import { getApiBaseUrl } from '@/lib/api/client';
import { logger } from '@/lib/utils/logger';

export type WebSocketConnectionStatus =
  | 'connected'
  | 'connecting'
  | 'reconnecting'
  | 'disconnected'
  | 'auth_error';

export interface WebSocketState {
  status: WebSocketConnectionStatus;
  isConnected: boolean;
  reconnectAttempts: number;
  lastError?: string | null;
  closeCode?: number | null;
  closeReason?: string | null;
  latencyMs?: number | null;
}

export type MessageHandler = (data: any) => void;
export type ConnectionStateListener = (
  isConnected: boolean,
  state?: WebSocketState
) => void;

export type TokenProvider = () => string | null | Promise<string | null>;

export class PentoolkitWebSocket {
  private ws: WebSocket | null = null;
  private url: string;
  private token: string | null = null;
  private tokenProvider: TokenProvider | null = null;
  private orgId: string | null = null;
  private handlers = new Map<string, Set<MessageHandler>>();
  private stateListeners = new Set<ConnectionStateListener>();
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 10;
  private reconnectTimeout: NodeJS.Timeout | null = null;
  private pingInterval: NodeJS.Timeout | null = null;
  private pongTimeout: NodeJS.Timeout | null = null;
  private lastPingSentAt: number | null = null;
  private visibilityHandlerAttached = false;
  private explicitClose = false;
  private currentState: WebSocketState = {
    status: 'disconnected',
    isConnected: false,
    reconnectAttempts: 0,
    lastError: null,
    closeCode: null,
    closeReason: null,
    latencyMs: null,
  };

  constructor(baseUrl?: string) {
    if (baseUrl) {
      this.url = baseUrl;
    } else if (typeof window !== 'undefined') {
      const apiBase = getApiBaseUrl();
      const wsBase = apiBase.replace(/^http/, 'ws');
      this.url = `${wsBase.replace(/\/$/, '')}/api/v2/ws`;
    } else {
      const fallbackUrl =
        process.env.NEXT_PUBLIC_PTK_URL ||
        process.env.NEXT_PUBLIC_API_URL ||
        'http://localhost:8000';
      const wsBase = fallbackUrl.replace(/^http/, 'ws');
      this.url = `${wsBase.replace(/\/$/, '')}/api/v2/ws`;
    }

    this.setupVisibilityListener();
  }

  private setupVisibilityListener(): void {
    if (typeof document === 'undefined' || this.visibilityHandlerAttached) return;
    this.visibilityHandlerAttached = true;

    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') {
        if (!this.isConnected() && !this.explicitClose && this.currentState.status !== 'auth_error') {
          logger.info('[WS] Tab returned to visible state while disconnected. Triggering immediate reconnect.');
          if (this.reconnectTimeout) {
            clearTimeout(this.reconnectTimeout);
            this.reconnectTimeout = null;
          }
          if (this.token) {
            this.connect(this.token, this.orgId || undefined);
          }
        } else if (this.isConnected()) {
          // Send an immediate keepalive ping to verify socket liveness after background sleep
          this.sendPing();
        }
      }
    });
  }

  public setTokenProvider(provider: TokenProvider | null): void {
    this.tokenProvider = provider;
  }

  public getState(): WebSocketState {
    return { ...this.currentState };
  }

  public isConnected(): boolean {
    return Boolean(this.ws && this.ws.readyState === WebSocket.OPEN);
  }

  /**
   * Seamlessly hot-swap session token without disconnecting or dropping active subscriptions.
   * Dispatches `{ action: 'refresh_token', token: newToken }`.
   */
  public async refreshToken(newToken: string): Promise<boolean> {
    if (!newToken) return false;
    this.token = newToken;

    if (!this.isConnected()) {
      return false;
    }

    return new Promise<boolean>((resolve) => {
      const timeout = setTimeout(() => {
        this.unsubscribe('__internal_token_refresh__', handler);
        resolve(false);
      }, 5000);

      const handler = (payload: any) => {
        if (payload?.event === 'token_refreshed') {
          clearTimeout(timeout);
          this.unsubscribe('__internal_token_refresh__', handler);
          logger.info('[WS] Successfully refreshed session token in-place');
          resolve(true);
        } else if (payload?.code === 'AUTH_REFRESH_FAILED') {
          clearTimeout(timeout);
          this.unsubscribe('__internal_token_refresh__', handler);
          logger.warn('[WS] Failed to refresh session token in-place', payload);
          resolve(false);
        }
      };

      this.subscribe('__internal_token_refresh__', handler);
      this.send({ action: 'refresh_token', token: newToken });
    });
  }

  public async connect(
    tokenOrProvider?: string | TokenProvider,
    orgId?: string
  ): Promise<void> {
    if (typeof window === 'undefined') return;
    this.setupVisibilityListener();

    if (typeof tokenOrProvider === 'function') {
      this.tokenProvider = tokenOrProvider;
      this.token = (await tokenOrProvider()) || null;
    } else if (typeof tokenOrProvider === 'string') {
      this.token = tokenOrProvider;
    }

    this.orgId = orgId || null;
    this.explicitClose = false;

    // Clear any pending reconnection timer from a previous cycle
    if (this.reconnectTimeout) {
      clearTimeout(this.reconnectTimeout);
      this.reconnectTimeout = null;
    }

    const apiBase = getApiBaseUrl();
    const wsBase = apiBase.replace(/^http/, 'ws');
    this.url = `${wsBase.replace(/\/$/, '')}/api/v2/ws`;

    const params = new URLSearchParams();
    if (orgId) params.set('org_id', orgId);

    const queryString = params.toString();
    const fullUrl = queryString ? `${this.url}?${queryString}` : this.url;

    // If socket is already open with the same credentials and URL, do nothing
    if (
      this.ws &&
      (this.ws.readyState === WebSocket.OPEN ||
        this.ws.readyState === WebSocket.CONNECTING)
    ) {
      if (this.ws.url === fullUrl) {
        return;
      }
      // Detach event listeners from old socket so asynchronous onclose doesn't pollute new socket
      const oldWs = this.ws;
      this.ws = null;
      oldWs.onopen = null;
      oldWs.onmessage = null;
      oldWs.onerror = null;
      oldWs.onclose = null;
      try {
        oldWs.close(1000, 'Switching connection context');
      } catch {
        // Safe ignore
      }
    }

    this.updateState({
      status: this.reconnectAttempts > 0 ? 'reconnecting' : 'connecting',
      isConnected: false,
    });

    try {
      this.ws = new WebSocket(fullUrl);

      this.ws.onopen = () => {
        if (this.token) {
          // Send First-Frame Authentication frame over secure upgraded connection
          // Eliminates sensitive JWT tokens from HTTP URL query logs (Burp Suite, proxies, browser history)
          this.send({
            action: 'auth',
            token: this.token,
            org_id: this.orgId || undefined,
          });
        } else {
          // Unauthenticated or default connection fallback
          this.reconnectAttempts = 0;
          this.updateState({
            status: 'connected',
            isConnected: true,
            reconnectAttempts: 0,
            lastError: null,
            closeCode: null,
            closeReason: null,
            latencyMs: null,
          });
          this.startHeartbeat();

          this.handlers.forEach((_, ch) => {
            if (ch !== '*' && !ch.startsWith('notif:')) {
              this.send({ action: 'subscribe', channel: ch });
            }
          });
        }
      };

      this.ws.onmessage = (event: MessageEvent) => {
        try {
          const payload = JSON.parse(event.data);
          const eventType = payload.event || payload.action || '';

          // 1. First-Frame Handshake Acknowledgement from Server
          if (eventType === 'connected') {
            this.reconnectAttempts = 0;
            this.updateState({
              status: 'connected',
              isConnected: true,
              reconnectAttempts: 0,
              lastError: null,
              closeCode: null,
              closeReason: null,
              latencyMs: null,
            });
            this.startHeartbeat();

            // Resubscribe active channels after connection / reconnection
            this.handlers.forEach((_, ch) => {
              if (ch !== '*' && !ch.startsWith('notif:')) {
                this.send({ action: 'subscribe', channel: ch });
              }
            });
            return;
          }

          // 2. Intercept Pong keepalive response (reset watchdog and compute round-trip latency)
          if (eventType === 'pong') {
            if (this.pongTimeout) {
              clearTimeout(this.pongTimeout);
              this.pongTimeout = null;
            }
            const latency = this.lastPingSentAt ? Date.now() - this.lastPingSentAt : null;
            this.updateState({ latencyMs: latency });
            return;
          }

          // 3. Intercept Hot-Swap Token Refresh Acknowledgement
          if (eventType === 'token_refreshed' || payload.code === 'AUTH_REFRESH_FAILED') {
            if (this.handlers.has('__internal_token_refresh__')) {
              this.handlers.get('__internal_token_refresh__')?.forEach((fn) => fn(payload));
            }
            return;
          }

          const channel = payload.channel;
          const data = payload.data !== undefined ? payload.data : payload;

          // Check if server pushed an explicit error frame
          if (
            payload.type === 'error' ||
            payload.channel === 'error' ||
            payload.error
          ) {
            logger.warn('[WS] Server error frame received', payload);
            const errMsg =
              typeof payload.error === 'string'
                ? payload.error
                : payload.error?.message ||
                  payload.message ||
                  'WebSocket server error';
            this.updateState({ lastError: errMsg });

            // If error indicates session or token expiration, update status
            const errorCode = String(
              payload.error?.code || payload.code || ''
            ).toUpperCase();
            if (
              errorCode === 'SESSION_EXPIRED' ||
              errorCode === 'UNAUTHORIZED' ||
              errorCode === 'TOKEN_EXPIRED' ||
              errorCode === 'AUTHENTICATION_FAILED'
            ) {
              this.updateState({ status: 'auth_error' });
            }
          }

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

      this.ws.onclose = (event: CloseEvent) => {
        const code = event.code;
        const reason = event.reason || '';
        this.stopHeartbeat();

        const isAuthError =
          code === 4001 ||
          code === 4401 ||
          code === 4003 ||
          code === 4403 ||
          (code === 1008 &&
            (reason.toLowerCase().includes('auth') ||
              reason.toLowerCase().includes('session') ||
              reason.toLowerCase().includes('token') ||
              reason.toLowerCase().includes('origin'))) ||
          reason.toLowerCase().includes('auth') ||
          reason.toLowerCase().includes('token') ||
          reason.toLowerCase().includes('session');

        if (isAuthError) {
          logger.warn(
            '[WS] Authentication failure on close. Halting auto-retry with stale token.',
            { code, reason }
          );
          this.updateState({
            status: 'auth_error',
            isConnected: false,
            closeCode: code,
            closeReason: reason,
            lastError: reason || 'Authentication failed on WebSocket endpoint',
          });
          return;
        }

        if (code === 1009) {
          logger.error(
            '[WS] Connection closed with RFC 6455 1009 (Message Too Big). Payload exceeded frame limit.',
            { code, reason }
          );
          this.updateState({
            status: 'disconnected',
            isConnected: false,
            closeCode: code,
            closeReason: reason,
            lastError: reason || 'WebSocket frame exceeded maximum allowed payload size',
          });
          return;
        }

        const isNormalClosure = code === 1000 && this.explicitClose;

        this.updateState({
          status: isNormalClosure ? 'disconnected' : 'reconnecting',
          isConnected: false,
          closeCode: code,
          closeReason: reason,
        });

        if (!this.explicitClose) {
          this.scheduleReconnect();
        }
      };

      this.ws.onerror = (event) => {
        logger.warn('[WS] Socket error encountered', event);
        this.updateState({
          isConnected: false,
          lastError: 'WebSocket socket error encountered',
        });
      };
    } catch (err) {
      logger.warn('[WS] Connection exception', err);
      this.updateState({
        status: 'disconnected',
        isConnected: false,
        lastError: err instanceof Error ? err.message : 'Connection failed',
      });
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
      this.ws.close(1000, 'Client disconnected explicitly');
      this.ws = null;
    }
    this.updateState({
      status: 'disconnected',
      isConnected: false,
      reconnectAttempts: 0,
      closeCode: 1000,
    });
  }

  public subscribe(channel: string, handler: MessageHandler): () => void {
    if (!channel || typeof channel !== 'string' || !channel.trim() || typeof handler !== 'function') {
      return () => {};
    }

    const cleanChannel = channel.trim();
    if (!this.handlers.has(cleanChannel)) {
      this.handlers.set(cleanChannel, new Set());
    }
    this.handlers.get(cleanChannel)!.add(handler);

    // Notify server of custom topic subscription if socket is open
    if (
      this.ws &&
      this.ws.readyState === WebSocket.OPEN &&
      cleanChannel !== '*' &&
      !cleanChannel.startsWith('notif:')
    ) {
      this.send({ action: 'subscribe', channel: cleanChannel });
    }

    return () => {
      this.unsubscribe(cleanChannel, handler);
    };
  }

  public unsubscribe(channel: string, handler: MessageHandler): void {
    if (!channel || typeof channel !== 'string' || !channel.trim()) {
      return;
    }
    const cleanChannel = channel.trim();
    this.handlers.get(cleanChannel)?.delete(handler);
    if (this.handlers.get(cleanChannel)?.size === 0) {
      this.handlers.delete(cleanChannel);
      if (
        this.ws &&
        this.ws.readyState === WebSocket.OPEN &&
        cleanChannel !== '*' &&
        !cleanChannel.startsWith('notif:')
      ) {
        this.send({ action: 'unsubscribe', channel: cleanChannel });
      }
    }
  }

  public onStateChange(listener: ConnectionStateListener): () => void {
    this.stateListeners.add(listener);
    listener(this.isConnected(), this.getState());
    return () => {
      this.stateListeners.delete(listener);
    };
  }

  public send(data: any): boolean {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      try {
        this.ws.send(typeof data === 'string' ? data : JSON.stringify(data));
        return true;
      } catch (err) {
        logger.warn('[WS] Send failed', err);
        return false;
      }
    }
    return false;
  }

  public sendPing(): void {
    if (this.isConnected()) {
      this.lastPingSentAt = Date.now();
      this.send({ action: 'ping', timestamp: this.lastPingSentAt });

      // Start Pong Watchdog: if no response within 10s, force close dead socket and trigger reconnect
      if (this.pongTimeout) {
        clearTimeout(this.pongTimeout);
      }
      this.pongTimeout = setTimeout(() => {
        logger.warn(
          '[WS] Heartbeat pong timeout (no response within 10s). Marking connection as zombie and forcing reconnect.'
        );
        this.stopHeartbeat();
        if (this.ws) {
          try {
            this.ws.close(4000, 'Heartbeat pong timeout');
          } catch {
            // Safe ignore
          }
        }
      }, 10000);
    }
  }

  private startHeartbeat(): void {
    this.stopHeartbeat();
    this.pingInterval = setInterval(() => {
      this.sendPing();
    }, 25000);
  }

  private stopHeartbeat(): void {
    if (this.pingInterval) {
      clearInterval(this.pingInterval);
      this.pingInterval = null;
    }
    if (this.pongTimeout) {
      clearTimeout(this.pongTimeout);
      this.pongTimeout = null;
    }
  }

  private scheduleReconnect(): void {
    if (
      this.reconnectAttempts >= this.maxReconnectAttempts ||
      this.explicitClose ||
      this.currentState.status === 'auth_error'
    ) {
      return;
    }

    // Always clear any pending reconnect timer to avoid concurrent/duplicate reconnection attempts
    if (this.reconnectTimeout) {
      clearTimeout(this.reconnectTimeout);
      this.reconnectTimeout = null;
    }

    // Proportional exponential backoff with full jitter (50% - 100% spread)
    const baseDelay = Math.min(1000 * Math.pow(1.5, this.reconnectAttempts), 30000);
    const delay = Math.round(baseDelay * (0.5 + Math.random() * 0.5));
    this.reconnectAttempts++;

    this.updateState({
      status: 'reconnecting',
      reconnectAttempts: this.reconnectAttempts,
    });

    this.reconnectTimeout = setTimeout(async () => {
      let freshToken = this.token;
      if (this.tokenProvider) {
        try {
          const res = await this.tokenProvider();
          if (res) freshToken = res;
        } catch {
          // Keep existing token
        }
      }

      if (freshToken && this.currentState.status !== 'auth_error') {
        this.connect(freshToken, this.orgId || undefined);
      }
    }, delay);
  }

  private updateState(partial: Partial<WebSocketState>): void {
    this.currentState = { ...this.currentState, ...partial };
    this.stateListeners.forEach((fn) =>
      fn(this.currentState.isConnected, this.currentState)
    );
  }
}

// Global WebSocket Singleton instance
export const wsClient = new PentoolkitWebSocket();

