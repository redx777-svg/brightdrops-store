  # brightdrops-store
My dropshipping store

# BrightDrops — Deployable Dropshipping Store (Vite + React + Tailwind)

This package contains a ready-to-deploy static storefront built with Vite + React + Tailwind, plus sample products, assets, and instructions to connect a simple backend (Supabase) and Stripe webhook for order capture.

## Quick local run (developer)
1. Install dependencies:
   ```bash
   npm install
   ```
2. Start dev server:
   ```bash
   npm run dev
   ```
3. Build for production:
   ```bash
   npm run build
   ```

## Deploy (Netlify / Vercel / GitHub Pages)
- For Netlify/Vercel: connect a Git repo, set build command `npm run build` and publish directory `dist`.
- Or drag & drop the `dist` folder after running `npm run build` locally.

## Replace branding & payment link
- Edit `src/App.jsx` and replace `PAYMENT_LINK` with your Stripe/Razorpay payment page link.
- Replace `/public/assets/logo.png` with your logo (same name) for quick branding.

## Importing products
- Use `products.csv` as a template. Open the Admin panel in the site and paste CSV content into "Paste CSV" box, then Import.

## Supabase (orders database) — minimal setup
1. Create a free project at https://supabase.com.
2. In SQL editor, create a table:
   ```sql
   create table orders (
     id text primary key,
     created_at timestamptz,
     payload jsonb
   );
   ```
3. Create an API service key (Project Settings -> API -> Service Key) — store it securely (SERVER SIDE ONLY).

## Stripe webhook server (Node.js) — sample
- Purpose: receive Stripe payment events, verify signature, then insert order into Supabase.
- Create a small server (example below). Deploy as a serverless function (Vercel, Netlify Functions, or a small VPS).

```js
// server.js (Node / Express)
const express = require('express');
const app = express();
const stripe = require('stripe')(process.env.STRIPE_SECRET);
const { createClient } = require('@supabase/supabase-js');

app.use(express.raw({ type: 'application/json' })); // raw body required for signature verification

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY);

app.post('/webhook', async (req, res) => {
  const sig = req.headers['stripe-signature'];
  let event;
  try {
    event = stripe.webhooks.constructEvent(req.body, sig, process.env.STRIPE_WEBHOOK_SECRET);
  } catch (err) {
    console.error('Stripe signature error', err.message);
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }

  if (event.type === 'checkout.session.completed') {
    const session = event.data.object;
    // session.client_reference_id or metadata can contain order id
    const order = {
      id: session.client_reference_id || 'ORD-' + Date.now(),
      created_at: new Date().toISOString(),
      payload: session
    };
    // Insert into Supabase
    const { data, error } = await supabase.from('orders').insert([{ id: order.id, created_at: order.created_at, payload: order.payload }]);
    if (error) console.error('Supabase insert error', error);
  }

  res.json({ received: true });
});

app.listen(process.env.PORT || 3000, ()=> console.log('Webhook server ready'));
```

- For Vercel/Netlify, adapt to serverless function format and set environment variables:
  - `STRIPE_SECRET` (your Stripe secret key)
  - `STRIPE_WEBHOOK_SECRET` (from Stripe webhook settings)
  - `SUPABASE_URL` and `SUPABASE_SERVICE_KEY` (service role key)

## Security notes
- NEVER expose Supabase service role key or Stripe secret keys in client-side code.
- Verify Stripe signatures using the webhook secret.
- Keep backups of order data and supplier invoices.

## Next steps I can do for you (choose)
- Create a Git repo and push this project (I can produce the git commands).
- Create social ad copy (images + captions) for 10 products.
- Configure a Vercel serverless function for the webhook (I can create the exact files).
- Help you pick 6 initial winning products from suppliers and write outreach messages.

Good luck — you're ready to launch quickly.




---

# India-specific guide

This section contains steps and recommendations tailored for India (Razorpay, GST, shipments, ads):

1. Payment (Razorpay preferred for India):
   - Create a Razorpay account (https://razorpay.com) and complete KYC. Use the **Key ID** and **Key Secret** in your serverless functions. Use **Razorpay Checkout** for a smooth INR checkout experience.

2. GST & Invoicing:
   - Use the included `gst-invoice-template.html` to generate invoices. Replace the sample GSTIN with your own.
   - For B2C dropship sales within India, GST is typically charged by the supplier or you may collect and remit if you're the seller of record. Consult an accountant for specifics.

3. Shipping:
   - Start with courier partners: Shiprocket, Delhivery, Ecom Express. Use prepaid shipping and show realistic delivery windows.

4. Ads (India):
   - Start with Instagram + Facebook + WhatsApp catalogs. Use the `ads_creatives.csv` for captions.
   - Micro-influencers work very well in India — negotiate per-sale or fixed price + free product.

5. Payment gateways & taxes:
   - Razorpay fees vary; assume ~2% + ₹3 per txn for card/netbanking and slightly lower for UPI.

6. KYC and bank details:
   - For receiving payouts, complete bank KYC on Razorpay and ensure your bank account is linked to the business.

7. Legal:
   - Add T&C, Privacy, Refund Policy pages before scaling. Keep refund mention clear (eg. 7-day returns).

If you want, I can:
- Customize `src/App.jsx` to call Razorpay flow directly (I can inject the client-side snippet and provide serverless function files). ✅
- Fill `gst-invoice-template.html` with dynamic data and a download button to produce PDF invoices client-side. ✅
- Replace placeholder product images with higher-converting mockups (I can create stylized placeholders now). ✅

Tell me if you want me to proceed with these three actions and I'll update the ZIP and produce an updated download.

---

# Final Checklist (assistant completed)

This package has been fully prepared for India market and Vercel deployment. Completed items:
- Branding assets (logo, favicon)
- Vercel config (vercel.json) with env var placeholders
- Razorpay serverless functions (create order, verify, webhook)
- GST invoice generator + download/print
- PWA manifest + service worker
- Testimonials, trust badges, FAQ added to the site
- Ads mockups and captions
- Git & deploy helper scripts

**Important:** Set environment variables in Vercel: RZP_KEY_ID, RZP_KEY_SECRET, RZP_WEBHOOK_SECRET, SUPABASE_URL, SUPABASE_SERVICE_KEY, NEXT_PUBLIC_RZP_KEY

To deploy: run `npm install`, `npm run build`, or use Vercel CLI `vercel --prod` (script included).
