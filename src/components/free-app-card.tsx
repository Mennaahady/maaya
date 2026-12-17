import type { FreeApp } from '@/features/partners/free-apps';

type Language = 'en' | 'ar';
const words = {
  en: { flag: 'Free app, not an ad', get: (name: string) => `Get ${name}` },
  ar: { flag: 'تطبيق مجاني، مش إعلان', get: (name: string) => `نزّل ${name}` },
};

/** A free app we recommend, apart from the checked steps and in its own look, so it is plainly theirs. Its own page has the store buttons. */
export function FreeAppCard({ app, language }: { app: FreeApp; language: Language }) {
  const titleId = `free-app-${app.id}`;
  return (
    <aside className={`friend friend-${app.id}`} aria-labelledby={titleId} lang={language}>
      <div className="friend-head">
        {/* A plain image: next/image writes a style attribute, which the Content-Security-Policy forbids. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={app.logo} alt="" width={56} height={56} />
        <h3 id={titleId}>{app.name[language]}</h3>
      </div>
      <p>{app.offer[language]}</p>
      <p><span className="friend-flag">{words[language].flag}</span></p>
      <a className="friend-get" href={app.website[language]} target="_blank" rel="noreferrer">{words[language].get(app.name[language])}</a>
    </aside>
  );
}
