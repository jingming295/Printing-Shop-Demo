# ByteSphere print shop demo

Live at [printingdemo.bytespheres.com](https://printingdemo.bytespheres.com).

An online print shop you can play with. Type your shop's name and every product shows it, design a sticker or a poster in the browser, place a practice order and get a bill, then switch sides and run the shop as the seller.

It is a demo: nothing is printed, posted or charged. There is no account and no server database. Designs and order details stay in the browser (IndexedDB). Everyone starts from the same preset shop.

On the production domain, visitors can opt into Google Analytics and change their choice in the footer. Keep enhanced measurement off for this stream. The app tracks page views on known routes without query strings and sends `demo_order_complete` when a practice order succeeds. It sends no order details or revenue.

English, Malay and Chinese, each at its own address: `/`, `/ms`, `/zh`.

The editor works without a server too: templates, stickers, photos (JPG, PNG, WebP, SVG, PDF), QR codes, layers and a print check, and it saves a PNG or a PDF with bleed in the browser.

Built with Next.js, TypeScript, Tailwind CSS and [UI SDK](https://ui-sdk.dev), so AI agents can use the shop as well as people.

## Getting started

```bash
yarn install
yarn dev                  # development server on http://localhost:3004
yarn build && yarn start  # production server on the same port
```

## Checks

```bash
yarn lint
yarn typecheck
yarn build
uv run scripts/fonts.py --check   # every Chinese character in the site's texts has a font
```

After changing Chinese texts run `uv run scripts/fonts.py --ui`. It needs [uv](https://docs.astral.sh/uv/).

## Environment variables

None are needed for the shop itself. The Stripe Checkout routes are kept for later and only work with a key in `.env.local`:

| Variable | Needed for | Default |
| --- | --- | --- |
| `STRIPE_SECRET_KEY` | `/api/create-checkout-session` and `/api/check-session` (use a `sk_test_...` key) | none, the routes answer with an error |
| `CLIENT_URL` | Where Stripe redirects back to | the site that started the checkout |

## On a server

`deploy/` turns a new Debian 13 or Ubuntu 24.04 machine (2 cores, 2 GB of memory, 20 GB of disk) into the live site. Visitors reach it only through a Cloudflare Tunnel, no port is open for them.

1. Make a tunnel in Cloudflare and point the site's hostname to `http://127.0.0.1:3004`.
2. Copy `deploy/` to the machine and save the tunnel's token there in `/etc/printingdemo/tunnel-token`, readable by root only.
3. Run `deploy/setup.sh` as root. Run it again after changing anything in `deploy/`.

From then on every push to `master` goes online by itself. The machine asks GitHub once a minute, builds a new version next to the running one, opens a few of its pages and then switches, which takes about a second. The updater verifies the running release and rolls back a failed switch. After an interruption it restores the previous version before trying again. The first download failure retries on the next poll. Repeated failures at the same stage back off for up to 32 minutes and are logged in the journal. The updater removes unused failed candidates and checks the running site even when the revision is unchanged. A failed build waits for a new commit. Retired scripts and fonts remain available for 30 days.

```bash
journalctl -u printingdemo-update                    # what the updates did
systemctl status printingdemo printingdemo-tunnel   # the site and its tunnel
```

## Credits

All pictures, goats, kites and stickers were made for this demo. Fonts are open fonts, their licence is in `public/fonts/OFL.txt`. The map shapes come from [Natural Earth](https://www.naturalearthdata.com/).
