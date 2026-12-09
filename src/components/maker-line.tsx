import { Fragment } from 'react';

/** The maker’s own website. The name “MJOAT” in a line of text opens it, outside the app. */
export const MJOAT_URL = 'https://mjoatstudio.com';

/** A line that says who makes Ma’aya, with each “MJOAT” in it a link to MJOAT’s website. The rest of the line is plain text. */
export function MakerLine({ text }: { text: string }) {
  const parts = text.split('MJOAT');
  return (
    <>
      {parts.map((part, index) => (
        <Fragment key={index}>
          {part}
          {index < parts.length - 1 && <a href={MJOAT_URL} target="_blank" rel="noreferrer">MJOAT</a>}
        </Fragment>
      ))}
    </>
  );
}
