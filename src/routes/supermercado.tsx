import { createFileRoute, notFound } from "@tanstack/react-router";
import { Suspense, useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { queryOptions, useQuery, useSuspenseQuery } from "@tanstack/react-query";
import { Minus, Plus, Search, ShoppingBasket } from "lucide-react";
import { getSupermarketHeader, getSupermarketCartProducts } from "@/lib/supermarket.functions";
import { ProductList, ProductSkeletons } from "@/components/supermarket/ProductList";
import { getHouseBestSellers } from "@/lib/house-store.functions";
import { HOUSE_CATEGORIES, discountPct } from "@/lib/house-store-rules";
import { StoreCartBar, storeCartKey } from "./tienda.$slug";
import { ProductPhotoCredit } from "@/components/ProductPhotoCredit";
import { Button } from "@/components/ui/button";
import { SpecialOrderForm } from "@/components/SpecialOrderForm";
import { specialCartKey, type SpecialItem } from "@/lib/special-order-rules";
import { houseSubcategories, productDescription } from "@/lib/house-store-rules";

const headerOptions = queryOptions({
  queryKey: ["supermarket-header"],
  queryFn: async () => {
    const data = await getSupermarketHeader();
    if (!data) throw notFound();
    return data;
  },
  staleTime: 60_000,
  gcTime: 15 * 60_000,
});

export const Route = createFileRoute("/supermercado")({
  loader: ({ context }) => { void context.queryClient.prefetchQuery(headerOptions); },
  head: () => ({
    meta: [
      { title: "Supermercado — Hazorex" },
      { name: "description", content: "Frutas, verduras, bebidas y más del súper, entregados a tu puerta por Hazorex. Paga según el peso de tu pedido." },
      { property: "og:title", content: "Supermercado Hazorex" },
      { property: "og:description", content: "Haz tu compra del súper en Hazorex y recíbela en casa." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: () => <Suspense fallback={<SupermarketLoading />}><SupermarketPage /></Suspense>,
  errorComponent: ({ error }) => <div className="p-6 text-sm text-destructive">{(error as Error).message}</div>,
  notFoundComponent: () => <div className="p-10 text-center text-sm text-muted-foreground">Supermercado no disponible</div>,
});

type P = any;

function SupermarketPage() {
  const { i18n } = useTranslation();
  const en = i18n.language.startsWith("en");
  const L = (es: string, e: string) => (en ? e : es);
  const { data: { store, categories } } = useSuspenseQuery(headerOptions);
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<string | null>(null);
  const [subcat, setSubcat] = useState<string | null>(null);
  const [cart, setCart] = useState<Record<string, number>>({});
  const [loaded, setLoaded] = useState(false);
  const [especiales, setEspeciales] = useState<SpecialItem[]>([]);
  const [records, setRecords] = useState<Record<string, P>>({});
  const [search, setSearch] = useState("");
  useEffect(() => { const timer = setTimeout(() => setSearch(q.trim()), 250); return () => clearTimeout(timer); }, [q]);
  const remember = useCallback((items: P[]) => setRecords(previous => {
    if (items.every(p => previous[p.id] === p)) return previous;
    const next = { ...previous };
    for (const p of items) next[p.id] = p;
    return next;
  }), []);
  const selectedIds = Object.keys(cart).sort();
  const restored = useQuery({
    queryKey: ["supermarket-cart-products", selectedIds],
    queryFn: () => getSupermarketCartProducts({ data: { ids: selectedIds } }),
    enabled: loaded && selectedIds.some(id => !records[id]),
    staleTime: 60_000, gcTime: 15 * 60_000, retry: false,
  });
  const products = Object.values({ ...Object.fromEntries((restored.data ?? []).map(p => [p.id, p])), ...records });
  const cartReady = loaded && (selectedIds.every(id => products.some(p => p.id === id)) || restored.isSuccess);

  const { data: best = [] } = useQuery({ queryKey: ["house-best"], queryFn: () => getHouseBestSellers(), staleTime: 300_000 });

  useEffect(() => {
    try {
      const raw = localStorage.getItem(storeCartKey(store.id));
      if (raw) setCart(JSON.parse(raw));
      const sp = localStorage.getItem(specialCartKey(store.id));
      if (sp) setEspeciales(JSON.parse(sp));
    } catch {}
    setLoaded(true);
  }, [store.id]);
  useEffect(() => {
    if (!loaded) return;
    try {
      if (Object.keys(cart).length) localStorage.setItem(storeCartKey(store.id), JSON.stringify(cart));
      else localStorage.removeItem(storeCartKey(store.id));
      if (especiales.length) localStorage.setItem(specialCartKey(store.id), JSON.stringify(especiales));
      else localStorage.removeItem(specialCartKey(store.id));
    } catch {}
  }, [cart, especiales, loaded, store.id]);

  const add = (id: string, d: number) =>
    setCart((prev) => {
      const n = Math.max(0, (prev[id] ?? 0) + d);
      const c = { ...prev };
      if (n === 0) delete c[id];
      else c[id] = n;
      return c;
    });

  const categoryId = categories.find(c => c.nombre === cat)?.id;
  const filter = {
    ...(categoryId ? { category: categoryId } : {}),
    ...(subcat ? { subcategory: subcat } : {}),
    ...(search ? { search } : {}),
  };
  const card = (p: P) => <ProductCard key={p.id} p={p} name={en && p.nombre_en ? p.nombre_en : p.nombre} description={productDescription(p, en)} qty={cart[p.id] ?? 0} onAdd={(id, d) => { remember([p]); add(id, d); }} L={L} />;

  return (
    <main className="mx-auto max-w-6xl pb-24">
      <SupermarketHeader q={q} setQ={setQ} L={L} />

      <nav className="sticky top-0 z-30 mt-3 flex gap-2 overflow-x-auto border-b border-border bg-background/95 px-4 py-2 backdrop-blur">
         <Button variant="ghost" onClick={() => { setCat(null); setSubcat(null); }} className={chip(!cat)}>{L("Todo", "All")}</Button>
        {HOUSE_CATEGORIES.map((c) => (
           <Button variant="ghost" key={c.es} onClick={() => { setCat(cat === c.es ? null : c.es); setSubcat(null); }} className={chip(cat === c.es)}>
            {en ? c.en : c.es}
           </Button>
        ))}
      </nav>
      {houseSubcategories(cat).length > 0 && <nav aria-label={L("Subcategorías", "Subcategories")} className="flex flex-wrap gap-2 border-b border-border px-4 py-2">
        <Button variant="ghost" onClick={() => setSubcat(null)} className={chip(!subcat)}>{L("Todo", "All")}</Button>
        {houseSubcategories(cat).map((c) => <Button variant="ghost" key={c.es} onClick={() => setSubcat(c.es)} className={chip(subcat === c.es)}>{en ? c.en : c.es}</Button>)}
      </nav>}

      <SpecialOrderForm items={especiales} onChange={setEspeciales} L={L} />

      {search ? <ProductList key={JSON.stringify(filter)} title={L("Resultados", "Results")} filter={filter} grid immediate en={en} onProducts={remember} render={card} /> : <>
        {!cat && <ProductList title={L("Ofertas", "Deals")} filter={{ offers: true }} en={en} onProducts={remember} render={card} />}
        {!cat && best.length > 0 && <ProductList title={L("Más vendidos", "Best sellers")} filter={{ ids: best }} en={en} onProducts={remember} render={card} />}
        {HOUSE_CATEGORIES.filter(c => !cat || cat === c.es).map(c => {
          const id = categories.find(category => category.nombre === c.es)?.id;
          if (!id) return null;
          const categoryFilter = { category: id, ...(subcat ? { subcategory: subcat } : {}) };
          return <ProductList key={JSON.stringify(categoryFilter)} title={subcat ? L(subcat, houseSubcategories(c.es).find(sc => sc.es === subcat)?.en ?? subcat) : L(c.es, c.en)} filter={categoryFilter} grid={!!cat && houseSubcategories(c.es).length > 0} immediate={!!cat} en={en} onProducts={remember} render={card} />;
        })}
      </>}

      <footer className="px-4 pt-8 text-xs text-muted-foreground">
        <a href="https://world.openfoodfacts.org" target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">Foto: Open Food Facts</a>
        {" ("}<a href="https://creativecommons.org/licenses/by-sa/3.0/" target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">CC BY-SA</a>{")"}
        {products.some((p: P) => p.foto_fondo_editado === true) ? ", fondo editado" : null}
      </footer>
      {restored.isError && <p role="alert" className="px-4 py-2 text-sm text-destructive">{L("No se pudo cargar tu carrito. Vuelve a abrir la página.", "Your cart could not be loaded. Reopen this page.")}</p>}
      {cartReady && <StoreCartBar compact businessId={store.id} products={products} cart={cart} especiales={especiales} onClear={() => { setCart({}); setEspeciales([]); }} />}
    </main>
  );
}

const chip = (on: boolean) =>
  `shrink-0 rounded-full px-3 py-1.5 text-sm font-medium transition ${on ? "bg-primary text-primary-foreground" : "bg-muted text-foreground hover:bg-muted/70"}`;

function SupermarketHeader({ q, setQ, L }: { q: string; setQ: (q: string) => void; L: (es: string, en: string) => string }) {
  return (
      <header className="px-4 pt-5">
        <div className="flex items-center gap-2">
          <ShoppingBasket className="h-6 w-6 text-primary" />
          <h1 className="text-2xl font-bold">{L("Supermercado", "Supermarket")}</h1>
        </div>
        <p className="mt-1 text-sm font-medium text-foreground">
          {L("Precios de supermercado de tu zona, sin recargo en los productos", "Local supermarket prices, no markup on products")}
        </p>
        <p className="mt-1 text-sm text-muted-foreground">
          {L("Lo compramos por ti en el súper y te lo llevamos. La entrega depende del peso.", "We shop at the supermarket for you and deliver it. Delivery is priced by weight.")}
        </p>
        <label className="mt-3 flex items-center gap-2 rounded-full border border-border bg-card px-4 py-2">
          <Search className="h-4 w-4 text-muted-foreground" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={L("Buscar productos", "Search products")}
            className="w-full bg-transparent text-sm outline-none"
          />
        </label>
      </header>

  );
}

function SupermarketLoading() {
  const { i18n } = useTranslation();
  const en = i18n.language.startsWith("en");
  const L = (es: string, english: string) => en ? english : es;
  return <main className="mx-auto max-w-6xl pb-24">
    <SupermarketHeader q="" setQ={() => {}} L={L} />
    <nav className="sticky top-0 z-30 mt-3 flex gap-2 overflow-x-auto border-b border-border bg-background/95 px-4 py-2 backdrop-blur">
      {[L("Todo", "All"), ...HOUSE_CATEGORIES.map(c => L(c.es, c.en))].map(label => <Button key={label} variant="ghost" disabled className={chip(false)}>{label}</Button>)}
    </nav>
    <section className="pt-5"><h2 className="px-4 text-lg font-bold">{L("Frutas y verduras", "Fruit and vegetables")}</h2><ProductSkeletons /></section>
  </main>;
}

function ProductCard({ p, name, description, qty, onAdd, L }: { p: P; name: string; description: string; qty: number; onAdd: (id: string, d: number) => void; L: (a: string, b: string) => string }) {
  const price = Number(p.precio);
  const prev = Number(p.precio_anterior) || null;
  const off = discountPct(price, prev);
  const perLb = !!p.vendido_por_lb;
  return (
    <article className="flex flex-col rounded-2xl border border-border bg-card p-2 shadow-sm">
      <div className="relative aspect-square overflow-hidden rounded-xl bg-muted">
        {p.imagenUrl ? (
          <img src={p.imagenUrl} alt={name} loading="lazy" decoding="async" width={300} height={300} className={`h-full w-full ${p.foto_credito ? "object-contain" : "object-cover"}`} />
        ) : (
          <div className="flex h-full items-center justify-center text-muted-foreground"><ShoppingBasket className="h-8 w-8" /></div>
        )}
        {off > 0 && (
          <span className="absolute left-2 top-2 rounded-full bg-destructive px-2 py-0.5 text-xs font-bold text-destructive-foreground">-{off}%</span>
        )}
        <div className="absolute bottom-2 right-2">
          {qty === 0 ? (
            <button
              onClick={() => onAdd(p.id, 1)}
              className="inline-flex items-center gap-1 rounded-full bg-primary px-3 py-1.5 text-sm font-bold text-primary-foreground shadow"
            >
              <Plus className="h-4 w-4" /> {L("Agregar", "Add")}
            </button>
          ) : (
            <div className="inline-flex items-center gap-2 rounded-full bg-primary px-2 py-1 text-primary-foreground shadow">
              <button aria-label={L("Quitar", "Remove")} onClick={() => onAdd(p.id, -1)}><Minus className="h-4 w-4" /></button>
              <span className="min-w-4 text-center text-sm font-bold">{qty}</span>
              <button aria-label={L("Agregar", "Add")} onClick={() => onAdd(p.id, 1)}><Plus className="h-4 w-4" /></button>
            </div>
          )}
        </div>
      </div>
      <div className="mt-2 flex items-baseline gap-2">
        <span className="text-lg font-extrabold">${price.toFixed(2)}{perLb ? <span className="text-xs font-medium">/lb</span> : null}</span>
        {off > 0 && prev && <span className="text-xs text-muted-foreground line-through">${prev.toFixed(2)}</span>}
      </div>
      <p className="line-clamp-2 text-sm font-medium leading-tight">{name}</p>
      {description && <p className="mt-1 text-xs text-muted-foreground">{description}</p>}
      {p.tamano && <p className="text-xs text-muted-foreground">{p.tamano}</p>}
      <ProductPhotoCredit product={p} />
      {perLb && (
        <p className="mt-1 text-[11px] leading-tight text-muted-foreground">
          {L(
            `Precio estimado ~$${(price * Number(p.peso_lb || 1)).toFixed(2)}. El total final se ajusta al peso real.`,
            `Estimated price ~$${(price * Number(p.peso_lb || 1)).toFixed(2)}. Final total adjusts to actual weight.`,
          )}
        </p>
      )}
    </article>
  );
}

