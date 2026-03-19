# Page Audit — Ad Landing Page Readiness Checker

Check any landing page for ad readiness in seconds. Audits OG tags, CTAs, word count, tech stack, and load time using SnapAPI. Know before you spend ad budget.

---

## Requirements

- **Node.js 18+** — no `npm install` needed
- **Free SnapAPI key** — 100 checks/month, no credit card → [snapapi.tech](https://snapapi.tech)

---

## Usage

```bash
SNAPAPI_KEY=your_key node page-audit.js https://your-landing-page.com
```

---

## Sample Output

```
Auditing: https://example.com/ads/summer-sale

────────────────────────────────────────────────
  PAGE AUDIT REPORT
────────────────────────────────────────────────
  URL:         https://example.com/ads/summer-sale
  OG Title:    Summer Sale — 40% Off Everything
  OG Desc:     Free shipping on orders over $50. Shop now.
  OG Image:    ✗ MISSING
  Twitter Card: (not set)
  CTAs found:  2 — Shop Now, Add to Cart
  Word Count:  487 ✓
  Tech Stack:  Shopify, Google Analytics, Facebook Pixel
  Load Time:   2341ms ✓
────────────────────────────────────────────────
  Score: 3/5
  → Good — address the missing items above before launching.
────────────────────────────────────────────────
```

---

## What Each Check Means

- **OG Title** — Controls the headline shown when your link is shared or previewed in an ad. Missing = your URL shows instead.
- **OG Image** — The thumbnail shown in link previews. Missing = no image in your ad preview, lower click-through rate.
- **CTAs found** — Detects visible call-to-action buttons. Zero CTAs on a landing page = conversion leak.
- **Word Count > 300** — Pages with very little copy often lack context for visitors arriving cold from ads.
- **Load Time < 3s** — Pages slower than 3 seconds lose ~50% of mobile visitors. Google Ads quality score also penalizes slow pages.

---

## Taking It Further

- **Run pre-launch in CI** — add `node page-audit.js https://yoursite.com/lp` as a check before deploying new campaign pages
- **Audit competitor landing pages** — know what your competitors are missing before you copy their strategy
- **Batch check your whole funnel** — use the [SnapAPI batch endpoint](https://snapapi.tech/batch-api) to audit 10+ pages in a single API call

---

## Free API Key

**100 checks/month — no credit card required.**

→ [https://snapapi.tech](https://snapapi.tech)

---

## License

MIT
