/** Pure technical indicators, computed from valid historical candles returned by the backend. No I/O. */
export type Series = Array<number | null>;
export interface Ohlc { open: number; high: number; low: number; close: number }

const nulls = (n: number): Series => new Array<number | null>(n).fill(null);

export function sma(values: number[], period: number): Series {
  const out = nulls(values.length);
  if (period <= 0) return out;
  let sum = 0;
  for (let i = 0; i < values.length; i++) {
    sum += values[i];
    if (i >= period) sum -= values[i - period];
    if (i >= period - 1) out[i] = sum / period;
  }
  return out;
}

/** EMA seeded with the SMA of the first `period` values. */
export function ema(values: number[], period: number): Series {
  const out = nulls(values.length);
  if (period <= 0 || values.length < period) return out;
  const k = 2 / (period + 1);
  let prev = 0;
  for (let i = 0; i < period; i++) prev += values[i];
  prev /= period;
  out[period - 1] = prev;
  for (let i = period; i < values.length; i++) {
    prev = values[i] * k + prev * (1 - k);
    out[i] = prev;
  }
  return out;
}

const toRsi = (gain: number, loss: number): number => (loss === 0 ? (gain === 0 ? 50 : 100) : 100 - 100 / (1 + gain / loss));

/** Wilder RSI. A completely flat window returns 50 (neutral). */
export function rsi(closes: number[], period = 14): Series {
  const out = nulls(closes.length);
  if (closes.length <= period) return out;
  let gain = 0;
  let loss = 0;
  for (let i = 1; i <= period; i++) {
    const d = closes[i] - closes[i - 1];
    if (d >= 0) gain += d; else loss -= d;
  }
  let avgG = gain / period;
  let avgL = loss / period;
  out[period] = toRsi(avgG, avgL);
  for (let i = period + 1; i < closes.length; i++) {
    const d = closes[i] - closes[i - 1];
    avgG = (avgG * (period - 1) + (d > 0 ? d : 0)) / period;
    avgL = (avgL * (period - 1) + (d < 0 ? -d : 0)) / period;
    out[i] = toRsi(avgG, avgL);
  }
  return out;
}

export interface MacdResult { macd: Series; signal: Series; histogram: Series }
export function macd(closes: number[], fast = 12, slow = 26, signalPeriod = 9): MacdResult {
  const ef = ema(closes, fast);
  const es = ema(closes, slow);
  const line: Series = closes.map((_, i) => {
    const a = ef[i];
    const b = es[i];
    return a !== null && b !== null ? a - b : null;
  });
  const signal = nulls(closes.length);
  const histogram = nulls(closes.length);
  const first = line.findIndex((v) => v !== null);
  if (first >= 0) {
    const defined = line.slice(first) as number[];
    const s = ema(defined, signalPeriod);
    s.forEach((v, j) => { signal[first + j] = v; });
  }
  line.forEach((v, i) => {
    const s = signal[i];
    histogram[i] = v !== null && s !== null ? v - s : null;
  });
  return { macd: line, signal, histogram };
}

export interface BollingerResult { middle: Series; upper: Series; lower: Series }
/** Population standard deviation, as used by most charting platforms. */
export function bollinger(closes: number[], period = 20, mult = 2): BollingerResult {
  const middle = sma(closes, period);
  const upper = nulls(closes.length);
  const lower = nulls(closes.length);
  for (let i = period - 1; i < closes.length; i++) {
    const m = middle[i];
    if (m === null) continue;
    let sq = 0;
    for (let j = i - period + 1; j <= i; j++) sq += (closes[j] - m) ** 2;
    const sd = Math.sqrt(sq / period);
    upper[i] = m + mult * sd;
    lower[i] = m - mult * sd;
  }
  return { middle, upper, lower };
}

/** Wilder ATR. The first true range is high minus low. */
export function atr(candles: Ohlc[], period = 14): Series {
  const out = nulls(candles.length);
  if (candles.length < period) return out;
  const tr = candles.map((c, i) => (i === 0 ? c.high - c.low : Math.max(c.high - c.low, Math.abs(c.high - candles[i - 1].close), Math.abs(c.low - candles[i - 1].close))));
  let prev = 0;
  for (let i = 0; i < period; i++) prev += tr[i];
  prev /= period;
  out[period - 1] = prev;
  for (let i = period; i < candles.length; i++) {
    prev = (prev * (period - 1) + tr[i]) / period;
    out[i] = prev;
  }
  return out;
}

