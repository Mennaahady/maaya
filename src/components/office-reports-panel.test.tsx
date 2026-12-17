import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getBackend } from '@/infrastructure/backend';
import type { OfficeReport } from '@/features/office-reports/offices';
import { cairoDay, daysBefore } from '@/features/office-reports/summary';
import { expectNoViolations } from '@/test/a11y';
import { fakeBackend } from '@/test/fake-backend';
import HomeScreen from './home-screen';
import { OfficeReportsPanel } from './office-reports-panel';

vi.mock('@/infrastructure/backend', () => ({ getBackend: vi.fn(() => null) }));
vi.mock('./places-map', () => ({ default: () => <div role="application" aria-label="Map of places" /> }));

beforeEach(() => window.localStorage.setItem('maaya.welcome.v1', 'seen'));
afterEach(() => { window.localStorage.clear(); vi.mocked(getBackend).mockReturnValue(null); });

const today = cairoDay(new Date());
const report = (id: string, over: Partial<OfficeReport> = {}): OfficeReport => ({ id, officeId: 'abbasiya', visitDay: today, wait: '30-60', extraPapers: false, outcome: 'done', note: null, ...over });
const reports: OfficeReport[] = [
  report('r1', { extraPapers: true, note: 'Bring a photocopy of the ID' }),
  report('r2'),
  report('r3', { officeId: 'heliopolis', visitDay: daysBefore(today, 1), wait: 'over-2h' }),
];
const withReports = (over = {}) => fakeBackend({ listOfficeReports: vi.fn().mockResolvedValue({ ok: true, value: reports }), ...over });
const props = { signedIn: true, onSignIn: () => {} };

