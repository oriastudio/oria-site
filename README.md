# oriastudio.ai

The Oria teaser site. One page: the wordmark, the line, a sentence, and a
waitlist. No feature list, no screenshots, no mechanics.

Next.js 16 (App Router) · TypeScript · no CSS framework · no database.

---

## Adopted positioning

Adopted by Ivy on October 29, 2026 for the App Store:

> Oria: Your People Compass

Adopted by Ivy on October 30, 2026 for this page, the README and the pitch:

> Clarity when people get complicated.
>
> Oria gives you a private space to make sense of what’s going on with the
> people in your life.

The headline replaces “Understand others, privately”, which pointed the reader
at other people as if Oria reads them. It also replaces the October 5 public
brand pair, “Become better with people” and its people-skills supporting line.
The App Store subtitle is being reworked separately. Partners, friends, family
and work are all in scope; the product is not only for couples.

The headline wraps to two balanced lines at every width. On one line it is
about 830px wide at 50px, wider than the bowl's open middle, so it would cross
the arc. “Private space” carries privacy on the page. The approved proof, “Your
saved history is encrypted on your devices and in your own iCloud.”, moves to
the description meta tag. The encryption promise is about saved history;
relevant text is processed online for replies and memory. No-training and zero
retention are separate claims, and this page makes no zero-retention promise.
The page names no AI provider (Positioning, adopted November 23, 2026, after
replies moved from Claude to OpenAI); `tests/provider.test.mts` keeps it so.

