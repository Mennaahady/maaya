/**
 * Words of someone hurt, in danger or just robbed. The page then shows the emergency numbers at once, without
 * waiting for the AI, which may miss them or not be allowed to answer. A wrong match costs one extra line, so
 * a doubtful word is matched only as part of a phrase: "fire" is also what an employer does.
 */

/** One spelling for what people type many ways: the iPhone's curly apostrophe, hamzas, final letters and vowel marks. */
const normalise = (text: string) => text.toLowerCase()
  .replace(/[’‘ʼ′`´]/g, "'")
  .replace(/[ً-ٰٟـ]/g, '')
  .replace(/[أإآ]/g, 'ا')
  .replace(/ى/g, 'ي')
  .replace(/ة/g, 'ه')
  .replace(/\s+/g, ' ')
  .trim();

const phrases = (...list: RegExp[]) => new RegExp(list.map(item => item.source).join('|'));

const ENGLISH = phrases(
  /\b(accident|ambulance|emergency|bleeding|injured|hurt|dying|unconscious|unresponsive|fainted|passed out|collapsed|hospital)\b/,
  // Breathing and sudden illness.
  /\b(can'?t|cannot|can not|couldn'?t|unable to|struggling to|hard to|difficulty) breath(e|ing)\b/,
  /\b(not|stopped) breathing\b|\bchoking\b|\bheart attack\b|\bchest pains?\b|\b(a|had|having) (stroke|seizure)\b|\boverdosed?\b|\bpoisoned\b|\bdrowning\b|\belectrocuted\b|\bwon'?t wake( up)?\b/,
  /\b(i am|i'm|im|he is|he's|she is|she's|child is|baby is|feel|feels|feeling|get|got|very) sick\b(?! (of|leave))/,
  // Harm from someone else.
  /\b(stole|stolen|robbed|robbery|theft|attacked|stabbed|kidnapped|abducted)\b|\b(been|got|was) shot\b/,
  /\b(is|are) (following|attacking|beating|hitting) (me|us|him|her)\b|\b(beats|hits) me\b/,
  /\bmy (son|daughter|child|kid|baby) is (missing|lost)\b(?! (a|an|the|his|her|their|some|one)\b)/,
  /\bpolice ?(man|officer)? (take|takes|took) my (passport|phone|bag|money|wallet)\b/,
  // Self-harm.
  /\bsuicid(e|al)\b|\bkill(ing)? myself\b|\bwant(ing)? to die\b|\bend my life\b/,
  // Fire, and not dismissing a person or insuring against one.
  /\b(on|caught) fire\b|\bthere(('s| is) a)? fire\b|\bfire (in|at) (my|the|our|a)\b|\bfire (brigade|department|truck)\b|^fire\b[ !.]*$/,
  // Franco.
  /\b(7adsa|7adsah|es3af|is3af|nazeef|7aree2|7arika|etsara2|sara2|sar2|moghm[ay]( 3aleh| 3aleha)?|oghm[ay])\b/,
  /\b(mesh|msh|mish) ?(2ader|2adra|adra|ader|3aref|3arfa) at?nafes\b|\b(mesh|msh|mish|m) ?(byt|bt|beyt|bet|bit)n?a?fes\b/,
);

// Written as normalise() leaves the text.
const ARABIC = phrases(
  /حادث|اسعاف|طوار[ئي]|بينزف|نزيف|مغمي|اغمي|فقد الوعي|فاقد الوعي|مستشفي|سرق/,
  // Breathing and sudden illness.
  /(مش |ما ?)(قادر|قادره|عارف|عارفه) ا?تنفس|(مش |ما ?|م)ب(يت|تت)نفس|ضيق (في )?تنفس|اختناق(?! مرور)|بيتخنق|بتتخنق/,
  /جلطه|ازمه قلبيه|ذبحه|تشنج|اتسمم|تسمم|اتكهرب|(^| )(بيغرق|بتغرق|غرقان)|وقع(ت)? و ?(مش ب|مب)[يت]رد/,
  // Harm from someone else.
  /بيضربني|بيضربوني|اتخطف|مخطوف|ماشي ورايا|ماشيين ورايا|بيتبعني|(ابني|بنتي) (تاه|تاهت|تايه|تايهه)/,
  // Self-harm.
  /انتحار|انتحر|اموت نفسي|عايز(ه)? اموت(?! من)/,
  // Fire, and not insurance against it.
  /حريق|بيولع|بتولع|ولعت/,
);

/** Insurance against theft and fire names both, and is about paper. */
const INSURANCE = /(تامين|ضد)( ضد)?( و?(ال)?(سرقه|حريق))+/g;

export function isUrgent(question: string): boolean {
  const text = normalise(question);
  // "Fire insurance" and "seizure" at customs are about paper, not about someone in danger.
  return ARABIC.test(text.replace(INSURANCE, '')) || ENGLISH.test(text.replace(/\bfire insurance\b/g, ''));
}

/** Trouble now, and not only a question about where hospitals are. Then the numbers also stand in for a missing answer. */
export const inTrouble = (question: string): boolean => isUrgent(normalise(question).replace(/\bhospital\b|مستشفي/g, ''));
