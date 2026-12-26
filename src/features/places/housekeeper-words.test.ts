import { describe, expect, it } from 'vitest';
import { placeIntent } from './intent';

// «شغالة» is the everyday Egyptian word for a housekeeper. It also means "working" («الصفحة شغالة»), and the search
// words cannot tell the two apart, so it counts only alone or beside a word about hiring or a home.
describe('housekeeper words in Arabic', () => {
  it.each([
    'شغالة', 'الشغالة', 'شغالات', 'عايزة شغالة', 'محتاج شغالة بالساعة', 'مكتب شغالات', 'شغالة نضافة', 'أدور على شغالة', 'شغالة بيت',
    'خادمة', 'خدامة', 'محتاجة خدامة',
  ])('«%s» is a search for a nanny or housekeeper agency', query => {
    expect(placeIntent(query)).toBe('domestic');
  });

  it.each([
    'الصفحة شغالة', 'الخدمة شغالة دلوقتي', 'الموقع مش شغال', 'الكارت مش شغال', 'التطبيق شغال', 'الخريطة شغالة؟',
  ])('«%s» is not a search for a place', query => {
    expect(placeIntent(query)).toBeNull();
  });
});
