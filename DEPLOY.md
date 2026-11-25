# Deploying to the Namecheap VPS (Quasar)

The site runs in Docker on the VPS: PostgreSQL, a one-time migration job and the Next.js app.
Nginx on the VPS handles HTTPS and serves product images straight from disk.

## 1. Prepare the server (once)

```bash
# Ubuntu 24.04, logged in as a sudo user
sudo apt update && sudo apt upgrade -y
sudo apt install -y nginx certbot python3-certbot-nginx ufw git
curl -fsSL https://get.docker.com | sh
sudo usermod -aG docker $USER   # log out and back in afterwards

# Firewall: only SSH, HTTP and HTTPS
sudo ufw allow OpenSSH && sudo ufw allow 'Nginx Full' && sudo ufw enable
```

Point the domain's A record (and `www`) to the VPS IP in Namecheap → Domain List → Advanced DNS.

## 2. Get the code and configure

```bash
cd ~ && git clone <your-repo-url> mm-swimming && cd mm-swimming
cp .env.example .env.production
nano .env.production
chmod 600 .env.production   # only your user can read the secrets
```

Fill in `.env.production`:

| Variable | Value |
| --- | --- |
| `NEXT_PUBLIC_SITE_URL` | `https://yourdomain.com` |
| `POSTGRES_PASSWORD` | long random password |
| `AUTH_SECRET` | `openssl rand -base64 48` |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` | first admin login (change the password after the first login) |
| `UPLOAD_DIR` | leave as is (the container uses `/app/storage/uploads`) |

`DATABASE_URL` is built automatically inside Docker; you don't need to set it here.

## 3. Start

```bash
mkdir -p storage/uploads && sudo chown -R 1001:1001 storage
docker compose -f docker-compose.prod.yml --env-file .env.production up -d --build
docker compose -f docker-compose.prod.yml logs -f app
```

The `migrate` service runs database migrations and the seed (38 products, delivery areas,
first admin). Running it again never duplicates or overwrites products.

## 4. Nginx + HTTPS

```bash
sudo cp deploy/nginx.conf /etc/nginx/sites-available/mmswimming
sudo nano /etc/nginx/sites-available/mmswimming   # set your domain and the project path in /uploads/
```

Create `/etc/nginx/snippets/mm-proxy.conf` with the lines shown at the bottom of
`deploy/nginx.conf`, then:

```bash
sudo ln -s /etc/nginx/sites-available/mmswimming /etc/nginx/sites-enabled/
sudo rm -f /etc/nginx/sites-enabled/default
sudo nginx -t && sudo systemctl reload nginx
sudo certbot --nginx -d yourdomain.com -d www.yourdomain.com
```

## 5. Steadfast auto status updates (webhook)

Everything is set from the admin panel (no server files to edit):

1. Admin → Integrations: paste the Steadfast API Key and Secret Key, click **Test connection**.
2. Click **Generate token**, then in the Steadfast merchant panel → Webhook enter the
   Callback URL and Auth token shown on that page.

Steadfast then tells the site when a parcel is delivered or cancelled, and the order status
updates by itself. Keys are stored encrypted with a key derived from `AUTH_SECRET`; if you ever
change `AUTH_SECRET`, enter the keys again.
The "Sync courier status" button in Orders still works as a manual fallback.

## 6. AI chat assistant (DeepSeek)

1. Create an API key at platform.deepseek.com (top up a small balance; Flash costs very little).
2. Admin → Integrations → **AI Chat Assistant**: paste the key, pick the model, Save, then **Test**.

The chat bubble appears on the website as soon as a key is saved and switched on, and disappears
when it is switched off or the key is removed. The assistant answers from the live product list,
prices and delivery fees, so nothing else needs to be set up. Visitors are limited to 8 messages a
minute and 150 a day per IP, and only pages on this site can call `/api/chat`.
Nginx streams the replies (the route sends `X-Accel-Buffering: no`).

## 7. Google search (SEO) and logo

Already built in: favicon/logo (`src/app/icon.svg`, `favicon.ico`, `apple-icon.png`, `public/logo.png`), share image (`public/og-image.jpg`), `sitemap.xml`, `robots.txt`, page titles/descriptions, and Google structured data (business + logo + phone on the home page, product price/stock + breadcrumbs on product pages).

When the real domain is ready:

1. Set `NEXT_PUBLIC_SITE_URL=https://yourdomain.com` in `.env` (no trailing slash) and rebuild. Until then the Render URL is used.
2. Open [Google Search Console](https://search.google.com/search-console) → add the domain → choose **HTML tag**, copy only the `content="..."` value into `GOOGLE_SITE_VERIFICATION` in `.env`, rebuild, then press **Verify**.
3. In Search Console → **Sitemaps**, submit `https://yourdomain.com/sitemap.xml`.
4. Check a product page with the [Rich Results Test](https://search.google.com/test/rich-results).

Google shows the favicon next to the result within a few days to weeks of crawling; nothing else is needed.
Keep the Render demo out of Google once the real site is live: set `DEMO_NOINDEX=1` on Render.

## Updating the site

```bash
cd ~/mm-swimming && git pull
docker compose -f docker-compose.prod.yml --env-file .env.production up -d --build
```

## Backups

Database (run daily from cron):

```bash
docker compose -f docker-compose.prod.yml exec -T db \
  pg_dump -U mmswim mmswim | gzip > ~/backups/db-$(date +%F).sql.gz
```

Product images: back up the `storage/uploads` folder.

## Notes

- The app port (3000) and the database are not reachable from the internet; only Nginx is.
- Meta Pixel and Google Tag Manager IDs are set in Admin → Settings, no redeploy needed.
- After changing `.env.production`, run the `up -d` command again. API keys are not in this file; they are set in Admin → Integrations.
- Sub-admins: Admin → Team. Choose full access or individual sections, and whether they may delete. Everything they do is recorded in Admin → Activity history (main admins only).

## Demo on Render (before the VPS)

For showing the design before the domain and VPS are ready. Uses `render.yaml` + `Dockerfile.render`; the VPS setup above is unaffected.

1. Push the project to a private GitHub repo (`.env` is git-ignored and must not be pushed).
2. Render dashboard → **New → Blueprint** → pick the repo. It creates the web service and a free Postgres database (Singapore).
3. Fill in the three asked values: `NEXT_PUBLIC_SITE_URL` = `https://mm-swimming.onrender.com` (or the URL Render shows), `ADMIN_EMAIL`, `ADMIN_PASSWORD`.
4. First deploy takes ~5–10 minutes. Every start runs migrations and the seed (safe to repeat).

Free-plan limits: the service sleeps after 15 minutes without visitors (first visit then takes ~1 minute); the free database expires after 30 days; images uploaded from the admin panel are lost on restart (product photos are built into the image). The demo sends `noindex`, so it stays out of Google.
