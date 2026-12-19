import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';

afterEach(() => {
  cleanup();
  // Screens are kept in the address, so each test starts on the home one.
  if (typeof window !== 'undefined') window.history.replaceState(null, '', '/');
});
