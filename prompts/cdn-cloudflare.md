# CDN: Cloudflare in front of the VPS

Approved in principle by the owner on 2026-12-08 ("cdn go ahead"), after
`prompts/site-speed.md` Part C. This prompt is the plan; nothing is changed
until it is approved.

## Goal

Make the first connection to khemperfumes.com fast and steady for visitors in
Egypt (and everywhere else), **without changing the site, its URLs, its email
or its sign-in**:

- End TLS at a nearby Cloudflare edge instead of in Germany. Measured from Cairo
  on 2026-12-06: ~3 in 8 new connections to the VPS stall 1.4–2.3 s before the
  handshake (5% packet loss), while a nearby Google edge never does.
- Serve the content-hashed build files (`/_next/static/*`, immutable) from the
  edge.
- Get Brotli and HTTP/3 for free (site speed B1, skipped there).

## Skills read

- `AGENTS.md` §6 (VPS hosting, no Vercel features), §10 (Clerk, admin allowlist).
- `src/docs/hostinger-vps.md` (TLS, security posture, GeoIP), `deploy/nginx/*`,
  `deploy/cron/khem-cron.sh`, `src/docs/umami-analytics.md`.
- `clerk` skill: the Clerk custom-domain records.
- No Supabase / AI SDK change.

## Existing setup inspected (2026-12-08)

- **DNS** is at Hostinger (`ns1/ns2.dns-parking.com`). Records found:
  - apex + `www` → `179.67.202.31` (VPS); `analytics` → VPS (Umami)
  - **Mail:** `MX 5 mx1.hostinger.com`, `MX 10 mx2.hostinger.com`, SPF
    `include:_spf.mail.hostinger.com`, `_dmarc` (quarantine)
  - **Resend:** `send` (SPF `amazonses.com`, plus its MX), `resend._domainkey`
  - **Clerk:** `clerk` → `frontend-api.clerk.services`, `accounts` →
    `accounts.clerk.services`, `clkmail`, `clk._domainkey`, `clk2._domainkey`
  - `google-site-verification` TXT
  - (A full zone export from Hostinger is still needed. `dig` cannot list every
    record, e.g. unknown subdomains.)
- **Visitor IP.** nginx passes `$remote_addr` as `X-Forwarded-For` / `X-Real-IP`
  and blanks `CF-Connecting-IP` (`khem-proxy.inc`, `khem-umami-proxy.inc`). The
  search and email rate limits (`src/app/api/search/route.ts`,
  `src/lib/email/rate-limit.ts`) and Umami's geography read that. **Behind
  Cloudflare, `$remote_addr` becomes a Cloudflare address**, so every visitor
  would share one rate-limit bucket. That is the one server change this
  cannot go without.
- **TLS:** Let's Encrypt via certbot webroot (HTTP-01 on port 80), HSTS 1 year
  with `includeSubDomains` from nginx.
- **Cron** calls `http://127.0.0.1:3000` (loopback), so Cloudflare never sees it.
- **Webhooks:** `POST /api/webhooks/stripe` and `/api/webhooks/clerk` arrive
  from Stripe and Svix servers, which a bot challenge would block.
- **CSP** (`next.config.ts`): no inline-script allowance beyond what exists.
  Cloudflare features that inject scripts would be blocked, or would break
  pages.

## Decisions and assumptions

1. **Cloudflare, Free plan, full DNS setup** (nameservers move from Hostinger to
   Cloudflare). Hosting, email and the domain registration stay at Hostinger;
   only the DNS answers move. Cloudflare's network has a Cairo location; the
   `cf-ray` header's suffix will confirm which edge serves Egypt.
