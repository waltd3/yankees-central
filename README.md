# Yankees Central

The site at yankeescentral.com: our own Yankees season tickets for sale (paid
with PayPal), plus a blog, quotes, videos, links and a Stadium FAQ. Dad runs
everything from the admin at **/admin**.

It's a React app and a small API in one Cloudflare Worker, with a D1 (SQLite)
database and R2 for uploaded photos. Every push to `main` releases it.

| Folder | What's in it |
|---|---|
| `src/` | The React site (`pages/`) and the admin (`admin/`). Look and colors are in `styles.css`; shared pieces in `components/ui.tsx`, built on [shadcn/ui](https://ui.shadcn.com) components in `components/ui/` (add more with `npx shadcn@latest add <name>`) |
| `worker/` | The API (`routes/public.ts`, `routes/admin.ts`), Access sign-in check, photo serving |
| `shared/` | Code used by both: database row types, PayPal links, Craigslist ads, dates, teams |
| `migrations/` | Database schema (`0001`), the content imported from the old site (`0002`), and later updates (`0003`+) |
| `public/images/` | Logo and the 2026 seat photos (resized for the web; originals stay in the ignored `Photos-2026/`) |
| `scripts/` | `deploy.mjs` (migrate + deploy) and the one-time old-site import |
| `cloudflare.config.ts` | Worker, database, storage and Access settings |

## Working on it

```bash
npm install
```

```bash
npm run db:migrate:local
```

```bash
npm run dev
```

The dev server prints its address (http://localhost:5173 unless that port is
taken). Locally the admin at `/admin` needs no sign-in: `npm run dev` sets
`YC_DEV_ADMIN=1`, and the Worker honors it only for localhost requests.
Production builds always have it off.

Checks to run before pushing:

```bash
npm run typecheck && npm test && npm run build
```

The local Cloudflare tools watch files, which some sandboxes block. If
`npm run dev` or `npm run db:migrate:local` fails with `EMFILE` or `EPERM`,
run it from a normal terminal.

A schema change is a new file in `migrations/` (`npx cf d1 migrations create <name>`).
Deploys apply it automatically. Never edit a migration that has already been
deployed.

## Cloudflare setup (one time)

1. **Sign in and create the database.**

   ```bash
   npx cf auth login
   ```

   ```bash
   npx cf d1 create --name yankees-central
   ```

   Paste the database id it prints into `DATABASE_ID` in `cloudflare.config.ts`.

   Then create the R2 bucket for uploaded photos (the deploy does not create it):

   ```bash
   npx cf r2 buckets create --name yankees-central-media
   ```

   The first deploy also asks for a workers.dev subdomain. It applies to the
   whole Cloudflare account, so pick a general name (not "yankees").

2. **First deploy** (creates the Worker, runs both migrations, uploads the site):

   ```bash
   npm run deploy
   ```

3. **Domain.** With yankeescentral.com as a zone in the same Cloudflare
   account, uncomment `domains` in `cloudflare.config.ts` and deploy again.

4. **Admin sign-in (Cloudflare Access).** In Cloudflare Zero Trust, go to
   Access → Applications → Add → Self-hosted:
   - Application domains: `yankeescentral.com/admin` and
     `yankeescentral.com/api/admin`
   - Policy: Allow, Include → Emails → Dad's email and yours
   - Login method: One-time PIN (an emailed code, so there is no password)

   Copy the application's **Audience (AUD) tag**, and your team domain
   (`<team>.cloudflareaccess.com`) into `ACCESS_AUD` and `ACCESS_TEAM_DOMAIN`
   in `cloudflare.config.ts`, and deploy. Until both are set, the admin API
   refuses every request.

5. **Automatic releases.** In the Cloudflare dashboard, open the
   `yankees-central` Worker → Settings → Builds → Connect the GitHub repo:
   - Branch: `main`
   - Build command: `npm run build`
   - Deploy command: `npm run deploy`

   From then on, every push to `main` applies new migrations and deploys.

6. **PayPal.** In the admin, Settings & text → "PayPal email that receives
   payments": the email of the PayPal account that should get the money.
   Until it's set, game pages say "Email us" instead of showing a PayPal button.

## How the site works for buyers

- **Tickets** shows a calendar and a list of every upcoming game. Each game
  page has the seat photos, the "see the view" video and a PayPal button.
- The button sends the buyer to PayPal with the price per ticket and the
  quantity. PayPal emails both of you a receipt. Nothing on the site changes
  automatically, so mark the game **Sold** (or **On hold**) in the admin.
- After paying, PayPal brings the buyer back to the thank-you page, which
  tells them the tickets will be transferred to their PayPal email.

## Admin guide (for Dad)

Go to **yankeescentral.com/admin**, type your email, and enter the code
Cloudflare emails you.

- **Games & tickets**
  - **Add a game** one at a time, or **Add many games at once** by pasting
    lines like `4/3, 1:05 PM, Red Sox, 150` (or rows copied from a spreadsheet).
    Press **Check** first; it shows any line it can't read.
  - Click a price to change it.
  - Click **For sale / On hold / Sold / Hidden** to change a game's status.
    Only "For sale" games show the PayPal button. Hidden games don't appear on
    the site at all.
- **Craigslist ads**: pick "All games for sale" or one game, pick an ad
  style, and press **Copy** on each box (title, city, description). Paste
  them into Craigslist under for sale → tickets. "Edit ad styles" changes the
  wording. Words in `{{ }}` are filled in for you.
- **Seats & photos**: your section, row and seats, and the photos buyers see.
- **Messages**: notes sent from the contact form on the About page. Click the
  email address to reply.
- **Email list**: people who asked to hear when the games are up (the box on
  the home and Tickets pages shows whenever no games are listed). Press
  **Copy all** and paste into the BCC line of one email.
- **Blog**, **Videos** (paste a YouTube link; tick "Vertical video" for a
  YouTube Short), **Quotes**, **Links** (shown as "In the press" on About),
  **Stadium guide**: Add, Edit, Delete, and ↑ ↓ to reorder.
- **Settings & text**: PayPal email, contact details, the home page and
  "see the view" videos, what comes with every ticket (the club line shown on
  every game, and the clubs text on the Our seats page), and the About, Why buy
  from us, Terms and thank-you text.

## Notes

- The old Django site is kept in `old-site/` (not committed). Its settings
  files contain old passwords and keys in plain text; treat them as leaked.
  `npm run import:old` regenerated `migrations/0002_seed_content.sql` from it
  once. Don't re-run it after the site is live, because it only produces the
  first-deploy content.
- Official team logos and the seating-chart screenshots from the old site
  were deliberately left out. The site says it isn't affiliated with the Yankees.
