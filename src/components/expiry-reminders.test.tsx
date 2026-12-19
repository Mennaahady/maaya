import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { EXPIRY_KEY } from '@/features/reminders/expiry';
import { ExpiryReminders } from './expiry-reminders';
import { useExpiry } from './use-expiry';

function Screen() {
  const expiry = useExpiry(true, 'en');
  return <ExpiryReminders language="en" expiry={expiry} />;
}
const flush = () => act(async () => { await Promise.resolve(); await Promise.resolve(); });
const show = async () => { const view = render(<Screen />); await flush(); return view; };
const fill = (date: string) => {
  fireEvent.click(screen.getByRole('button', { name: 'Add a date' }));
  fireEvent.change(screen.getByLabelText('Expiry date'), { target: { value: date } });
};

beforeEach(() => { vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date('2026-12-17T10:00:00Z')); });
afterEach(() => { cleanup(); vi.useRealTimers(); window.localStorage.clear(); });

describe('remind me before expiry', () => {
  it('shows the exact dates before saving, and says they are in the list only where the phone cannot alert', async () => {
    await show();
    fill('2027-03-01');
    expect(screen.getByText('30 January 2027 · 09:00 Cairo time')).toBeTruthy();
    expect(screen.getByText('28 February 2027 · 09:00 Cairo time')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    await flush();
    expect(screen.getByText('Expires 1 March 2027')).toBeTruthy();
    expect(screen.getAllByText('In this list only')).toHaveLength(3);
    expect(screen.queryByText('Scheduled on this phone')).toBeNull();
    expect(screen.getByText(/Phone notifications are not available here/)).toBeTruthy();
  });

  it('explains when no alert date is left', async () => {
    await show();
    fill('2026-12-17');
    expect(screen.getByText(/No reminder date is left/)).toBeTruthy();
  });

  it('keeps two dates after a restart and deletes one only after asking', async () => {
    const first = await show();
    fill('2027-03-01');
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    await flush();
    fill('2027-06-01');
    fireEvent.change(screen.getByLabelText('What is it for?'), { target: { value: 'residence' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    await flush();
    first.unmount();
    await show();
    expect(screen.getAllByText(/^Expires /)).toHaveLength(2);
    fireEvent.click(screen.getAllByRole('button', { name: 'Delete' })[0]);
    expect(screen.getAllByText(/^Expires /)).toHaveLength(2);
    fireEvent.click(screen.getAllByRole('button', { name: 'Delete' })[0]);
    await flush();
    expect(screen.getAllByText(/^Expires /)).toHaveLength(1);
    expect(JSON.parse(window.localStorage.getItem(EXPIRY_KEY)!).items).toHaveLength(1);
  });
});
