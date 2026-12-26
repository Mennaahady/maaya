import { describe, expect, it } from 'vitest';
import { accountCopy } from './account-copy';
import { agentCopy } from './agent-copy';

// A free account has a real perk: more AI questions a day than without one. Every place that asks for an account says so.
describe('the places that ask for an account name what it gives', () => {
  it('after a free answer, in English and Arabic', () => {
    expect(agentCopy.en.keepGoing).toMatch(/more AI questions every day/);
    expect(agentCopy.ar.keepGoing).toMatch(/أسئلة ذكاء اصطناعي أكتر كل يوم/);
  });

  it('on the account screen, in English and Arabic', () => {
    expect(accountCopy.en.signInWhy).toMatch(/more AI questions every day/);
    expect(accountCopy.ar.signInWhy).toMatch(/أسئلة ذكاء اصطناعي أكتر كل يوم/);
  });
});
