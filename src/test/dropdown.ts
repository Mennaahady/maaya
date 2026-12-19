import { screen, within } from '@testing-library/react';
import type { UserEvent } from '@testing-library/user-event';

/** The app's own dropdown, found by its label. */
export const dropdown = (label: RegExp | string) => screen.getByRole('combobox', { name: label });

/** The labels of the options a dropdown offers, opening it to read them and closing it again. */
export async function optionLabels(user: UserEvent, label: RegExp | string): Promise<string[]> {
  const button = dropdown(label);
  await user.click(button);
  const list = document.getElementById(button.getAttribute('aria-controls') as string) as HTMLElement;
  const labels = within(list).getAllByRole('option').map(option => option.textContent ?? '');
  await user.keyboard('{Escape}');
  return labels;
}

/** Open a dropdown and click one of its options. */
export async function pickOption(user: UserEvent, label: RegExp | string, option: RegExp | string) {
  const button = dropdown(label);
  await user.click(button);
  const list = document.getElementById(button.getAttribute('aria-controls') as string) as HTMLElement;
  await user.click(within(list).getByRole('option', { name: option }));
}
