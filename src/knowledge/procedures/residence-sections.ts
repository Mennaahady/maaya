import type { Localized, Source } from './types';

/**
 * The Ministry of Interior's residence sections, which open from the menu of one address; each was read on
 * 2026-12-10. The three residence guides and the renewals list all cite it, so it lives apart from the files that
 * import it. A guide's step cites this source only for what the Ministry page says.
 */
const passports: Localized = { en: 'Ministry of Interior, passports, emigration and nationality', ar: 'وزارة الداخلية، الجوازات والهجرة والجنسية' };

export const residenceSections: Source = {
  id: 'moi-residence-sections-2026-12-10',
  title: { en: 'Ministry of Interior: residence types and general instructions', ar: 'وزارة الداخلية: أنواع الإقامة والتعليمات العامة' },
  publisher: passports,
  url: 'https://moi.gov.eg/passports/accommodation/index/1',
  scope: { en: 'The types of residence for foreigners, who can get each, return visas, and where to apply. It does not establish the documents for each type, the fee amounts or how long it takes.', ar: 'أنواع إقامة الأجانب ومين يقدر ياخد كل نوع، وتأشيرات العودة، ومكان التقديم. المعلومات دي مش بتحدد مستندات كل نوع ولا قيمة الرسوم ولا المدة.' },
  publishedDate: null,
  checkedAt: '2026-12-10',
  reviewBy: '2027-01-09',
  owner: 'Ma’aya founder (reviewer to be assigned)',
};

/** The step that names the passport offices that handle residence for foreigners. */
export const residenceOffices: [string, string, string] = ['offices',
  'Residence for foreigners is handled at the main passports office and these passport sections: New Cairo, Amiriya, Bouooth, Heliopolis, Investment Authority Cairo, 10th of Ramadan, Investment Authority 6th of October, 6th of October, Giza, Alexandria, Investment Authority Alexandria, Dabaa, Tanta, Shebin El Kom, Kafr El Sheikh, Port Said, Suez, Zagazig, Mansoura, Assiut, Luxor, Aswan, Hurghada, Arish and Sharm El Sheikh.',
  'خدمات إقامة الأجانب في الديوان العام وأقسام جوازات: القاهرة الجديدة، الأميرية، البعوث، مصر الجديدة، هيئة الاستثمار بالقاهرة، العاشر من رمضان، هيئة الاستثمار بالسادس من أكتوبر، 6 أكتوبر، الجيزة، الإسكندرية، هيئة الاستثمار بالإسكندرية، الضبعة، طنطا، شبين الكوم، كفر الشيخ، بورسعيد، السويس، الزقازيق، المنصورة، أسيوط، الأقصر، أسوان، الغردقة، العريش، شرم الشيخ.'];
