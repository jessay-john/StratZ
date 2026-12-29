import { fireEvent, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { renderWithProviders } from '@/tests/utils';
import { ApiError } from '@/utils/errors';
import { ErrorState } from './ErrorState';

describe('ErrorState', () => {
  it('explains an unreachable backend and offers a retry', () => {
    const retry = vi.fn();
    renderWithProviders(<ErrorState error={new ApiError({ message: 'x', kind: 'network' })} onRetry={retry} />);
    expect(screen.getByRole('alert')).toHaveTextContent('Backend unavailable');
    fireEvent.click(screen.getByRole('button', { name: /retry/i }));
    expect(retry).toHaveBeenCalled();
  });
  it('links an authentication error to Settings', () => {
    renderWithProviders(<ErrorState error={new ApiError({ message: 'x', kind: 'http', status: 401, code: 'UNAUTHORIZED' })} />);
    expect(screen.getByRole('link', { name: 'Open Settings' })).toHaveAttribute('href', '/settings');
  });
  it('shows the backend milestone for a route that does not exist yet', () => {
    renderWithProviders(<ErrorState error={new ApiError({ message: 'x', kind: 'http', status: 404, code: 'ENDPOINT_NOT_IMPLEMENTED', url: '/api/backtests' })} />);
    expect(screen.getByRole('alert')).toHaveTextContent('MS-10');
  });
  it('does not offer a retry for errors that retrying cannot fix', () => {
    renderWithProviders(<ErrorState error={new ApiError({ message: 'x', kind: 'http', status: 409, code: 'INSTRUMENT_UNAVAILABLE' })} onRetry={() => {}} />);
    expect(screen.queryByRole('button', { name: /retry/i })).toBeNull();
  });
  it('renders a 422 as an invalid-request message', () => {
    renderWithProviders(<ErrorState error={new ApiError({ message: 'bad', kind: 'http', status: 422, code: 'VALIDATION_ERROR', details: { fields: ['timeframe: required'] } })} />);
    expect(screen.getByRole('alert')).toHaveTextContent('timeframe: required');
  });
});
