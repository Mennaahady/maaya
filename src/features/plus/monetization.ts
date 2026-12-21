/**
 * The one switch for everything that asks a person for money, or lists a business that paid to be listed:
 * the website's lock on later steps and fees, Plus and its prices, the buying screens in the phone apps, the
 * answer follow-ups that offer Plus, and the Paid partners screen.
 *
 * It is off while there is no plan for charging. Turning it back on is changing this one word, then testing:
 * the pieces it hides are still in the code. It does not touch the free daily AI questions (AI_FREE_PER_DAY),
 * which keep the AI's cost in check, or the free-app cards, which cost the reader nothing.
 */
export const MONETIZATION = false;