2. **Proxied (orange cloud):** apex, `www`. **DNS-only (grey cloud):**
   everything else: `clerk`, `accounts`, `clkmail`, both `clk*._domainkey`
   (Clerk requires DNS-only), mail/Resend records (MX/TXT cannot be proxied
   anyway), and `analytics` (Umami's own login page; not worth proxying).
3. **SSL mode "Full (strict)".** The existing Let's Encrypt certificate stays
   the origin certificate, and renewal keeps working: HTTP-01 challenges pass
   through Cloudflare on port 80. No Cloudflare origin certificate, so the VPS
   stays reachable and valid even if the CDN is ever removed.
4. **Caching: build files only, never HTML or images.** Cloudflare's default
   caches `/_next/static/*` (immutable) and skips HTML. `/_next/image` is
   **not** edge-cached: Next negotiates AVIF/WebP on `Accept`, and the Free plan
   keeps one copy per URL, so it could serve AVIF to a browser without AVIF
   support. (Revised 2026-12-08, before the switch.) HTML stays served by
   Next/ISR, so `src/lib/admin/revalidate.ts` keeps working with no purge step.
5. **Off, explicitly:** Rocket Loader, Email Address Obfuscation, Server-side
   Excludes, Automatic HTTPS Rewrites (all inject or rewrite markup: CSP and
   hydration risk), Bot Fight Mode (challenges the Stripe/Clerk webhooks),
   "Always Online". **On:** Brotli, HTTP/3, 0-RTT off (replay safety on POSTs),
   "Always Use HTTPS".
6. **Real visitor IP:** nginx `realip` trusts only Cloudflare's published
   ranges and takes `CF-Connecting-IP` from them. A request that doesn't come
   from Cloudflare keeps its own address, so the header can't be spoofed by
   going around the CDN. Nothing in the app changes.
7. **Origin stays open to the internet** (no ufw allowlist of Cloudflare ranges)
   in this step, so a CDN problem can be undone by flipping the two records to
   grey cloud. Locking the origin is a possible later step.
8. **HSTS stays in nginx.** Cloudflare's own HSTS setting stays off, to keep one
   owner for that header.

## Who does what

| Step | Who | Where |
| :-- | :-- | :-- |
| 1. Repo: nginx real-IP snippet, Cloudflare ranges file + updater, runbook section | Claude | this repo, branch `feat/cloudflare-cdn` |
| 2. Install the nginx change on the VPS (before DNS moves; harmless without Cloudflare) | Owner (root on VPS), exact commands provided | VPS |
| 3. Create the Cloudflare account, add `khemperfumes.com`, import records | Owner | Cloudflare dashboard |
| 4. Check the imported zone against the record list above, set clouds per decision 2 | Owner + Claude (owner pastes the record list; Claude checks it) | Cloudflare dashboard |
| 5. Settings per decisions 3–5 | Owner, checklist provided | Cloudflare dashboard |
| 6. Change nameservers at Hostinger to the two Cloudflare gives | Owner | Hostinger hPanel → Domains → DNS / Nameservers |
| 7. Verify (below), measure | Claude | from here |

## Files likely to change (step 1)

- `deploy/nginx/khem-cloudflare-realip.conf` (new): `set_real_ip_from` for each
  Cloudflare range, `real_ip_header CF-Connecting-IP; real_ip_recursive off;`.
  Goes in `/etc/nginx/conf.d/`.
- `deploy/cloudflare-ips.sh` (new): regenerates that file from
  `https://www.cloudflare.com/ips-v4` and `/ips-v6`, validates each line as a
  CIDR, runs `nginx -t`, reloads, and keeps the old file on any failure. Run
  monthly from root's crontab (line documented, not auto-installed).
- `deploy/nginx/khem-proxy.inc`, `khem-umami-proxy.inc`: unchanged. They already
  forward `$remote_addr` (now the real IP) and blank client-supplied
  `CF-Connecting-IP` toward Next.
- `deploy/provision.sh`: install the conf + updater on new boxes.
- `src/docs/hostinger-vps.md`: a "Cloudflare" section covering what's proxied,
  the settings, the rollback (grey-cloud the two records), the real-IP updater,
  and certificate renewal.
- `AGENTS.md` §6 Hosting row: "behind Cloudflare (DNS + proxy, Free)".

## Security requirements

- Real IP is taken **only** from Cloudflare's ranges (`set_real_ip_from`), never
  from any client.
- Webhooks must never see a challenge: no Bot Fight Mode, no "Under Attack"
  mode. If a WAF rule is added later, it must skip `/api/webhooks/*`.
- Mail authentication (SPF, DKIM, DMARC, MX) copied exactly. A missing record
  means lost or spam-foldered email, so step 4 is a line-by-line check, not a
  skim.
- No change to CSP, auth, Server Actions or the admin gate.
- Nothing personal goes to Cloudflare beyond what any visitor request carries.
  The Cloudflare account is the owner's.

## Acceptance criteria

- `curl -sI https://khemperfumes.com` shows `server: cloudflare` and a `cf-ray`;
  the page and its CSP header are byte-identical in effect to before.
- `/_next/static/*` shows `cf-cache-status: HIT` on a second request;
  HTML shows `DYNAMIC` (never cached at the edge).
- Brotli (`content-encoding: br`) and HTTP/3 (`alt-svc: h3`) are offered.
- From here: 40 new connections, **no 1.4 s+ connect stalls** (was ~3 in 8).
- Rate limit and analytics see real IPs: a test search from here is logged by
  Umami with Egypt as the country, and two different networks don't share a
  rate-limit bucket.
- Sign-in / sign-up (EN + AR), a test checkout up to the Stripe payment step
  (no real charge), a Stripe test webhook (Dashboard → "Send test webhook") and
  a Clerk webhook test all succeed.
- Mail: a test email to the house address arrives; a Resend send (newsletter
  test) arrives and passes SPF/DKIM (Gmail "Show original").
- `certbot renew --dry-run` passes on the VPS.
- Lighthouse mobile, 3 runs per page (the 7 pages in `prompts/site-speed.md`):
  median ≥ 95, with less run-to-run spread than before.

## Checks to run

```bash
# after step 2 (VPS, as root)
nginx -t && systemctl reload nginx
# after step 6
dig +short NS khemperfumes.com
curl -sI https://khemperfumes.com | grep -iE 'server|cf-ray|cf-cache|alt-svc|content-security'
curl -sI -H 'Accept-Encoding: br' https://khemperfumes.com/_next/static/chunks/<css> | grep -iE 'cf-cache|content-encoding'
for i in $(seq 40); do curl -s -o /dev/null -w '%{time_connect}\n' https://khemperfumes.com/robots.txt; done | sort -n | tail -5
```

## Rollback

- **Fast (minutes):** in Cloudflare DNS, switch apex and `www` to grey cloud.
  Traffic goes straight to the VPS again; the real-IP config is inert for
  non-Cloudflare traffic.
- **Full:** set the nameservers back to `ns1/ns2.dns-parking.com` at Hostinger
  (propagation up to 24 h; Hostinger keeps the old zone).

## Manual test steps (after the switch)

1. Open https://khemperfumes.com on your phone (mobile data, not Wi-Fi): it
   loads, the intro plays on home, prices show in EGP.
2. Sign in and sign out (EN and AR).
3. Add to bag → checkout → reach the Stripe card form (don't pay).
4. Send yourself an email to the house address; reply from it.
5. In the admin, change something small (e.g. an announcement), save, and
   confirm the live page shows it within seconds (the edge must not cache HTML).
6. Umami: your visit shows up, with Egypt as the country.
