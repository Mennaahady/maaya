import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { agentCopy } from './agent-copy';
import { copy } from './home-copy';

const styles = readFileSync('src/app/globals.css', 'utf8');
const phone = styles.slice(styles.indexOf('@media (max-width: 959px)'), styles.indexOf('/* An iPhone shows no scrollbar'));

describe('first feedback from a phone', () => {
  it('puts the ask box straight under the heading, with no paragraph between', () => {
    expect(copy.en).not.toHaveProperty('intro');
    expect(copy.ar).not.toHaveProperty('intro');
  });

  it('lets the header scroll away, while the tab bar stays', () => {
    expect(phone).toMatch(/\.app \{[^}]*overflow-y: auto/);
    expect(phone).toMatch(/\.stage \{[^}]*flex: 1 0 auto/);
    expect(phone).not.toMatch(/\.stage \{[^}]*overflow-y/);
    expect(phone).toMatch(/\.tabbar \{[^}]*position: sticky;[^}]*inset-block-end: 0/);
  });

  // Consent is asked once, with its checkbox (Apple guideline 5.1.2). It is not repeated under the button.
  it('does not repeat under the ask button that the question goes to an AI', () => {
    expect(agentCopy.en.privacy).not.toMatch(/AI|server/);
    expect(agentCopy.en.privacy).toMatch(/ID numbers/);
    expect(agentCopy.ar.privacy).not.toMatch(/الذكاء|السيرفر/);
    expect(agentCopy.en.consentLabel).toMatch(/Anthropic, the AI provider/);
  });
});
