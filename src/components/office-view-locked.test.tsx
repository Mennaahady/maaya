/** The website without Plus: the screens read the preview catalog, where later steps have no words. */
import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { fetchFullProcedure } from '@/features/steps/client';
import type { Backend } from '@/infrastructure/backend/backend';
import { LockedSteps } from './locked-steps';
import { OfficeView } from './office-view';

vi.mock('@/knowledge/procedures/app-catalog', () => import('@/knowledge/procedures/app-catalog.preview'));
vi.mock('@/features/steps/client', () => ({ fetchFullProcedure: vi.fn() }));

afterEach(() => { cleanup(); vi.clearAllMocks(); });

const base = { backend: null, signedIn: false, onSignIn: () => {}, backLabel: 'Back', onBack: () => {}, onOpenService: () => {} };
const section = (name: string) => screen.getByRole('region', { name });

describe('an office on the website without Plus', () => {
  it('says that the opening hours come with Plus instead of leaving them blank', () => {
    render(<OfficeView {...base} language="en" officeId="abbasiya" />);
    expect(within(section('Opening hours')).getByText(/^This comes with Plus/)).toBeTruthy();
    expect(within(section('Opening hours')).getByText(/Official source:/)).toBeTruthy();
  });

  it('does not call the area an office serves a step', () => {
    render(<OfficeView {...base} language="en" officeId="abbasiya" />);
    expect(within(section('Where it is and who it serves')).getByText(/^This comes with Plus/)).toBeTruthy();
    expect(screen.queryByText(/other 1 steps/)).toBeNull();
  });

  it('shows the hours to someone who has Plus', async () => {
    const full = await vi.importActual<typeof import('@/knowledge/procedures/app-catalog')>('@/knowledge/procedures/app-catalog');
    vi.mocked(fetchFullProcedure).mockImplementation(async id => ({ ok: true, procedure: full.findProcedure(id)! }));
    const hours = full.findProcedure('residence-apply')!.steps.find(step => step.id === 'hours-passports')!.text.en;
    const backend = { accessToken: async () => 'token', listOfficeReports: async () => ({ ok: true, value: [] }), listOfficePapers: async () => ({ ok: true, value: [] }), listMyOfficeReports: async () => ({ ok: true, value: [] }) } as unknown as Backend;
    render(<OfficeView {...base} language="en" officeId="abbasiya" backend={backend} signedIn />);
    expect(await within(section('Opening hours')).findByText(hours)).toBeTruthy();
  });
});

describe('one locked step', () => {
  it('is said in the singular', () => {
    render(<LockedSteps language="en" count={1} state="locked" signedIn={false} hasFees={false} stale={null} onRetry={() => {}} />);
    expect(screen.getByText(/^One more step comes with Plus/)).toBeTruthy();
  });
});
