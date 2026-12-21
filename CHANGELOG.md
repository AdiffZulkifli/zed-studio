# Changelog

All notable changes to Zed Studio are documented here.
Format: [Keep a Changelog](https://keepachangelog.com/) · Versioning: [SemVer](https://semver.org/).

## [Unreleased]

### Fixed
- Homepage on phones: the hero text, "See our work" button and slider controls ran off the right edge (the page scrolled sideways). The add-on price boxes in BM did the same. Fixed for every screen size.
- Homepage on phones: the comparison table only showed the Zed Studio column unless you scrolled sideways; all four columns now fit.
- Studio page: the "Something else, like a workshop…" line sat outside the page width, flush against the screen edge; it now lines up under the business-type panel.
- Studio page: while Studio is not online, the workshop demo link left a stray "." behind, and switching to BM brought back a dead demo link. Sign-in and demo links are now hidden on every language switch until the app address is set.
- Studio page: buttons in the business-type panels had no gap when they wrapped on phones; the sample numbers ("RM 43,920") broke over two lines on phones.
- Local testing: the website pointed at Studio on port 3300, but Studio's `start.bat` runs it on port 3000, so Sign in and Start trial went nowhere on your own computer.

### Changed
- Hero leads with what is sold: "Shot at your shop. Live in 14 days.", with from-RM 590 / 14-day / shoot-from-Popular in the intro (EN + BM).
- Promo countdown: the hero chip and the pricing promo tag show the days left until 31 Jan 2027 (Malaysia time). After that the hero chip switches to an evergreen line and the pricing tag hides itself.
- Studio subscription block and the "Studio" nav link are hidden on the homepage, wizard and legal page while the app is not hosted. `studio.html` is untouched; remove `hidden` on `#system` to bring the block back.
- Pricing cut to **three packages** with a Christmas & New Year promo until 31 Jan 2027: Basic RM 590 (was 690), Popular RM 890 (was 990, includes the shop photo & video shoot), Business RM 1,890 (was 2,190, adds a simple analytics dashboard and booking/order system). Redesign, custom systems and advanced analytics/forecasting are now quote-only. Shoot and GBP add-ons removed. Quote wizard updated.

### Added
- "What you get here" section on the homepage: photo & video shoot and analytics spotlights plus a comparison table against a typical freelancer and a DIY page builder.
- SEO: keyword-led title and description, OfferCatalog (with promo end date) and FAQPage structured data, three new FAQs (shoot, analytics, promo dates).
- Unlisted, noindex pitch demo `demos/illi-beauty-spa/` (reuses Seri Ayu's `sa_` tables).
- New **Starter** package (RM 690: one page with the client's own photos on a free web address). Landing Page (RM 990) is now the most popular tier and includes a photo & video shoot at the shop, a short shop video, the client's own domain for year one and Google Business Profile setup. New add-ons: shop shoot RM 300, Google Business Profile setup RM 150. Pricing, FAQ, quote wizard, pitch, handbook and agreement (with PDFs) updated.
- WhatsApp buttons on the marketing site open with a ready message ("I saw your website and I'm interested…") in the visitor's language.
- Photo galleries on Gunting Rambut, Dapur Mak Long, Hana Bakehouse, Senyum Dental and Seri Ayu (the "Gallery" item of the demo checklist): six free-licence Unsplash photos each (WebP, about 150 KB), BM/EN captions, photographer credit and a keyboard-friendly lightbox. One shared component, `demos/_shared/gallery.js` + `gallery.css`, fed by `window.DEMO_GALLERY` in each demo and themed with CSS variables.
- Four more industry demos, built from the leads sheet, each with a public BM/EN site, WhatsApp, a BM admin (password 123123), two years of demo history, an Analysis tab and a nightly reset:
  - **Dapur Mak Long** (`demos/dapur-mak-long/`, tables `dm_`): Malay family restaurant. Live "lauk hari ini" tray counter, table booking with seats left, kenduri catering quotes; admin dish switches, lunch/dinner boards, catering pipeline; insights on dish waste, busy hours, no-shows and Ramadan.
  - **Hana Bakehouse** (`demos/hana-bakehouse/`, tables `hb_`): bakery. Live oven timeline, cake pre-orders within daily capacity; admin shelf counts, pickup board, bake list; insights on sell-outs, over-baking, bake quantities and Raya cookies.
  - **Senyum Dental** (`demos/senyum-dental/`, tables `sd_`): dental clinic. Receipt-style price list, next free slot per dentist, 4-step booking; admin dentist boards, 6-month recall list; insights on recall value, reminders vs no-shows, treatment-plan acceptance and empty chair hours.
  - **Seri Ayu** (`demos/seri-ayu/`, tables `sa_`): muslimah salon. Raya countdown with package slots left, booking by therapist skill; admin finish-and-rebook on WhatsApp, lapsed regulars; insights on the Raya rush, rebooking, wedding season and keratin growth.
- Shared demo code: `demos/_shared/demo-db.js` (Supabase calls, time slots, WhatsApp links, dates) and `demos/_shared/admin-kit.css` / `admin-kit.js` (admin login, tabs, boards and tables, themed per demo with CSS variables).
- Demo #5 **Gunting Rambut Barbershop** (`demos/gunting-rambut/`, tables `gl_`): a two-branch barbershop in Wangsa Maju and Setapak.
  - Public site (BM/EN): live "next free chair" board per branch, price board, barbers by branch with who is on duty, branches with the Friday prayer break, FAQ, WhatsApp.
  - Online booking in four steps (branch and service, barber or "whoever is free", day and time, details). It skips the Friday break and taken slots, and checks the slot again just before saving.
  - Admin (BM, password 123123): today's chair board per barber with Start / Done / No-show, walk-ins placed in the next free slot, 7-day bookings with WhatsApp reminders, on-duty switches, price edits.
  - Insights from two years of demo history: backtested forecast and a Raya planning estimate, a wait-time heatmap with the money lost to walk-aways, barber rebooking with a significance test, regulars who have stopped coming with WhatsApp win-back buttons, and the shift towards fades.
  - Demo data resets every night (cron `gl-reset-daily`).
- Registered business details: Zed Studio is a business of Zed Digital Enterprise (SSM 202603328510 (003917073-V)), registered 12 December 2026. Shown in the footer of every main page (EN/BM) with a link to Terms and privacy, filled into the legal page (no placeholders left), and added to the homepage's search-engine data. Public pages show only "Kuala Lumpur" as the address.
- Contact email is now the company address zeddigitalenterprise@gmail.com (homepage email button, legal page, search-engine data, pitch and agreement sources).

### Changed
- Site moved to its own domain, **www.zed-digital-studio.com** (the old vercel.app address still works): canonical URLs, sitemap, robots, social previews, demo links and sales PDFs updated.
- Delivery promises: 14 days for Starter and Landing Page, 3–4 weeks for Business Website. Business Website now lists a longer shoot and business email.
- Seri Ayu demo history: the rebooking data no longer has every rebooked client returning (now 83% vs 22%), so the insight reads as a believable 3.8× instead of 620%.
- Demos renamed so they no longer use real businesses' names: Lorong Coffee → **Serambi Coffee** (`demos/serambi-coffee`, original veranda SVG logo and illustration, teak and rattan palette, fictional Kuching story), Brek Laju → **Garing Express** (`demos/garing-express`). Supabase demo text and branch names updated; table prefixes `lc_`/`bl_` unchanged.

### Fixed
- Whole-site check (all 39 pages):
  - Every form field is now tied to its label, so screen readers read it and tapping the label focuses the field (Garing Express and Serambi Coffee admins, Pusat Cerdik admin, café sign-in and sign-up, start page).
  - Demo inner pages and the café sign-in pages have a description and canonical tag.
  - The café member dashboard is no longer indexed by search engines.
  - Links on the legal page and the café admin login are now 44px tall; the admin login links are easier to read.
- Start page (project wizard):
  - Once someone starts, the big heading steps aside, so each question and the WhatsApp button fit on a phone screen.
  - PDPA privacy line with a link to the privacy notice.
  - The WhatsApp message is fully in the visitor's language.
  - Email is now optional; name and a WhatsApp number are enough.
  - The send button says it sends ("Send & see my recommendation").
  - The contact error clears as soon as the details are fixed.
  - Removed the doubled arrow on the wizard's buttons.
- Demo admin panels on phones:
  - Serambi Coffee and Garing Express admin pages no longer scroll sideways. The top bar wraps, and tables scroll inside their own box, so buttons like "+ Add Item" stay on screen.
  - Buttons are 44px tall on phones and tablets in all three admins.
  - Every admin page now has a noindex tag.
  - The form fields that had no label now have one.
- Pusat Tuisyen Cerdik:
  - On phones the timetable shows one day at a time, with day tabs to switch.
  - Section headings no longer hide under the sticky header after tapping a menu link.
  - "1 seat left" instead of "1 seats left".
  - The Zed Studio ribbon follows the page's language.
  - The phone field accepts only Malaysian mobile numbers.
  - The language button and branch buttons are now 44px tall.
- Serambi Coffee and Garing Express inner pages (about, menu, rewards, stores, careers, contact, outlets) now switch fully between English and BM, form placeholders included. Their language switch had loaded the translation file from a wrong path, so it never worked on inner pages. Menu items and prices that come from the database stay in one language.
- Demo public sites:
  - One shared demo kit (`demos/_shared/demo-kit.js`) replaces the ribbon copied into 13 pages. It adds:
    - a floating WhatsApp button;
    - a short ribbon on phones, so it no longer covers content;
    - an English/BM switch driven by each site's `js/i18n.js`.
  - Serambi Coffee and Garing Express can now be switched between English and BM on the homepage, and on the menu bar and footer of every page.
  - Serambi Coffee:
    - The headline now comes before the illustration on mobile.
    - Fixed the "It.s" typo.
    - Removed the links that went nowhere and the missing `franchise.html` link.
  - Garing Express:
    - No more JAKIM certificate claim for the made-up brand; it now says "halal suppliers".
    - The phone number and the WhatsApp contact card are now links.
    - Fixed the social links that went nowhere.
  - All demos:
    - Link preview and canonical tags added.
    - Tap targets are now 44px.
- Returning visitors saw old demo names: cache versions bumped on style.css, translations.js, studio.js, work.js and main.js.
- SEO: canonical tag on every page; Pusat Cerdik demo and legal page added to `sitemap.xml`.
- Homepage demo screenshots served as WebP (Garing Express 1 MB → 65 KB).
- Mobile tap targets: menu button and "Open demo / Try the admin" links are now 44px tall.
- Link preview (`images/og-cover.png`) now matches the hero headline; its source is `tools/og-cover.html`.

### Added
- Insights pages in every demo admin, built on one shared toolkit (`demos/_shared/insights.js` + `.css`):
  - Serambi Coffee: delivery-app share and commission, average spend per order (with a significance test), ingredient-cost squeeze on one drink, store peak hours (heatmap), new-store ramp, Ramadan planning.
  - Garing Express (BM): promotion uplift measured against normal weeks (one promotion shown to lose money), branch decline, busiest days, fastest-growing items.
  - Pusat Tuisyen Cerdik: forecast now fitted and backtested, with "Bagaimana ramalan ini berfungsi".
  - Forecasts use the same fitted, backtested method as Studio. Sales history is made-up demo data in Supabase (`lc_sales_daily`, `lc_item_month`, `lc_hourly`, `bl_sales_daily`, `bl_item_month`, `bl_promo_history`, read-only).

### Fixed
- Serambi Coffee admin login after the rename (password salt changed with the name).

- Homepage: "No website needed" block offering the money-tracking system as a monthly subscription (early access via WhatsApp), with a dashboard mock showing a plain-language "why" insight. EN + BM.
- Pusat Tuisyen Cerdik admin: "Analisis" tab (KPIs, students trend per branch with seasonal 3-month forecast, fees collected vs overdue, live class fill rate by subject, plain-language insights). History in Supabase table `pc_monthly` (read-only, demo aggregates).

### Removed
- MedicMesir demo (folder, screenshot, sitemap entry, work card, sales sheets).

### Changed
- Homepage visual system v3: Instrument Serif + Geist, soft mint accent, film grain,
  hero with stacked live-demo screenshots and industry marquee, large editorial
  section heads, bento systems grid, inverted featured price card, oversized
  serif contact CTA. Same content and i18n keys (+ `hero.status`, `hero.m1–m6`,
  `contact.kicker` in EN/BM). Quote page shares the new fonts and tokens.

### Added
- Demo #4 **Pusat Tuisyen Cerdik** (`demos/pusat-cerdik/`, tables `pc_`): tuition centre
  with 2 branches, live timetable with seats left, fees, teachers, announcements,
  trial-class registration form (EN/BM) and admin panel (registrations with
  WhatsApp button, seats, fees, pinned announcements). Included in nightly reset.
  Registrations are insert-only for visitors; admin reads them via a
  password-checked RPC. Listed first in Selected Work.

### Changed
- Homepage v2 (ADR-009): outcome-led hero ("Websites that bring in customers.
  Systems that run while you sleep.") with fixed-quote CTA and proof strip;
  data-driven "Selected work" section (`js/work.js`) replaces the demo grid;
  "More than a website" systems section replaces Services/Why; Care Plan hint
  under pricing. Nav "Demos" renamed "Work" (also on `start.html`). EN + BM.

### Added
- Founder trust section (`#about`, EN+BM): real name, AI credential, direct
  personal service — a face behind the brand (nav link replaces Process)
- Vercel Web Analytics script on homepage + wizard (privacy-friendly, no
  cookies; founder enables "Web Analytics" in the Vercel dashboard) — roadmap D2
- SEO baseline (roadmap A4): `robots.txt`, `sitemap.xml`, and JSON-LD
  ProfessionalService structured data (name, founder, area served, price,
  phone) on the homepage
- Branded 1200×630 OG share card (`images/og-cover.png`, source
  `sales/og-card.html`) — WhatsApp/Facebook link previews now show Zed Studio
  branding instead of a demo screenshot; OG/Twitter tags use absolute URLs on
  homepage + wizard (roadmap A3 complete)
- Anchor pricing: normal rates (RM 1,490 / 2,990 / 5,490) shown struck-through
  above launch prices on site and pitch — clarifies that launch pricing covers
  ALL packages for the first 10 clients
- Domain management model: RM 150 setup + RM 150/year (domain cost included,
  domain registered in client's name, self-manage anytime) — site FAQ/add-on,
  agreement clause 6.4, pitch, handbook, pricing research
- Spec-Mockup Play added to FINDING-CLIENTS.md (build-first outreach with
  guardrails: screenshots only, qualified prospects, 2–3/week max)
- `sales/Zed-Studio-Handbook.pdf`: A–Z owner's manual for a first-time
  founder — finding customers, full BM scripts, objection answers, agreement
  explained clause by clause, client workflow, time budgets, payment scripts
  + invoice template, Care Plan definitions and delivery runbook, cheat sheet

### Changed
- Copy correction: "hand-coded" removed everywhere (EN "fully custom /
  custom-built", BM "dibina khas") — site, README, pitch, ADR-001
- Domain & DNS pricing clarified everywhere: RM 150 is the setup service;
  the domain itself is billed at its actual yearly price (RM 50–120 typical)
- Pitch and Agreement PDFs regenerated with both corrections
- Sales kit: `sales/Zed-Studio-Pitch.pdf` (4-page branded pitch incl. market
  pricing comparison and the TikTok-vs-website argument),
  `sales/Zed-Studio-Agreement.pdf` (1-page client agreement, 50/50 payment,
  3 revisions, 14-day fix window), both generated from HTML sources in `sales/`
- `docs/SALES-PLAYBOOK.md`: prospecting channels, BM sales scripts, objection
  handling, market-pricing sources

## [0.4.0] — 2026-07-17

### Added
- Project Wizard (`start.html`, ADR-008): bilingual 5-step enquiry — industry
  (12 options incl. industries without demos yet), business stage, current
  website, features, details + contact (name/email/phone). Auto-recommends a
  package, saves to private `zs_leads` (insert-only), generates an internal
  Claude-Code-ready brief, and offers WhatsApp handoff with summary pre-filled
- "Start your project →" CTA under the demo grid

### Changed
- Pricing card CTAs and redesign banner now open the wizard with the package
  pre-selected (was: raw WhatsApp links)
- Demo ribbons now read "customise this website for your business" and open
  the wizard with the demo's industry pre-selected

## [0.3.0] — 2026-07-17

### Added
- "Try the admin →" link + pre-filled login note on every demo card (EN + BM)
- Demo login forms pre-filled with demo credentials — one click to sign in
- `demo_seed` snapshot schema + `reset_demo_data()` function (ADR-007);
  nightly pg_cron schedule pending founder run (see README)
- Demo-section note inviting visitors to edit freely (data resets nightly)

## [0.2.0] — 2026-07-17

### Added
- Dark-first dual theming (ADR-006): dark default, light theme preserved,
  pre-paint theme application, persisted `☀/☾` toggle in nav
- SVG favicon (mint Z on graphite)
- "First 10 clients" launch-offer wording in pricing (EN + BM)
- `prefers-reduced-motion` support and `:focus-visible` styles
- Docs: BRAND.md, COMPONENTS.md, DEMO-PLAYBOOK.md, CLIENT-DELIVERY.md
- CTO operating agreement in CLAUDE.md; docs infrastructure (CHANGELOG,
  DECISIONS ADR-001..006, ROADMAP)
- Production deployment: https://zed-studio-theta.vercel.app (Vercel
  auto-deploys `main`; ADR-005)

### Changed
- Real WhatsApp number (+60 11-6329 3004) across the site and all 19 demo
  ribbons; demo businesses' fictional numbers intentionally unchanged

## [0.1.0] — 2026-07-17

### Added
- Zed Studio marketing site: bilingual (EN/BM) single page with launch pricing,
  services, industry demos, process, FAQ and WhatsApp CTAs
- i18n system: `js/translations.js` dictionaries + `data-i18n` attributes,
  persistent language toggle
- Three industry demos under `demos/` (Lorong Coffee — café; Brek Laju — fast
  food; MedicMesir — education agency), each a full working site backed by
  Supabase with its own admin panel
- Zed Studio demo ribbon on all public demo pages
- CLAUDE.md master context, README
