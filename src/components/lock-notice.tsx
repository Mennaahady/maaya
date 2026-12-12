'use client';

import { useEffect, useState } from 'react';
import type { Language } from '@/lib/i18n/direction';
import { isNative } from '@/lib/native/platform';
import { LOCK_FROM } from '@/lib/plus/lock';
import { lockCopy } from './lock-copy';

/** Tells website visitors, before the day it happens, that the full steps will need Plus. */
export function LockNotice({ language, now }: { language: Language; now?: Date }) {
  const [show, setShow] = useState(false);
  // Decided after the page is drawn: the built page must not carry the day it was built.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setShow(!isNative() && (now ?? new Date()).toISOString().slice(0, 10) < LOCK_FROM), [now]);
  return show ? <p className="notice">{lockCopy[language].notice}</p> : null;
}
