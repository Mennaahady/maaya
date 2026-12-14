/**
 * Words of someone hurt, in danger or just robbed. The page then shows the emergency numbers at once, without
 * waiting for the AI, which may miss them or not be allowed to answer. A wrong match costs one extra line.
 */
const URGENT_EN = /\b(accident|ambulance|emergency|bleeding|injured|hurt|dying|unconscious|fainted|heart attack|can'?t breathe|not breathing|sick|hospital|fire|stole|stolen|robbed|robbery|theft|7adsa|es3af)\b/i;
const URGENT_AR = /حادث|اسعاف|إسعاف|طوارئ|بينزف|نزيف|مغمى|حريق|مستشفى|سرق/;

export const isUrgent = (question: string): boolean => URGENT_EN.test(question) || URGENT_AR.test(question);
