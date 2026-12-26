/**
 * Websites the agent may learn from. Growing this list is a human decision: add a host only after
 * someone has read the site, decided it is an official or otherwise trusted publisher, and put their
 * name on it. A page from any other host is never ingested and never cited.
 */
export type TrustedHost = {
  host: string;
  publisher: { en: string; ar: string };
  /** Who decided to trust it, and when (ISO day). */
  addedBy: string;
  reviewedAt: string;
};

export const TRUSTED_HOSTS: TrustedHost[] = [
  {
    host: 'mcit.gov.eg',
    publisher: { en: 'Ministry of Communications and Information Technology', ar: 'وزارة الاتصالات وتكنولوجيا المعلومات' },
    addedBy: 'Ma’aya founder',
    reviewedAt: '2026-11-22',
  },
  {
    host: 'digital.gov.eg',
    publisher: { en: 'Digital Egypt (MCIT)', ar: 'مصر الرقمية (وزارة الاتصالات)' },
    addedBy: 'Ma’aya founder',
    reviewedAt: '2026-12-01',
  },
  {
    host: 'visa2egypt.gov.eg',
    publisher: { en: 'Ministry of Interior (Egypt e-Visa portal)', ar: 'وزارة الداخلية (بوابة التأشيرة الإلكترونية)' },
    addedBy: 'Ma’aya founder',
    reviewedAt: '2026-12-01',
  },
  {
    host: 'moi.gov.eg',
    publisher: { en: 'Ministry of Interior', ar: 'وزارة الداخلية' },
    addedBy: 'Ma’aya founder',
    reviewedAt: '2026-12-01',
  },
  {
    host: 'cabinet.gov.eg',
    publisher: { en: 'Egyptian Cabinet (Presidency of the Council of Ministers)', ar: 'رئاسة مجلس الوزراء' },
    addedBy: 'Ma’aya founder',
    reviewedAt: '2026-12-26',
  },
  {
    host: 'customs.gov.eg',
    publisher: { en: 'Egyptian Customs Authority (Ministry of Finance)', ar: 'مصلحة الجمارك المصرية (وزارة المالية)' },
    addedBy: 'Ma’aya founder',
    reviewedAt: '2026-12-01',
  },
  {
    host: 'telephony.gov.eg',
    publisher: { en: 'National Telecom Regulatory Authority (Telephony app)', ar: 'الجهاز القومي لتنظيم الاتصالات (تطبيق تليفوني)' },
    addedBy: 'Ma’aya founder',
    reviewedAt: '2026-12-11',
  },
  {
    host: 'tagned.mod.gov.eg',
    publisher: { en: 'Ministry of Defence (conscription department)', ar: 'وزارة الدفاع (إدارة التجنيد والتعبئة)' },
    addedBy: 'Ma’aya founder',
    reviewedAt: '2026-12-03',
  },
  {
    host: 'seglat.mod.gov.eg',
    publisher: { en: 'Ministry of Defence (military records department)', ar: 'وزارة الدفاع (إدارة السجلات العسكرية)' },
    addedBy: 'Ma’aya founder',
    reviewedAt: '2026-12-26',
  },
  {
    host: 'petroleum.gov.eg',
    publisher: { en: 'Ministry of Petroleum and Mineral Resources', ar: 'وزارة البترول والثروة المعدنية' },
    addedBy: 'Ma’aya founder',
    reviewedAt: '2026-12-26',
  },
  {
    host: 'te.eg',
    publisher: { en: 'Telecom Egypt (a company)', ar: 'المصرية للاتصالات (شركة)' },
    addedBy: 'Ma’aya founder',
    reviewedAt: '2026-12-03',
  },
  {
    host: 'hcww.com.eg',
    publisher: { en: 'Holding Company for Water and Wastewater', ar: 'الشركة القابضة لمياه الشرب والصرف الصحي' },
    addedBy: 'Ma’aya founder',
    reviewedAt: '2026-12-03',
  },
  {
    host: 'equ.scu.eg',
    publisher: { en: 'Supreme Council of Universities (equivalence system)', ar: 'المجلس الأعلى للجامعات (نظام المعادلات)' },
    addedBy: 'Ma’aya founder',
    reviewedAt: '2026-12-03',
  },
  {
    host: 'help.unhcr.org',
    publisher: { en: 'UNHCR', ar: 'المفوضية السامية للأمم المتحدة لشؤون اللاجئين' },
    addedBy: 'Ma’aya founder',
    reviewedAt: '2026-12-03',
  },
  {
    host: 'labour.gov.eg',
    publisher: { en: 'Ministry of Labour', ar: 'وزارة العمل' },
    addedBy: 'Ma’aya founder',
    reviewedAt: '2026-12-08',
  },
  {
    host: 'nosi.gov.eg',
    publisher: { en: 'National Organization for Social Insurance', ar: 'الهيئة القومية للتأمين الاجتماعي' },
    addedBy: 'Ma’aya founder',
    reviewedAt: '2026-12-08',
  },
  {
    host: 'rern.gov.eg',
    publisher: { en: 'Ministry of Justice, real estate publicity and notarisation sector', ar: 'وزارة العدل، قطاع الشهر العقاري والتوثيق' },
    addedBy: 'Ma’aya founder',
    reviewedAt: '2026-12-10',
  },
  {
    host: 'eta.gov.eg',
    publisher: { en: 'Egyptian Tax Authority', ar: 'مصلحة الضرائب المصرية' },
    addedBy: 'Ma’aya founder',
    reviewedAt: '2026-12-10',
  },
  {
    host: 'cbe.org.eg',
    publisher: { en: 'Central Bank of Egypt', ar: 'البنك المركزي المصري' },
    addedBy: 'Ma’aya founder',
    reviewedAt: '2026-12-10',
  },
  {
    host: 'eehc.gov.eg',
    publisher: { en: 'Egyptian Electricity Holding Company', ar: 'الشركة القابضة لكهرباء مصر' },
    addedBy: 'Ma’aya founder',
    reviewedAt: '2026-12-10',
  },
  {
    host: 'atceegypt.com',
    publisher: { en: 'Automobile and Touring Club of Egypt (a club)', ar: 'نادي السيارات والرحلات المصري (نادي)' },
    addedBy: 'Ma’aya founder',
    reviewedAt: '2026-12-10',
  },
  {
    host: 'elbalad.news',
    publisher: { en: 'Sada El Balad (a news site)', ar: 'صدى البلد (موقع إخباري)' },
    addedBy: 'Ma’aya founder',
    reviewedAt: '2026-12-10',
  },
  {
    host: 'ecwronline.org',
    publisher: { en: 'Egyptian Center for Women’s Rights (an NGO)', ar: 'المركز المصري لحقوق المرأة (منظمة أهلية)' },
    addedBy: 'Ma’aya founder',
    reviewedAt: '2026-12-12',
  },
  {
    host: 'unwomen.org',
    publisher: { en: 'UN Women', ar: 'هيئة الأمم المتحدة للمرأة' },
    addedBy: 'Ma’aya founder',
    reviewedAt: '2026-12-11',
  },
  {
    host: 'sis.gov.eg',
    publisher: { en: 'State Information Service', ar: 'الهيئة العامة للاستعلامات' },
    addedBy: 'Ma’aya founder',
    reviewedAt: '2026-12-11',
  },
  {
    host: 'unicef.org',
    publisher: { en: 'UNICEF', ar: 'يونيسف' },
    addedBy: 'Ma’aya founder',
    reviewedAt: '2026-12-11',
  },
  {
    host: 'ppo.gov.eg',
    publisher: { en: 'Public Prosecution', ar: 'النيابة العامة' },
    addedBy: 'Ma’aya founder',
    reviewedAt: '2026-12-11',
  },
  {
    host: 'gov.uk',
    publisher: { en: 'UK Government', ar: 'الحكومة البريطانية' },
    addedBy: 'Ma’aya founder',
    reviewedAt: '2026-12-11',
  },
  {
    host: 'youm7.com',
    publisher: { en: 'Youm7 (a news site)', ar: 'اليوم السابع (موقع إخباري)' },
    addedBy: 'Ma’aya founder',
    reviewedAt: '2026-12-11',
  },
  {
    host: 'elwatannews.com',
    publisher: { en: 'El Watan (a news site)', ar: 'الوطن (موقع إخباري)' },
    addedBy: 'Ma’aya founder',
    reviewedAt: '2026-12-11',
  },
  {
    host: 'cairometro.gov.eg',
    publisher: { en: 'Egyptian Company for Metro Management and Operation', ar: 'الشركة المصرية لإدارة وتشغيل مترو الأنفاق' },
    addedBy: 'Ma’aya founder',
    reviewedAt: '2026-12-12',
  },
  {
    host: 'mfa.gov.eg',
    publisher: { en: 'Ministry of Foreign Affairs', ar: 'وزارة الخارجية' },
    addedBy: 'Ma’aya founder',
    reviewedAt: '2026-12-13',
  },
  {
    host: 'moss.gov.eg',
    publisher: { en: 'Ministry of Social Solidarity', ar: 'وزارة التضامن الاجتماعي' },
    addedBy: 'Ma’aya founder',
    reviewedAt: '2026-12-13',
  },
  {
    host: 'mohp.gov.eg',
    publisher: { en: 'Ministry of Health and Population', ar: 'وزارة الصحة والسكان' },
    addedBy: 'Ma’aya founder',
    reviewedAt: '2026-12-13',
  },
  {
    host: 'mekeg.org',
    publisher: { en: 'Misr El Kheir Foundation (a charity)', ar: 'مؤسسة مصر الخير (مؤسسة أهلية)' },
    addedBy: 'Ma’aya founder (listed by the Ministry of Social Solidarity)',
    reviewedAt: '2026-12-14',
  },
  {
    host: 'egyptianrc.org',
    publisher: { en: 'Egyptian Red Crescent (a charity)', ar: 'الهلال الأحمر المصري (جمعية أهلية)' },
    addedBy: 'Ma’aya founder (listed by the Ministry of Social Solidarity)',
    reviewedAt: '2026-12-14',
  },
  {
    host: 'resala.org',
    publisher: { en: 'Resala Charity Organization (a charity)', ar: 'جمعية رسالة للأعمال الخيرية (جمعية أهلية)' },
    addedBy: 'Ma’aya founder (listed by the Ministry of Social Solidarity)',
    reviewedAt: '2026-12-14',
  },
  {
    host: 'myf-egypt.org',
    publisher: { en: 'Magdi Yacoub Heart Foundation (a charity)', ar: 'مؤسسة مجدي يعقوب للقلب (مؤسسة أهلية)' },
    addedBy: 'Ma’aya founder (listed by the Ministry of Social Solidarity)',
    reviewedAt: '2026-12-14',
  },
  {
    host: 'egyptiancurebank.com',
    publisher: { en: 'Egyptian Cure Bank (a charity)', ar: 'بنك الشفاء المصري (مؤسسة أهلية)' },
    addedBy: 'Ma’aya founder (listed by the Ministry of Social Solidarity)',
    reviewedAt: '2026-12-14',
  },
  {
    host: 'sona3elkhair.com',
    publisher: { en: 'Sonaa El Kheir Foundation (a charity)', ar: 'مؤسسة صناع الخير (مؤسسة أهلية)' },
    addedBy: 'Ma’aya founder (listed by the Ministry of Social Solidarity)',
    reviewedAt: '2026-12-14',
  },
  {
    host: 'ghaithfoundation.org',
    publisher: { en: 'Ghaith Foundation (a charity)', ar: 'غيث المؤسسة الأهلية (مؤسسة أهلية)' },
    addedBy: 'Ma’aya founder (listed by the Ministry of Social Solidarity)',
    reviewedAt: '2026-12-14',
  },
];

/** True when the URL is https and its host is a trusted host or a subdomain of one. */
/**
 * Paper notices of required documents posted at government offices, photographed by the founder (copies in
 * docs/source-photos). They have no web address, so each one is named here, like a trusted site.
 */
export const TRUSTED_NOTICES: string[] = [
  'notice:ramses-registry-office',
  'notice:foreigners-marriage-office',
];

export function isTrustedUrl(url: string): boolean {
  if (TRUSTED_NOTICES.includes(url)) return true;
  let parsed: URL;
  try { parsed = new URL(url); } catch { return false; }
  if (parsed.protocol !== 'https:') return false;
  const host = parsed.hostname.toLowerCase();
  return TRUSTED_HOSTS.some(entry => host === entry.host || host.endsWith(`.${entry.host}`));
}

/** Turn a fetched web page into plain text for a person to read and turn into sourced steps. */
export function htmlToText(html: string): string {
  return html
    .replace(/<(script|style|noscript|svg)[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<\/(p|div|li|h[1-6]|tr|br)>|<br\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'")
    .replace(/[ \t\f\v]+/g, ' ')
    .replace(/ *\n[ \n]*/g, '\n')
    .trim();
}
