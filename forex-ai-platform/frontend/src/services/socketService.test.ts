import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '@/utils/errors';
import { MarketSocket } from './socketService';

class MockWebSocket {
  static instances: MockWebSocket[] = [];
  readyState = 0;
  sent: Array<Record<string, unknown>> = [];
  onopen: (() => void) | null = null;
  onmessage: ((e: MessageEvent) => void) | null = null;
  onclose: ((e: CloseEvent) => void) | null = null;
  onerror: (() => void) | null = null;
  closedWith: number | null = null;
  constructor(public url: string) { MockWebSocket.instances.push(this); }
  send(d: string) { this.sent.push(JSON.parse(d) as Record<string, unknown>); }
  close(code = 1000) { this.closedWith = code; this.readyState = 3; this.onclose?.({ code } as CloseEvent); }
  open() { this.readyState = 1; this.onopen?.(); }
  receive(msg: unknown) { this.onmessage?.({ data: typeof msg === 'string' ? msg : JSON.stringify(msg) } as MessageEvent); }
  serverClose(code: number) { this.readyState = 3; this.onclose?.({ code } as CloseEvent); }
}
const last = () => MockWebSocket.instances[MockWebSocket.instances.length - 1];
const types = (ws: MockWebSocket) => ws.sent.map((m) => m.type);
const flush = () => vi.advanceTimersByTimeAsync(0);

function make(over: Partial<ConstructorParameters<typeof MarketSocket>[0]> = {}) {
  return new MarketSocket({
    getTicket: async () => 'tkt', buildUrl: (t) => `ws://test/ws?ticket=${t}&v=1`, WebSocketImpl: MockWebSocket as unknown as typeof WebSocket,
    baseDelayMs: 10, maxDelayMs: 100, heartbeatMs: 1000, pongTimeoutMs: 200, ...over,
  });
}

describe('MarketSocket', () => {
  beforeEach(() => { MockWebSocket.instances = []; vi.useFakeTimers(); vi.spyOn(Math, 'random').mockReturnValue(0); });
  afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks(); });

  it('connects with a ticket and reports its status', async () => {
    const s = make(); const statuses: string[] = []; s.onStatus((x) => statuses.push(x));
    s.start(); await flush();
    expect(last().url).toBe('ws://test/ws?ticket=tkt&v=1');
    last().open();
    expect(statuses).toEqual(['connecting', 'open']);
  });
  it('subscribes retained channels on open and uses reference counting', async () => {
    const s = make(); s.retain('price:EURUSD:oanda'); s.retain('price:EURUSD:oanda');
    s.start(); await flush(); last().open();
    expect(last().sent[0]).toMatchObject({ type: 'subscribe', channels: ['price:EURUSD:oanda'] });
    s.retain('candle:EURUSD:oanda:1m');
    expect(types(last())).toEqual(['subscribe', 'subscribe']);
    s.release('price:EURUSD:oanda');
    expect(types(last())).toEqual(['subscribe', 'subscribe']);
    s.release('price:EURUSD:oanda');
    expect(types(last()).pop()).toBe('unsubscribe');
  });
  it('delivers messages to listeners, ignores malformed JSON and consumes pongs', async () => {
    const s = make(); const got: string[] = []; s.onMessage((m) => got.push(m.type));
    s.start(); await flush(); last().open();
    last().receive({ v: 1, type: 'price.tick', channel: 'c', seq: 1, ts: '', data: {} });
    last().receive('not json'); last().receive({ type: 'pong' });
    expect(got).toEqual(['price.tick']);
  });
  it('reconnects with backoff after an abnormal close and resumes from the last sequence numbers', async () => {
    const s = make(); s.retain('price:EURUSD:oanda');
    s.start(); await flush(); last().open();
    last().receive({ v: 1, type: 'price.tick', channel: 'price:EURUSD:oanda', seq: 41, ts: '', data: {} });
    last().serverClose(1006);
    expect(s.getStatus()).toBe('reconnecting');
    await vi.advanceTimersByTimeAsync(50);
    expect(MockWebSocket.instances).toHaveLength(2);
    last().open();
    expect(s.getStatus()).toBe('open');
    expect(types(last())).toEqual(['subscribe', 'resume']);
    expect(last().sent[1]).toMatchObject({ channels: { 'price:EURUSD:oanda': 41 } });
  });
  it('stops with status unavailable when the backend has no WebSocket route', async () => {
    const s = make({ getTicket: async () => { throw new ApiError({ message: 'nf', kind: 'http', status: 404, code: 'ENDPOINT_NOT_IMPLEMENTED' }); } });
    s.start(); await flush(); await vi.advanceTimersByTimeAsync(500);
    expect(s.getStatus()).toBe('unavailable');
    expect(MockWebSocket.instances).toHaveLength(0);
  });
  it('retries the ticket request on a network failure', async () => {
    let n = 0;
    const s = make({ getTicket: async () => { n += 1; if (n === 1) throw new ApiError({ message: 'x', kind: 'network' }); return 'tkt'; } });
    s.start(); await flush(); expect(s.getStatus()).toBe('reconnecting');
    await vi.advanceTimersByTimeAsync(50);
    expect(MockWebSocket.instances).toHaveLength(1);
  });
  it('does not reconnect after a normal close or an unsupported protocol version', async () => {
    const s = make(); s.start(); await flush(); last().open(); last().serverClose(4010);
    expect(s.getStatus()).toBe('unavailable');
    await vi.advanceTimersByTimeAsync(500);
    expect(MockWebSocket.instances).toHaveLength(1);
    const s2 = make(); s2.start(); await flush(); last().open(); last().serverClose(1000);
    expect(s2.getStatus()).toBe('closed');
  });
  it('asks for a new ticket immediately after close code 4001', async () => {
    let tickets = 0;
    const s = make({ getTicket: async () => `t${++tickets}` });
    s.start(); await flush(); last().open(); last().serverClose(4001); await flush();
    expect(MockWebSocket.instances).toHaveLength(2);
    expect(last().url).toContain('ticket=t2');
  });
  it('stop() closes the socket and prevents reconnection', async () => {
    const s = make(); s.start(); await flush(); last().open(); s.stop();
    expect(s.getStatus()).toBe('closed');
    await vi.advanceTimersByTimeAsync(500);
    expect(MockWebSocket.instances).toHaveLength(1);
  });
  it('sends heartbeats and reconnects when the pong is missing', async () => {
    const s = make(); s.start(); await flush(); last().open();
    await vi.advanceTimersByTimeAsync(1000);
    expect(types(last())).toContain('ping');
    await vi.advanceTimersByTimeAsync(250);
    expect(MockWebSocket.instances[0].closedWith).toBe(4000);
    await vi.advanceTimersByTimeAsync(50);
    expect(MockWebSocket.instances.length).toBeGreaterThan(1);
  });
});
