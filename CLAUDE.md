# user.pet — project brief for Claude Code

## What this is
user.pet is a link-in-bio platform competing with Linktree, guns.lol, noiz.bio and GoFundMe.
The selling point is NOT usernames or UIDs. It is **you**: deep customization of your own page.
Public URLs are `user.pet/{username}`. The live site is currently an "Under Construction" page.

## Donations: PayPal (owner, 2026-12-02)
The owner asked for member donations through PayPal. Built on branch `feat/donations`:
- **Own dashboard** at `donate.user.pet/name/donations` (`/name/donations` on previews and localhost): `pages/donations/` (`DonationsRoute` guard, `DonationsApp` with Overview, Edit page, Supporters, PayPal, Profile button; `DonateSetup` first-run steps: what it's for, title and story, money and goal, photo, PayPal, review, publish). Dashboard › Donations (`pages/dashboard/Donations.jsx`) only redirects there. Same draft and Save bar as the editor.
- Sign-in on donate.user.pet: the main site asks `/api/donate?action=handoff` for a one-time code (hashed in `authHandoffs`, 60 s) and sends `#h=code`; donate.user.pet swaps it via `action=redeem` for a Firebase custom token.
- Public page at `donate.user.pet/name` (host check `isDonateHost` in `src/shared/donate.js`) and `user.pet/name/donate`: fundraiser layout (photo, title, organiser, story, notes from supporters; sticky panel with progress, Donate, Share) on the profile's own background. Renderer: `components/DonateView.jsx`, `styles/donate.css` (container queries; frozen profile styling, never site tokens).
- PayPal: `server/paypal.js`, `api/donate.js`, `api/paypal-callback.js`. "Connect PayPal" is Log in with PayPal; gifts are Orders v2 with the creator as payee (PayPal's buttons and card fields, captured on our server, payee checked). Not connected → PayPal.me link fallback. Needs `PAYPAL_CLIENT_ID`, `PAYPAL_CLIENT_SECRET`, `PAYPAL_ENV` (sandbox|live) in Vercel and the return URL `https://<host>/api/paypal-callback` in the PayPal app. Admin-only collections: `paypalConnections`, `donationTotals`, `authHandoffs`; gifts in `donations/paypal_<orderId>`.
- Settings live in `profile.donate` (cleaned by `sanitizeDonate`; tests in `tests/donate.test.mjs`). We never handle card data or hold money, and take no fee. The "Support user.pet" box uses `PROJECT_PAYPAL_URL` in `src/shared/links.js` (empty for now).
- Look locally without Firebase: `npx vite --config vite.preview.config.js`, then `/dashboard/donations` (setup and dashboard) and `/yourname/donate` (public page).

## Shops: PAUSED
Shops (selling from a profile) are **not live and must not be built or enabled**. (Donations: see above.)
- No pages, routes, nav items, tabs, buttons, marketing copy or checkout code for them.
- Leftover data (`profile.shop`) is preserved but never rendered; old `/:username/shop` URLs redirect to the profile.
- When they return, payments use **Stripe Connect**. Never handle card data or money ourselves. Plan it before writing code.
- Keep layouts flexible so a shop/donate section can slot into the profile and the dashboard rail later.
- Exception (owner, 2026-11-17): a **staff-only donations preview** lives in Modview › Donations (`modview/Donations.jsx`, policy key `donations`). It takes no money and makes no Stripe calls. Fee maths: `src/shared/donationMath.js` (tested). Plan: Connect accounts made with controller properties (Express dashboard), Stripe Checkout, destination charges with an application fee; Stripe lists creator tips as restricted, so expect a review; members 18+. Real Stripe work starts only in test mode, with keys in Vercel, after the owner says so.

## Source of truth
- Trust the code. The `.md` files in the repo root are unreliable. Ignore them.
- `src/main.jsx` loads `src/redesign/App.jsx` and `src/redesign/index.css`. **`src/redesign` is the live app.**
- `src/app`, `src/dashboard`, `src/studio` and `src/app/styles.css` look like legacy. Confirm nothing imports them before deleting.
- `index.html` still has the "Under Construction" title and meta description. Fix it.

## Stack
React 19, Vite 7, Tailwind CSS 4 (`@tailwindcss/vite`, config in `src/redesign/index.css`), Radix UI, Liro and Magic UI components, Firebase (auth, Firestore, storage), Vercel serverless in `api/`, Discord bot in `discord-bot/`.
Copy `.env.example` to `.env.local` and fill in the Firebase values. Run with `npm install` then `npm run dev`.

## Design system (current)
- Tailwind CSS 4 (`@tailwindcss/vite`). Tokens live in `src/redesign/styles/tokens.css`; the `@theme` block in `src/redesign/index.css` maps every colour, size and radius to them. Do not hard-code colours or pixel sizes in the chrome.
- Palette: plum-tinted off-black (`--upet-bg #110f10`), bone-white text, ONE hot accent `--upet-accent #FF3D8B` used sparingly (buttons, selection, focus). Change that one value to re-skin the site.
- Look: a clean product dashboard (think guns.lol, Linktree, GoFundMe). Solid cards with soft borders and soft corners (`.panel`, `glass` utility = card, `glass-bar` = rail/top bar), sentence-case labels, no blur, glow, chunky/retro styling or decorative patterns. Nothing animated in the chrome.
- Fonts (self-hosted in `public/fonts/brand`, Fontshare licence): **Alpino** headlines (`font-display`), **Satoshi** UI (`font-sans`), **Cabinet Grotesk** for big numbers only (`font-figure`).
- Type scale 11/13/15/18/22/28/36/48/64/88px (`text-xs` … `text-6xl`); 11px minimum. Radii `rounded-sm/md/lg/xl`.
- Components: Liro (tabs, sortable list, file upload, colour picker, accordion, field, popover) and the Magic UI iPhone frame live in `src/redesign/components/ui/`. Their shadcn variables are pointed at our tokens in `index.css`, and their enter/exit animations are switched off. Install more with the shadcn CLI (`components.json` has the @liro registry).
- Motion only inside profile previews and public profiles, plus the home page pieces the owner approved on 2026-11-17: the logo intro that docks into the header on scroll, the woven threads background (`ui/web-threads.jsx`, React Bits "Web Threads", fades in after the intro; replaced the drifting dust on 2026-11-17), sparkles under the intro logo (`ui/sparkles.tsx`, tsParticles v3 in its own lazy `particles` chunk) and the cinematic footer (`ui/motion-footer.tsx`, home page only). Keep them subtle, paused off screen, and still for reduced motion.
- GSAP: its free licence bans use in "tools that allow users to build visual animations without code", which the editor arguably is. The owner chose to use it anyway (2026-11-17) for the home footer (`ui/motion-footer.tsx`, lazy-loaded). Keep it to that footer unless the owner says otherwise; use framer-motion (MIT) or CSS elsewhere.
- TypeScript: `.ts`/`.tsx` files are type-checked with `npm run typecheck` (`tsconfig.json`, strict); JS files are not checked.
- Outside links live in `src/shared/links.js` (the Discord invite was dead until 2026-11-17).
- Dark-only for now (site, dashboard and Help).
- **Public profiles keep each user's own styling.** The renderer (`ProfileCard`, `ProfileBits`, `ProfileTiles`, `ProfilePages`, `EffectRenderer`, `EntryGate`, `Widgets`, `StreamingPlayer`, `ProfileFloatingLayer`) uses frozen values from `styles/profile-legacy.css` and `styles/profile-stage.css`; never point it at site tokens. New profile options are opt-in, so pages that never set them render exactly as before.
- Layouts (owner, 2026-11-18): five, each a different shape, all drawn by `components/ProfileStage.jsx`: Duo (card beside a grid of music, Discord, tiles and link cards), Pane (one wide card), Portrait (tall photo card), Float (no card, centred), Inline (no card, picture beside name). The nine older layouts were retired; `LAYOUT_MIGRATION` in `lib/effectRegistry.js` moves saved pages to the closest new one on load, keeping their colours, pictures, fonts, links and music. Don't add a layout that only differs in size or spacing from an existing one.
- Profile features: 36 Google fonts loaded only where used (`lib/profileFonts.js`) plus custom font upload; tiles in Duo's grid only (13 kinds incl. weather via Open-Meteo, video, status, big number, progress; sizes per kind in `TILE_SIZES`); extra pages at `user.pet/name/page`; frames, entrances, pointer shapes (`lib/pointers.js`); share and QR; `name.user.pet` (`src/shared/profileHost.js`; `*.user.pet` is on Vercel).
- Pages (`ProfilePages.jsx`, editor `PagesTab.jsx`): List, Gallery, Text, Games & setup, Dates, Projects; templates; seven styles plus panel and title settings in `profile.pageStyle` (Classic = how pages first looked); the editor preview follows the open page (`editor/previewPage.js`). Game covers come from Steam's public store search through `api/games-search.js` (no key, rate limited, edge-cached); games not on Steam are added by hand with an uploaded picture.
- Domain section in the dashboard rail: Your domain (`/dashboard/domain`: addresses, Discord domain verification) and Share settings (`/dashboard/share`: browser tab, search listing, link previews; moved out of the editor). Discord checks `https://name.user.pet/.well-known/discord`; `api/discord-domain.js` answers only for that person's own published code (`profile.domain.discord`, cleaned by `src/shared/discordDomain.js`), never for the main site, reserved names or restricted pages. There is deliberately no endpoint that writes codes.
- Uploads: `src/data/imagePrep.js` resizes big pictures to the sizes pages show them at and saves WebP (JPEG/PNG fallbacks); small and animated pictures go up untouched. Never quantize colours (the old library did, and pictures looked broken). The You tab warns when a picture is too small to look sharp.
- Founder access comes only from the Firebase custom claim `founder: true`. Use `node scripts/founder-claim.mjs <email> [--grant]` with `FIREBASE_SERVICE_ACCOUNT_JSON` set. Founders are always Modview owners.
- Modview (`/dashboard/modview`, `src/redesign/pages/dashboard/modview/ModviewApp.jsx`, API `api/modview.js`, roles in `server/modviewPolicy.js`): Inbox, Reports, People (case view: restrict/restore, badges, password reset link, member access, history), Applications, Access, Team, Activity. Ticket threads still use the Help Centre staff pages. Every action writes to `moderationAudit`.
- Password resets: Firebase emails link to `/auth/action` (our page). Staff can also make a one-time reset link in Modview › People when an email never arrives; never set passwords directly.
- Dashboard edits are a draft: the unsaved-changes bar offers Revert/Save, and Save writes once (`saveChanges`/`revertChanges` in the store).
- To look at the app without touching production, run Vite with the `VITE_FIREBASE_*` variables blanked; dev mode falls back to a browser-local account.

## Why the old design looked generic (historical)
- One look everywhere: near-black, sky-blue accent, glass blur, glows, gradients (about 90 gradient stops, 67 glow refs, 57 custom shadows, 30 backdrop blurs in `src/redesign`).
- Design tokens exist in `src/redesign/index.css`, but components hard-code colours (e.g. `sky-400`, `#080d16` in `Header.jsx`) and bypass them.
- Three near-identical sans fonts (Geist, Manrope, Urbanist). About 15 Google font families load twice (`index.html` and an `@import` in `index.css`).
- Library overlap: `framer-motion` and `motion`, three toast libraries, four icon sets, three audio/media players.
- Template-sounding copy ("60fps ReactBits", "Aurora WebGL", "Hyperspeed"). Remove copy that names tools.
- Heavy hero: stacked shader backgrounds, 3D tilt, fake browser window, cursor picker in the header. Likely cause of jank.

## Design direction (agreed, adjust with the owner)
- Reference: noiz.bio, but a new, original design. Do NOT copy their copy, wordmark or visuals. guns.lol is a secondary reference.
- Borrow structure only: left-rail dashboard grouped into sections, sticky live phone preview on the right, tabs (You / Card / Background / Colors & fonts / Effects), numbered sections, unsaved-changes bar, "Look" cards that preview each style, stats strip, 4-tab dashboard walkthrough on the home page, simple two-tier pricing, FAQ.
- Our direction: off-black with bone text and ONE hot accent, Alpino headlines, Satoshi UI, clean solid cards (no glass, no glow, not retro), motion reserved for profiles.
- Home hero must sell "this is you": a live profile people can customize before signing up. Not a username-claim headline.
- Component sites (React Bits, Aceternity, Magic UI, shadcn, 21st.dev) will be used for pieces, but only inside the token system. No stacking effects.

## Plan
1. ~~Delete dead code and unused dependencies.~~ Done (branch `redesign/warm-v3`).
2. ~~New design tokens and typography, used everywhere.~~ Done.
3. ~~Rebuild header, home page and footer.~~ Done.
4. ~~Restyle dashboard and editor.~~ Done.
5. Public profile cards: keep users' styling; only the chrome around them follows the site.
6. Shops and donations: paused (see above).

## Things to check or fix
- The repo is public and contains founder email addresses. Suggest making it private.
- Confirm local-dev founder access (`VITE_ALLOW_LOCAL_DEV_ACCESS`, `import.meta.env.DEV` in `src/redesign/lib/siteAccess.js`) can never be enabled in production.
- Clean stray videos and images from the repo root.

## Working rules
- Don't deploy or push without being asked. Show diffs and explain changes briefly.
- Look at the app in a browser after UI changes. Don't trust the code alone.
- Keep copy short and human. No buzzwords.
## Owner preferences (2026-11-16)
- Not "AI template": avoid uppercase eyebrow labels everywhere, glass, glows, numbered "01" headers, identical card grids with captions.
- Keep the background shaders (owner loves them) but never use Galaxy for demos or defaults; it reads as chaotic.
- The iPhone frame appears only in the editor preview and the home hero.
