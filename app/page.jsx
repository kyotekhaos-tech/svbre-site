'use client';
import React, { useMemo, useState, useEffect } from "react";
import { motion } from "framer-motion";
import { ShoppingCart, X, Minus, Plus, Filter, Search, ChevronRight } from "lucide-react";

// LIVE SHOPIFY CONFIG
const SHOPIFY_DOMAIN = process.env.NEXT_PUBLIC_SHOPIFY_DOMAIN || "s7d1in-fc.myshopify.com";
const STOREFRONT_TOKEN = process.env.NEXT_PUBLIC_SHOPIFY_STOREFRONT_TOKEN || "ca1493c69a7f06493070727fc9936cbe";
const FEATURED_COLLECTION_HANDLE = process.env.NEXT_PUBLIC_FEATURED_COLLECTION || "frontpage";

async function shopifyFetch(query, variables = {}) {
  const endpoint = `https://${SHOPIFY_DOMAIN}/api/2024-07/graphql.json`;
  const res = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Shopify-Storefront-Access-Token": STOREFRONT_TOKEN },
    body: JSON.stringify({ query, variables }),
    next: { revalidate: 0 }
  });
  if (!res.ok) throw new Error(await res.text());
  const json = await res.json();
  if (json.errors) throw new Error(JSON.stringify(json.errors));
  return json.data;
}

const PRODUCTS_QUERY = /* GraphQL */ `
  query ProductsByCollection($handle: String!) {
    collectionByHandle(handle: $handle) {
      id
      title
      products(first: 24) {
        edges {
          node {
            id
            title
            handle
            description
            availableForSale
            featuredImage { url altText }
            priceRange { minVariantPrice { amount currencyCode } }
            variants(first: 1) { edges { node { id availableForSale quantityAvailable } } }
          }
        }
      }
    }
  }
`;

const MOCK_PRODUCTS = [
  {
    id: "mock-1",
    title: "SVBRE Tee — Vanta Black",
    handle: "svbre-tee-vanta-black",
    description: "Heavyweight tee with cracked metallic print.",
    availableForSale: true,
    featuredImage: { url: "https://images.unsplash.com/photo-1520975922284-0d7a1e4ba1e8", altText: "Black tee" },
    priceRange: { minVariantPrice: { amount: "49.00", currencyCode: "AUD" } },
    variantId: "gid://shopify/ProductVariant/111111111",
    variantAvailableForSale: true,
    quantityAvailable: 8,
  },
  {
    id: "mock-2",
    title: "SVBRE Hoodie — Deep Maroon",
    handle: "svbre-hoodie-deep-maroon",
    description: "Oversized fleece with metal band crest.",
    availableForSale: false,
    featuredImage: { url: "https://images.unsplash.com/photo-1520974735194-17f8d53888ce", altText: "Maroon hoodie" },
    priceRange: { minVariantPrice: { amount: "99.00", currencyCode: "AUD" } },
    variantId: "gid://shopify/ProductVariant/222222222",
    variantAvailableForSale: false,
    quantityAvailable: 0,
  },
];

function useCart() {
  const [items, setItems] = useState([]);

  const add = (p) =>
    setItems((prev) => {
      const availableQty =
        typeof p.quantityAvailable === "number"
          ? p.quantityAvailable
          : p.variantAvailableForSale
          ? 99
          : 0;
      if (!p.variantAvailableForSale || availableQty <= 0) return prev;
      const idx = prev.findIndex((x) => x.id === p.id);
      if (idx >= 0) {
        const copy = [...prev];
        const nextQty = Math.min(copy[idx].qty + 1, availableQty);
        copy[idx] = { ...copy[idx], qty: nextQty };
        return copy;
      }
      return [
        ...prev,
        {
          id: p.id,
          title: p.title,
          price: Number(p.priceRange?.minVariantPrice?.amount ?? 0),
          image: p.featuredImage?.url,
          qty: 1,
          variantId: p.variantId,
          quantityAvailable: availableQty,
        },
      ];
    });

  const inc = (id) =>
    setItems((prev) =>
      prev.map((x) =>
        x.id === id ? { ...x, qty: Math.min(x.qty + 1, x.quantityAvailable ?? 99) } : x
      )
    );

  const dec = (id) =>
    setItems((prev) =>
      prev.flatMap((x) =>
        x.id === id ? (x.qty > 1 ? [{ ...x, qty: x.qty - 1 }] : []) : [x]
      )
    );

  const clear = () => setItems([]);
  const total = items.reduce((s, x) => s + x.price * x.qty, 0);
  return { items, add, inc, dec, clear, total };
}

