import { renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { CheckIn } from '@/features/checkins/checkin';
import type { Journey } from '@/features/journey/storage';
import { fakeBackend } from '@/test/fake-backend';
import { useCheckInSync } from './use-checkin-sync';

const at = '2026-12-01T10:00:00.000Z';
const journey = (checkIns: Record<string, CheckIn>): Journey => ({ procedureId: 'remote-general-poa-cases', checked: [true, false, false, false], checkIns });
const same: CheckIn = { stepId: 'sign-in', stance: 'same', note: '', at, by: 'me' };

beforeEach(() => { vi.useFakeTimers(); });
afterEach(() => { vi.useRealTimers(); });

describe('useCheckInSync', () => {
  it('sends a check-in once, a moment after the last change, as the signed-in person', async () => {
    const backend = fakeBackend();
    const { rerender } = renderHook(({ j }) => useCheckInSync(backend, 'me', j, 1000), { initialProps: { j: journey({ 'sign-in': same }) } });
    await vi.advanceTimersByTimeAsync(500);
    expect(backend.submitCheckIn).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(600);
    expect(backend.submitCheckIn).toHaveBeenCalledTimes(1);
    expect(backend.submitCheckIn).toHaveBeenCalledWith({ procedureId: 'remote-general-poa-cases', stepId: 'sign-in', stance: 'same', note: '', cost: null });
    rerender({ j: journey({ 'sign-in': { ...same } }) });
    await vi.advanceTimersByTimeAsync(1500);
    expect(backend.submitCheckIn).toHaveBeenCalledTimes(1);
  });

  it('waits while the person is still typing, and sends only the final version', async () => {
    const backend = fakeBackend();
    const diff: CheckIn = { stepId: 'sign-in', stance: 'different', note: 'T', at, by: 'me' };
    const { rerender } = renderHook(({ j }) => useCheckInSync(backend, 'me', j, 1000), { initialProps: { j: journey({ 'sign-in': diff }) } });
    await vi.advanceTimersByTimeAsync(800);
    rerender({ j: journey({ 'sign-in': { ...diff, note: 'Took two tries', cost: 30 } }) });
    await vi.advanceTimersByTimeAsync(800);
    expect(backend.submitCheckIn).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(400);
    expect(backend.submitCheckIn).toHaveBeenCalledTimes(1);
    expect(backend.submitCheckIn).toHaveBeenCalledWith(expect.objectContaining({ note: 'Took two tries', cost: 30, stance: 'different' }));
  });

  it('never sends a note with a phone number or a note that is too long', async () => {
    const backend = fakeBackend();
    renderHook(() => useCheckInSync(backend, 'me', journey({ 'sign-in': { stepId: 'sign-in', stance: 'different', note: 'call 01012345678', at, by: 'me' }, 'details-and-fee': { stepId: 'details-and-fee', stance: 'different', note: 'x'.repeat(300), at, by: 'me' } }), 1000));
    await vi.advanceTimersByTimeAsync(1500);
    expect(backend.submitCheckIn).not.toHaveBeenCalled();
  });

  it('sends nothing while signed out or with no backend', async () => {
    const backend = fakeBackend();
    renderHook(() => useCheckInSync(backend, null, journey({ 'sign-in': same }), 1000));
    renderHook(() => useCheckInSync(null, 'me', journey({ 'sign-in': same }), 1000));
    await vi.advanceTimersByTimeAsync(1500);
    expect(backend.submitCheckIn).not.toHaveBeenCalled();
  });

  it('tries again after a failed send', async () => {
    const submitCheckIn = vi.fn().mockResolvedValueOnce({ ok: false, reason: 'failed' }).mockResolvedValue({ ok: true, value: undefined });
    const backend = fakeBackend({ submitCheckIn });
    const { rerender } = renderHook(({ j }) => useCheckInSync(backend, 'me', j, 1000), { initialProps: { j: journey({ 'sign-in': same }) } });
    await vi.advanceTimersByTimeAsync(1500);
    expect(submitCheckIn).toHaveBeenCalledTimes(1);
    rerender({ j: journey({ 'sign-in': { ...same } }) });
    await vi.advanceTimersByTimeAsync(1500);
    expect(submitCheckIn).toHaveBeenCalledTimes(2);
  });
  describe('signing in alone sends nothing', () => {
    const guestDraft: CheckIn = { stepId: 'sign-in', stance: 'different', note: 'The queue was long', at, cost: 30 };

    it('keeps a check-in written as a guest on the device when the person signs in, and when they stay signed in', async () => {
      const backend = fakeBackend();
      const { rerender } = renderHook(({ id }) => useCheckInSync(backend, id, journey({ 'sign-in': guestDraft }), 1000), { initialProps: { id: null as string | null } });
      await vi.advanceTimersByTimeAsync(1500);
      rerender({ id: 'me' });
      await vi.advanceTimersByTimeAsync(5000);
      expect(backend.submitCheckIn).not.toHaveBeenCalled();
    });

    it('sends the draft once the person chooses to send it, and only then', async () => {
      const backend = fakeBackend();
      const { rerender } = renderHook(({ j }) => useCheckInSync(backend, 'me', j, 1000), { initialProps: { j: journey({ 'sign-in': guestDraft }) } });
      await vi.advanceTimersByTimeAsync(2000);
      expect(backend.submitCheckIn).not.toHaveBeenCalled();
      rerender({ j: journey({ 'sign-in': { ...guestDraft, by: 'me' } }) });
      await vi.advanceTimersByTimeAsync(1500);
      expect(backend.submitCheckIn).toHaveBeenCalledTimes(1);
      expect(backend.submitCheckIn).toHaveBeenCalledWith({ procedureId: 'remote-general-poa-cases', stepId: 'sign-in', stance: 'different', note: 'The queue was long', cost: 30 });
    });

    it('never sends what an earlier account wrote on this device as another account', async () => {
      const backend = fakeBackend();
      const { rerender } = renderHook(({ id }) => useCheckInSync(backend, id, journey({ 'sign-in': { ...same, by: 'ann' } }), 1000), { initialProps: { id: 'ann' } });
      await vi.advanceTimersByTimeAsync(1500);
      expect(backend.submitCheckIn).toHaveBeenCalledTimes(1);
      rerender({ id: 'bob' });
      await vi.advanceTimersByTimeAsync(5000);
      expect(backend.submitCheckIn).toHaveBeenCalledTimes(1);
    });

    it('drops a send that was waiting when the account changed', async () => {
      const backend = fakeBackend();
      const { rerender } = renderHook(({ id }) => useCheckInSync(backend, id, journey({ 'sign-in': { ...same, by: 'ann' } }), 1000), { initialProps: { id: 'ann' as string | null } });
      await vi.advanceTimersByTimeAsync(600);
      rerender({ id: 'bob' });
      await vi.advanceTimersByTimeAsync(5000);
      expect(backend.submitCheckIn).not.toHaveBeenCalled();
    });

    it('sends nothing after signing out', async () => {
      const backend = fakeBackend();
      const { rerender } = renderHook(({ id }) => useCheckInSync(backend, id, journey({ 'sign-in': same }), 1000), { initialProps: { id: 'me' as string | null } });
      await vi.advanceTimersByTimeAsync(1500);
      rerender({ id: null });
      await vi.advanceTimersByTimeAsync(5000);
      expect(backend.submitCheckIn).toHaveBeenCalledTimes(1);
    });
  });
});
