import { act, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { OfflineNotice } from './offline-notice';

afterEach(() => { vi.restoreAllMocks(); });

function setOnline(value: boolean) {
  vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(value);
}

describe('OfflineNotice', () => {
  it('shows nothing while online', () => {
    setOnline(true);
    render(<OfflineNotice language="en" />);
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('says what still works when the connection is already down', () => {
    setOnline(false);
    render(<OfflineNotice language="en" />);
    expect(screen.getByRole('status')).toHaveTextContent(/guidance and your saved journey still work/i);
    expect(screen.getByRole('status')).toHaveTextContent(/ai summary, places search, ratings and sign-in need a connection/i);
  });

  it('appears when the connection drops and goes when it returns', () => {
    setOnline(true);
    render(<OfflineNotice language="en" />);
    act(() => { setOnline(false); window.dispatchEvent(new Event('offline')); });
    expect(screen.getByRole('status')).toBeInTheDocument();
    act(() => { setOnline(true); window.dispatchEvent(new Event('online')); });
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('speaks Arabic', () => {
    setOnline(false);
    render(<OfflineNotice language="ar" />);
    expect(screen.getByRole('status')).toHaveTextContent('إنت أوفلاين');
  });
});
