import type { Language } from '@/shared/i18n/direction';
import { Icon } from './ahwa/icons';
import { officeCopy } from './office-copy';

/** The way into the office screens, wherever one is offered. */
export function OfficesButton({ language, onOpen, label }: { language: Language; onOpen: () => void; label?: 'short' }) {
  const t = officeCopy[language];
  return <button type="button" className="btn ghost" onClick={onOpen}>{label === 'short' ? t.entry : t.seeOffices}<Icon name="arrow" mirror /></button>;
}
