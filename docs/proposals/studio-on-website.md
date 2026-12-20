# Proposal: Studio on the Zed Studio website, one consistent look

Status: **waiting for founder approval** · Written 2026-12-05

## 1. Audit results (before any change)

### Impeccable audit — homepage and start page

| # | Area | Score | Main finding |
|---|---|---|---|
| 1 | Accessibility | 3 | Footer text 3.4:1 contrast and the inactive language label 1.9:1 (need 4.5:1). (Keyboard focus outlines turned out to be fine: one site-wide rule covers them.) |
| 2 | Performance | 3 | Images lazy-loaded and all have alt text. Two animations never stop: the pulsing dot in the header and the scrolling marquee. |
| 3 | Theming | 3 | Good token set on `:root` with a light theme; 22 colours are still typed in directly outside the tokens. |
| 4 | Responsive | 3 | 8 breakpoints and no sideways scrolling found. Some labels are 10.5px ("Live demo", "Most popular"), below the 11px floor. |
| 5 | Implementation integrity | 2 | The detector flagged common "AI look" tells: italic serif headlines, a side-stripe box, a grid-line background, small labels above headings, the pulsing dot and the marquee. |
| | **Total** | **14/20** | **Good**, but the weak spot is the AI-look tells. |

False positive: the "Back" button on the start page showed 1.0:1 contrast, but it is hidden at that moment.

Priority fixes:
1. **[P1] Contrast:** footer copy and the language toggle (`/impeccable harden`).
2. ~~[P1] Focus rings~~: not needed; already handled site-wide.
3. **[P2] Remove the generic tells:** stop the pulsing dot, the marquee and the grid background; replace the side-stripe box (`/impeccable quieter`).
4. **[P2] Small text:** raise the 10.5px labels to at least 12px (`/impeccable typeset`).
5. **[P3] Ragged text:** fix lines with one leftover word and the over-wide founder paragraph (`text-wrap: pretty`, `max-width: 68ch`).

### Anthropic frontend-design review

- **The palette is one of the five looks that AI-made sites keep landing on:** near-black (`#0a0a09`) with a single bright mint accent. It's well executed, but it isn't distinctive yet.
- **The headlines use the most common AI trick:** a sans-serif line with one phrase switched to italic serif ("*Systems that run while you sleep.*").
- **What works:** real local copy, clear pricing in RM, WhatsApp as the main call to action, a founder section and a proper bilingual EN/BM setup. These matter more than styling.
- **Recommendation:** keep the dark-and-mint identity, since it's the brand, but give it one memorable feature of its own instead of a stack of trendy effects. For example, use the real Studio dashboard as the hero image: Zed is the only competitor that can show its own running system.

## 2. Putting Studio (the system and payments) on the website

### Objective
A business owner can find Studio on zedstudio's website, understand it in 10 seconds, see the price, start a free trial and later pay, without messaging you. The website, the sign-in page and the app itself look like one product.

