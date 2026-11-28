# Proposal — Homepage redesign (v2)

Status: **approved 2026-11-29, built** · Branch: `feat/homepage-redesign`

## Objective
Make zed-studio look and sell like a top-tier studio (reference: miraclemikhael.com), turning visitors into qualified project enquiries and recurring Care Plan clients.

## Founder decisions (2026-11-29)
- Show **real client work** as case studies (founder supplies list).
- Position as **websites + business systems** (outcomes, not "we build websites").
- **Prices stay** as they are (RM 990 / 2,190 / from 1,490 / from 3,990; Care RM 79 / 149).
- Visual direction: **editorial dark** (keep dark default + light toggle).

## New page structure
1. **Hero** — outcome headline (e.g. "Websites and systems that bring in customers — and run while you sleep"), sub-line, CTAs: *Get a fixed quote* (wizard) + WhatsApp. Small proof strip (projects shipped, response time, EN/BM).
2. **Selected work** — centrepiece. Large cards: client, industry, problem → what we built → result, link to live site. Real clients first, demos after, labelled "Demo".
3. **Systems we build** — six outcome tiles: WhatsApp auto-reply, bookings/reminders, admin dashboard, payment chasing, bilingual sites, daily reports.
4. **Services & pricing** — current packages; Care Plan shown as the recommended add-on on every package ("Recommended" badge on Business Website).
5. **How it works** — 3 steps, fixed written quote before work starts.
6. **Founder** — kept, tightened.
7. **FAQ** — kept.
8. **Closing CTA** — quote + WhatsApp.

## Technical approach
- Same stack (static HTML/CSS/JS, Vercel). Rewrite `index.html` sections and `css/style.css`; extend `js/translations.js` (EN + BM for all new copy).
- Case studies are **data-driven** (one array in `js/work.js` rendered into cards) — no duplicated markup.
- Subtle scroll-reveal with `prefers-reduced-motion` respected. No new dependencies.

## Risks
- New copy must be translated to BM — done in the same PR.
- Claims (numbers, results) must be real — only use what the founder confirms.

## Acceptance criteria
- All sections work in EN/BM, dark/light, at 375px and desktop, no horizontal scroll.
- Lighthouse performance ≥ 90; existing wizard and demo links unchanged.
- CHANGELOG, ROADMAP (D1 unblocked) and DECISIONS (ADR) updated.
