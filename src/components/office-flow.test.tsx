import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import HomeScreen from './home-screen';

beforeEach(() => { localStorage.clear(); localStorage.setItem('maaya.welcome.v1', 'seen'); window.history.replaceState(null, '', '/'); });
afterEach(cleanup);

const heading = () => screen.getByRole('heading', { level: 1 }).textContent;

describe('reaching an office', () => {
  it('goes from Explore to the list, to an office, and back the same way', async () => {
    render(<HomeScreen />);
    fireEvent.click(screen.getByRole('button', { name: 'Explore experiences' }));
    fireEvent.click(screen.getByRole('button', { name: 'Passport offices' }));
    expect(heading()).toBe('Passport offices in Cairo');
    fireEvent.click(screen.getByRole('button', { name: /Heliopolis/ }));
    expect(heading()).toBe('Heliopolis');
    expect(window.location.hash).toBe('#office-heliopolis');
    fireEvent.click(screen.getByRole('button', { name: 'Back' }));
    await waitFor(() => expect(heading()).toBe('Passport offices in Cairo'));
    fireEvent.click(screen.getByRole('button', { name: 'Back' }));
    await waitFor(() => expect(window.location.hash).toBe('#explore'));
  });

  it('opens an office straight from its own address', async () => {
    window.history.replaceState(null, '', '/#office-rod-el-farag');
    render(<HomeScreen />);
    await waitFor(() => expect(heading()).toBe('Rod El Farag'));
  });
});
