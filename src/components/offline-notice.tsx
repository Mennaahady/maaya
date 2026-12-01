'use client';

import { useEffect, useState } from 'react';

const TEXT = {
  en: 'You are offline. The guidance and your saved journey still work. The AI summary, places search, ratings and sign-in need a connection.',
  ar: 'إنت أوفلاين. الإرشادات ومشوارك المحفوظ لسه شغالين. الملخص بالذكاء الاصطناعي والبحث عن الأماكن والتقييمات وتسجيل الدخول محتاجين إنترنت.',
};

/** Tells people what still works when the connection drops. The pages and the reviewed sources are on the phone. */
export function OfflineNotice({ language }: { language: 'en' | 'ar' }) {
  const [online, setOnline] = useState(true);

  useEffect(() => {
    const update = () => setOnline(navigator.onLine);
    update();
    window.addEventListener('online', update);
    window.addEventListener('offline', update);
    return () => { window.removeEventListener('online', update); window.removeEventListener('offline', update); };
  }, []);

  if (online) return null;
  return <p className="notice offline" role="status">{TEXT[language]}</p>;
}
