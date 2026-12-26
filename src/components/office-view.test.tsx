import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { OfficeList, OfficeView } from './office-view';

afterEach(() => { cleanup(); vi.useRealTimers(); });

const base = { backend: null, signedIn: false, onSignIn: () => {}, backLabel: 'Back', onBack: () => {} };

describe('the list of offices', () => {
  it('shows all 12 and finds one by district, with no location asked', () => {
    const open = vi.fn();
    render(<OfficeList {...base} language="en" onOpen={open} />);
    expect(screen.getAllByRole('listitem')).toHaveLength(12);
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'Maadi' } });
    const items = screen.getAllByRole('listitem');
    expect(items).toHaveLength(1);
    fireEvent.click(within(items[0]).getByRole('button'));
    expect(open).toHaveBeenCalledWith('dar-el-salam');
  });
});

describe('one office', () => {
  it('works with no backend: who it serves, the source and date, unknowns said plainly', () => {
    render(<OfficeView {...base} language="en" officeId="rod-el-farag" onOpenService={() => {}} />);
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Rod El Farag');
    expect(screen.getByText(/Shubra, Sahel/)).toBeTruthy();
    expect(screen.getAllByText(/Official source:/).length).toBeGreaterThan(0);
    expect(screen.getByText('Hours not confirmed.')).toBeTruthy();
    expect(screen.getAllByText(/No source says/)).toHaveLength(2);
    expect(screen.getByText('No recent visits reported here')).toBeTruthy();
    // No link out to the authority: only the maps search.
    expect(screen.getAllByRole('link').map(link => link.getAttribute('href'))).toEqual([expect.stringMatching(/^https:\/\/www\.google\.com\/maps\/search\//)]);
  });

  it('shows what to prepare for a service the office does, and only for those', () => {
    const open = vi.fn();
    render(<OfficeView {...base} language="en" officeId="rod-el-farag" onOpenService={open} />);
    const choice = screen.getByLabelText('For which service?') as HTMLSelectElement;
    expect([...choice.options].map(option => option.value)).toEqual(['passport-new']);
    expect(screen.getByText(/Three recent colour photos/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Open the full guide' }));
    expect(open).toHaveBeenCalledWith('passport-new');
  });

  it('withholds the claims once they are due for review', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2028-01-01T00:00:00Z'));
    render(<OfficeView {...base} language="en" officeId="rod-el-farag" onOpenService={() => {}} />);
    expect(screen.queryByText(/Shubra, Sahel/)).toBeNull();
    expect(screen.queryByText(/Three recent colour photos/)).toBeNull();
    expect(screen.getAllByText(/Due for review/).length).toBeGreaterThan(0);
  });

  it('speaks Egyptian Arabic', () => {
    render(<OfficeView {...base} language="ar" officeId="heliopolis" onOpenService={() => {}} />);
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('مصر الجديدة');
    expect(screen.getByText('لسه مفيش تجارب زيارة حديثة هنا')).toBeTruthy();
  });
});
