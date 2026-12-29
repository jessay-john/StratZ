import { describe, expect, it } from 'vitest';
import { atr, bollinger, ema, findPivots, macd, rsi, sma, supportResistance, technicalSummary } from './indicators';

describe('indicators', () => {
  it('sma averages the trailing window', () => {
    expect(sma([1, 2, 3, 4, 5], 3)).toEqual([null, null, 2, 3, 4]);
  });
  it('ema seeds with the sma and then smooths', () => {
    const e = ema([1, 2, 3, 4, 5], 3);
    expect(e[2]).toBeCloseTo(2, 9);
    expect(e[3]).toBeCloseTo(3, 9);
    expect(e[4]).toBeCloseTo(4, 9);
  });
  it('rsi is 100 for a rising series, 0 for a falling one and 50 for a flat one', () => {
    const up = Array.from({ length: 40 }, (_, i) => 100 + i);
    expect(rsi(up)[39]).toBeCloseTo(100, 9);
    expect(rsi([...up].reverse())[39]).toBeCloseTo(0, 9);
    expect(rsi(new Array(30).fill(1.1))[29]).toBeCloseTo(50, 9);
  });
  it('rsi stays inside 0..100', () => {
    const wave = Array.from({ length: 200 }, (_, i) => 1.1 + Math.sin(i / 3) * 0.01 + (i % 7) * 0.0003);
    rsi(wave).forEach((v) => { if (v !== null) { expect(v).toBeGreaterThan(-1e-9); expect(100 - v).toBeGreaterThan(-1e-9); } });
  });
  it('macd histogram equals macd minus signal', () => {
    const closes = Array.from({ length: 80 }, (_, i) => Math.sin(i / 5) * 2 + 100);
    const m = macd(closes);
    const k = closes.length - 1;
    expect((m.macd[k] as number) - (m.signal[k] as number)).toBeCloseTo(m.histogram[k] as number, 9);
  });
  it('bollinger bands collapse on a flat series', () => {
    const b = bollinger(new Array(25).fill(5));
    expect(b.upper[24]).toBeCloseTo(5, 9);
    expect(b.lower[24]).toBeCloseTo(5, 9);
  });
  it('atr of a constant range is that range', () => {
    const c = Array.from({ length: 30 }, () => ({ open: 1, high: 2, low: 1, close: 1.5 }));
    expect(atr(c, 14)[29]).toBeCloseTo(1, 9);
  });
  it('pivots need candles on both sides, so the newest bars never form one', () => {
    const c = Array.from({ length: 120 }, (_, i) => { const p = 100 + Math.sin(i / 4) * 5; return { open: p, high: p + 0.5, low: p - 0.5, close: p }; });
    const pv = findPivots(c, 5, 5);
    expect(pv.length).toBeGreaterThan(0);
    pv.forEach((p) => expect(p.index).toBeLessThanOrEqual(c.length - 6));
  });
  it('support sits below the last close and resistance above', () => {
    const c = Array.from({ length: 160 }, (_, i) => { const p = 100 + Math.sin(i / 4) * 5; return { open: p, high: p + 0.5, low: p - 0.5, close: p }; });
    const last = c[c.length - 1].close;
    supportResistance(c).forEach((l) => { if (l.kind === 'support') expect(l.price).toBeLessThan(last); else expect(l.price).toBeGreaterThan(last - 1e-9); });
  });
  it('returns no readings for too little data', () => {
    expect(technicalSummary([{ open: 1, high: 1, low: 1, close: 1 }])).toEqual([]);
  });
});
