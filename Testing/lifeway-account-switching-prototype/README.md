# Lifeway.com account switching prototype (Option 2 / Revised)

A static, multi-page build of the Figma prototype flow
`Revised · Regular pill · Individual` (Header file, node 105:5716) for Maze website testing.

## What's here

```
index.html                     Start page (links to the flow and every page)
individual/order-history.html  Flow start: signed in as John Doe
individual/digital-library.html
individual/profile.html        "Account Settings" in the menu
church/order-history.html      First Baptist Church of Nashville
church/digital-library.html
church/church-profile.html     "Church Details" in the menu
church/billing.html            "Billing & Invoices" in the menu
css/tokens.css                 Figma variables as CSS custom properties (Figma names)
css/typography.css             Cornerstone text styles
css/site.css                   Layout + components (token-driven)
js/app.js                      Shared header, account pill + dropdown, side nav, breadcrumb
assets/icons/                  SVGs exported from Figma (logo, search, cart, chevrons, gift card, LOD)
assets/img/                    PLACEHOLDER images (see IMAGES.md)
```

## How it behaves (matches the Figma prototype)

- Click the account pill to open the dropdown; the Blanket dims the page. Click outside, the pill, or press Esc to close.
- The page you're on is bold (Label/Medium Heavy, content-primary). Other links underline on hover.
- Links that go somewhere: Order History, Digital Library, Account Settings (Profile), Billing & Invoices, Church Details (Church Profile). Others are hover-only.
- Switching: the Switch Account tile goes to the other profile's Order History. From the dropdown it lands with the menu open (`?menu=open`); from the side nav it lands closed.
- Every page has its own URL, so Maze can record each step.
- Header, breadcrumb and page content are capped at 1440px wide and centered; the promo bar and footer background run full width.
- The footer is the Cornerstone `Footer Variable - Organism` (Desktop). The newsletter field labels and social icons are stand-ins: the library component's placeholder text is empty.

## Run it locally

Open `index.html` in a browser, or run `python3 -m http.server` in this folder and visit http://localhost:8000.

## Publish with GitHub Pages

1. Create a repository and upload the contents of this folder (keep the folder structure, including `.nojekyll`).
2. In the repository: **Settings → Pages → Build and deployment → Deploy from a branch**, choose `main` and `/ (root)`, then Save.
3. Your site will be at `https://<org-or-user>.github.io/<repo>/`. The flow starts at `.../individual/order-history.html`.

Check with IT before making the repository or Pages site public.

## Use it in Maze

1. In Maze, add a **Website Test** block and paste the flow URL (`.../individual/order-history.html`).
2. Optional, for heatmaps and paths: paste your Maze snippet where each page says
   `PLACE TO ADD MY MAZE SNIPPET` (all 8 HTML files, including `index.html`).

## Before testing

- **Font:** Sofia Pro loads from the Lifeway Adobe Fonts kit (`https://use.typekit.net/hir8vns.css`) in every page's `<head>`. If text falls back to Helvetica/Arial, add the site's domain (e.g. `lwcroasdaile.github.io`) to the kit's allowed domains in Adobe Fonts.
- **Images:** replace the placeholders in `assets/img/` (same file names). See `IMAGES.md`.
- **Icons** use the Lifeway Font Awesome Pro kit (`kit.fontawesome.com/bdad0f14a4.js`), with the same styles as Figma (mostly Regular; Solid for user, info, check and alert). If icons don't show on GitHub Pages, add the site's domain to the kit's allowed domains.
