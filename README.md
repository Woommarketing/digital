# Woom Marketing Website

Static marketing and web engineering website for **Woom Marketing**, built with clean semantic HTML, modular partials, WebP imagery, H.264 lazy-loaded video, and Google Apps Script lead capture.

## Project Structure

```text
.
├── index.html          # Home page (hero, growth chart, video, consultation forms)
├── about.html          # Agency approach, co-founders, governance & FAQs
├── digital.html        # Digital marketing services (SEO, Meta, Google Ads, CRO)
├── code.html           # Custom web development, Shopify & WordPress services
├── thank-you.html      # Enquiry confirmation page
├── header.html         # Shared navigation & global head tracking snippet slot
├── footer.html         # Shared footer & optional body-end tracking slot
├── theme.css           # Unified stylesheet
├── site.js             # Shared navigation, partial loader, animations & form handler
├── assets/
│   ├── dg_h264.mp4     # Compressed H.264 showcase video (< 25 MiB for Cloudflare Pages)
│   ├── logo.webp       # Brand logo
│   └── images/         # Compressed WebP imagery
├── favicon/            # Multi-platform favicons (SVG, ICO, PNG, Apple Touch, Web Manifest)
├── tests/
│   └── site.test.js    # Automated HTML, SEO metadata, and link integrity tests
└── package.json
```

## Local Development

Because `header.html` and `footer.html` are loaded dynamically via `fetch()`, run the site over HTTP rather than opening `file://` directly:

```bash
npm start
```

Then open `http://localhost:4173`.

## Running Tests

```bash
npm test
```

## Deploying to Cloudflare Pages

1. Push this repository to GitHub.
2. In **Cloudflare Dashboard → Workers & Pages → Create → Pages → Connect to Git**, select your repository.
3. Use these build settings:
   - **Framework preset**: `None`
   - **Build command**: *(leave empty)*
   - **Build output directory**: `/`
4. Click **Save and Deploy**. Every file is static and under Cloudflare Pages' 25 MiB per-file limit.
