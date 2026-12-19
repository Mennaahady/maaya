import { describe, expect, it } from 'vitest';
import { inTrouble, isUrgent } from './urgent';

describe('someone who needs help now', () => {
  it.each([
    // The four a review found missed. An iPhone types the curly apostrophe by itself.
    'مش قادر اتنفس', 'مش بتتنفس', 'I cannot breathe', 'I can’t breathe',
    // Breathing, however it is spelled.
    'مش قادرة أتنفس', 'ابني مبيتنفسش', 'ماما عندها ضيق تنفس', 'mesh 2ader atnafes', 'msh bytnafes', 'struggling to breathe', 'my baby is choking', 'he stopped breathing',
    // Collapse and serious illness.
    'أغمى عليه', 'اغمي عليها', 'بابا وقع ومش بيرد', 'جدي جاله جلطة', 'عنده تشنجات', 'my father had a stroke', 'she passed out', 'he is unresponsive', 'bad chest pain', 'she is having a seizure', 'moghma 3aleh',
    // Harm from outside.
    'my son is drowning', 'he took an overdose', 'اتكهرب', 'ابني اتسمم', 'someone is following me', 'حد ماشي ورايا', 'جوزي بيضربني', 'he is hitting me', 'i was attacked', 'he was stabbed', 'ابني تايه', 'my daughter is missing', 'kidnapped',
    // Self-harm.
    'i want to die', 'i want to kill myself', 'عايز اموت نفسي', 'بفكر في الانتحار',
    // Fire.
    'there is a fire', 'my kitchen is on fire', 'fire!', 'fire in my flat', 'البيت بيولع', 'في حريقة',
    // Franco.
    '7ad sara2 mobaily', 'mehtag es3af', 'fi 7adsa',
  ])('%s', question => {
    expect(isUrgent(question)).toBe(true);
    expect(inTrouble(question)).toBe(true);
  });
});

describe('everyday questions that only share a word with trouble', () => {
  it.each([
    'How do I fire an employee?', 'i got fired from job', 'fire insurance for my shop', 'عايز أأمن ضد الحريق', 'تأمين الحريق للمحل', 'sick leave', 'how do I get sick leave', 'i am sick of waiting',
    'the website is not responding', 'customs seizure of my parcel', 'التجديد بيستغرق قد ايه', 'الخط مش بيرد', 'بطاقة ابني ضاعت', 'passport photo shot size', 'i missed my appointment', 'فيه اختناق مروري على المحور', 'my daughter is missing her birth certificate', 'تأمين ضد السرقة والحريق',
  ])('not: %s', question => {
    expect(isUrgent(question)).toBe(false);
  });
});

describe('a question about hospitals and nothing else', () => {
  it.each(['مستشفي قريبة فين', 'where is the nearest hospital'])('%s shows the numbers but does not stand in for the answer', question => {
    expect(isUrgent(question)).toBe(true);
    expect(inTrouble(question)).toBe(false);
  });
});
