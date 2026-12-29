import type { WsEnvelope, WsStatus } from '@/types/ws';
import { isApiError } from '@/utils/errors';
import { resolveBaseUrl } from './api';
import { systemService } from './systemService';

export type MessageListener = (msg: WsEnvelope) => void;
export type StatusListener = (status: WsStatus, info?: string) => void;

export interface SocketDeps {
  getTicket: () => Promise<string>;
  buildUrl: (ticket: string) => string;
  WebSocketImpl?: typeof WebSocket;
  baseDelayMs?: number;
  maxDelayMs?: number;
  heartbeatMs?: number;
  pongTimeoutMs?: number;
}

/**
 * Native WebSocket client for the backend protocol (spec section 6): one-time ticket, subscribe by channel with
 * reference counting, per-channel sequence numbers and resume, application heartbeat, exponential backoff with jitter.
 * It stops (status 'unavailable') when the backend has no WebSocket route or rejects the key; callers fall back to REST polling.
 */
export class MarketSocket {
  private ws: WebSocket | null = null;
  private status: WsStatus = 'idle';
  private attempt = 0;
  private stopped = true;
  private hadConnection = false;
  private idCounter = 0;
  private readonly channels = new Map<string, number>();
  private readonly seqs = new Map<string, number>();
  private readonly listeners = new Set<MessageListener>();
  private readonly statusListeners = new Set<StatusListener>();
  private reconnectTimer?: ReturnType<typeof setTimeout>;
  private heartbeatTimer?: ReturnType<typeof setInterval>;
  private pongTimer?: ReturnType<typeof setTimeout>;

  constructor(private readonly deps: SocketDeps) {}

  getStatus(): WsStatus { return this.status; }
  onMessage(l: MessageListener): () => void { this.listeners.add(l); return () => this.listeners.delete(l); }
  onStatus(l: StatusListener): () => void { this.statusListeners.add(l); return () => this.statusListeners.delete(l); }
  activeChannels(): string[] { return [...this.channels.keys()]; }

  start(): void {
    if (!this.stopped) return;
    this.stopped = false;
    this.attempt = 0;
    void this.connect();
  }

  stop(): void {
    this.stopped = true;
    this.clearTimers();
    if (this.ws) {
      const ws = this.ws;
      this.ws = null;
      ws.onclose = null;
      try { ws.close(1000, 'client closing'); } catch { /* already closed */ }
    }
    this.setStatus('closed');
  }

  retain(channel: string): void {
    const n = this.channels.get(channel) ?? 0;
    this.channels.set(channel, n + 1);
    if (n === 0) this.send({ type: 'subscribe', id: this.nextId(), channels: [channel] });
  }

  release(channel: string): void {
    const n = this.channels.get(channel);
    if (n === undefined) return;
    if (n <= 1) {
      this.channels.delete(channel);
      this.seqs.delete(channel);
      this.send({ type: 'unsubscribe', id: this.nextId(), channels: [channel] });
    } else this.channels.set(channel, n - 1);
  }

  private nextId(): string { return `c${++this.idCounter}`; }

  private setStatus(s: WsStatus, info?: string): void {
    this.status = s;
    this.statusListeners.forEach((l) => l(s, info));
  }

  private send(obj: unknown): void {
    if (this.ws && this.ws.readyState === 1) this.ws.send(JSON.stringify(obj));
  }

  private clearTimers(): void {
    clearTimeout(this.reconnectTimer);
    clearInterval(this.heartbeatTimer);
    clearTimeout(this.pongTimer);
  }

  private async connect(): Promise<void> {
    if (this.stopped) return;
    this.setStatus(this.hadConnection ? 'reconnecting' : 'connecting');
    let ticket: string;
    try {
      ticket = await this.deps.getTicket();
    } catch (e) {
      if (this.stopped) return;
      if (isApiError(e) && (e.code === 'ENDPOINT_NOT_IMPLEMENTED' || e.status === 401 || e.status === 403)) {
        this.setStatus('unavailable', e.code === 'ENDPOINT_NOT_IMPLEMENTED' ? 'WebSocket route not available on this backend' : 'API key rejected for WebSocket');
        return;
      }
      this.scheduleReconnect();
      return;
    }
    if (this.stopped) return;
    const Impl = this.deps.WebSocketImpl ?? WebSocket;
    const ws = new Impl(this.deps.buildUrl(ticket));
    this.ws = ws;
    ws.onopen = () => {
      this.attempt = 0;
      const resumed = this.hadConnection;
      this.hadConnection = true;
      this.setStatus('open');
      const channels = [...this.channels.keys()];
      if (channels.length) this.send({ type: 'subscribe', id: this.nextId(), channels });
      if (resumed && this.seqs.size) this.send({ type: 'resume', id: this.nextId(), channels: Object.fromEntries(this.seqs) });
      this.startHeartbeat();
    };
    ws.onmessage = (ev: MessageEvent) => {
      let msg: WsEnvelope;
      try { msg = JSON.parse(String(ev.data)) as WsEnvelope; } catch { return; }
      if (msg.type === 'pong') { clearTimeout(this.pongTimer); return; }
      if (msg.channel && typeof msg.seq === 'number') this.seqs.set(msg.channel, msg.seq);
      if (msg.type === 'resync_required' && msg.channel) this.seqs.delete(msg.channel);
      this.listeners.forEach((l) => l(msg));
    };
    ws.onerror = () => { /* the close event follows and drives reconnection */ };
    ws.onclose = (ev: CloseEvent) => {
      this.clearTimers();
      this.ws = null;
      if (this.stopped) { this.setStatus('closed'); return; }
      if (ev.code === 1000) { this.setStatus('closed'); return; }
      if (ev.code === 4010) { this.setStatus('unavailable', 'Unsupported WebSocket protocol version'); return; }
      if (ev.code === 4001) { this.attempt = 0; void this.connect(); return; } // new ticket immediately
      this.scheduleReconnect();
    };
  }

  private scheduleReconnect(): void {
    if (this.stopped) return;
    const base = this.deps.baseDelayMs ?? 1000;
    const max = this.deps.maxDelayMs ?? 30_000;
    const delay = Math.min(max, base * 2 ** this.attempt) + Math.random() * base;
    this.attempt += 1;
    this.setStatus('reconnecting');
    this.reconnectTimer = setTimeout(() => { void this.connect(); }, delay);
  }

  private startHeartbeat(): void {
    clearInterval(this.heartbeatTimer);
    this.heartbeatTimer = setInterval(() => {
      this.send({ type: 'ping', id: this.nextId() });
      clearTimeout(this.pongTimer);
      this.pongTimer = setTimeout(() => { try { this.ws?.close(4000, 'pong timeout'); } catch { /* ignore */ } }, this.deps.pongTimeoutMs ?? 10_000);
    }, this.deps.heartbeatMs ?? 25_000);
  }
}

export function buildWsUrl(ticket: string): string {
  const base = resolveBaseUrl();
  const origin = base ? base.replace(/^http/, 'ws') : `${window.location.protocol === 'https:' ? 'wss' : 'ws'}://${window.location.host}`;
  return `${origin}/ws?ticket=${encodeURIComponent(ticket)}&v=1`;
}

export const marketSocket = new MarketSocket({
  getTicket: async () => (await systemService.wsTicket()).ticket,
  buildUrl: buildWsUrl,
});