describe('OfficeReportsPanel', () => {
  it('shows one line per office from the summary, in English and Arabic', async () => {
    const { unmount } = render(<OfficeReportsPanel language="en" backend={withReports()} {...props} />);
    expect(await screen.findByText(/Abbasiya/)).toBeInTheDocument();
    expect(screen.getByText(/2 visits in the last 2 weeks/)).toBeInTheDocument();
    expect(screen.getByText(/usually 30 to 60 minutes/)).toBeInTheDocument();
    expect(screen.getByText(/1 of 2 asked for extra papers/)).toBeInTheDocument();
    expect(screen.getByText(/Heliopolis/)).toBeInTheDocument();
    expect(screen.getByText(/not official information/)).toBeInTheDocument();
    expect(screen.queryByText(/verified/i)).not.toBeInTheDocument();
    unmount();
    render(<OfficeReportsPanel language="ar" backend={withReports()} {...props} />);
    expect(await screen.findByText(/العباسية/)).toBeInTheDocument();
    expect(screen.getByText(/مصر الجديدة/)).toBeInTheDocument();
    expect(screen.getByText(/زيارتين في آخر أسبوعين/)).toBeInTheDocument();
    expect(screen.getByText(/عادةً من ٣٠ لـ ٦٠ دقيقة/)).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'في مكاتب الجوازات الفترة دي' })).toBeInTheDocument();
  });

  it('counts visits with the right form in English and Arabic', async () => {
    const many = (n: number) => Array.from({ length: n }, (_, i) => report(`m${i}`));
    for (const [n, en] of [[1, '1 visit in the last 2 weeks'], [3, '3 visits in the last 2 weeks']] as const) {
      const view = render(<OfficeReportsPanel language="en" backend={fakeBackend({ listOfficeReports: vi.fn().mockResolvedValue({ ok: true, value: many(n) }) })} {...props} />);
      expect(await screen.findByText(new RegExp(en))).toBeInTheDocument();
      view.unmount();
    }
    for (const [n, ar] of [[1, 'زيارة واحدة في آخر أسبوعين'], [2, 'زيارتين في آخر أسبوعين'], [3, '٣ زيارات في آخر أسبوعين'], [11, '١١ زيارة في آخر أسبوعين']] as const) {
      const view = render(<OfficeReportsPanel language="ar" backend={fakeBackend({ listOfficeReports: vi.fn().mockResolvedValue({ ok: true, value: many(n) }) })} {...props} />);
      expect(await screen.findByText(new RegExp(ar))).toBeInTheDocument();
      view.unmount();
    }
    render(<OfficeReportsPanel language="en" backend={withReports()} {...props} />);
    expect(await screen.findByText(/1 of 2 asked for extra papers/)).toBeInTheDocument();
  });

  it('marks the date invalid when "Earlier this week" has no date', async () => {
    const user = userEvent.setup();
    render(<OfficeReportsPanel language="en" backend={fakeBackend()} {...props} />);
    await user.click(await screen.findByRole('button', { name: 'Tell us about your visit' }));
    await user.click(screen.getByRole('radio', { name: 'Earlier this week' }));
    await user.click(screen.getByRole('button', { name: 'Send' }));
    expect(screen.getByLabelText('Date of the visit')).toHaveAttribute('aria-invalid', 'true');
  });

  it('shows the empty line when there are no reports', async () => {
    render(<OfficeReportsPanel language="en" backend={fakeBackend()} {...props} />);
    expect(await screen.findByText('No visits reported yet in the last 14 days.')).toBeInTheDocument();
  });

  it('asks a signed-out person to sign in instead of showing the form', async () => {
    const onSignIn = vi.fn();
    render(<OfficeReportsPanel language="en" backend={fakeBackend()} signedIn={false} onSignIn={onSignIn} />);
    await userEvent.setup().click(await screen.findByRole('button', { name: 'Sign in to tell us about your visit' }));
    expect(onSignIn).toHaveBeenCalled();
    expect(screen.queryByRole('button', { name: 'Send' })).not.toBeInTheDocument();
  });

  async function fill(user: ReturnType<typeof userEvent.setup>) {
    await user.click(await screen.findByRole('button', { name: 'Tell us about your visit' }));
    await user.selectOptions(screen.getByLabelText('Office'), 'rod-el-farag');
    await user.click(screen.getByRole('radio', { name: 'Yesterday' }));
    await user.click(screen.getByRole('radio', { name: '1 to 2 hours' }));
    await user.click(screen.getByRole('radio', { name: 'Yes' }));
    await user.click(screen.getByRole('radio', { name: 'Partly done' }));
  }

  it('sends the chosen office, day, wait, papers and outcome', async () => {
    const backend = withReports();
    const user = userEvent.setup();
    render(<OfficeReportsPanel language="en" backend={backend} {...props} />);
    await fill(user);
    await user.type(screen.getByLabelText(/A note/), 'Go early');
    await user.click(screen.getByRole('button', { name: 'Send' }));
    expect(backend.submitOfficeReport).toHaveBeenCalledWith({ officeId: 'rod-el-farag', visitDay: daysBefore(today, 1), wait: '1-2h', extraPapers: true, outcome: 'partly', note: 'Go early' });
    expect(await screen.findByText(/Thanks, it's sent/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Send' })).not.toBeInTheDocument();
    await waitFor(() => expect(backend.listOfficeReports).toHaveBeenCalledTimes(2));
  });

  it('says it was already sent on duplicate, and asks to remove personal details on personal-details', async () => {
    const backend = withReports({ submitOfficeReport: vi.fn().mockResolvedValue({ ok: false, reason: 'duplicate' }) });
    const user = userEvent.setup();
    render(<OfficeReportsPanel language="en" backend={backend} {...props} />);
    await fill(user);
    await user.click(screen.getByRole('button', { name: 'Send' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/already told us/);
    vi.mocked(backend.submitOfficeReport).mockResolvedValue({ ok: false, reason: 'personal-details' });
    await user.click(screen.getByRole('button', { name: 'Send' }));
    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent(/remove personal details/));
  });

  it('asks for the visit date when the database refuses the day', async () => {
    const backend = withReports({ submitOfficeReport: vi.fn().mockResolvedValue({ ok: false, reason: 'bad-day' }) });
    const user = userEvent.setup();
    render(<OfficeReportsPanel language="en" backend={backend} {...props} />);
    await fill(user);
    await user.click(screen.getByRole('button', { name: 'Send' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/pick the date of the visit/i);
  });

  it('shows nothing broken without a backend', async () => {
    const onSignIn = vi.fn();
    render(<OfficeReportsPanel language="en" backend={null} signedIn={false} onSignIn={onSignIn} />);
    expect(screen.getByText('No visits reported yet in the last 14 days.')).toBeInTheDocument();
    await userEvent.setup().click(screen.getByRole('button', { name: 'Sign in to tell us about your visit' }));
    expect(onSignIn).toHaveBeenCalled();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('a published note can be reported', async () => {
    const backend = withReports();
    const user = userEvent.setup();
    render(<OfficeReportsPanel language="en" backend={backend} {...props} />);
    expect(await screen.findByText('Bring a photocopy of the ID')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Report' }));
    await user.click(screen.getByRole('button', { name: /send report|^send$/i }));
    expect(backend.report).toHaveBeenCalledWith(expect.objectContaining({ targetType: 'office-note', targetId: 'r1' }));
  });

  it('is on the passport services and not on others', async () => {
    vi.mocked(getBackend).mockReturnValue(withReports());
    const open = async (id: string) => {
      window.history.replaceState(null, '', `/?scan=1&open=${id}`);
      render(<HomeScreen />);
      await screen.findByRole('button', { name: /ask something else/i });
    };
    await open('passport-new');
    expect(await screen.findByRole('heading', { name: 'At the passports offices lately' })).toBeInTheDocument();
    cleanup();
    await open('ration-card-replacement');
    expect(await screen.findByRole('heading', { name: /ration card/i })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'At the passports offices lately' })).not.toBeInTheDocument();
    window.history.replaceState(null, '', '/');
  });

  it('passes the axe check, form open', async () => {
    const user = userEvent.setup();
    const { container } = render(<OfficeReportsPanel language="en" backend={withReports()} {...props} />);
    await screen.findByText(/Abbasiya/);
    await user.click(screen.getByRole('button', { name: 'Tell us about your visit' }));
    await user.click(screen.getByRole('radio', { name: 'Earlier this week' }));
    await expectNoViolations(container);
  });
});
