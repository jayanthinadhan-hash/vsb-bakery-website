# Vijaya Sweets & Bakery (VSB) website

A full-stack website for Vijaya Sweets & Bakery (VSB): a premium storefront, online ordering with WhatsApp confirmation, the VSB Student Pass membership portal, a loyalty & rewards programme, and an admin dashboard.

**Stack:** Node.js 22.5+ · Express · SQLite (built into Node, nothing to install) · plain HTML/CSS/JS (no build step).

## Run it

```bash
npm install
ADMIN_MOBILE=9XXXXXXXXX ADMIN_PASSWORD='choose-a-strong-password' npm start
# → http://localhost:3000   ·   admin: http://localhost:3000/admin
```

If you start without `ADMIN_PASSWORD`, an admin account is created with mobile `9000000000` and a random password. The password is printed in the console and saved to `data/initial-admin.txt`. Change it under **Admin → Settings → Change my password**, then delete that file.

## Logo

The VSB logo lives in `public/img/brand/`: `vsb-logo-original.png` is the full-resolution master, cut to a circle with a transparent background, and `vsb-logo-128/256/512` (WebP + PNG) are the web sizes. It's used in the header, footer, mobile menu, Student Pass card, admin panel, browser tab icon, phone home-screen icon and search-engine data. To change it, replace those files with the same names.

## Before launch: checklist for the owner

The products and prices come from the shop's own price list (`src/catalogue.js`). Contact details are the shop's own. The offers are starter text to review.

1. **Admin → Settings → Business details:** add phone, WhatsApp number (with country code, e.g. `91XXXXXXXXXX`), email, address, business hours, Instagram/Facebook links, and your Google Maps link and embed URL. Blank fields are hidden on the site. Until the WhatsApp number is set, WhatsApp buttons open WhatsApp without a recipient.
2. **Admin → Products:** add prices for the items marked “Price on request” (savouries, beverages, Putharekulu) and upload real product photos. Each illustration is a placeholder.
3. **Admin → Settings:** check the loyalty, Student Pass and delivery numbers (defaults: 1 point per ₹20, 1 point = ₹1, 10% student discount, 12-month validity). These are suggestions, not decisions.
4. **Admin → Offers / Coupons:** edit the sample offers and create real coupon codes.
5. **Admin → Settings → Testimonials:** add genuine customer reviews. Until then the home page shows a feedback invitation instead of invented reviews.
6. Untick **"Show sample catalogue notice"** to remove the banner at the top of the site.

## Counter billing (POS)

Open **Admin → Billing (Counter)** on the shop computer, tablet or phone.

- **Make a bill:** tap items (or type a name and press Enter). Sweets sold per kg ask for the weight: tap 100 g / 250 g / 500 g… or type the scale reading in grams. Items with no fixed price ask for today's price. Use **Loose item** for anything not in Products.
- **Discount** in ₹ or %, optional customer mobile (registered customers earn loyalty points) and name.
- **Payment:** Cash (shows the change to return), UPI, Card, or Split across them.
- **Save & print** prints a receipt on a 58 mm or 80 mm thermal printer through the browser's print dialog (choose the printer once; set margins to *None*). After saving, **Send on WhatsApp** sends the bill to the customer's mobile.
- **Branches:** pick the branch at the top. Each branch has its own bill numbers (`VSB1-2627-00001` = branch 1, financial year 2026–27) and its own stock.
- **Bills & Day End:** today's sales by Cash / UPI / Card, GST collected, items sold, every bill (view, reprint, WhatsApp, cancel with a reason). **Print day-end report** for the cash drawer. Download CSVs of bills, items and the GST summary for your accountant. Pick any dates for a monthly GST summary.
- **Stock:** turn on tracking for the items you want to count, enter the opening stock and a low-stock alert. Bills take stock out automatically; cancelled bills put it back. Use **+ Add** for new stock, **− Wastage** for damaged/expired, **Count** to correct after a physical count.

**Before the first bill: Admin → Settings → Billing & GST.** Enter your **GSTIN** (and FSSAI number), branch names, paper width and the bill footer. Prices are treated as **including GST** (tick off to add GST on top). The default rate is 5%; set the right rate and HSN code for each category (**Set GST rate for a whole category**) or product (**Products → Edit**). Confirm these rates with your accountant. If you are under the GST composition scheme or not GST-registered, untick **Show GST on bills**.

## What's included

