import { L, steps } from './ministries';
import type { Procedure, Source, Step } from './types';

/**
 * Opening hours, by place. Each place lists the services that send people there; its steps are added at the end of
 * each of those services. Official pages rarely give hours, so the founder chose (11 December 2026): an official page
 * where there is one, otherwise what most news reports agree on, credited to a trusted news site. The reports read for
 * each place are listed in docs/SOURCE_READING.md.
 */
type Place = {
  sources: Source[];
  steps: Step[];
  procedureIds: string[];
  /** Words for asking about the place's hours, given to one service only so that searches do not tie. */
  hoursWords: { procedureId: string; en: string[]; ar: string[] };
};

const READ_HOURS = { checkedAt: '2026-12-11', reviewBy: '2027-01-10', owner: 'Ma’aya founder (reviewer to be assigned)' } as const;

// ——— Traffic units ———
// Five reports disagree on the times (8–4, 8–3 with an evening shift 4–8, 9–5). All agree units close on Friday.

const elwatanTrafficHours: Source = {
  id: 'elwatan-traffic-unit-hours-2026-12-11',
  publisher: L('El Watan (a news site)', 'الوطن (موقع إخباري)'),
  title: L('Working hours of traffic units in all governorates: morning and evening', 'مواعيد عمل فروع المرور في جميع المحافظات.. «صباحية ومسائية»'),
  url: 'https://www.elwatannews.com/news/details/6362536',
  scope: L('That traffic units work morning and evening shifts and close on Friday and public holidays, citing a Ministry of Interior statement. It does not establish one set of times for every unit.', 'إن وحدات المرور بتشتغل فترة صباحية ومسائية وبتقفل الجمعة والإجازات الرسمية، نقلًا عن بيان لوزارة الداخلية. المعلومات دي مش بتحدد مواعيد واحدة لكل الوحدات.'),
  publishedDate: '2022-11-28',
  ...READ_HOURS,
};

const elbaladTrafficRamadan: Source = {
  id: 'elbalad-traffic-unit-ramadan-2026-12-11',
  publisher: L('Sada El Balad (a news site)', 'صدى البلد (موقع إخباري)'),
  title: L('Traffic unit hours in Ramadan 2025', 'مواعيد عمل وحدات المرور خلال شهر رمضان 2025'),
  url: 'https://www.elbalad.news/6490461',
  scope: L('Traffic unit hours in Ramadan 2025. It does not establish the hours in another Ramadan.', 'مواعيد وحدات المرور في رمضان 2025. المعلومات دي مش بتحدد المواعيد في رمضان تاني.'),
  publishedDate: '2025-02-21',
  ...READ_HOURS,
};

const trafficUnits: Place = {
  sources: [elwatanTrafficHours, elbaladTrafficRamadan],
  steps: [
    ...steps(elwatanTrafficHours, [
      ['hours-traffic', 'Opening hours: traffic units are closed on Friday and on public holidays. On other days they work a morning shift and, at many units, an evening one; the times differ between units, so check with yours before you go.', 'المواعيد: وحدات المرور بتقفل يوم الجمعة والإجازات الرسمية. باقي الأيام بتشتغل فترة صباحية، وفي وحدات كتير فترة مسائية كمان؛ المواعيد بتختلف من وحدة للتانية، فاسأل وحدتك قبل ما تروح.'],
    ]),
    ...steps(elbaladTrafficRamadan, [
      ['hours-traffic-ramadan', 'Ramadan hours are shorter: in Ramadan 2025 units opened from 9 a.m. to 2 p.m., Saturday to Thursday.', 'في رمضان المواعيد بتبقى أقصر: في رمضان 2025 الوحدات كانت فاتحة من 9 الصبح لـ 2 الضهر، من السبت للخميس.'],
    ]),
  ],
  hoursWords: {
    procedureId: 'driving-licence-renew',
    en: ['traffic unit hours', 'traffic unit opening hours', 'traffic department hours'],
    ar: ['مواعيد المرور', 'مواعيد وحدات المرور', 'مواعيد وحده المرور', 'مواعيد عمل المرور'],
  },
  procedureIds: ['driving-licence-new', 'driving-licence-renew', 'vehicle-first-licence', 'vehicle-licence-lost', 'vehicle-licence-renew', 'vehicle-ownership-transfer'],
};

export const places: Place[] = [trafficUnits];

/** Adds each place's hours to the services that send people there. */
export const withHours = (procedures: Procedure[]): Procedure[] =>
  procedures.map(procedure => {
    const here = places.filter(place => place.procedureIds.includes(procedure.id));
    if (here.length === 0) return procedure;
    const words = here.filter(place => place.hoursWords.procedureId === procedure.id).map(place => place.hoursWords);
    return {
      ...procedure,
      keywords: {
        en: [...procedure.keywords.en, ...words.flatMap(word => word.en)],
        ar: [...procedure.keywords.ar, ...words.flatMap(word => word.ar)],
      },
      sources: [...procedure.sources, ...here.flatMap(place => place.sources)],
      steps: [...procedure.steps, ...here.flatMap(place => place.steps)],
    };
  });
