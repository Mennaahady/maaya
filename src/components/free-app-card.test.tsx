import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { FREE_APPS } from '@/features/partners/free-apps';
import { FreeAppCard } from './free-app-card';

describe('FreeAppCard', () => {
  it('is never flagged as paid, and opens the page for the language', () => {
    render(<FreeAppCard app={FREE_APPS[0]} language="en" />);
    expect(screen.getByText('Free app, not an ad')).toBeInTheDocument();
    expect(screen.queryByText(/paid|pilot|partner/i)).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Get Sekka' })).toHaveAttribute('href', 'https://sekka-eg.com/en/');
  });

  it('wears the maker’s own logo and colours', () => {
    const { container } = render(<FreeAppCard app={FREE_APPS[0]} language="en" />);
    expect(container.querySelector('aside')).toHaveClass('friend', 'friend-sekka');
    expect(container.querySelector('img')).toHaveAttribute('src', '/partners/sekka.svg');
  });

  it('speaks Arabic', () => {
    render(<FreeAppCard app={FREE_APPS[0]} language="ar" />);
    expect(screen.getByText('تطبيق مجاني، مش إعلان')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'نزّل سكّة' })).toHaveAttribute('href', 'https://sekka-eg.com');
  });

  it('shows the Egypt Trains card in its own colours, with a link that opens their page, in both languages', () => {
    const trains = FREE_APPS.find(app => app.id === 'egypt-trains')!;
    const { container, unmount } = render(<FreeAppCard app={trains} language="en" />);
    expect(container.querySelector('aside')).toHaveClass('friend', 'friend-egypt-trains');
    expect(container.querySelector('img')).toHaveAttribute('src', '/partners/egypt-trains.png');
    expect(screen.getByRole('link', { name: 'Get Egypt Trains' })).toHaveAttribute('href', 'https://egypttrains.com/train-app?lang=en');
    expect(screen.queryByText(/paid|pilot|partner/i)).not.toBeInTheDocument();
    unmount();
    render(<FreeAppCard app={trains} language="ar" />);
    expect(screen.getByRole('link', { name: 'نزّل قطارات مصر - القطر وصل فين' })).toHaveAttribute('href', 'https://egypttrains.com/train-app');
  });
});