function Header({ onCartOpen }) {
  return (
    <header className="sticky top-0 z-40 backdrop-blur bg-neutral-950/70 border-b border-neutral-800">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-3 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <img
            src="/svbre-logo-transparent.png"
            srcSet="/svbre-logo-transparent.png 1x, /svbre-logo-transparent@2x.png 2x"
            alt="SVBRE"
            className="h-10 w-auto drop-shadow-[0_0_12px_rgba(255,215,0,0.15)]"
          />
          <span className="text-neutral-300 hidden sm:block text-sm tracking-wider">Forged for the bold</span>
        </div>
        <nav className="hidden md:flex items-center gap-6 text-neutral-300">
          <a href="#shop" className="hover:text-white transition">Shop</a>
          <a href="#about" className="hover:text-white transition">About</a>
          <a href="#contact" className="hover:text-white transition">Contact</a>
        </nav>
        <button
          type="button"
          onClick={onCartOpen}
          className="inline-flex items-center gap-2 px-3 py-2 rounded-2xl border border-neutral-700 text-neutral-200 hover:bg-neutral-800/60 transition"
        >
          <ShoppingCart className="h-5 w-5" /> Cart
        </button>
      </div>
    </header>
  );
}

function Hero() {
  return (
    <section className="relative isolate overflow-hidden bg-neutral-950">
      <div className="absolute inset-0 pointer-events-none" aria-hidden>
        <div className="absolute -inset-32 opacity-20" style={{ background: "radial-gradient(80% 60% at 70% 20%, rgba(255,215,0,0.15), transparent 60%)" }} />
        <div className="absolute inset-0" style={{ backgroundImage: "url('https://images.unsplash.com/photo-1519681393784-d120267933ba')", backgroundSize: "cover", backgroundPosition: "center", mixBlendMode: "overlay", opacity: 0.25 }} />
      </div>
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-28">
        <motion.h1 initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }} className="text-4xl sm:text-6xl font-black tracking-tight text-white">
          SVBRE
          <span className="block text-transparent bg-clip-text bg-gradient-to-r from-yellow-200 via-yellow-400 to-yellow-600">Limited Drops · Heavy Aesthetic</span>
        </motion.h1>
        <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.15, duration: 0.6 }} className="mt-6 max-w-2xl text-neutral-300">
          Dark, cracked, and spiked — premium garments engineered for stage and street. Built to last, designed to provoke.
        </motion.p>
        <motion.a href="#shop" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25, duration: 0.6 }} className="inline-flex mt-10 items-center gap-2 rounded-2xl px-5 py-3 bg-neutral-900 ring-1 ring-neutral-700 hover:bg-neutral-800 text-white">
          Shop the Drop <ChevronRight className="h-5 w-5" />
        </motion.a>
      </div>
    </section>
  );
}

function Filters({ onSearch }) {
  const [q, setQ] = useState("");
  return (
    <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
      <div className="flex items-center gap-2 flex-1">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-neutral-500" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search products…"
            className="w-full pl-11 pr-3 py-2 rounded-xl bg-neutral-900 text-neutral-200 placeholder:text-neutral-500 border border-neutral-800 focus:outline-none focus:ring-2 focus:ring-yellow-600/30"
          />
        </div>
        <button onClick={() => onSearch(q)} className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-neutral-900 border border-neutral-800 text-neutral-200 hover:bg-neutral-800">
          <Filter className="h-5 w-5" /> Filter
        </button>
      </div>
    </div>
  );
}

