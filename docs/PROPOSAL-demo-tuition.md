# Proposal — Demo #4: Tuition centre ("Pusat Tuisyen Cerdik")

Status: **approved and built 2026-11-29** · Follows `docs/DEMO-PLAYBOOK.md`

## Objective
Give Zed Studio a demo for its #1 target niche (tuition & lesson centres), so outreach to tuition owners can say "here's one built for a centre like yours", and bridge to the tuition app (Studio).

## Why this industry first
- Founder's chosen niche; already runs a centre (Creatorbox) and builds the tuition app.
- Owners decide fast, already market on Facebook/WhatsApp, and parents judge quality by how professional the centre looks.
- Classic pains a website + admin solves: timetable questions, fee questions, registration by WhatsApp.

## The fictional business
- **Pusat Tuisyen Cerdik** — 2 branches: Seksyen 7 Shah Alam and Bandar Baru Bangi. Since 2014. UPSR-age to SPM, small classes (max 12), BM/English/Maths/Science/Add Maths.
- (Name to be checked on SSM/Google before publishing so it does not match a real centre.)

## Unique identity (must differ from the other 3 demos)
- **Palette:** warm paper white + deep ink blue + highlighter yellow accents (exercise-book feel). Light theme first — unlike Garing Express/Serambi.
- **Type:** rounded friendly sans for headings (e.g. "Nunito"/"Baloo 2") + clean body sans. Not serif (MedicMesir is serif).
- **Motifs:** ruled-paper lines, hand-drawn underline/circle marks on key words, report-card style result tiles.
- **Copy:** BM-first, parent-facing ("Anak anda layak kelas yang kecil dan guru yang kenal namanya").
- **Motion:** subtle "pen stroke" underline draws in on scroll; nothing flashy.

## Pages / sections
Public: Hero (results + "Daftar kelas percubaan percuma" CTA) · Subjects & levels · **Timetable by branch** (filterable) · Fees table · Teachers · Results/testimonials (clearly fictional) · Branches with maps · FAQ · Contact + WhatsApp · Registration form (trial class).
Admin (`123123`): edit timetable, fees, teachers, announcements; view trial-class registrations.

## Technical approach
- `demos/pusat-cerdik/`, Supabase prefix `pc_`, single RPC `pc_get_all()`, pattern copied from `demos/garing-express/js/db.js`.
- Demo ribbon on public pages; nightly reset via `demo_seed` (ADR-007).
- Add to `js/work.js` (one object) — the new homepage renders it automatically.
- Later (separate proposal): "Parent portal" link that hands off to the tuition app once it is hosted online.

## Risks
- Supabase setup needs the founder's dashboard access (tables + RLS + seed). I can write the SQL; you run it, or grant access.
- Time: ~1–2 working sessions. Do not let it delay outreach — outreach continues in parallel with existing demos.

## Next demos (queue, each gets its own short proposal)
1. Event & wedding vendor (gallery/portfolio-led, packages, enquiry date checker)
2. Barber / salon (online booking — booking module reusable in the tuition app)

## Acceptance criteria
Unique identity vs. existing demos · EN/BM · works at 375px and desktop · admin edits appear live · ribbon public-only · nightly reset wired · listed in Selected Work.
