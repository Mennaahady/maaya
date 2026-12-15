# Weekend plans page — short design (15 Dec 2026)

**Why:** on wide screens the home hero has about 210px of empty purple above the ask box, and the founder wants Ma'aya to have an entertainment side next to the paperwork. One button fills the gap and opens a page that will collect weekend plans.

**Goals:** a "Weekend plans" button in the hero; an in-app "Weekend plans" page listing places, Morrow first; places added later one by one as each agrees.
**Non-goals:** no studios or classes until they agree; no map, no booking, no prices.
**Anti-goals:** never call Morrow a partner or paid; never promise classes or workshops for Morrow; Morrow must not appear twice on home.

**Approaches considered**
1. Button in the hero opening an in-app page (picked: the page can grow as places agree, and the hero gap is filled).
2. Keep the existing card below the hero and only add a button that jumps to it (rejected: still one product, no room to grow).
3. Move the card itself into the hero gap (rejected: too tall for the gap, crowds the ask box).

**Design**
- Hero: a light pill "Weekend plans →" / "خطط الويك إند ←". Wide screens (two columns, 1160px+): top of the right column, the ask box stays at the bottom. Narrower screens: just above the ask box, aligned to the end.
- Page `#weekend`: heading "Weekend plans", one line saying what the page is, then one ruled row per place: name, one line on what it is, a note on whose it is, a button out (new tab, utm tag kept).
- Morrow row keeps today's words and link (morrow-gallery.com/en or /ar with the weekend-plans utm tag) and the note "From Morrow, a product of MJOAT".
- The old card below the starting points is removed.
- Places live in one list file so adding a studio is one entry.
