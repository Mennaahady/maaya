import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const styles = readFileSync(resolve(process.cwd(), 'src/app/globals.css'), 'utf8');

function rule(selector: string): string {
  const start = styles.indexOf(`${selector} {`);
  if (start < 0) return '';
  return styles.slice(start, styles.indexOf('}', start));
}

describe('the feedback card on a phone', () => {
  it('spaces the open button and "Not now" apart and lets them wrap instead of touching', () => {
    const actions = rule('.feedback-invite-actions');
    expect(actions).toMatch(/display: flex;/);
    expect(actions).toMatch(/flex-wrap: wrap;/);
    expect(actions).toMatch(/gap: 1[0-9]px;/);
  });

  it('gives the open form the whole row, so "Not now" drops below it', () => {
    expect(rule('.feedback-invite-actions > .feedback')).toMatch(/flex: 1 1 100%;/);
  });

  it('makes every text button in the feedback form and card at least 44px tall', () => {
    expect(rule('.feedback .link-btn, .feedback-invite .link-btn')).toMatch(/min-height: 44px;/);
  });
});
