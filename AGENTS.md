## Printing-Shop-Demo

Interactive demo of an online print shop for all of Malaysia, in English, Malay and Chinese. Next.js App Router, TypeScript, Tailwind, shadcn components on UI SDK. People and AI agents both operate the site. Nothing is printed, posted or charged; everything a visitor does stays in their browser (IndexedDB). Setup is in `README.md`; planning and design documents go in `_bmad-output/` (local only, not in git): `design/DESIGN.md` and `design/EXPERIENCE.md` decide how pages look and behave.

## Where things are

- Pages: `app/[lang]/`. English has no prefix, `next.config.ts` rewrites `/products` to `/en/products`
- Texts: `i18n/{en,ms,zh}/`, one file per page. Short words that belong to data (names, papers) sit in `constants/`
- Products, prices, minimum orders: `constants/products.ts`. Where the shop name goes on each picture: `constants/pictures.ts`, on the ready designs of the product pages: `constants/designs.ts`
- Browser data (name, products, designs, basket, orders): `lib/store/shop.ts`, read with `useShop`
- Editor: what people see and press in `components/editor/`, drawing, print check, PNG and PDF in `lib/design/`. A design is data in millimetres (`lib/design/types.ts`)
- Basket, order and bill: `components/order/`. Print files of an order: `lib/printFile.ts`
- Seller view: `components/seller/`. The one product changed but not saved is in `desk.ts`; which order or product is open is in the address (`chosen.ts`)
- Pictures a seller uploads: read by `lib/productPicture.ts`, kept in the same table as the customer's files but marked `use: "shop"`, so the editor doesn't list them
- Editor templates: `constants/templates/`. Drawings: `public/art/*.svg`, listed in `constants/art.ts`
- Money, amounts, sizes and days in three languages: `lib/measure.ts`. Print sizes and margins: `lib/print.ts`
- Payment with Stripe, not used by the shop's own order: `app/api/create-checkout-session/route.ts`, `app/api/check-session/route.ts`, `lib/stripe.ts`
- Visitor statistics (Google Analytics, only on the real domain and only after the visitor says yes): `components/site/Analytics.tsx`. A new page is counted only after its path is added to `pages` there
- AI agent access and approval dialog: `components/AgentBridge.tsx`
- The live site's machine: `deploy/`. Every push to `master` goes online by itself within a few minutes; changes in `deploy/` only after someone runs `setup.sh` there again
- Colors, radii, fonts, breakpoints: `app/globals.css`. Paper, ink blocks and their layout: `app/shop.css`

## Running and verifying

- Use Yarn 1 only, never `npm install`; `yarn.lock` is the only lockfile. If `yarn` is missing, use `npx yarn@1.22.22`.
- There is no test suite or CI. Before finishing, run `yarn lint`, `yarn typecheck` and `yarn build`; none of them needs a Stripe key.
- After changing any Chinese text run `uv run scripts/fonts.py --ui`, otherwise new characters show in another font. `--check` tells you if some are missing.
- Test languages, 404 pages and links on a build (`yarn build && yarn start`), not only with `yarn dev`.
- `next dev` writes its own blocks into this file at every start. Take them out before you commit.
- `public/pdfjs/` is copied from `pdfjs-dist` before `yarn dev` and `yarn build` (`scripts/pdf-files.mjs`). Don't edit or commit it.

## Updating dependencies

- The owner wants dependencies kept at their latest versions. For every major or beta bump, read the changelog and make the code changes it requires in the same commit.
- Passing checks are not enough after an update: also compare the pages with the previous version and operate the order flow through `window.agent`.
- Keep `typescript` below 6.1 until the `typescript-eslint` used by `eslint-config-next` supports 7; `yarn lint` crashes on 7.
- Keep `next` and `eslint-config-next` on the same version, and `@ui-sdk/react` and `@ui-sdk/core` on the same exact version.
- When `stripe` changes, set `apiVersion` in `lib/stripe.ts` to the version that release expects, and keep checkout card-only.

## Conventions that differ from defaults

- Comments in our own code are in Chinese. Match the brace and indent style of the file you are editing. Never run `yarn format` or Prettier across the repo, it rewrites most source files.
- Every text exists in three languages; TypeScript fails when one is missing. `i18n` is imported on the server only: pages pass the groups they need to `WordsProvider`, client components read them with `useWords`.
- Link inside the site with `PageLink` and a path without language (`/products`). It adds the language and lets agents follow it.
- Components in `components/ui/` wrap UI SDK (`@ui-sdk/react`), not Radix or Base UI. Use `render`, never `asChild`. Read `node_modules/@ui-sdk/react/docs/llms.txt` before using a new component.
- `shadcn add` installs a `cn` package and imports from it. Change the import to `@/lib/utils` and remove the package. Icons are our own (`components/Icon.tsx`), not lucide.
- Build every control from UI SDK parts with a unique accessible name; agents cannot see plain `<button>`, `<input>` or `<Link>`.
- Agents cannot read plain text. Wrap prices, totals and statuses in `AgentInfo` (`components/AgentInfo.tsx`).
- Put `data-agent-confirm` on anything that pays, orders, sends or deletes. Keep `data-agent-hidden` on the approval dialog, or an agent can approve itself.
- Pages are static. Read values after `?` in the browser with `useQuery`, never with `searchParams` or `useSearchParams`.
- Show the preset first: `useShop` gives the server and the first render the same data, the visitor's own changes follow once `ready` is true.
- Images break out of their ink blocks by design. Their air and widths are data in `constants/pictures.ts`; a block must never show empty ink around its picture.
- In the Stripe route take product name, price and minimum order from `PRODUCTS` on the server; never trust values sent by the browser.
- Get Stripe through `getStripe()` inside a request handler; never create a client at module level, the build must work without a key.
- A design is drawn three times: on screen (`ItemView.tsx`), as PNG (`paint.ts`) and as PDF (`pdf.ts`). Change all three together and compare them.
- The pictures in `assets/designs/` are renders of the editor templates, and `assets/pictures/editor-*.webp` are screenshots of the editor, all without the shop name. After changing a template or the editor's look, make them again (`_bmad-output/design/README.md` says how).
- Drawings in `public/art/` hold only `<path>`, and every ink has its own `class`, which is how people recolour them.
- The editor's three columns start at 1261px (`desk` in `app/globals.css` and in `Editor.tsx`). Below that it is laid out for touch.
- The site's domain is only in `config/site.ts`. Product slugs and template ids are public addresses, don't change them.
- When a product's look, price or name changes, its share picture in `public/share/` may need a new one (1200 × 630, no text).
- Google gets page paths and `demo_order_complete`, nothing else: no names, order numbers, design ids or anything after `?`. The About page promises this in three languages.
- Uploaded artwork stays in the browser. Do not add upload storage or any other server storage unless asked.
