# MM Swimming Pool Engineering — Website & Shop

Online shop and company website for MM Swimming Pool Engineering (swimming pools, fountains,
water treatment and pool equipment). Customers order with Cash on Delivery; orders are managed
and sent to Steadfast Courier from the admin panel.

## Tech stack

- Next.js 16 (App Router, Cache Components), React 19, TypeScript
- Tailwind CSS 4 + shadcn/ui (Base UI)
- PostgreSQL 18 + Prisma 7
- Zod, React Hook Form, Zustand (cart)
- Docker + Nginx on a VPS; product images stored on the VPS disk

## Run locally

Requirements: Node.js 24, Docker.

```bash
cp .env.example .env          # then fill in the values
npm install
docker compose up -d          # PostgreSQL on localhost:5435
npm run db:migrate            # create tables
npm run db:seed               # products, delivery areas, first admin
npm run dev                   # http://localhost:3001
```

Admin panel: http://localhost:3001/admin (login from `ADMIN_EMAIL` / `ADMIN_PASSWORD`).

## Useful commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server on port 3001 |
| `npm run build` | Production build |
| `npm run db:migrate` | Apply schema changes in development |
| `npm run db:seed` | Load products/areas/admin (safe to re-run) |
| `npm run db:studio` | Browse the database |
| `npm run catalog:snapshot` | Re-download the reference catalog into `prisma/data/` |

## Where things are

- `src/config/site.ts` — phone numbers, services, page text
- `src/app/(shop)` — public website (home, products, checkout, order confirmation, track order, about, contact/quote form, policy pages)
- `src/app/admin` — admin panel (dashboard, order overview, orders + manual orders + CSV export, customers, inquiries, products, categories, pages & photos, team/staff, settings)
- `src/components/shop/home/` — home page sections; `src/components/admin/overview/` + `src/lib/overview/` — Order Overview
- `src/config/default-pages.ts` — built-in policy page text (Admin → Pages & Photos overrides it); `src/config/home-gallery.ts` — home photo slots; `src/config/social.ts` — social networks
- `src/app/api/steadfast/webhook` — Steadfast status webhook (auto-updates delivered/returned orders)
- `src/lib/steadfast.ts` — Steadfast Courier API
- `src/lib/ai/` + `src/app/api/chat` + `src/components/shop/chat/` — AI chat assistant (DeepSeek key from Admin → Integrations)
- `src/components/shop/catalog/` — product listing filters (categories come from the database)
- `prisma/schema.prisma` — database tables; `prisma/data/` — catalog snapshot and images

Deployment: see [DEPLOY.md](DEPLOY.md).

## Images

- `public/images/`: section photos from [Pexels](https://www.pexels.com/license/) (free for commercial use, no attribution needed). Admin → Pages & Photos can replace the home page photos with real project photos.
- Product photos are uploaded from Admin → Products.
- FAQs: `src/config/faqs.ts` (delivery charges in answers come from Admin → Settings).
