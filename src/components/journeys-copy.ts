import type { Language } from '@/shared/i18n/direction';

type JourneyCopy = {
  askTitle: string; askNote: string; yes: string; no: string; unsure: string; skip: string; review: string; reviewTitle: string;
  checkApplies: string; toConfirm: string; unresolved: string; added: string; removed: string; changed: string; unchanged: string;
  save: string; cancel: string; mine: string; change: string; remove: string; removeAsk: string; keep: string;
  migrated: string; wording: string; seen: string; old: string; offices: string; count: string;
};

export const journeysCopy: Record<Language, JourneyCopy> = {
  en: {
    askTitle: 'A few questions to fit the list', askNote: 'Your answers are not saved. Only the list of steps is.', yes: 'Yes', no: 'No', unsure: 'I’m not sure', skip: 'Skip the questions',
    review: 'Show the list', reviewTitle: 'Check the list before saving', checkApplies: 'Check whether this applies to you.', toConfirm: 'To confirm before you go', unresolved: 'Not settled by what we read',
    added: 'Added', removed: 'Removed', changed: 'Reworded, so it is not ticked', unchanged: 'Nothing is added, removed or reworded. Your ticks stay.',
    save: 'Save checklist', cancel: 'Cancel', mine: 'Your checklists', change: 'Change my answers', remove: 'Remove this checklist', removeAsk: 'Remove this checklist and its ticks? This cannot be undone.', keep: 'Keep it',
    migrated: 'This guide has changed since you saved it. Nothing is ticked: tick again what you have done.', wording: 'Some steps have new wording since you saved this. Read them again.', seen: 'I have read them',
    old: 'This step is due to be read again, so it is not shown. Confirm it with {authority}.', offices: 'Passport offices', count: '{done} of {all} done',
  },
  ar: {
    askTitle: 'كام سؤال عشان القايمة تناسبك', askNote: 'إجاباتك مش بتتحفظ. القايمة بس هي اللي بتتحفظ.', yes: 'أيوه', no: 'لأ', unsure: 'مش متأكد', skip: 'من غير أسئلة',
    review: 'اعرض القايمة', reviewTitle: 'راجع القايمة قبل الحفظ', checkApplies: 'اتأكد إذا كانت بتنطبق عليك.', toConfirm: 'حاجات تتأكد منها قبل ما تروح', unresolved: 'حاجات اللي قريناه ما حسمهاش',
    added: 'اتضاف', removed: 'اتشال', changed: 'اتغيرت صياغتها، فمش متعلّم عليها', unchanged: 'مفيش حاجة اتضافت أو اتشالت أو اتغيرت. علاماتك زي ما هي.',
    save: 'احفظ القايمة', cancel: 'إلغاء', mine: 'قوايمك', change: 'غيّر إجاباتي', remove: 'امسح القايمة دي', removeAsk: 'تمسح القايمة دي وعلاماتها؟ مش هينفع ترجعها.', keep: 'سيبها',
    migrated: 'الدليل ده اتغير من ساعة ما حفظته. مفيش حاجة متعلّمة: علّم تاني على اللي خلصته.', wording: 'فيه خطوات صياغتها اتغيرت من ساعة ما حفظت. اقراها تاني.', seen: 'قريتها',
    old: 'الخطوة دي ميعاد مراجعتها جه، فمش معروضة. اتأكد منها من {authority}.', offices: 'مكاتب الجوازات', count: '{done} من {all} خلصوا',
  },
};