export interface Pivot { index: number; price: number; kind: 'high' | 'low' }
/** Fractal pivots: a pivot needs `right` later candles, so the newest candles never produce one (no look-ahead). */
export function findPivots(candles: Ohlc[], left = 5, right = 5): Pivot[] {
  const out: Pivot[] = [];
  for (let i = left; i < candles.length - right; i++) {
    let isHigh = true;
    let isLow = true;
    for (let j = i - left; j <= i + right; j++) {
      if (j === i) continue;
      if (j < i) {
        if (candles[j].high >= candles[i].high) isHigh = false;
        if (candles[j].low <= candles[i].low) isLow = false;
      } else {
        if (candles[j].high > candles[i].high) isHigh = false;
        if (candles[j].low < candles[i].low) isLow = false;
      }
      if (!isHigh && !isLow) break;
    }
    if (isHigh) out.push({ index: i, price: candles[i].high, kind: 'high' });
    if (isLow) out.push({ index: i, price: candles[i].low, kind: 'low' });
  }
  return out;
}

export interface Level { price: number; touches: number; kind: 'support' | 'resistance' }
/** Support and resistance from clustered pivots. Levels below the last close are support, above are resistance. */
export function supportResistance(candles: Ohlc[], opts: { left?: number; right?: number; maxPerSide?: number; tolerance?: number } = {}): Level[] {
  if (candles.length < 20) return [];
  const { left = 5, right = 5, maxPerSide = 3 } = opts;
  const last = candles[candles.length - 1].close;
  const a = atr(candles, 14);
  const lastAtr = [...a].reverse().find((v) => v !== null) ?? last * 0.001;
  const tolerance = opts.tolerance ?? (lastAtr as number) * 0.5;
  const prices = findPivots(candles, left, right).map((p) => p.price).sort((x, y) => x - y);
  const clusters: Array<{ sum: number; n: number }> = [];
  for (const p of prices) {
    const c = clusters[clusters.length - 1];
    if (c && Math.abs(p - c.sum / c.n) <= tolerance) { c.sum += p; c.n += 1; } else clusters.push({ sum: p, n: 1 });
  }
  const levels: Level[] = clusters.map((c) => {
    const price = c.sum / c.n;
    return { price, touches: c.n, kind: price < last ? 'support' : 'resistance' };
  });
  const pick = (kind: Level['kind']) => levels.filter((l) => l.kind === kind).sort((x, y) => Math.abs(x.price - last) - Math.abs(y.price - last)).slice(0, maxPerSide);
  return [...pick('support'), ...pick('resistance')].sort((x, y) => y.price - x.price);
}

export interface Reading { name: string; reading: 'bullish' | 'bearish' | 'neutral'; detail: string }
const lastOf = (s: Series): number | null => { for (let i = s.length - 1; i >= 0; i--) if (s[i] !== null) return s[i]; return null; };

/** Descriptive summary of indicator readings. It describes the current state; it is not a trading recommendation. */
export function technicalSummary(candles: Ohlc[]): Reading[] {
  const closes = candles.map((c) => c.close);
  if (closes.length < 30) return [];
  const price = closes[closes.length - 1];
  const out: Reading[] = [];
  const r = lastOf(rsi(closes, 14));
  if (r !== null) out.push({ name: 'RSI (14)', reading: r >= 70 ? 'bearish' : r <= 30 ? 'bullish' : 'neutral', detail: `${r.toFixed(1)}${r >= 70 ? ' (overbought zone)' : r <= 30 ? ' (oversold zone)' : ''}` });
  const m = macd(closes);
  const h = lastOf(m.histogram);
  if (h !== null) out.push({ name: 'MACD (12,26,9)', reading: h > 0 ? 'bullish' : h < 0 ? 'bearish' : 'neutral', detail: `histogram ${h.toFixed(6)}` });
  for (const p of [20, 50]) {
    const e = lastOf(ema(closes, p));
    if (e !== null) out.push({ name: `EMA ${p}`, reading: price > e ? 'bullish' : price < e ? 'bearish' : 'neutral', detail: `price ${price > e ? 'above' : 'below'} EMA ${p}` });
  }
  const s200 = lastOf(sma(closes, 200));
  if (s200 !== null) out.push({ name: 'SMA 200', reading: price > s200 ? 'bullish' : price < s200 ? 'bearish' : 'neutral', detail: `price ${price > s200 ? 'above' : 'below'} SMA 200` });
  const b = bollinger(closes, 20, 2);
  const up = lastOf(b.upper);
  const lo = lastOf(b.lower);
  if (up !== null && lo !== null) out.push({ name: 'Bollinger (20,2)', reading: price > up ? 'bearish' : price < lo ? 'bullish' : 'neutral', detail: price > up ? 'close above upper band' : price < lo ? 'close below lower band' : 'inside the bands' });
  return out;
}
export const latest = lastOf;
