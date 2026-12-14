# Verma Emporium – React + Supabase

Original single-file website, converted to React (Vite). Design/CSS is the original, unchanged. Every page is its own file in `src/pages`.
Demo products / fake reviews / fake orders are removed – everything now comes from Supabase.

## 1. Supabase (SQL Editor – run in this order)
1. `supabase/schema.sql`  (tables, security rules, order / return functions, storage buckets)
2. `supabase/seed.sql`    (original categories, policy pages, texts lists, icons, map markets, states, payment methods; coupons are inserted INACTIVE)
3. `supabase/texts.sql`   (every UI text, editable later from admin)

Auth → Providers → **Google** ON (add your Google client id/secret).
Auth → URL Configuration → Site URL = your Vercel domain; Redirect URLs: `https://YOUR-DOMAIN/account` and `http://localhost:5173/account`.

## 2. Vercel
Import the GitHub repo (Framework: Vite). Environment Variables:
- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`

`vercel.json` already handles page refresh (SPA rewrite).

## 3. Local
```
npm install
cp .env.example .env   # fill the two values
npm run dev
```

## What is stored in Supabase (for the admin panel later)
| Table | Controls |
|---|---|
| `site_content` | logo, favicon, hero, banner, announcement bar, menu, contact info, social links, About/Contact page, product accordions, cookie text, return window hours |
| `site_texts` | every other text on the site (key → text) |
| `site_icons` | every icon (SVG markup) |
| `categories` | name, image, icon, sizes, price label, show on home/footer/menu, return allowed |
| `products` | name, photos, price, tag, badge, sizes, featured / new-arrival, category |
| `pages` | Shipping, Payment, Returns, Privacy, Terms, Cookies (+ any new page) |
| `coupons`, `payment_methods`, `markets` + `market_items`, `states` | as named |
| `orders`, `order_items`, `reviews`, `return_requests`, `profiles` | customer data |

Make yourself admin (needed by the admin site): 
`insert into admin_users(user_id) select id from auth.users where email='YOUR@EMAIL';`

## Return / Exchange (customer side is ready)
Order status must be `delivered` (admin sets it; `delivered_at` is stamped automatically). Customer can request within 24 h (`site_content` key `returns.window_hours`) with a **compulsory unboxing video** (private bucket `return-proofs`, max 50 MB on free plan). Artificial jewellery (category `return_allowed = false`) is excluded. Admin sees requests in `return_requests` (status, resolution exchange/refund, admin_note).

## Regenerate generated files (only if you change texts)
`node tools/gen-texts.cjs`
