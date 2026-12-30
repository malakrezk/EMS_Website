# EMS Engineering Website

Corporate website for EMS engineering, automation, SCADA, energy management, and smart infrastructure services.

## Requirements

- Node.js 20.19 or newer
- npm

## Run locally

```bash
npm install
npm run dev
```

Vite serves the site at `http://localhost:5173` by default.

## Verify and build

```bash
npm run check
npm run preview
```

`npm run check` runs strict TypeScript validation, lint, and the production build in `dist/`.

```bash
npm run typecheck
npm run lint
npm run build
npm test
node scripts/verify-assets.mjs
```

Browser tests use installed Google Chrome and start Vite when needed. They intercept
order requests and never send email. Screenshot tools require the development server:
`node scripts/capture.mjs before`, `node scripts/capture.mjs after`, then
`node scripts/compare-captures.mjs`. Captures and comparison reports live in ignored
`artifacts/`. On Windows with restricted PowerShell scripts, use `npm.cmd`/`npx.cmd`.

## Order email configuration

Copy `.env.example` to `.env` and configure `SMTP_USER`, `SMTP_PASS`, and
`RECIPIENT_EMAIL` with your own server credentials. Vite loads these for its local
API middleware. Configure the same server environment variables in Vercel.
Never prefix them with `VITE_`. The formerly committed credential must be rotated;
removing it from working files does not remove it from Git history.

The existing `/api/send-order` endpoint and email templates are retained. Failed
requests now display an error and preserve the cart, rather than claiming success.

The Contact form posts to `/api/send-contact`, which emails the message to `info@ems-me.com`
from the same `SMTP_USER` account; it does not use `RECIPIENT_EMAIL`.

### Consultation requests

`/book-consultation` posts to `/api/send-consultation`, which emails the request to `info@ems-me.com` and an
acknowledgement to the customer, from the same `SMTP_USER` account. The website has no database and is connected to no
calendar, so a booking is a request: the page and both emails say that the time awaits confirmation by the EMS team,
and no meeting link is made. The acknowledgement carries links to `/book-consultation/manage`, which posts to
`/api/manage-consultation` to cancel the request or ask for another time; each link holds the request encrypted.

- Consultations are held at the New Cairo office, Sunday to Thursday from 10:00 to 17:00 Cairo time, for 30 minutes or an
  hour. The page shows every time on the office's clock, whatever the visitor's own time zone.
- The services, the office, working days and hours, lengths, notice and how far ahead a time may be are all in
  `api/_lib/consultationRules.js`. The calendar and the server both read them from there.
- A visitor may name a service of their own instead of choosing one. Those words reach the EMS team only; the
  acknowledgement to the customer calls it "Other service", so the form cannot be used to mail typed text to a stranger.
- `CONSULTATION_SECRET` (optional) is the key the links are sealed with. Without it the key is derived from `SMTP_PASS`,
  so changing that password ends the links already sent.
- `SITE_URL` (optional) is the address the links in emails point to; it defaults to `https://www.ems-me.com`.
- Times already requested are not known to the website, so two customers can ask for the same time. Connecting a
  calendar (Google or Microsoft 365) or a database is what would change a request into a confirmed booking.

## Project structure

### BMS day-to-night hero

The BMS hero blends the supplied brighter courtyard and starlit courtyard images directly from
scroll progress using Framer Motion scroll values. Both layers share the same
zoom and crop, while the copy and shade fade away to reveal the night scene.
The sticky sequence reverses when scrolling upward and releases into the existing
page content after the night scene. Reduced-motion mode shows a static daytime
hero without the extra scroll hold. The navbar is transparent over both moods,
returns to its normal background below the hero, and keeps an opaque mobile menu.
The Home page retains its original video hero.

### Projects scroll gallery

The Projects page features the existing Data Center, ZIA Building Complex, and
Water Treatment Plant Automation records above the complete filterable portfolio.
At viewport widths of 768px or more and heights of 600px or more, GSAP
ScrollTrigger pins a perspective-layered image composition and scrubs a reversible
timeline: incoming photographs rise diagonally from alternating sides as outgoing
photographs shrink toward the upper edge. The building-photo hero has a slow
entrance zoom and a pinned parallax exit. A page-scoped Lenis instance smooths
desktop wheel input, leaving both GSAP timelines at `scrub: true`.
Previous/Next and arrow keys on the focused gallery change the scroll position,
so images, captions, counter, and progress share one animation source. Navigation
stops at the first/last project; All projects skips directly to the portfolio.
Mobile, short viewports, and reduced-motion preferences use unpinned project
stories with all descriptions and detail links visible. GSAP contexts and
intersection observers, scroll listeners, and Lenis are cleaned up when the route
or media query changes.

```text
ems-website/
|-- public/              Static images, videos, logos, and favicon
|-- src/
|   |-- components/      Common, layout, UI, store and project components
|   |-- config/          Shared navigation
|   |-- constants/       Stable local media URLs
|   |-- context/         Typed cart and fixed-theme providers
|   |-- data/            Domain content, field definitions and store policies
|   |-- hooks/           Theme, modal, counting and route-scroll hooks
|   |-- pages/           Per-page TSX, data, CSS and section components
|   |-- services/        Order API client and validated cart persistence
|   |-- theme/           Palette, typography, spacing, radii, shadows, motion, breakpoints
|   |-- types/           Content and store domain contracts
|   |-- utils/           Shared utilities
|   |-- App.tsx          Lazy route definitions and existing redirects
|   |-- index.css        Global styles and Tailwind layers
|   `-- main.tsx         Application entry point
|-- tests/               Browser regression tests
|-- scripts/             Media checks and visual comparison tools
|-- eslint.config.js     Source validation rules
|-- index.html           HTML entry point
|-- package.json         Commands and dependencies
|-- tailwind.config.ts   Central design tokens exposed to Tailwind/CSS
|-- tsconfig.json        Strict application type checking
|-- vercel.json          Vercel build and SPA routing configuration
`-- vite.config.js       Development and production build configuration
```

## Deployment

The folder is deployable as its own Vercel project. Set the Vercel root directory to this folder; `vercel.json` builds with `npm run build` and publishes `dist`.

Client-side routes use a fallback rewrite to `index.html`, including `/about`, `/solutions`, `/projects`, `/partners`, and `/contact`.

## External content

All local file references are contained in this project. Some page content still requires an internet connection because it uses Google Fonts, Unsplash images, YouTube embeds, and external company/social links.

The contact form, and store quote and cart requests, use the real endpoints described
above. Google Fonts, Unsplash images and YouTube embeds still require internet
access; no substitute assets or fonts were introduced.

## Legal pages and cookie choices

`/privacy-policy`, `/terms-of-use` and `/cookie-policy` were approved by EMS without a legal review.
[LEGAL_REVIEW.md](LEGAL_REVIEW.md) lists what is still open and how to change them.

Visitors choose what may load through the cookie banner or Cookie Settings in the footer. YouTube videos, the only optional
content, load only once allowed (`ExternalVideoGate`). The choice is kept in the browser as `ems-cookie-consent`.
Browser tests run as a visitor who has already accepted; `tests/legal.spec.ts` covers the first visit. Set
`PLAYWRIGHT_BASE_URL` to test a server that is already running.

See [ARCHITECTURE.md](ARCHITECTURE.md) for the migration report and [AGENTS.md](AGENTS.md)
for development rules.
