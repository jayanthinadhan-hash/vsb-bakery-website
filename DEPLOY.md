# Putting the website online

Once it's online, anyone can open the website on their phone (or any device) using a normal web address.

This guide uses **Render** (render.com), a hosting service that builds the site straight from your GitHub repository. The repository already contains everything Render needs (`render.yaml` and `Dockerfile`), so there's nothing to configure by hand.

## What you need

- The code pushed to your GitHub repository `vsb-bakery-website`.
- A Render account. Sign up at https://render.com using **"Sign in with GitHub"**.
- A payment card for Render. The website stores orders, customers and photos on a **persistent disk**, which Render only offers on paid plans. Check Render's pricing page for the current monthly cost of a *Starter* web service plus a 1 GB disk.

## Steps (about 10 minutes)

**Shortcut:** sign in to Render, then open
https://render.com/deploy?repo=https://github.com/jayanthinadhan-hash/vsb-bakery-website
and continue from step 3.

1. In Render, click **New** → **Blueprint**.
2. Choose the **vsb-bakery-website** repository. If you don't see it, click the option to configure GitHub access and allow Render to read that repository.
3. Render reads `render.yaml` and shows one service, **vijaya-sweets-bakery**, with a disk called **vsb-data**.
4. It asks for two values:
   - **ADMIN_MOBILE**: the 10-digit mobile number you'll use to log in to the admin.
   - **ADMIN_PASSWORD**: a strong password (at least 12 characters). Keep it somewhere safe.
5. Click **Apply** (or **Deploy Blueprint**). The first build takes a few minutes.
6. When the status shows **Live**, Render displays the site's address, something like `https://vijaya-sweets-bakery.onrender.com`.
7. Open that address on your phone. 🎉
8. Go to `/admin` on that address and log in with the mobile number and password from step 4. Your WhatsApp number, phone, both branch addresses, hours, Instagram and map links are already filled in (Admin → Settings). Replace the sample prices and photos in **Products** before you share the address.

## Get a notification on your phone for every order

Do this once on each phone that should get alerts (yours, a staff member's).

**Android:**
1. Open the website's `/admin` address in **Chrome** and log in.
2. On the Dashboard, tap **Turn on order alerts**, then tap **Allow**.
3. A test notification arrives. From now on every new order and cake request shows a notification, even when Chrome is closed. Tap it to open the order.

**iPhone (iOS 16.4 or later):**
1. Open `/admin` in **Safari**, tap **Share** → **Add to Home Screen**.
2. Open **VSB Admin** from your home screen, log in, and tap **Turn on order alerts** → **Allow**.

If you tapped **Block** by mistake, open the browser's site settings for the website, allow Notifications, and reload the page. To stop alerts on a phone, tap **Turn off on this phone**.

## Updates

Every time new code is pushed to the repository's `main` branch, Render rebuilds and updates the site automatically. Orders, customers, product photos and settings are kept on the disk, so updates don't touch them.

## Using your own domain (optional)

To use an address like `www.vijayasweets.in`, buy the domain from any domain registrar. Then, in Render, open the service → **Settings** → **Custom Domains**, add it, and follow Render's instructions to point the domain at it. Render provides the HTTPS certificate automatically.

## Backups

- The site saves a backup every day on the disk (the latest 14 are kept).
- Also download a copy now and then from **Admin → Settings → Download database backup** and keep it off the server, for example in Google Drive.

## Other hosts

The included `Dockerfile` works on any host that runs Docker containers and offers persistent storage, such as Railway or a VPS. Mount persistent storage at `/var/data` and set the environment variables `ADMIN_MOBILE`, `ADMIN_PASSWORD` and `TRUST_PROXY=1`.
