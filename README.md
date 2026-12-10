# TURNJOY — Turnjoy Innovative Services

Responsive React, TypeScript, Vite and Tailwind CSS site for Turnjoy Innovative Services, deployed as a static Cloudflare Pages frontend with an optional Supabase backend for registered customers, requests and inboxes. Docker is included for local preview and container hosting. Enquiries are captured in a structured browser form, saved to Supabase when configured, and can be handed off as a prefilled WhatsApp message.

## Supabase backend setup

1. Create a Supabase project and run `supabase/schema.sql` in the SQL editor. It creates `profiles`, `requests` and `messages`, private request-file storage with owner/admin policies, a profile trigger and indexes. For an existing project, run `supabase/migrations/202612100002_request_files.sql` after the base schema.
2. In Supabase Auth, create the first admin user, then mark that profile as admin:

```sql
update public.profiles
set is_admin = true
where email = 'admin@yourdomain.com';
```

3. Copy `.env.example` to `.env` and set:

```sh
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
VITE_WHATSAPP_NUMBER=2348012345678
VITE_ADMIN_PASSWORD=optional-local-fallback-password
VITE_GOOGLE_SITE_VERIFICATION=your-gsc-verification-token
```

4. Restart Vite after changing env values. For Cloudflare Pages, set the same `VITE_*` variables in Pages → Settings → Variables and Secrets, then redeploy. For Docker, pass them as build args through `.env` / `docker compose`.

When Supabase env vars are present, customer registration/login uses Supabase Auth, requests and messages sync through Postgres/RLS, and the admin dashboard requires a Supabase account whose `profiles.is_admin` flag is true. When they are absent, the site falls back to the original browser-local workspace so the static build still works.

## Run locally

```sh
npm install
npm run dev
```

To connect direct WhatsApp actions, set `VITE_WHATSAPP_NUMBER` to the business WhatsApp number using digits only, including the country code. Restart Vite after changing the value. Without a number, the quote form still prepares the complete enquiry text so it can be copied.

Set `VITE_ADMIN_PASSWORD` only for the local fallback admin dashboard. It is not used when Supabase is configured.

## Customer dashboard and admin dashboard

- Customer dashboard: `/#/dashboard`
- Admin dashboard: `/#/admin`

Both support email/password sign-in, request tracking, status views and threaded customer/admin messages. With Supabase configured, data persists in Postgres and syncs across devices. Without Supabase, accounts, requests and messages persist in the current browser's `localStorage` only.

## Pricing and quote flow

The Printing service drawer contains the complete printing, design, document, photo, ID-card, finishing and online application catalogue. It opens with no service selected, so it never shows a made-up starter total. Artwork services use a shared conditional intake: customers can upload existing design/logo files or provide a design brief. The service-specific answers and private uploads are saved to requests; large print jobs and custom artwork go to Get Quote.

## Docker

Build and run the production preview at `http://localhost:8080`:

```sh
docker compose up --build
```

Pass `VITE_WHATSAPP_NUMBER`, `VITE_ADMIN_PASSWORD`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` and `VITE_GOOGLE_SITE_VERIFICATION` through `.env` before building to enable those values in the container.

## Cloudflare Pages

- Build command: `npm run build`
- Build output directory: `dist`
- Set `VITE_WHATSAPP_NUMBER`, `VITE_ADMIN_PASSWORD`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` and `VITE_GOOGLE_SITE_VERIFICATION` in Pages → Settings → Variables and Secrets, then redeploy.
- `wrangler.toml` provides the Pages output configuration. `public/_headers` sets response headers and long lived caching for the generated images and hashed assets.

Canonical URLs, Open Graph, Twitter cards, robots.txt and sitemap.xml all point at `https://turnjoy.com.ng`. `VITE_GOOGLE_SITE_VERIFICATION` feeds the Search Console HTML-tag meta in `index.html` — set it in Cloudflare env vars and redeploy after verifying the domain in GSC.

## Project structure

- `src/App.tsx` — page sections, showcase filtering, theme toggle, hash routes and WhatsApp quote flow.
- `src/styles.css` — responsive design system, pricing/portal styles and reduced-motion support.
- `src/config.ts` — WhatsApp number and site URL configuration.
- `src/data/catalogue.ts` — Naira price list, print calculator rules, software tiers and equipment needs.
- `src/data/serviceIntake.ts` — reusable, versioned field profiles with conditional questions, validation and request serialization; add future service forms by registering a profile and assigning it to a catalogue item.
- `src/lib/supabase.ts` — Supabase client initialization from `VITE_*` env vars.
- `src/lib/backend.ts` — Supabase Auth/Postgres mappings for profiles, requests and messages.
- `src/lib/workspace.ts` — shared workspace types, localStorage fallback and remote/local action dispatch.
- `supabase/schema.sql` — Postgres tables, auth trigger, RLS policies and indexes.
- `src/components/PricingSection.tsx` — lazy-loaded pricing table, calculator and software tiers.
- `src/components/QuoteBuilder.tsx` — reusable service item, pages/copies and finishing selector.
- `src/components/QuoteModal.tsx` — lazy-loaded lead form, request capture and WhatsApp message preparation.
- `src/components/CustomerDashboard.tsx` — registered customer portal and inbox.
- `src/components/AdminInbox.tsx` — Supabase/local admin request/status/reply workspace.
- `src/components/LazyImage.tsx` — dimensioned lazy media with a branded loading skeleton.
- `public/images/` — cropped, compressed visuals from the supplied PDF asset boards.
- `public/hero-showcase.webp` — prioritized above-the-fold visual used by the hero and social preview.

## Image preparation

The current image crops are already WebP encoded and optimized (the full set is under 200 KB), so there is no extra compression step before building. For replacement raster art, keep the source crop close to its rendered dimensions and encode it locally before placing it in `public/`:

```sh
python -m pip install Pillow
python -c "from PIL import Image; Image.open('source.jpg').convert('RGB').save('public/images/replacement.webp', 'WEBP', quality=84, method=6)"
npm run build
```

Set explicit `width` and `height` on every replacement image. Keep the hero image at `/hero-showcase.webp` so its preload remains effective; below-the-fold artwork should use the `LazyImage` component.
