const express = require("express");
const Stripe = require("stripe");
const P = require("./public/products.js");

const { STRIPE_SECRET_KEY, SITE_URL = "http://localhost:3000", PORT = 3000 } = process.env;
if (!STRIPE_SECRET_KEY) throw new Error("Set STRIPE_SECRET_KEY in .env");
const stripe = Stripe(STRIPE_SECRET_KEY);
const app = express();
app.use(express.json());
app.use(express.static("public"));

app.post("/checkout", async (req, res) => {
  // Prices come from the server's list, never from the browser.
  const line_items = Object.entries(req.body || {})
    .filter(([k, q]) => P[k] && Number.isInteger(q) && q > 0 && q <= 20)
    .map(([k, q]) => ({
      quantity: q,
      price_data: { currency: "usd", unit_amount: Math.round(P[k][3] * 100), product_data: { name: P[k][1] } },
    }));
  if (!line_items.length) return res.status(400).json({ error: "Cart is empty" });
  try {
    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      line_items,
      shipping_address_collection: { allowed_countries: ["US"] },
      success_url: `${SITE_URL}/?paid=1`,
      cancel_url: SITE_URL,
    });
    res.json({ url: session.url });
  } catch (e) {
    console.error(e.message);
    res.status(500).json({ error: "Checkout failed" });
  }
});

app.listen(PORT, () => console.log(`Almarkay running at ${SITE_URL}`));
