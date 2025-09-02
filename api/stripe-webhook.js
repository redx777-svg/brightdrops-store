const stripe = require('stripe')(process.env.STRIPE_SECRET);
const { createClient } = require('@supabase/supabase-js');

export const config = { api: { bodyParser: false } };

export default async function handler(req, res) {
  const sig = req.headers['stripe-signature'];
  const buf = await buffer(req);
  let event;
  try {
    event = stripe.webhooks.constructEvent(buf, sig, process.env.STRIPE_WEBHOOK_SECRET);
  } catch (err) {
    console.error('Webhook signature error', err.message);
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }

  if (event.type === 'checkout.session.completed') {
    const session = event.data.object;
    const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY);
    const order = { id: session.client_reference_id || 'ORD-' + Date.now(), created_at: new Date().toISOString(), payload: session };
    const { data, error } = await supabase.from('orders').insert([{ id: order.id, created_at: order.created_at, payload: order.payload }]);
    if (error) console.error('Supabase insert error', error);
  }

  res.json({ received: true });
}

// helper to buffer the raw req
async function buffer(req) {
  const chunks = [];
  for await (const chunk of req) {
    chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : chunk);
  }
  return Buffer.concat(chunks);
}
