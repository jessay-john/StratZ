import { render } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const m = vi.hoisted(() => {
  const series = { setData: vi.fn(), update: vi.fn(), applyOptions: vi.fn(), createPriceLine: vi.fn(() => ({})), removePriceLine: vi.fn(), setMarkers: vi.fn() };
  const chart = {
    addCandlestickSeries: vi.fn(() => series), addHistogramSeries: vi.fn(() => ({ setData: vi.fn() })), addLineSeries: vi.fn(() => ({ setData: vi.fn() })),
    priceScale: vi.fn(() => ({ applyOptions: vi.fn() })), timeScale: vi.fn(() => ({ fitContent: vi.fn() })), applyOptions: vi.fn(), remove: vi.fn(), removeSeries: vi.fn(),
  };
  return { series, chart, createChart: vi.fn(() => chart) };
});
vi.mock('lightweight-charts', () => ({
  createChart: m.createChart, ColorType: { Solid: 'solid' }, CrosshairMode: { Normal: 0 }, LineStyle: { Solid: 0, Dotted: 1, Dashed: 2 },
}));

import { CandlestickChart } from './CandlestickChart';

const candles = [{ time: 100, open: 1, high: 2, low: 0.5, close: 1.5 }, { time: 160, open: 1.5, high: 2.5, low: 1, close: 2 }];

describe('CandlestickChart', () => {
  beforeEach(() => { Object.values(m.series).forEach((f) => f.mockClear()); m.chart.remove.mockClear(); });

  it('passes exactly the supplied candles to the chart', () => {
    render(<CandlestickChart candles={candles} />);
    expect(m.series.setData).toHaveBeenCalledWith(candles);
  });
  it('does not invent candles when there are none', () => {
    render(<CandlestickChart candles={[]} />);
    expect(m.series.setData).toHaveBeenCalledWith([]);
  });
  it('applies price lines and markers from props', () => {
    render(<CandlestickChart candles={candles} priceLines={[{ id: 'a', price: 1.2, color: '#fff', title: 'OB' }]} markers={[{ time: 160, position: 'belowBar', color: '#0f0', shape: 'arrowUp', text: 'BOS' }]} />);
    expect(m.series.createPriceLine).toHaveBeenCalledTimes(1);
    expect(m.series.setMarkers).toHaveBeenLastCalledWith([{ time: 160, position: 'belowBar', color: '#0f0', shape: 'arrowUp', text: 'BOS' }]);
  });
  it('updates with a newer live candle but ignores one older than the newest bar', () => {
    const { rerender } = render(<CandlestickChart candles={candles} liveCandle={null} />);
    rerender(<CandlestickChart candles={candles} liveCandle={{ time: 50, open: 1, high: 1, low: 1, close: 1 }} />);
    expect(m.series.update).not.toHaveBeenCalled();
    rerender(<CandlestickChart candles={candles} liveCandle={{ time: 220, open: 2, high: 3, low: 2, close: 2.5 }} />);
    expect(m.series.update).toHaveBeenCalledTimes(1);
  });
  it('removes the chart on unmount', () => {
    const { unmount } = render(<CandlestickChart candles={candles} />);
    unmount();
    expect(m.chart.remove).toHaveBeenCalled();
  });
});
