# Deploying to the Namecheap VPS (Quasar)

The site runs in Docker on the VPS: PostgreSQL, a one-time migration job and the Next.js app.
Nginx on the VPS handles HTTPS and serves product images straight from disk.

> **Server already running Webuzo with other websites?** Follow
> [Webuzo VPS shared with other sites](#webuzo-vps-shared-with-other-sites) instead of steps 1 and 4.
> Steps 1 and 4 install Nginx and turn on the `ufw` firewall, which would take the other sites and the
> Webuzo panel offline.

## Webuzo VPS shared with other sites

Live address: **https://mmswimmingpool.com** on the Webuzo VPS (162.0.214.233), next to
waterfiltermistry.com and moyon.me. Webuzo keeps serving ports 80/443 for every site. Docker runs
this app and its own PostgreSQL. Webuzo's web server sends mmswimmingpool.com to the app on a local
port. Nothing of the other sites is changed.

**Never do on this server:** `apt install nginx`, `ufw enable`, `apt upgrade`, editing the other
sites' folders or vhosts, or publishing the database port.

### A. Before anything: backup
Webuzo → Backup: take a full backup of the `waterfilter` user (files + databases) and download it.

### B. DNS (Namecheap)
Domain List → mmswimmingpool.com → Manage → Advanced DNS. Remove the parking records, then add:

| Type | Host | Value |
| --- | --- | --- |
| A Record | `@` | `162.0.214.233` |
| A Record | `www` | `162.0.214.233` |

Wait until `ping mmswimmingpool.com` shows 162.0.214.233 (minutes to a few hours).

### C. Add the domain and SSL in Webuzo
1. Webuzo → Domain → Add Domain: `mmswimmingpool.com`, type Addon, with a new empty document root
   (e.g. `public_html/mmswimmingpool.com`). Don't pick a folder of the other sites.
2. Webuzo → SSL → Let's Encrypt: issue a certificate for `mmswimmingpool.com` and `www.mmswimmingpool.com`.

### D. Install Docker and start the app (SSH as root)
```bash
ssh root@162.0.214.233

# Checks: which web server Webuzo uses, free RAM/disk, and that the chosen port is free
ls /usr/local/apps/                      # apache2 / nginx / openlitespeed ...
free -h && df -h /
ss -ltnp | grep ':3010 ' || echo "3010 free"

docker -v || curl -fsSL https://get.docker.com | sh

# Code lives outside the Webuzo user's home so the panel never touches it.
# The repo is private: add a read-only deploy key (GitHub → repo → Settings → Deploy keys) first.
cd /opt && git clone git@github.com:shakibshalim2/mm-swimming.git mm-swimming && cd mm-swimming
cp .env.example .env.production && nano .env.production && chmod 600 .env.production
```

`.env.production` values:

| Variable | Value |
| --- | --- |
| `NEXT_PUBLIC_SITE_URL` | `https://mmswimmingpool.com` |
| `APP_PORT` | `3010` (any free port; only reachable from the server itself) |
| `POSTGRES_USER` / `POSTGRES_DB` | `mmswim` |
| `POSTGRES_PASSWORD` | `openssl rand -hex 24` |
| `AUTH_SECRET` | `openssl rand -base64 48` |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` | real email, strong password |
| `UPLOAD_DIR` | `/app/storage/uploads` |

Don't copy any value from the local `.env`.

```bash
mkdir -p storage/uploads && chown -R 1001:1001 storage
docker compose -f docker-compose.prod.yml --env-file .env.production up -d --build
docker compose -f docker-compose.prod.yml logs -f app      # wait for "Ready", then Ctrl+C
curl -sI http://127.0.0.1:3010 | head -1                   # HTTP/1.1 200 OK
```

### E. Send mmswimmingpool.com to the app
Webuzo includes `/var/webuzo-data/<web server>/custom/domains/<domain>.conf` in that domain's
HTTP and HTTPS vhosts ([Webuzo docs](https://webuzo.com/docs/developers/custom-virtualhost-config)).
Only this domain's file is created; the other sites are not touched.

**Apache, or Nginx + Apache** (Webuzo's Nginx proxy mode reads the Apache file):
```bash
mkdir -p /var/webuzo-data/apache2/custom/domains
cat > /var/webuzo-data/apache2/custom/domains/mmswimmingpool.com.conf <<'EOF'
ProxyPreserveHost On
ProxyTimeout 120
# Let's Encrypt renewals keep using the document root
ProxyPass /.well-known/acme-challenge/ !
ProxyPass / http://127.0.0.1:3010/
ProxyPassReverse / http://127.0.0.1:3010/
RequestHeader set X-Forwarded-Proto expr=%{REQUEST_SCHEME}
LimitRequestBody 67108864
EOF
```
Do the same with the `www.mmswimmingpool.com.conf` file name if `www` is a separate vhost.

**OpenLiteSpeed:**
```bash
mkdir -p /var/webuzo-data/openlitespeed/custom/domains
cat > /var/webuzo-data/openlitespeed/custom/domains/mmswimmingpool.com.conf <<'EOF'
extprocessor mmswim {
  type                    proxy
  address                 127.0.0.1:3010
  maxConns                100
  initTimeout             60
  retryTimeout            0
  respBuffer              0
}
context / {
  type                    proxy
  handler                 mmswim
  addDefaultCharset       off
}
EOF
```

Then restart the web server from Webuzo Admin → Services (or the server's restart command),
and open https://mmswimmingpool.com. If the site gives an error, delete the file you created and
restart again; the other sites stay as they were.

Domain-level redirect: in Webuzo, redirect `www.mmswimmingpool.com` → `https://mmswimmingpool.com`
and force HTTPS for this domain only.

### F. After it is live
1. Log in at https://mmswimmingpool.com/admin, change the admin password.
2. Admin → Integrations: SMS, Steadfast and DeepSeek keys, then **Test** each.
3. Place one real order with your own number: SMS, admin order, courier booking.
4. Google: section 7 below (Search Console, sitemap).
5. Daily DB backup: Webuzo → Cron Job (as root) with the `pg_dump` command from **Backups** below,
   run from `/opt/mm-swimming`.

If the server uses the CSF firewall, run `systemctl restart docker` after any CSF restart (CSF clears
Docker's network rules).

**Update the site later:** `cd /opt/mm-swimming && git pull && docker compose -f docker-compose.prod.yml --env-file .env.production up -d --build`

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
