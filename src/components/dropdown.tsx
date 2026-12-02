'use client';

import { useEffect, useId, useRef, useState } from 'react';

export type DropdownOption = { value: string; label: string; /** A colour class (such as `group-health`) for the dot beside the option. */ dot?: string };
export type DropdownGroup = { label?: string; options: DropdownOption[] };

type Props = {
  label: string;
  value: string;
  groups: DropdownGroup[];
  onChange: (value: string) => void;
  /** `dark` sits on the dark assistant panel. */
  tone?: 'light' | 'dark';
};

/**
 * A dropdown in the app's own style, used where the system's plain list would not fit the design. It follows the
 * accessible "select-only combobox" pattern: focus stays on the button, arrows and Home and End move through the
 * options, Enter or Space picks, Escape closes, and typing a letter jumps to the next option starting with it.
 */
export function Dropdown({ label, value, groups, onChange, tone = 'light' }: Props) {
  const id = useId();
  const labelId = `${id}-label`;
  const valueId = `${id}-value`;
  const listId = `${id}-list`;
  const optionId = (index: number) => `${id}-option-${index}`;

  const flat = groups.flatMap(group => group.options);
  const selected = flat.find(option => option.value === value) ?? flat[0];
  const selectedIndex = Math.max(0, flat.findIndex(option => option.value === value));

  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(selectedIndex);
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);

  function show() {
    setActive(selectedIndex);
    setOpen(true);
  }

  function pick(index: number) {
    const option = flat[index];
    setOpen(false);
    if (option && option.value !== value) onChange(option.value);
  }

  useEffect(() => {
    if (!open) return;
    const outside = (event: PointerEvent) => { if (!root.current?.contains(event.target as Node)) setOpen(false); };
    document.addEventListener('pointerdown', outside);
    return () => document.removeEventListener('pointerdown', outside);
  }, [open]);

  useEffect(() => {
    if (open) document.getElementById(`${id}-option-${active}`)?.scrollIntoView?.({ block: 'nearest' });
  }, [open, active, id]);

  function onKeyDown(event: React.KeyboardEvent) {
    const { key } = event;
    if (!open) {
      if (key === 'ArrowDown' || key === 'ArrowUp' || key === 'Enter' || key === ' ') { event.preventDefault(); show(); }
      return;
    }
    if (key === 'Escape') { event.preventDefault(); event.stopPropagation(); setOpen(false); return; }
    if (key === 'Tab') { setOpen(false); return; }
    if (key === 'Enter' || key === ' ') { event.preventDefault(); pick(active); return; }
    const moves: Record<string, number> = { ArrowDown: Math.min(active + 1, flat.length - 1), ArrowUp: Math.max(active - 1, 0), Home: 0, End: flat.length - 1 };
    if (key in moves) { event.preventDefault(); setActive(moves[key]); return; }
    if (key.length === 1) {
      const letter = key.toLocaleLowerCase();
      const next = flat.map((_, offset) => (active + 1 + offset) % flat.length).find(index => flat[index].label.toLocaleLowerCase().startsWith(letter));
      if (next !== undefined) setActive(next);
    }
  }

  const starts = groups.map((_, at) => groups.slice(0, at).reduce((sum, group) => sum + group.options.length, 0));

  return (
    <div className={`dd dd-${tone}${open ? ' open' : ''}`} ref={root} onBlur={event => { if (!root.current?.contains(event.relatedTarget as Node | null)) setOpen(false); }}>
      <span className="dd-label" id={labelId} onClick={() => button.current?.focus()}>{label}</span>
      <button
        ref={button}
        type="button"
        role="combobox"
        className="dd-button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        aria-labelledby={`${labelId} ${valueId}`}
        aria-activedescendant={open ? optionId(active) : undefined}
        onClick={() => (open ? setOpen(false) : show())}
        onKeyDown={onKeyDown}
      >
        {selected?.dot && <span className={`dd-dot ${selected.dot}`} aria-hidden="true"><span className="chip-dot" /></span>}
        <span className="dd-value" id={valueId}>{selected?.label}</span>
        <span className="dd-chevron" aria-hidden="true" />
      </button>
      {/* Pressing on the list must not take focus from the button, or the list would close before the choice lands. */}
      <div className="dd-list" role="listbox" id={listId} aria-labelledby={labelId} hidden={!open} onMouseDown={event => event.preventDefault()}>
        {groups.map((group, at) => (
          <div key={group.label ?? at} className="dd-group" role={group.label ? 'group' : 'presentation'} aria-labelledby={group.label ? `${id}-group-${at}` : undefined}>
            {group.label && <div className="dd-group-label" role="presentation" id={`${id}-group-${at}`}>{group.label}</div>}
            {group.options.map((option, offset) => {
              const index = starts[at] + offset;
              return (
                <div
                  key={option.value}
                  id={optionId(index)}
                  role="option"
                  aria-selected={option.value === value}
                  className={`dd-option${index === active ? ' active' : ''}`}
                  onClick={() => { pick(index); button.current?.focus(); }}
                  onMouseMove={() => setActive(index)}
                >
                  {option.dot && <span className={`dd-dot ${option.dot}`} aria-hidden="true"><span className="chip-dot" /></span>}
                  <span className="dd-option-label">{option.label}</span>
                  <span className="dd-check" aria-hidden="true" />
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}