function ProductCard({ p, onAdd }) {
  const price = useMemo(() => {
    const amt = p.priceRange?.minVariantPrice?.amount ?? "0.00";
    const cur = p.priceRange?.minVariantPrice?.currencyCode ?? "AUD";
    return new Intl.NumberFormat(undefined, { style: "currency", currency: cur }).format(Number(amt));
  }, [p]);

  const variantAvailable = p.variantAvailableForSale ?? p.availableForSale;
  const qtyAvail = typeof p.quantityAvailable === "number" ? p.quantityAvailable : undefined;
  const soldOut = !variantAvailable || (typeof qtyAvail === "number" && qtyAvail <= 0);

  return (
    <motion.div initial={{ opacity: 0, y: 8 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="group rounded-2xl overflow-hidden border border-neutral-800 bg-neutral-950">
      <div className="aspect-[4/3] bg-neutral-900 overflow-hidden">
        <img src={p.featuredImage?.url} alt={p.featuredImage?.altText || p.title} className="h-full w-full object-cover group-hover:scale-105 transition duration-500" />
      </div>
      <div className="p-4">
        <h3 className="text-white font-semibold tracking-tight">{p.title}</h3>
        <p className="text-neutral-400 text-sm line-clamp-2 mt-1">{p.description}</p>
        <div className="flex items-center justify-between mt-4">
          <span className="text-yellow-400 font-semibold">{price}</span>
          <button
            onClick={() => onAdd(p)}
            disabled={soldOut}
            className={`px-3 py-1.5 rounded-xl border ${soldOut ? "border-neutral-800 text-neutral-500 bg-neutral-900 cursor-not-allowed" : "border-neutral-800 text-neutral-200 bg-neutral-900 hover:bg-neutral-800"}`}
          >
            {soldOut ? "Sold out" : (qtyAvail ? `Add to Cart (${qtyAvail} left)` : "Add to Cart")}
          </button>
        </div>
      </div>
    </motion.div>
  );
}

const CART_CREATE_MUTATION = /* GraphQL */ `
  mutation CartCreate($lines: [CartLineInput!]) {
    cartCreate(input: { lines: $lines }) {
      cart { id checkoutUrl }
      userErrors { field message }
    }
  }
`;

async function goToCheckout(cartItems) {
  try {
    const lines = cartItems
      .filter((x) => x.variantId)
      .map((x) => ({ quantity: Math.max(1, Math.min(x.qty, x.quantityAvailable ?? 99)), merchandiseId: x.variantId }));
    if (!lines.length) { window.location.href = "https://shop.svbre.xyz"; return; }
    const data = await shopifyFetch(CART_CREATE_MUTATION, { lines });
    const url = data?.cartCreate?.cart?.checkoutUrl;
    window.location.href = url || "https://shop.svbre.xyz";
  } catch (err) {
    console.warn("Checkout redirect failed", err);
    window.location.href = "https://shop.svbre.xyz";
  }
}

function CartDrawer({ open, onClose, cart }) {
  return (
    <div className={`fixed inset-0 z-50 ${open ? "" : "pointer-events-none"}`}>
      <div className={`absolute inset-0 bg-black/50 transition ${open ? "opacity-100" : "opacity-0"}`} onClick={onClose} />
      <aside className={`absolute right-0 top-0 h-full w-full max-w-md bg-neutral-950 border-l border-neutral-800 transform transition ${open ? "translate-x-0" : "translate-x-full"}`}>
        <div className="p-4 flex items-center justify-between border-b border-neutral-800">
          <h2 className="text-white font-semibold flex items-center gap-2"><ShoppingCart className="h-5 w-5" /> Your Cart</h2>
          <button onClick={onClose} className="p-2 rounded-lg hover:bg-neutral-800"><X className="h-5 w-5 text-neutral-300" /></button>
        </div>
        <div className="p-4 space-y-4 overflow-y-auto h-[calc(100%-200px)]">
          {cart.items.length === 0 && <p className="text-neutral-400">Your cart is empty.</p>}
          {cart.items.map((it) => (
            <div key={it.id} className="flex items-center gap-3">
              <img src={it.image} alt={it.title} className="h-16 w-16 object-cover rounded-lg border border-neutral-800" />
              <div className="flex-1">
                <div className="text-white text-sm font-medium line-clamp-1">{it.title}</div>
                <div className="text-neutral-400 text-sm">Qty {it.qty}{typeof it.quantityAvailable === "number" ? ` / ${it.quantityAvailable}` : ""}</div>
              </div>
              <div className="flex items-center gap-2">
                <button onClick={() => cart.dec(it.id)} className="p-1 rounded-lg border border-neutral-800 hover:bg-neutral-800"><Minus className="h-4 w-4" /></button>
                <button onClick={() => cart.inc(it.id)} className="p-1 rounded-lg border border-neutral-800 hover:bg-neutral-800"><Plus className="h-4 w-4" /></button>
              </div>
            </div>
          ))}
        </div>
        <div className="p-4 border-t border-neutral-800">
          <div className="flex items-center justify-between text-white mb-3">
            <span>Total</span>
            <span className="text-yellow-400 font-semibold">{new Intl.NumberFormat(undefined, { style: "currency", currency: "AUD" }).format(cart.total)}</span>
          </div>
          <button onClick={() => goToCheckout(cart.items)} className="w-full py-3 rounded-2xl bg-yellow-500/10 text-yellow-300 border border-yellow-600/30 hover:bg-yellow-500/20">Checkout</button>
          <button onClick={cart.clear} className="w-full mt-2 py-2 rounded-2xl border border-neutral-800 text-neutral-300 hover:bg-neutral-800">Clear</button>
        </div>
      </aside>
    </div>
  );
}

function About() {
  return (
    <section id="about" className="bg-neutral-950 border-t border-neutral-900">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16 grid md:grid-cols-2 gap-10">
        <div>
          <h2 className="text-white text-2xl font-bold tracking-tight">About SVBRE</h2>
          <p className="mt-4 text-neutral-300">Born from the underground. Our pieces fuse gothic typography, vanta-black bases, and frosted metallic accents to create aggressive silhouettes with a premium handfeel.</p>
          <p className="mt-3 text-neutral-400">All garments are produced in small batches. Expect restocks to be rare and drops to sell fast.</p>
        </div>
        <div className="rounded-2xl overflow-hidden border border-neutral-800 bg-neutral-900">
          <img src="https://images.unsplash.com/photo-1510906594845-bc082582c8cc" alt="Studio" className="w-full h-full object-cover" />
        </div>
      </div>
    </section>
  );
}

function Contact() {
  return (
    <section id="contact" className="bg-neutral-950 border-t border-neutral-900">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16">
        <h2 className="text-white text-2xl font-bold tracking-tight">Contact</h2>
        <form className="mt-6 grid gap-4 max-w-xl">
          <input className="px-4 py-2 rounded-xl bg-neutral-900 text-neutral-200 border border-neutral-800" placeholder="Your email" />
          <textarea rows={5} className="px-4 py-2 rounded-xl bg-neutral-900 text-neutral-200 border border-neutral-800" placeholder="Tell us what you're after…" />
          <button className="w-full py-3 rounded-2xl bg-neutral-900 border border-neutral-800 text-neutral-200 hover:bg-neutral-800">Send</button>
        </form>
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer className="bg-neutral-950 border-t border-neutral-900">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 flex flex-col sm:flex-row items-center justify-between gap-4">
        <p className="text-neutral-500 text-sm">© {new Date().getFullYear()} SVBRE. All rights reserved.</p>
        <div className="text-neutral-500 text-sm">Powered by Shopify · Crafted with grit.</div>
      </div>
    </footer>
  );
}

export default function Page() {
  const cart = useCart();
  const [openCart, setOpenCart] = useState(false);
  const [products, setProducts] = useState(MOCK_PRODUCTS);
  const [search, setSearch] = useState("");

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const data = await shopifyFetch(PRODUCTS_QUERY, { handle: FEATURED_COLLECTION_HANDLE });
        const edges = data?.collectionByHandle?.products?.edges ?? [];
        const mapped = edges.map((e) => {
          const v = e.node?.variants?.edges?.[0]?.node;
          return {
            ...e.node,
            variantId: v?.id,
            variantAvailableForSale: v?.availableForSale ?? e.node.availableForSale,
            quantityAvailable: typeof v?.quantityAvailable === "number" ? v.quantityAvailable : undefined,
          };
        });
        if (!cancelled && mapped.length) setProducts(mapped);
      } catch (e) {
        console.warn("Shopify fetch failed, using mock products.", e);
        if (!cancelled) setProducts(MOCK_PRODUCTS);
      }
    }
    load();
    return () => { cancelled = true; };
  }, []);

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return products;
    return products.filter((p) => [p.title, p.description, p.handle].some((s) => (s || "").toLowerCase().includes(q)));
  }, [products, search]);

  return (
    <div className="min-h-screen bg-neutral-950 text-neutral-200 selection:bg-yellow-600/20 selection:text-yellow-200">
      <Header onCartOpen={() => setOpenCart(true)} />
      <main>
        <Hero />
        <section id="shop" className="bg-neutral-950 border-t border-neutral-900">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-14">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-white text-2xl font-bold tracking-tight">Shop</h2>
              <div className="text-xs text-neutral-500">
                <span className="text-green-400">Live Shopify</span>
              </div>
            </div>
            <Filters onSearch={setSearch} />
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 mt-6">
              {visible.map((p) => (
                <ProductCard key={p.id} p={p} onAdd={(prod) => cart.add(prod)} />
              ))}
            </div>
          </div>
        </section>
        <About />
        <Contact />
      </main>
      <Footer />
      <CartDrawer open={openCart} onClose={() => setOpenCart(false)} cart={cart} />
    </div>
  );
}