[Strategy & Growth → Positioning](https://docs.google.com/document/d/1BsJntIfdSOL09Sxq20P6ioNlvPAE19379mL74HmE8jo/edit?tab=t.f1xtq1ailb5b)
owns accepted external positioning. Product scope and privacy commitments remain
owned by [Product & Guide](https://docs.google.com/document/d/16sk0OOR3Hqsb0aEJKO2Fo808K-eC5m4nBeCy0G_yk2s/edit).

## Deploying this the first time

### 1. Create the repo and push

```bash
git init && git branch -M main
git add -A && git commit -m "Oria teaser site"
gh repo create Oria-site --private --source=. --remote=origin --push
```

Without the `gh` CLI: create an empty `Oria-site` repo on GitHub (no README,
no .gitignore), then

```bash
git init && git add -A && git commit -m "Oria teaser site"
git branch -M main
git remote add origin https://github.com/<owner>/Oria-site.git
git push -u origin main
```

### 2. Set up Resend so signups can be delivered

Signups arrive as email — there is no database, so this step is what makes
the form work at all.

1. Sign in at <https://resend.com> with the Oria account.
2. **Domains → Add Domain → `oriastudio.ai`.** Resend shows three DNS
   records (an MX and two TXT: SPF and DKIM). Add them wherever
   `oriastudio.ai`'s DNS lives, then click Verify. This is what lets mail be
   sent *from* `waitlist@oriastudio.ai`.
3. **API Keys → Create API Key**, sending permission only. Copy it once —
   Resend won't show it again.

Prefer to skip DNS for now? Change `WAITLIST_FROM` to
`Oria Waitlist <onboarding@resend.dev>`, Resend's shared test sender. It only
delivers to the address that owns the Resend account, so use it to prove the
flow works, then move to the verified domain before launch.

### 3. Import to Vercel

1. <https://vercel.com/new> → import `Oria-site`. Framework detection picks
   Next.js; every default is right.
2. Before the first deploy, open **Environment Variables** and add all three
   for **Production, Preview and Development**:

   | Name             | Value                                       |
   | ---------------- | ------------------------------------------- |
   | `RESEND_API_KEY` | the key from step 2                         |
   | `WAITLIST_TO`    | `hello@oriastudio.ai`                       |
   | `WAITLIST_FROM`  | `Oria Waitlist <waitlist@oriastudio.ai>`   |
   | `RESEND_WAITLIST_SEGMENT_ID` | the Waitlist segment's ID (see How the waitlist works) |

3. Deploy.

> If you deploy before adding `RESEND_API_KEY`, the page still works and the
> form returns a polite "not accepting signups just yet" rather than pretending
> to succeed. Add the variable and redeploy to switch it on.

### 4. Point oriastudio.ai at it

Vercel project → **Settings → Domains → Add** → `oriastudio.ai`. Add
`www.oriastudio.ai` too and let Vercel redirect it to the apex.

Vercel then names the DNS records to create at your registrar — usually an
`A` record for the apex at `76.76.21.21` and a `CNAME` for `www` at
`cname.vercel-dns.com`. Follow what the dashboard tells you rather than these
values; they change. Propagation is minutes to a couple of hours, and Vercel
issues the TLS certificate on its own once the records resolve.

### 5. Check it end to end

Sign up with your own address on the live site and confirm the mail lands in
`hello@oriastudio.ai`. Replying to it replies to the person who signed up —
their address is set as `Reply-To`.

---

## How the waitlist works

`app/api/subscribe/route.ts` is a serverless function. It validates the
address, then keeps it as a contact in Resend's **Waitlist** segment
(`RESEND_WAITLIST_SEGMENT_ID`). **That segment is the list:** the owner's
Feedback page on the system dashboard reads it, and a Resend broadcast to it
reaches everyone on it, with the unsubscribe link Resend adds. This site stores
nothing itself.

Adding a contact needs a **full access** key; a sending-only key can send
mail but not add contacts. If the segment ID is unset, or Resend refuses the
contact, the route falls back to one message to `WAITLIST_TO`, as before the
segment existed, so a sign-up is never lost; the dashboard reads those mails
too (subject `Oria waitlist —`).

The address never reaches the logs: a failure logs Resend's status and error
name only.

`lib/resend.ts` reads the key for every Resend call. It drops whitespace a
dashboard paste can carry into the middle of a key, and refuses anything that
is not shaped like a Resend key, logging what is wrong with it but never a
character of it. On November 1 a re-pasted key failed this way inside fetch,
as a bare `TypeError`, and no sign-up was kept from then until the fix.

`GET /api/subscribe` with `Authorization: Bearer $WAITLIST_HEALTH_TOKEN` is
the health check: `200 {"ok":true}` when a sign-up can be kept right now (the
key is well formed and accepted, the segment exists), `503` with `problem`
(`key`, `segment` or `resend`) when not. It makes one read-only Resend call,
cached for five minutes; without the token it answers 404 and calls nothing,
so nobody else can spend the Resend rate limit sign-ups share. The Sentry
uptime monitor "oriastudio.ai waitlist" sends the token, so a broken key or
segment raises an alert instead of waiting for a visitor to notice. After
changing any Resend variable, redeploy and check that monitor.

`npm test` runs `tests/`; `npm run build` runs it first, so Vercel refuses a
deploy whose tests fail.

Three things guard the endpoint:

- a **honeypot** field (`company`) that people never see and bots fill in
- a **timing check** — anything submitted under 400ms after page load
- a **rate limit** of 5 per IP per 10 minutes

The first two return a clean `200` without sending, so a bot learns nothing
from the response. The rate limit is in-memory (`lib/rate-limit.ts`), which
means it only counts within one warm serverless instance — a speed bump, not
a guarantee. If the form is ever seriously targeted, turn on Vercel's WAF or
put a KV store behind it.

### Swapping the email provider

Everything provider-specific is the single `fetch` in
`app/api/subscribe/route.ts`. Point it at Postmark, SES or a form service and
nothing else changes.

---

## The design

Tokens in `app/globals.css` mirror **Oria Design System B** (dark mode):
`sand` for the neutral spine, `gold` "starlight" for guidance and focus,
`clay` for tension — never alarm-red. All type is Instrument Sans, self-hosted
from `app/fonts/` so no visitor request leaves for Google.

The artwork is generated, not hand-drawn, so the geometry stays honest to the
spec:

```bash
node scripts/gen-constellation.mjs   # → components/SkyHalo.tsx + ConstellationCrown.tsx
node scripts/gen-starfield.mjs       # → components/StarField.tsx
```

There are **two treatments, chosen by how much room the window has**:

- **SkyHalo** — the bowl, drawn at *window* scale and cropped by the viewport,
  so the arc sweeps near the screen edges and the copy sits in the open
  middle. Arc 206°→6° at `R = 0.40·min(w,h)`, `cy = 0.52h`. This is the
  desktop treatment.
- **ConstellationCrown** — a deeper arch above the copy, for everything else.

The gate matters. SkyHalo's radius is `max(156vh, 98vw) ÷ 3.08`, and measured
clearance from the headline is roughly that radius minus half the copy block's
diagonal. Wanting ~75px of clearance means a window **at least 802px tall or
at least 1276px wide**, and in both cases at least 760px tall — below that the
page starts to scroll, the meta line drifts into the arc, and clearance
collapses. Smaller windows keep the arch. Shrinking the bowl to fit would just
park it behind the words, which is the thing it exists to avoid.

If you change the copy block's size, re-measure rather than eyeball it: sample
each text element's bounding rect against the circle and take
`min |distance − R|`.

- **StarField** is thin dust only — no arcs, no bright stars — so it never
  competes with the constellation. It sits under both treatments.

The generators deliberately go past a literal reading of the spec, because a
perfectly even ring of identical dots reads as a loading spinner. Angular
spacing is jittered, each star sits slightly off the mean radius, hairlines
vary in length and opacity and some gaps carry none, stars come in three
tiers, and brightness and size **taper away from the focal star** so the sweep
has a light source and a direction. Faint partial arcs at other radii give
depth; dust is banded along the arc as well as scattered, and thinned hard
inside a declared safe box so the words never pick up specks behind them.
Everything is seeded, so the sky is identical on every build.

Four things that look like details but aren't:

- **Glows must stay inside their viewBox.** A clipped radial gradient stops
  mid-falloff and renders as a hard rectangular edge. The generator throws if
  one escapes.
- **A wide, shallow frame can't hold an ellipse glow at all** — it reads as a
  saucer sitting under the stars. The crown has none; its halos and the page's
  own warm lift carry the light.
- **Halo opacity has a ceiling.** Above roughly 0.25 peak on the quiet stars
  they stop being light and become bokeh blobs.
- **Long faint arcs read as scratches at window scale.** The depth arcs are
  kept to 5–7° breaths; at 14° they became the "crisp filaments" the visual
  language rules out.

Page-level illumination is CSS, in `.sky::before`: a vignette so the corners
fall away and the copy keeps its contrast, an overhead source where the focal
star is, a broad warm room light, and a horizon lift from below. Every falloff
is multi-stop — a single stop to `transparent` terminates visibly as a ring.

Motion is restrained: each star breathes on its own 6–12s cycle so the field
never pulses in lockstep, content enters once, and
everything collapses under `prefers-reduced-motion`.

`public/og.png` is captured from the live page so the social card can't drift
from the design. To regenerate it, run the site locally and:

```bash
npm i -D playwright && npx playwright install chromium
node scripts/gen-og.mjs
```

---

## Local development

```bash
npm install
cp .env.example .env.local     # fill in RESEND_API_KEY
npm run dev                    # http://localhost:3000
```

Without a key the page renders fine and the form returns its 503 message.

## Layout

```
app/
  layout.tsx              metadata, self-hosted font
  page.tsx                the one page
  globals.css             design tokens + all styles
  icon.png                favicon: the app's adopted Night O 3 icon, rounded
  apple-icon.png          home-screen icon, 180px, full bleed (iOS rounds it)
  robots.ts, sitemap.ts
  api/subscribe/route.ts  waitlist → Resend
  fonts/                  Instrument Sans (OFL, see OFL.txt)
components/
  SkyHalo.tsx             generated — the bowl at window scale
  ConstellationCrown.tsx  generated — the arch, for smaller windows
  StarField.tsx           generated — dust, under both
  Waitlist.tsx            the form and its states
lib/rate-limit.ts
scripts/                  the generators
public/og.png             generated social card
```
