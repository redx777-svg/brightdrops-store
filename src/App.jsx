import React, { useEffect, useState } from "react";
/* Attractive single-file store component (BrightDrops) */
/* Replace PAYMENT_LINK with your Stripe/Razorpay payment page link */
const PAYMENT_LINK = "https://buy.stripe.com/test_00000000000000";

const sampleProducts = [
  { id: "SKU-1001", title: "Aura Wireless Earbuds Pro", description: "Immersive sound, ANC, 40‑hour battery.", price: 1999, compare_at_price: 2999, image: "/assets/earbuds-1.jpg", tags: ["audio","gadgets"] },
  { id: "SKU-1002", title: "Luma Smart Desk Lamp", description: "Adjustable color temp, USB-C port.", price: 1499, compare_at_price: 1999, image: "/assets/lamp-1.jpg", tags: ["home","lighting"] },
  { id: "SKU-1003", title: "Pulse Fitness Band", description: "24/7 heart rate, SpO2, 7-day battery.", price: 2499, compare_at_price: 3299, image: "/assets/fitness-1.jpg", tags: ["fitness","wearables"] }
];

function formatINR(paise){ const rupees = paise/100; return new Intl.NumberFormat("en-IN",{style:"currency",currency:"INR"}).format(rupees); }

export default function App(){
  const [products,setProducts] = useState(sampleProducts);
  const [query,setQuery] = useState("");
  const [filter,setFilter] = useState("");
  const [cart,setCart] = useState(()=>JSON.parse(localStorage.getItem("cart")||"[]"));
  const [selected,setSelected] = useState(null);
  const [showCart,setShowCart] = useState(false);
  const [showAdmin,setShowAdmin] = useState(false);
  const [settings,setSettings] = useState(()=>JSON.parse(localStorage.getItem("settings")||JSON.stringify({paymentLink:PAYMENT_LINK,shippingFee:99})));

  useEffect(()=>{ localStorage.setItem("cart", JSON.stringify(cart)); },[cart]);
  useEffect(()=>{ localStorage.setItem("settings", JSON.stringify(settings)); },[settings]);

  function addToCart(product){ setCart(c=>{ const found=c.find(i=>i.id===product.id); if(found) return c.map(i=>i.id===product.id?{...i,qty:i.qty+1}:i); return [...c,{...product,qty:1}]; }); setShowCart(true); }
  function changeQty(id,delta){ setCart(c=>c.map(i=>i.id===id?{...i,qty:Math.max(1,i.qty+delta)}:i)); }
  function removeItem(id){ setCart(c=>c.filter(i=>i.id!==id)); }
  function subtotalPaise(){ return cart.reduce((s,i)=>s+i.price*i.qty,0) + settings.shippingFee*100; }
  function checkout(){ if(cart.length===0) return alert("Cart empty"); const order={ id:"ORD-"+Date.now(), created_at:new Date().toISOString(), items:cart, subtotal:subtotalPaise(), shipping:settings.shippingFee*100 }; localStorage.setItem("last_order", JSON.stringify(order)); window.location.href = settings.paymentLink; }

  async function payWithRazorpay(){ 
    if(cart.length===0) return alert('Cart empty'); 
    const localOrderId = 'ORD-'+Date.now(); 
    const amount = subtotalPaise(); 
    const payload = { amount: amount, order_id: localOrderId }; 
    try{ 
      const res = await fetch('/api/create-razorpay-order', { method:'POST', headers:{'content-type':'application/json'}, body: JSON.stringify(payload) }); 
      const data = await res.json(); 
      if(data && data.id){ 
        const options = { 
          key: process.env.NEXT_PUBLIC_RZP_KEY || window.__RZP_KEY || '', 
          amount: data.amount, 
          currency: data.currency, 
          name: 'BrightDrops', 
          description: 'Order #' + localOrderId, 
          order_id: data.id, 
          handler: async function(response){ 
            const order = { id: localOrderId, created_at: new Date().toISOString(), items: cart, subtotal: amount, shipping: settings.shippingFee*100, customer: {} }; 
            localStorage.setItem('last_order', JSON.stringify(order)); 
            try { await fetch('/api/razorpay-verify', { method:'POST', headers:{'content-type':'application/json'}, body: JSON.stringify({ order_id: localOrderId, razorpay_payment_id: response.razorpay_payment_id, razorpay_order_id: response.razorpay_order_id, razorpay_signature: response.razorpay_signature }) }); } catch(e){ console.warn('verify failed', e); } 
            alert('Payment successful — you can download invoice now.'); 
            window.open('/gst-invoice-template.html','_blank'); 
          }, 
          prefill: { name: '', email: '', contact: '' } 
        }; 
        const rzp = new window.Razorpay(options); 
        rzp.open(); 
      } else { alert('Failed to create Razorpay order'); } 
    }catch(err){ console.error(err); alert('Payment error'); } 
  }



  function importCSV(text){ const rows=text.split(/\\r?\\n/).filter(Boolean); if(rows.length<2) return; const headers=rows[0].split(",").map(h=>h.trim()); const data=rows.slice(1).map(r=>{ const vals=r.split(","); const obj={}; headers.forEach((h,i)=>obj[h]=vals[i]||""); return { id: obj.id||"SKU-"+Math.random().toString(36).slice(2,8), title: obj.title||"Untitled", description: obj.description||"", price: parseInt(obj.price||"0"), compare_at_price: parseInt(obj.compare_at_price||"0"), image: obj.image||"/assets/placeholder.jpg", tags: (obj.tags||"").split(";").map(t=>t.trim()).filter(Boolean) }; }); setProducts(data); }

  const filtered = products.filter(p=>{ const q=query.toLowerCase().trim(); const matchQ = `${p.title} ${p.description} ${(p.tags||[]).join(" ")}`.toLowerCase().includes(q); const matchF = filter ? (p.tags||[]).includes(filter) : true; return matchQ && matchF; });

  return (
    <div className="min-h-screen bg-gradient-to-b from-white via-gray-50 to-gray-100 text-gray-900">
      <nav className="max-w-6xl mx-auto px-6 py-4 flex items-center gap-4">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 bg-gradient-to-tr from-indigo-500 to-pink-500 rounded-3xl flex items-center justify-center text-white font-bold shadow-xl">BD</div>
          <div><div className="text-lg font-extrabold">BrightDrops</div><div className="text-xs text-gray-500">Curated gadgets for modern life</div></div>
        </div>
        <div className="ml-auto flex items-center gap-3">
          <div className="hidden sm:block"><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search for products..." className="px-4 py-2 rounded-full border bg-white shadow-sm w-64" /></div>
          <button onClick={()=>setShowCart(true)} className="relative inline-flex items-center gap-2 px-4 py-2 rounded-full bg-black text-white shadow-md">Cart <span className="ml-2 inline-flex items-center justify-center w-6 h-6 bg-white text-black rounded-full text-sm font-semibold">{cart.reduce((s,i)=>s+i.qty,0)}</span></button>
          <button onClick={()=>setShowAdmin(s=>!s)} className="px-3 py-2 rounded-full border">Admin</button>
        </div>
      </nav>
      <header className="max-w-6xl mx-auto px-6 pt-6">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
          <div>
            <h1 className="text-4xl md:text-5xl font-extrabold leading-tight">Sell quality products. <span className="text-indigo-600">Delight customers.</span></h1>
            <p className="mt-4 text-gray-600 max-w-lg">A handpicked collection of top-performing dropship products. Fast checkout, minimal friction, beautiful design — built to convert.</p>
            <div className="mt-6 flex gap-3">
              <button onClick={()=>window.scrollTo({top:800,behavior:"smooth"})} className="px-6 py-3 rounded-full bg-indigo-600 text-white shadow-xl">Shop Bestsellers</button>
              <button onClick={()=>setShowAdmin(true)} className="px-6 py-3 rounded-full border">Quick Add Products</button>
            </div>
          </div>
          <div className="relative">
            <div className="aspect-[4/3] rounded-3xl overflow-hidden shadow-2xl"><img src={products[0]?.image||"/assets/placeholder.jpg"} alt="hero" className="w-full h-full object-cover" /></div>
            <div className="absolute -left-8 -bottom-8 w-56 h-56 bg-gradient-to-tr from-pink-300 to-indigo-400 rounded-3xl opacity-80 transform rotate-6 blur-xl" />
          </div>
        </div>
      </header>
      <main className="max-w-6xl mx-auto px-6 py-12">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-semibold">Featured products</h2>
          <div className="flex items-center gap-3">
            <select value={filter} onChange={e=>setFilter(e.target.value)} className="px-3 py-2 rounded-xl border bg-white">
              <option value="">All categories</option>
              <option value="audio">Audio</option><option value="gadgets">Gadgets</option><option value="home">Home</option><option value="lighting">Lighting</option><option value="fitness">Fitness</option><option value="wearables">Wearables</option>
            </select>
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map(p=>(
            <article key={p.id} className="bg-white rounded-3xl overflow-hidden shadow-md hover:shadow-xl transition relative">
              <div className="relative"><img src={p.image} alt={p.title} className="w-full h-56 object-cover" /><div className="absolute top-3 left-3 bg-white/80 backdrop-blur rounded-full px-3 py-1 text-xs font-semibold">{p.tags?.[0]}</div></div>
              <div className="p-4">
                <h3 className="font-semibold text-lg">{p.title}</h3>
                <p className="text-sm text-gray-500 line-clamp-2 mt-1">{p.description}</p>
                <div className="mt-3 flex items-center justify-between">
                  <div><div className="text-xl font-bold">{formatINR(p.price)}</div>{p.compare_at_price?<div className="text-sm text-gray-400 line-through">{formatINR(p.compare_at_price)}</div>:null}</div>
                  <div className="flex items-center gap-2"><button onClick={()=>setSelected(p)} className="px-3 py-2 rounded-full border">Preview</button><button onClick={()=>addToCart(p)} className="px-4 py-2 rounded-full bg-indigo-600 text-white shadow">Add</button></div>
                </div>
              </div>
            </article>
          ))}
        </div>
      </main>
      <div className={`fixed top-0 right-0 h-full w-full sm:w-[480px] bg-white shadow-2xl transform transition-transform`} style={{zIndex:60, right: showCart?0:"-100%"}}>
        <div className="p-6 flex items-center justify-between border-b"><h3 className="text-lg font-semibold">Your cart</h3><button onClick={()=>setShowCart(false)} className="p-2 rounded-lg">✕</button></div>
        <div className="p-6 space-y-4 overflow-y-auto h-[70vh]">
          {cart.length===0? <div className="text-center text-gray-500">Your cart is empty — add something that excites you.</div>: cart.map(i=>(
            <div key={i.id} className="flex items-center gap-3"><img src={i.image} alt="" className="w-20 h-20 object-cover rounded-lg" /><div className="flex-1"><div className="font-semibold">{i.title}</div><div className="text-sm text-gray-500">{formatINR(i.price)} × {i.qty}</div><div className="mt-2 flex items-center gap-2"><button onClick={()=>changeQty(i.id,-1)} className="px-3 py-1 border rounded">-</button><div className="px-3 py-1 border rounded">{i.qty}</div><button onClick={()=>changeQty(i.id,1)} className="px-3 py-1 border rounded">+</button><button onClick={()=>removeItem(i.id)} className="ml-4 text-sm text-red-500">Remove</button></div></div></div>
          ))}
        </div>
        <div className="p-6 border-t"><div className="flex items-center justify-between"><div><div className="text-sm text-gray-500">Subtotal</div><div className="text-xl font-bold">{formatINR(subtotalPaise())}</div></div><div className="flex flex-col gap-2"><button onClick={checkout} className="px-5 py-3 rounded-full bg-indigo-600 text-white font-semibold">Continue to payment</button>
              <button onClick={payWithRazorpay} className="px-5 py-3 rounded-full border">Pay with Razorpay</button><button onClick={()=>{ setCart([]); localStorage.removeItem('cart'); }} className="px-5 py-3 rounded-full border">Clear cart</button></div></div></div>
      </div>
      {selected && (<div className="fixed inset-0 z-50 flex items-center justify-center"><div onClick={()=>setSelected(null)} className="absolute inset-0 bg-black/40" /><div className="relative bg-white rounded-3xl max-w-4xl w-full p-6 z-10 shadow-2xl"><div className="grid grid-cols-1 lg:grid-cols-2 gap-6"><div><img src={selected.image} alt="" className="w-full h-96 object-cover rounded-2xl" /></div><div><h3 className="text-2xl font-bold">{selected.title}</h3><p className="mt-3 text-gray-600">{selected.description}</p><div className="mt-4 flex items-center gap-4"><div className="text-2xl font-extrabold">{formatINR(selected.price)}</div>{selected.compare_at_price?<div className="text-sm line-through text-gray-400">{formatINR(selected.compare_at_price)}</div>:null}</div><div className="mt-6 flex gap-3"><button onClick={()=>addToCart(selected)} className="px-6 py-3 rounded-full bg-indigo-600 text-white">Add to cart</button><button className="px-6 py-3 rounded-full border" onClick={()=>{ navigator.clipboard?.writeText(window.location.href); alert('Link copied'); }}>Share</button></div></div></div></div></div>)}
      {showAdmin && (<div className="fixed left-1/2 -translate-x-1/2 top-10 z-50 bg-white rounded-2xl shadow-2xl w-[92%] max-w-3xl p-6"><div className="flex items-start justify-between gap-4"><div><h3 className="text-lg font-semibold">Quick Admin</h3><p className="text-sm text-gray-500">Import CSV (client-side) or edit products here.</p></div><div className="flex gap-2"><button onClick={()=>setShowAdmin(false)} className="px-3 py-2 rounded-full border">Close</button></div></div><div className="mt-4"><label className="text-sm font-medium">Paste CSV</label><textarea placeholder={`id,title,description,price,compare_at_price,image,tags\\n...`} className="w-full mt-2 border rounded p-3 h-40" id="csvInput"></textarea><div className="mt-3 flex gap-2"><button onClick={()=>{ const t=document.getElementById('csvInput').value; importCSV(t); setShowAdmin(false); }} className="px-4 py-2 rounded bg-indigo-600 text-white">Import</button><button onClick={()=>{ const blob=new Blob([JSON.stringify(products,null,2)],{type:'application/json'}); const url=URL.createObjectURL(blob); const a=document.createElement('a'); a.href=url; a.download='products.json'; a.click(); URL.revokeObjectURL(url); }} className="px-4 py-2 rounded border">Export JSON</button></div><div className="mt-6"><label className="text-sm font-medium">Payment link</label><input value={settings.paymentLink} onChange={(e)=>setSettings(s=>({...s,paymentLink:e.target.value}))} className="w-full mt-2 border rounded p-2" /><label className="text-sm font-medium mt-3 block">Shipping fee (INR)</label><input type="number" value={settings.shippingFee} onChange={(e)=>setSettings(s=>({...s,shippingFee:Number(e.target.value)}))} className="w-40 mt-2 border rounded p-2" /><div className="mt-3"><button onClick={()=>{ localStorage.setItem('settings', JSON.stringify(settings)); alert('Settings saved locally. Replace PAYMENT_LINK in code for production.'); }} className="px-4 py-2 rounded bg-indigo-600 text-white">Save</button></div></div><div className="mt-6"><h4 className="font-semibold">Preview products</h4><div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-3">{products.map(p=>(<div key={p.id} className="p-3 border rounded-lg"><div className="font-semibold">{p.title}</div><div className="text-xs text-gray-500">{formatINR(p.price)}</div></div>))}</div></div></div></div>)}
      

      {/* TRUST & SOCIAL PROOF */}
      <section className="max-w-6xl mx-auto px-6 py-10">
        <div className="bg-white rounded-2xl p-6 shadow-md">
          <h3 className="text-xl font-semibold">Why choose BrightDrops?</h3>
          <div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 border rounded-lg">
              <div className="font-semibold">Verified suppliers</div>
              <div className="text-sm text-gray-500">We partner with reliable manufacturers and fast shipping partners.</div>
            </div>
            <div className="p-4 border rounded-lg">
              <div className="font-semibold">Secure Checkout</div>
              <div className="text-sm text-gray-500">Razorpay & secure payment pages for safe purchases.</div>
            </div>
            <div className="p-4 border rounded-lg">
              <div className="font-semibold">7‑day returns</div>
              <div className="text-sm text-gray-500">Clear refund policy to protect buyers.</div>
            </div>
          </div>

          <div className="mt-6">
            <h4 className="font-semibold">Customers love us</h4>
            <div className="mt-3 grid grid-cols-1 md:grid-cols-3 gap-3">
              <div className="p-3 border rounded-lg">“Fast delivery and excellent product quality.” — Asha, Bengaluru</div>
              <div className="p-3 border rounded-lg">“Great support & easy returns.” — Rahul, Pune</div>
              <div className="p-3 border rounded-lg">“Value for money, will buy again.” — Priya, Delhi</div>
            </div>
          </div>

          <div className="mt-6">
            <h4 className="font-semibold">Frequently asked questions</h4>
            <div className="mt-2 space-y-2 text-sm text-gray-600">
              <div><strong>Q:</strong> How long will shipping take?<br/><strong>A:</strong> Typically 7–14 business days depending on supplier.</div>
              <div><strong>Q:</strong> Do you provide GST invoices?<br/><strong>A:</strong> Yes — download after payment from the order page.</div>
              <div><strong>Q:</strong> What is the return policy?<br/><strong>A:</strong> 7‑day returns for damaged or wrong items; contact support.</div>
            </div>
          </div>
        </div>
      </section>

<footer className="mt-20 py-12 bg-white"><div className="max-w-6xl mx-auto px-6 text-center text-gray-500">© {new Date().getFullYear()} BrightDrops — Built to convert. • Terms • Privacy</div></footer>
    </div>
  );
}
