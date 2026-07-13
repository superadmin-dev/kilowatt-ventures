# Kilowatt Ventures — website

Static site. No build step, no npm, no framework. Open `index.html` in a browser and it works.

```
kilowatt-site/
  index.html          home
  catalogue.html      474-product catalogue + filters + enquiry list
  about.html          company + founders + decoration methods
  contact.html        phones, offices, GSTIN, Instagram
  data/products.js    THE CATALOGUE (generated — see "Regenerating" below)
  assets/css/site.css all styling (design tokens at the top)
  assets/js/site.js   nav, enquiry list, drawer, WhatsApp+email submit
  assets/js/catalogue.js  grid, filters, search, product modal
  assets/img/products/    474 screened product images
  assets/img/logo.svg     brand mark (replace with the real file when you have it)
  assets/img/og.jpg       link-preview card for WhatsApp/LinkedIn
```

---

## Deploying

Any static host works. Drag the whole `kilowatt-site` folder onto **[netlify.com/drop](https://app.netlify.com/drop)** and it is live in about 30 seconds — no account needed to test. For a permanent home use Netlify, Vercel, Cloudflare Pages or GitHub Pages, all free at this size (≈30 MB).

When the domain is live, do a find-and-replace of `https://kilowattventures.com` across the four HTML files (it appears in the `og:` / `canonical` tags) so link previews resolve.

---

## Changing things

**Phone, email, WhatsApp number** — one place only: `KW.config` at the top of `assets/js/site.js`. Everything else (footer, contact page) is plain HTML you can edit directly.

**Colours and fonts** — the `:root` block at the top of `assets/css/site.css`. `--kw-yellow` is the brand yellow; `--ink` is the black.

**The logo** — `assets/img/logo.svg` is a rebuild of the yellow-disc mark. Drop the real file in and update the `<svg class="brand__mark">` block in each page's header if you want the exact original artwork.

**Client list** — the `CLIENTS` array in the inline script at the bottom of `index.html`. These are names only. Real logo files would look far better; those need clean SVG/PNG from each client, plus their permission.

---

## Regenerating the catalogue

`data/products.js` is generated from the six brochure PDFs. It is **not** hand-edited — edits get overwritten. The pipeline was:

1. Render every PDF page to PNG (PyMuPDF, 90 dpi).
2. Read all 778 pages and extract a product inventory.
3. **Screen every image** for privacy and rights blockers before it may be published.
4. Emit `products.js` + optimised JPEGs (`tools/build_catalogue.py`).

Step 3 is the one that matters and must never be skipped. It rejected 170 of 697 candidate images, including:

- hampers photographed with **real customers' names and private messages** legible on the gift card
- product shots containing **real bank cards and currency**
- pages that were **screenshots**, with zoom icons, carousel arrows and a "Screenshot saved" toast baked in
- a **rival gifting company's ribbon** (August Lily Designs) visible in a Kilowatt hamper
- **third-party logos used as branding mock-ups** (Google, Volkswagen, Coca-Cola, and named clients like GREAVES and NBCC)

To add products, the cheapest honest route is a photo shoot: shoot the item on white, drop the file into `assets/img/products/`, and add an entry to `data/products.js` in the same shape as the others.

---

## Known limitations — read before launch

- **Imagery.** Most product photography came from supplier and third-party brand catalogues, not from Kilowatt's own camera. It is legally licensed-until-proven-otherwise. A one-day studio shoot of the hampers, awards, apparel and eco range would replace the weakest third of the grid and make the site look like Kilowatt instead of like a reseller.
- **Urban Gear sheets.** Roughly 180 products are shown as the supplier's own printed catalogue sheets, complete with their SKU codes and MRP. This was a deliberate call. The alternative is cropping the product out of each sheet.
- **No prices anywhere.** Correct for B2B gifting — everything is quantity- and branding-dependent. The enquiry list is the conversion path.
- **Sheaffer is excluded** from the catalogue: its pages carry a printed restriction — *"ONLY FOR WEST REGION | ONLY FOR GIFTING PARTNERS | NOT ALLOWED FOR RETAIL STORE"* — which a public website may breach.
- **No testimonials or case studies.** The strongest ones you could write already exist as proof in the decks: NBCC's branded Diwali hamper lids, JBCN's onboarding boxes, Gold's Gym and Pinkathon finisher medals. They need the client's permission first.
- **Sustainability claims are product-level only.** There are no certifications, recycled-content percentages or audits behind them. The About page says so plainly, on purpose. Do not upgrade that language without evidence.
