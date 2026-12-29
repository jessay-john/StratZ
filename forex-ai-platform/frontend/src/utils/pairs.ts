/** Canonical symbol is EURUSD (spec D-06); the display form is EUR/USD. USDCNY and USDCNH are different instruments. */
export function displaySymbol(symbol: string): string {
  const s = symbol.replace(/[^A-Za-z]/g, '').toUpperCase();
  return s.length === 6 ? `${s.slice(0, 3)}/${s.slice(3)}` : symbol;
}
export function normalizeSymbol(input: string): string {
  return input.replace(/[^A-Za-z]/g, '').toUpperCase();
}
export const PROVIDER_LABELS: Record<string, string> = {
  dukascopy: 'Dukascopy', twelve_data: 'Twelve Data', alpha_vantage: 'Alpha Vantage', oanda: 'OANDA',
};
export const providerLabel = (p?: string | null): string => (p ? PROVIDER_LABELS[p] ?? p : '—');
export const PROVIDER_ROLES: Record<string, string> = {
  dukascopy: 'Historical datasets, ticks, bid/ask',
  twelve_data: 'Live market data, candles',
  alpha_vantage: 'Historical and exchange rates',
  oanda: 'Broker pricing, bid/ask, candles',
};
