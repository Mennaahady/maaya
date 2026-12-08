/**
 * Icons drawn for Ma’aya from everyday Cairo, each chosen for what it means here:
 *  - home: a portal, a pointed (keel) arch with a smaller arched door set inside it, the way into the app
 *  - explore: a tea glass (istikana) with sound arcs, people talking over tea in the ahwa
 *  - share: a reed pen (qalam) over a calligraphy swash, writing down what happened to you
 *  - ask: a speech bubble, putting your question; the side bar uses it, where the logo already sits above
 *  - journeys: a microbus, the everyday ride for مشاويري (errands and trips)
 * Directional ones (explore, share, journeys) should be mirrored in right-to-left.
 */
const paths = {
  home: <><path d="M4.5 21V11.6C4.5 8.2 9.6 6.3 12 3c2.4 3.3 7.5 5.2 7.5 8.6V21z" /><path d="M10 21v-4c0-1.1 1-1.9 2-3 1 1.1 2 1.9 2 3v4" /><path d="M2.5 21h19" /></>,
  explore: <><path d="M3.8 6h7.4l-.9 8.2a2.8 2.8 0 0 1-2.8 2.5 2.8 2.8 0 0 1-2.8-2.5z" /><path d="M2.5 20h10.4" /><path d="M15.2 8.2c1.6 1.4 1.6 4 0 5.4" /><path d="M18.6 5.8c3.2 2.8 3.2 8.2 0 11" /></>,
  share: <><path d="M20.5 3.5L9.2 14.8l-.9 3.4 3.4-.9L23 6z" transform="translate(-2.5 0)" /><path d="M5.6 20.2c1.9 0 1.9-1.4 3.8-1.4s1.9 1.4 3.8 1.4 1.9-1.4 3.8-1.4" /></>,
  journeys: <><path d="M2.8 17V8.2A2.2 2.2 0 0 1 5 6h8.6a3 3 0 0 1 2.4 1.2L20 12.2a2.5 2.5 0 0 1 .8 1.8V17" /><path d="M2.8 17h2.3M9.9 17h4.2M18.9 17h1.9" /><path d="M6 9h3v3H6zM11 9h3.2l1.9 3H11z" /><circle cx="7.5" cy="17.4" r="1.9" /><circle cx="16.5" cy="17.4" r="1.9" /></>,
  ask: <><path d="M3.5 5h17v11.5H11L6 20.5v-4H3.5z" /><path d="M8 10.8h.01M12 10.8h.01M16 10.8h.01" /></>,
  account: <><circle cx="12" cy="8" r="3.4" /><path d="M5 21v-2.2c0-3 3-4.8 7-4.8s7 1.8 7 4.8V21z" /></>,
  check: <path d="M5 12l5 5 9-10" />,
  arrow: <path d="M5 12h14M13 6l6 6-6 6" />,
} as const;

export type IconName = keyof typeof paths;

export function Icon({ name, mirror = false }: { name: IconName; mirror?: boolean }) {
  return (
    <svg className={mirror ? 'icon flip' : 'icon'} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      {paths[name]}
    </svg>
  );
}
