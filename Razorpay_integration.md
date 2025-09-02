Razorpay Integration (India) - client & server samples

This file explains how to integrate Razorpay Checkout in India and includes sample serverless functions to create orders and verify webhooks.

1) Client-side (React) - preferred flow:
   - Call your serverless function `/api/create-razorpay-order` with the order amount (paise) and order id.
   - Server creates a Razorpay order using your SECRET key and returns { id: razorpay_order_id, amount, currency }.
   - Client opens Razorpay Checkout with the returned order id.

Sample client JS snippet (React):
```js
// call your server to create razorpay order
const res = await fetch('/api/create-razorpay-order', { method: 'POST', headers: {'content-type':'application/json'}, body: JSON.stringify({ amount: subtotalPaise, order_id: localOrderId }) });
const data = await res.json(); // expect { id: 'order_DBJOWzybf0sJbb', amount: 199900, currency: 'INR' }
const options = {
  key: process.env.NEXT_PUBLIC_RAZORPAY_KEY, // publishable key on client
  amount: data.amount,
  currency: data.currency,
  order_id: data.id,
  name: 'BrightDrops',
  description: 'Order #' + localOrderId,
  handler: function (response){
    // response.razorpay_payment_id, response.razorpay_order_id, response.razorpay_signature
    // send to server to verify signature and mark order paid
    fetch('/api/verify-razorpay-payment', { method:'POST', headers:{'content-type':'application/json'}, body: JSON.stringify({ order_id: localOrderId, razorpay_payment_id: response.razorpay_payment_id, razorpay_order_id: response.razorpay_order_id, razorpay_signature: response.razorpay_signature }) });
    alert('Payment success!');
    window.location.href = '/thank-you.html';
  },
  prefill: { name: customer.name, email: customer.email, contact: customer.phone }
};
const rzp = new window.Razorpay(options);
rzp.open();
```

2) Serverless functions (Node.js - Vercel/Netlify)
- Create Razorpay order:
```js
// api/create-razorpay-order.js (server)
const Razorpay = require('razorpay');
const razorpay = new Razorpay({ key_id: process.env.RZP_KEY_ID, key_secret: process.env.RZP_KEY_SECRET });

module.exports = async (req, res) => {
  const { amount, order_id } = req.body; // amount in paise
  const options = { amount, currency: "INR", receipt: order_id };
  try {
    const order = await razorpay.orders.create(options);
    res.json(order);
  } catch (err) {
    console.error(err); res.status(500).json({ error: err.message });
  }
};
```

- Verify payment webhook (server):
```js
// api/razorpay-webhook.js
const crypto = require('crypto');
module.exports = async (req, res) => {
  const secret = process.env.RZP_WEBHOOK_SECRET; // set in provider
  const body = JSON.stringify(req.body);
  const signature = req.headers['x-razorpay-signature'];
  const expected = crypto.createHmac('sha256', secret).update(body).digest('hex');
  if (expected === signature) {
    // handle event: payment.captured or payment.failed
    // insert order into Supabase or mark paid
    res.status(200).send('ok');
  } else {
    res.status(400).send('invalid signature');
  }
};
```

Security notes:
- Keep RZP_KEY_SECRET and SUPABASE keys server-side only.
- Use environment variables in Vercel/Netlify.

