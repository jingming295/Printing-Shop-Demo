# ByteSphere Printing Shop Demo 🚀

A premium, high-fidelity **Conceptual Prototype** designed for the modern printing industry. Built with **Next.js 15+** and **Shadcn UI**, this platform showcases a seamless end-to-end digital-to-print workflow and state-of-the-art UI/UX standards.

---

## 🚀 Getting Started

### 1. Installation
```bash
yarn install
```

### 2. Environment variables
Create `.env.local` in the project root (it is git-ignored):

| Variable | Needed for | Default |
| --- | --- | --- |
| `STRIPE_SECRET_KEY` | Checkout and payment verification (use a `sk_test_...` key for demos) | none, checkout shows an error |
| `CLIENT_URL` | Where Stripe redirects back to | the site that started the checkout |
| `NEXT_PUBLIC_WHATSAPP_URL` | "Contact Us" / quote buttons | `https://wa.me/default` (placeholder) |
| `NEXT_PUBLIC_SITE_NAME` | Site name in `config/site.ts` | `ByteSphere Demo` |

### 3. Run
```bash
yarn dev                  # development server on http://localhost:3004
yarn build && yarn start  # production server on the same port
```

### 4. Checks
```bash
yarn typecheck
yarn lint
```
