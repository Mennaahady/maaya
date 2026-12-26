import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cairoDay } from '@/features/office-reports/summary';
import { fakeBackend } from '@/test/fake-backend';
import { OfficeReportsPanel } from './office-reports-panel';

afterEach(() => { cleanup(); vi.unstubAllEnvs(); });
const flush = () => act(async () => { await new Promise(resolve => setTimeout(resolve, 0)); });
const on = () => vi.stubEnv('NEXT_PUBLIC_MAAYA_RECENT_REPORTS', '1');
const panel = (backend: ReturnType<typeof fakeBackend>, signedIn = true) => render(<OfficeReportsPanel language="en" officeId="heliopolis" backend={backend} signedIn={signedIn} onSignIn={() => {}} />);
const today = cairoDay(new Date());

describe('with the recent-reports switch off', () => {
  it('asks the database for nothing new and keeps the short form', async () => {
    const backend = fakeBackend();
    panel(backend);
    await flush();
    fireEvent.click(screen.getByRole('button', { name: 'Share a visit' }));
    expect(screen.queryByLabelText('What was the visit for?')).toBeNull();
    expect(screen.getByRole('button', { name: 'Send' })).toBeTruthy();
    expect(backend.listOfficePapers).not.toHaveBeenCalled();
    expect(backend.listMyOfficeReports).not.toHaveBeenCalled();
  });
});

describe('with the recent-reports switch on', () => {
  it('previews the visit before sending the service and paper kinds', async () => {
    on();
    const backend = fakeBackend();
    panel(backend);
    await flush();
    fireEvent.click(screen.getByRole('button', { name: 'Share a visit' }));
    fireEvent.change(screen.getByLabelText('What was the visit for?'), { target: { value: 'passport-new' } });
    fireEvent.click(screen.getByLabelText('Yes'));
    fireEvent.click(screen.getByLabelText('Photos'));
    fireEvent.click(screen.getByRole('button', { name: 'Check before sending' }));
    expect(screen.getByText('This is what you are sending')).toBeTruthy();
    expect(backend.submitOfficeReport).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Send' }));
    await flush();
    expect(backend.submitOfficeReport).toHaveBeenCalledWith(expect.objectContaining({ officeId: 'heliopolis', serviceId: 'passport-new', paperKinds: ['photos'], extraPapers: true }));
  });

  it('lets a person take back their own visit, after asking', async () => {
    on();
    const backend = fakeBackend();
    vi.mocked(backend.listMyOfficeReports).mockResolvedValue({ ok: true, value: [{ id: 'r1', officeId: 'heliopolis', visitDay: today, wait: '30-60', extraPapers: false, outcome: 'done', note: null }] });
    panel(backend);
    await flush();
    fireEvent.click(screen.getByRole('button', { name: 'Take it back' }));
    expect(backend.withdrawOfficeReport).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Take it back' }));
    await flush();
    expect(backend.withdrawOfficeReport).toHaveBeenCalledWith('r1');
  });

  it('shows a repeated paper as what visitors said, apart from the official list, and the date range of visits', async () => {
    on();
    const backend = fakeBackend();
    vi.mocked(backend.listOfficePapers).mockResolvedValue({ ok: true, value: [
      { officeId: 'heliopolis', serviceId: 'passport-new', kind: 'proof-of-address', people: 2, firstDay: today, lastDay: today },
      { officeId: 'qubba', serviceId: 'passport-new', kind: 'photos', people: 5, firstDay: today, lastDay: today },
    ] });
    vi.mocked(backend.listOfficeReports).mockResolvedValue({ ok: true, value: ['a', 'b'].map(id => ({ id, officeId: 'heliopolis' as const, visitDay: today, wait: '30-60' as const, extraPapers: true, outcome: 'done' as const, note: null })) });
    panel(backend, false);
    await flush();
    expect(screen.getByText(/Visitors reported being asked for: Proof of address/)).toBeTruthy();
    expect(screen.getByText('Not part of the official list. Check before you go.')).toBeTruthy();
    expect(screen.queryByText(/asked for: Photos/)).toBeNull();
    expect(screen.getByText(/^Recent visits: 2, between /)).toBeTruthy();
  });
});
