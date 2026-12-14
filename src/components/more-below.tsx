'use client';

import { useEffect, useState } from 'react';
import { Icon } from './ahwa/icons';

/** Room at the end of a screen besides its footer. Moving down only to reach these is not worth pointing at. */
const TAIL = 96;
/** Once the reader has moved down this far they know the screen scrolls, and the pointer would only cover what they read. */
const STARTED = 48;

/** A button that says there is more further down a scrolling screen, and moves there. It is gone once there is not, or once the reader has started scrolling. */
export function MoreBelow({ target, label }: { target: string; label: string }) {
  const [more, setMore] = useState(false);

  useEffect(() => {
    const view = document.getElementById(target);
    if (!view) return;
    const check = () => {
      const footer = view.querySelector<HTMLElement>('.site-footer');
      setMore(view.scrollTop < STARTED && view.scrollHeight - view.scrollTop - view.clientHeight > (footer?.offsetHeight ?? 0) + TAIL);
    };
    // What a screen holds changes with the screen, an answer or a list arriving, so its size is watched too.
    const sizes = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(check);
    const watch = () => { for (const element of [view, ...view.children]) sizes?.observe(element); };
    const changes = new MutationObserver(() => { watch(); check(); });
    changes.observe(view, { childList: true, subtree: true, characterData: true });
    watch();
    view.addEventListener('scroll', check, { passive: true });
    window.addEventListener('resize', check);
    const first = requestAnimationFrame(check);
    return () => {
      cancelAnimationFrame(first);
      changes.disconnect();
      sizes?.disconnect();
      view.removeEventListener('scroll', check);
      window.removeEventListener('resize', check);
    };
  }, [target]);

  function down() {
    const view = document.getElementById(target);
    const calm = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    view?.scrollBy({ top: Math.round(view.clientHeight * 0.8), behavior: calm ? 'auto' : 'smooth' });
  }

  return (
    <div className="more-below">
      {more && <button type="button" aria-label={label} title={label} onClick={down}><Icon name="arrow" /></button>}
    </div>
  );
}