| Area | Features |
|---|---|
| **Pages** | Home, About, Our Products (search, category filter, eggless filter), Cakes & Custom Cakes (with custom-cake request form), Bread & Bakery, Pastries & Desserts, Special Offers, Student Pass, Loyalty & Rewards, Contact (enquiry form, map, hours), Checkout, Track Order, My Account |
| **Ordering** | Cart (saved in the browser), quantity changes, size/weight variants, server-side pricing, coupons, student discount, points redemption, pickup or delivery (fee and free-delivery threshold configurable), order number, WhatsApp confirmation link, order status tracking with timeline |
| **Student Pass** | Registration with student-ID photo upload, admin approval/rejection/renewal/revocation, digital membership card with unique member number (`VSB-SP-YYYY-NNNN`) and QR code, public QR verification page, automatic discount, birthday points, student referral codes, validity period |
| **Loyalty** | Customer accounts (mobile + password), welcome points, points on completed orders, redemption at checkout, referral codes (both people rewarded on the friend's first completed order), yearly birthday reward, points history, purchase history |
| **Billing (POS)** | Counter billing for both branches, sweets by weight, GST (CGST/SGST) tax invoices, Cash/UPI/Card/split payments, thermal receipt printing, WhatsApp bills, cancel with stock reversal, day-end report, GST summary and CSV exports, stock tracking per branch with low-stock alerts |
| **Admin** | Dashboard with revenue KPIs and a 30-day chart, orders and status updates (customers see these live), products (add/edit/delete, photo upload, sizes and prices, availability toggle), categories, offers, coupons, student approvals (with private ID viewing), customers and manual points adjustments, referrals, enquiries, daily/weekly/monthly sales reports with CSV export, business settings, database backup download, granting admin access |
| **SEO** | Server-rendered HTML, per-page titles and descriptions, canonical URLs, Open Graph tags, `Bakery` structured data, `sitemap.xml`, `robots.txt` |

## Security

- Passwords are hashed with scrypt. Sessions use random tokens (stored hashed) in HttpOnly, SameSite=Lax cookies, marked `Secure` when `NODE_ENV=production`.
- State-changing API calls must come from the site's own origin (CSRF protection). Login, registration, orders and forms are rate-limited.
- All prices, discounts and points are calculated on the server; the browser's cart prices are never trusted.
- Uploads accept JPG/PNG/WebP only, up to 5 MB, checked by file signature. **Student ID photos are stored privately** (`data/private-uploads`) and can only be viewed by admins.
- Strict Content-Security-Policy and other security headers.

## Backups

- Automatic daily snapshot to `data/backups/`, keeping the latest 14.
- **Admin → Settings → Download database backup** for an on-demand copy.
- Everything the site stores (database, product photos, student ID photos, backups) lives in `data/`. Set `DATA_DIR` to store it elsewhere, e.g. on a persistent disk. Back it up off the server too.

## Deployment

**Step-by-step guide to putting the site online: [DEPLOY.md](DEPLOY.md)** (Render, one-click blueprint included).

Any host that runs Node 22.5+ with a persistent disk works (a VPS, Render, Railway, Fly.io and similar; serverless platforms without a disk are **not** suitable).

```bash
NODE_ENV=production PORT=3000 TRUST_PROXY=1 ADMIN_MOBILE=... ADMIN_PASSWORD=... npm start
```

Put it behind HTTPS (most hosts do this for you). Set `TRUST_PROXY=1` when behind a reverse proxy so HTTPS and client IPs are detected correctly. Use a process manager such as `pm2` or systemd to keep it running.

## Online payments

Checkout currently offers **Pay at store**, **Cash on delivery** and **UPI on delivery/pickup**, and admins mark orders paid. The order model already has `payment_method` and `payment_status`, so adding a gateway such as Razorpay or Cashfree means:

1. Create the gateway order in `POST /api/orders` (`src/api.js`) after the order is saved, and return its ID to the browser.
2. Open the gateway checkout in `public/js/app.js` after "Place Order".
3. Add a webhook route that verifies the gateway signature and sets `payment_status = 'paid'`.

This needs your own merchant account and API keys, so it isn't wired in.

## Project layout

```
server.js            app setup, security headers, admin bootstrap, backups
src/db.js            schema & settings     src/seed.js       first-run catalogue (src/catalogue.js)
src/auth.js          sessions, hashing     src/services.js   pricing, points, referrals
src/api.js           public API            src/admin-api.js  admin API
src/pages.js         server-rendered pages src/render.js     layout & components
public/css, public/js, public/img          styles, browser scripts, illustrations
scripts/gen-images.js                      regenerates the placeholder illustrations
```

## Claude artifact version

`artifact/` holds a single-page version of the site that runs as a Claude artifact, with data in the artifact database instead of the Node server. `artifact-seed/` holds the starter offers and settings, and `artifact-seed/catalogue/` the price-list catalogue (built by `node scripts/build-artifact-catalogue.js`), that were loaded into that database.
