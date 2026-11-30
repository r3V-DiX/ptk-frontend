/**
 * src/services/copilotWebSocket.ts
 *
 * Dedicated WebSocket client for streaming Operator Co-Pilot thoughts,
 * autonomous ReAct actions, and live swarm telemetry for an active Pentest mission.
 */

export interface CopilotThoughtEvent {
  worker_role: string;
  thought: string;
  action?: string | null;
  observation?: string | null;
  reflection?: string | null;
  details?: Record<string, unknown>;
  timestamp: string;
}

export interface CopilotMessageEvent {
  agent_run_id: string;
  reply: string;
  intent: string;
  action_taken?: string | null;
  details?: Record<string, unknown>;
  timestamp: string;
}

export interface CopilotWebSocketOptions {
  runId: string;
  token?: string | null;
  onThought?: (event: CopilotThoughtEvent) => void;
  onMessage?: (event: CopilotMessageEvent) => void;
  onError?: (err: Error) => void;
  onStatusChange?: (status: 'connecting' | 'connected' | 'disconnected' | 'error') => void;
}

export class CopilotWebSocketClient {
  private ws: WebSocket | null = null;
  private runId: string;
  private token: string | null;
  private options: CopilotWebSocketOptions;
  private isExplicitlyClosed = false;
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 5;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private pingInterval: ReturnType<typeof setInterval> | null = null;

  constructor(options: CopilotWebSocketOptions) {
    this.options = options;
    this.runId = options.runId;
    this.token = options.token || null;
  }

  public connect(): void {
    if (this.ws && (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)) {
      return;
    }

    this.isExplicitlyClosed = false;
    this.options.onStatusChange?.('connecting');

    try {
      const protocol = typeof window !== 'undefined' && window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const host = typeof window !== 'undefined' ? window.location.host : 'localhost:8000';
      const wsUrl = `${protocol}//${host}/api/v2/ws`;

      this.ws = new WebSocket(wsUrl);

      this.ws.onopen = () => {
        this.reconnectAttempts = 0;
        this.options.onStatusChange?.('connected');

        // First frame auth if token available
        if (this.token) {
          this.ws?.send(JSON.stringify({ action: 'auth', token: this.token }));
        }

        // Subscribe to run channel
        this.ws?.send(JSON.stringify({ action: 'subscribe', channel: `agent_run:${this.runId}` }));

        // Heartbeat
        this.startHeartbeat();
      };

      this.ws.onmessage = (event) => {
        try {
          const payload = JSON.parse(event.data);
          const eventType = payload.event || payload.event_type;
          const data = payload.data || payload;

          if (eventType === 'copilot_thought' || eventType === 'thought') {
            this.options.onThought?.(data as CopilotThoughtEvent);
          } else if (eventType === 'copilot_message') {
            this.options.onMessage?.(data as CopilotMessageEvent);
          } else if (data.worker_role && data.thought) {
            this.options.onThought?.(data as CopilotThoughtEvent);
          }
        } catch (err) {
          // Non-JSON frame or ping/pong frame
        }
      };

      this.ws.onerror = (evt) => {
        this.options.onError?.(new Error('WebSocket connection error'));
        this.options.onStatusChange?.('error');
      };

      this.ws.onclose = () => {
        this.stopHeartbeat();
        this.options.onStatusChange?.('disconnected');
        if (!this.isExplicitlyClosed && this.reconnectAttempts < this.maxReconnectAttempts) {
          const backoff = Math.min(1000 * Math.pow(2, this.reconnectAttempts), 10000);
          this.reconnectAttempts++;
          this.reconnectTimer = setTimeout(() => this.connect(), backoff);
        }
      };
    } catch (err) {
      this.options.onError?.(err instanceof Error ? err : new Error(String(err)));
      this.options.onStatusChange?.('error');
    }
  }

  public disconnect(): void {
    this.isExplicitlyClosed = true;
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    this.stopHeartbeat();
    if (this.ws) {
      try {
        this.ws.close();
      } catch {
        // Safe ignore
      }
      this.ws = null;
    }
  }

  private startHeartbeat(): void {
    this.stopHeartbeat();
    this.pingInterval = setInterval(() => {
      if (this.ws && this.ws.readyState === WebSocket.OPEN) {
        this.ws.send(JSON.stringify({ action: 'ping', timestamp: Date.now() }));
      }
    }, 25000);
  }

  private stopHeartbeat(): void {
    if (this.pingInterval) {
      clearInterval(this.pingInterval);
      this.pingInterval = null;
    }
  }
}
