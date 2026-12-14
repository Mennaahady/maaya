/**
 * Words of someone hurt, in danger or just robbed. The page then shows the emergency numbers at once, without
 * waiting for the AI, which may miss them or not be allowed to answer. A wrong match costs one extra line.
 */
const URGENT_EN = /\b(accident|ambulance|emergency|bleeding|injured|hurt|dying|unconscious|fainted|heart attack|can'?t breathe|not breathing|sick|hospital|fire|stole|stolen|robbed|robbery|theft|7adsa|es3af|police ?(man|officer)? (take|takes|took) my (passport|phone|bag|money|wallet))\b/i;
const URGENT_AR = /حادث|اسعاف|إسعاف|طوارئ|بينزف|نزيف|مغمى|حريق|مستشفى|سرق/;

export const isUrgent = (question: string): boolean => URGENT_EN.test(question) || URGENT_AR.test(question);

/** Trouble now, and not only a question about where hospitals are. Then the numbers also stand in for a missing answer. */
export const inTrouble = (question: string): boolean => isUrgent(question.replace(/\bhospital\b|مستشفى/gi, ''));
