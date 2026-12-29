import { cleanup, fireEvent, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { renderWithProviders } from '@/tests/utils';
import { NAV_ITEMS } from './nav';
import { Sidebar } from './Sidebar';
import { connectionView } from './ConnectionStatus';

describe('Sidebar (responsive behaviour)', () => {
  it('lists the eleven required sections under the application name', () => {
    renderWithProviders(<Sidebar mobileOpen onClose={() => {}} />);
    expect(NAV_ITEMS).toHaveLength(11);
    ['Overview', 'Forex Markets', 'Market Analysis', 'Multi-Timeframe Analysis', 'SMC Analysis', 'AI Trading Signals', 'Risk Management', 'Backtesting', 'Trading Journal', 'Data Providers', 'Settings']
      .forEach((l) => expect(screen.getByRole('link', { name: l })).toBeInTheDocument());
    expect(screen.getAllByText('FOREX AI TERMINAL').length).toBeGreaterThan(0);
  });
  it('is an off-canvas drawer on small screens and static on large screens', () => {
    renderWithProviders(<Sidebar mobileOpen={false} onClose={() => {}} />);
    const closed = screen.getByLabelText('Primary navigation');
    expect(closed.className).toContain('-translate-x-full');
    expect(closed.className).toContain('lg:static');
    cleanup();
    renderWithProviders(<Sidebar mobileOpen onClose={() => {}} />);
    expect(screen.getByLabelText('Primary navigation').className).toContain('translate-x-0');
  });
  it('closes the drawer when a link is chosen', () => {
    let closed = 0;
    renderWithProviders(<Sidebar mobileOpen onClose={() => { closed += 1; }} />);
    fireEvent.click(screen.getByRole('link', { name: 'Settings' }));
    expect(closed).toBe(1);
  });
});

describe('connectionView', () => {
  it('reports offline, streaming and polling states honestly', () => {
    expect(connectionView('down', 'open').status).toBe('down');
    expect(connectionView('up', 'open').label).toContain('WebSocket');
    expect(connectionView('up', 'unavailable', 'no route').label).toBe('REST polling');
    expect(connectionView('up', 'reconnecting').label).toContain('reconnecting');
    expect(connectionView('checking', 'idle').status).toBe('idle');
  });
});
