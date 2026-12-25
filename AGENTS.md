<!-- bmad:context -->
<!-- Verified 2026-12-25 against 68cd45f. Managed by bmad-project-context; edits inside this block are replaced on refresh. Keep anything you want preserved outside the markers. -->

## Printing-Shop-Demo

Demo storefront for a printing shop in Johor Bahru, with Stripe Checkout. Next.js App Router, TypeScript, Tailwind, shadcn components on UI SDK. People and AI agents both operate the site. Setup and environment variables are in `README.md`; planning documents go in `_bmad-output/`.

## Where things are

- Products, prices, minimum orders: `constants/products.tsx`
- Payment: `app/api/create-checkout-session/route.ts`, `app/api/check-session/route.ts`, `lib/stripe.ts`
- AI agent access and approval dialog: `components/AgentBridge.tsx`
- Theme colors, radii, fonts: `app/globals.css`

## Running and verifying

- Use Yarn 1 only, never `npm install`; `yarn.lock` is the only lockfile. If `yarn` is missing, use `npx yarn@1.22.22`.
- There is no test suite or CI. Before finishing, run `yarn lint`, `yarn typecheck` and `yarn build`; none of them needs a Stripe key.

## Updating dependencies

- The owner wants dependencies kept at their latest versions. For every major or beta bump, read the changelog and make the code changes it requires in the same commit.
- Passing checks are not enough after an update: also compare the pages with the previous version and operate the order flow through `window.agent`.
- Keep `typescript` below 6.1 until the `typescript-eslint` used by `eslint-config-next` supports 7; `yarn lint` crashes on 7.
- Keep `next` and `eslint-config-next` on the same version, and `@ui-sdk/react` and `@ui-sdk/core` on the same exact version.
- When `stripe` changes, set `apiVersion` in `lib/stripe.ts` to the version that release expects, and keep checkout card-only.

## Conventions that differ from defaults

- Components in `components/ui/` wrap UI SDK (`@ui-sdk/react`), not Radix or Base UI. Use `render`, never `asChild`. Read `node_modules/@ui-sdk/react/docs/llms.txt` before using a new component.
- `shadcn add` installs a `cn` package and imports from it. Change the import to `@/lib/utils` and remove the package.
- Build every control from UI SDK parts with a unique accessible name; agents cannot see plain `<button>`, `<input>` or `<Link>`.
- Agents cannot read plain text. Wrap prices, totals and statuses in `AgentInfo` (`components/AgentInfo.tsx`).
- Put `data-agent-confirm` on anything that pays, sends or deletes. Keep `data-agent-hidden` on the approval dialog, or an agent can approve itself.
- Never run `yarn format` or Prettier across the repo, it rewrites most source files. Match the brace and indent style of the file you are editing.
- Take product name, price and minimum order from `PRODUCTS` on the server; never trust values sent by the browser.
- Get Stripe through `getStripe()` inside a request handler; never create a client at module level, the build must work without a key.
- When prices change, also update the hardcoded price ranges in `app/layout.tsx`, `app/products/page.tsx` and `components/Footer.tsx`.
- When the site domain changes, update `app/layout.tsx`, `app/sitemap.ts` and `app/robots.ts` together.
- Uploaded artwork stays in the browser and is not sent at checkout. This is intentional for the demo; do not add upload storage unless asked.

<!-- /bmad:context -->