### What the research says
- **SMEs' real barriers are thin cash flow, lack of know-how and informal records, not just price** ([KRI via The Edge](https://theedgemalaysia.com/node/827877)). Many still run on spreadsheets and chat groups ([Kintone survey](https://www.theborneopost.com/2026/01/04/survey-fragmented-tools-drag-smes-down/)). → Sell "we set it up with you" and "replaces your spreadsheet and WhatsApp group", not features.
- **They want to go digital but mostly aren't yet:** 77% plan to spend more on technology, but only 28% call themselves mostly digital ([Xero MSME survey](https://productnation.co/my/32347/xero-malaysia-msme-digital-maturity-survey-qQyY/)). → A gentle first step: a trial with sample data, no card.
- **For products under about US$50/month, a no-card trial tends to make more total revenue** ([Fungies](https://fungies.io/saas-pricing-page-best-practices-2026)). Card-required trials convert a higher share but start far fewer ([Userpilot/ChartMogul](https://userpilot.com/blog/how-to-increase-free-trial-conversion/)). → Keep Studio's no-card 14-day trial.
- **Pricing pages:** specific button text ("Start 14-day free trial", not "Get started"), "No card needed" right under the button, a secondary option for people not ready yet, and design for mobile first (about 58% of pricing-page visits) ([DEV](https://dev.to/getcraftly/saas-pricing-page-best-practices-design-that-converts-3adn), [Fungies](https://fungies.io/saas-pricing-page-best-practices-2026)). → Secondary option: "WhatsApp us, we'll set it up with you".

### Proposed structure

```
zedstudio.my  (Vercel, static — unchanged hosting)
├── /                 homepage: Studio gets its own section with a real dashboard screenshot
├── /studio           NEW product page: what it does per business type, price, FAQ, trial button
│                     tabs: Tuition · Shop & F&B · Services · Payroll
├── /studio#pricing   Basic / Pro, trial terms, "first 10 businesses" price lock
├── /terms /privacy /refund   NEW: required by Stripe before taking real payments
└── header: "Sign in" link → app

app.zedstudio.my  (Railway, the Node app — sign up, trial, Stripe checkout, billing)
└── login, sign-up and app restyled with Zed Studio's design tokens
```

- **One design system, two codebases:** move the colours, fonts, spacing and radius into one `tokens.css`, and copy it into Studio's `public/` folder on every release. The same file means the same look, with no duplicated hand-picked values (per the "no duplication" rule).
- **Friendly for each business type:** the `/studio` page has a tab per business type, each with its own example numbers and screenshot (a tuition centre sees fees and students; a café sees daily sales). The trial button carries the type (`?type=retail`) so sign-up starts with the right template.
- **The payment journey stays inside Studio:** website → "Start free trial" → sign up (no card) → use it for 14 days → Billing → Stripe Checkout → back to Studio as Paid. The website never handles card details.
- **Bilingual:** every new page uses `data-i18n` with EN and BM from day one.

### Milestones (in order)

| # | Milestone | Size | Depends on |
|---|---|---|---|
| M1 | Fix audit P1s (contrast, focus) and P2s (remove generic tells, small text) on the current site | S | — |
| M2 | Shared `tokens.css`; restyle Studio's sign-in page and app shell to match | M | M1 |
| M3 | `/studio` product page with per-business tabs, pricing and FAQ (EN/BM) | M | M2 |
| M4 | Terms, privacy and refund pages | S | needs your business details |
| M5 | Put Studio online at `app.` (Railway), Stripe webhook, header "Sign in" link | M | your Railway account and domain |
| M6 | Stripe live mode | S | SSM registration |

### Risks and trade-offs
- **Two hosts** (Vercel and Railway) means two deploys, but it keeps the website fast and free and the app on a permanent disk. The alternative, one host for both, would move the website off Vercel's CDN for no gain.
- **Copying tokens** into Studio risks drifting over time; a tiny copy script at release time keeps them identical.
- **Price:** the page will show RM49/RM99 unless you approve the RM79/RM149 change discussed earlier. Decide before M3.
- **Legal pages** need your real business name and address; I'll draft them, but you must check them.

### Acceptance criteria
- Impeccable audit score of at least 17/20 on `/`, `/studio` and Studio's sign-in page.
- An owner on a phone can go from the homepage to an active trial in under 2 minutes, in EN or BM.
- The website, sign-in page and app share the same fonts, colours, buttons and spacing (checked side by side in screenshots).
- No card details ever touch the website; Stripe test payment works end to end.

## 3. Studio app audit (2026-12-05, after M2–M3)

Impeccable detector on `/login`, `/signup` and the `public/` source, plus a visual review of the Money health screen (sample café) at phone, tablet and laptop widths.

| Finding | Severity | Fix |
|---|---|---|
| Faint text (`--faint`: dates, hints, logo subtitle) at 3.0–3.1:1 in light mode | P1 | Raised to 0.6 alpha (light) / 0.55 (dark) in `tokens.css` |
| Green/red/amber status chips 3.9–4.3:1 in light mode | P1 | Darker `--good`, `--warn`, `--bad` in light mode |
| Input placeholders 4.4:1 | P2 | Placeholders use `--faint` |
| Insight cards and import-problem rows used a coloured side stripe | P2 | Full tinted border / tinted row instead |
| Money health card left half its width empty on tablet and phone | P2 | Breakdown stretches to the card width |
| "paid on average 1 days after due" | P3 | Singular "day" |

After fixes the detector reports only brand choices: Geist as the main font, and the cream light theme. The frontend-design review lists that cream as one of the looks AI-made sites land on, so revisit it if the brand gets a refresh.

The local website now links to the local Studio (`js/studio.js` uses `http://localhost:3000`, the port `start.bat` opens when the site runs on localhost), so the whole flow can be tried before M5: website → Start free trial → Studio sign-up with the business type picked.
