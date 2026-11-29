import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useInfiniteQuery } from '@tanstack/react-query';
import { getSupermarketProducts } from '@/lib/supermarket.functions';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { Loader2, RefreshCw } from 'lucide-react';

export type ProductFilter = { category?: string; subcategory?: string; search?: string; offers?: boolean; ids?: string[] };

export function ProductSkeletons({ grid = false }: { grid?: boolean }) {
  return <div aria-busy="true" className={grid ? 'grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5' : 'mt-2 flex gap-3 overflow-hidden px-4 pb-2'}>
    {Array.from({ length: 5 }, (_, i) => <div key={i} className={`${grid ? '' : 'w-40 shrink-0 sm:w-44'} rounded-2xl border border-border bg-card p-2`}>
      <Skeleton className="aspect-square w-full rounded-xl" /><Skeleton className="mt-3 h-6 w-20" />
      <Skeleton className="mt-2 h-8 w-full" /><Skeleton className="mt-2 h-4 w-3/4" />
    </div>)}
  </div>;
}

function useNearScreen() {
  const ref = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (!('IntersectionObserver' in window)) { setNear(true); return; }
    const observer = new IntersectionObserver(entries => {
      if (entries.some(e => e.isIntersecting)) { setNear(true); observer.disconnect(); }
    }, { rootMargin: '300px 200px' });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return { ref, near };
}

export function ProductList(props: {
  title: string; filter: ProductFilter; grid?: boolean; immediate?: boolean; en: boolean;
  onProducts: (products: any[]) => void; render: (product: any) => ReactNode;
}) {
  const { ref, near } = useNearScreen();
  return <div ref={ref}>
    {near || props.immediate ? <LoadedProductList {...props} /> : <section className={props.grid ? 'px-4 pt-5' : 'pt-5'}>
      <h2 className={props.grid ? 'mb-3 text-lg font-bold' : 'px-4 text-lg font-bold'}>{props.title}</h2>
      <ProductSkeletons grid={!!props.grid} />
    </section>}
  </div>;
}

function LoadedProductList({ title, filter, grid = false, en, onProducts, render }: Parameters<typeof ProductList>[0]) {
  const query = useInfiniteQuery({
    queryKey: ['supermarket-products', filter],
    queryFn: ({ pageParam }) => getSupermarketProducts({ data: { ...filter, offset: pageParam } }),
    initialPageParam: 0,
    getNextPageParam: page => page.next ?? undefined,
    staleTime: 60_000, gcTime: 15 * 60_000, retry: false,
  });
  const sentinel = useRef<HTMLDivElement>(null);
  const { fetchNextPage, hasNextPage, isFetching } = query;
  useEffect(() => {
    for (const page of query.data?.pages ?? []) onProducts(page.products);
  }, [query.data, onProducts]);
  useEffect(() => {
    const el = sentinel.current;
    if (!el || !hasNextPage || isFetching || query.isError) return;
    const observer = new IntersectionObserver(entries => {
      if (entries.some(e => e.isIntersecting)) void fetchNextPage();
    }, { rootMargin: '300px 200px' });
    observer.observe(el);
    return () => observer.disconnect();
  }, [fetchNextPage, hasNextPage, isFetching, query.isError]);
  const products = (query.data?.pages ?? []).flatMap(page => page.products)
    .filter(p => p.disponible !== false && (!filter.offers || Number(p.precio_anterior) > Number(p.precio)));
  if (filter.ids) {
    const ranking = new Map(filter.ids.map((id, index) => [id, index]));
    products.sort((a, b) => (ranking.get(a.id) ?? 0) - (ranking.get(b.id) ?? 0));
  }
  if (query.isSuccess && !products.length && !hasNextPage && !filter.search) return null;
  return <section className={grid ? 'px-4 pt-5' : 'pt-5'}>
    <h2 className={grid ? 'mb-3 text-lg font-bold' : 'px-4 text-lg font-bold'}>{title}{filter.search && query.data ? ` (${query.data.pages[0]?.total ?? 0})` : ''}</h2>
    {query.isPending ? <ProductSkeletons grid={grid} /> : <div className={grid ? 'grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5' : 'mt-2 flex snap-x gap-3 overflow-x-auto px-4 pb-2 [&>article]:w-40 [&>article]:shrink-0 [&>article]:snap-start sm:[&>article]:w-44'}>
      {products.map(render)}
      {hasNextPage && <div ref={sentinel} className={grid ? 'col-span-full min-h-12' : 'grid w-40 shrink-0 place-items-center'}>
        <Button variant="ghost" aria-label={en ? 'Load more products' : 'Cargar más productos'} disabled={isFetching} onClick={() => void fetchNextPage()}><Loader2 className={isFetching ? 'animate-spin' : ''} /></Button>
      </div>}
    </div>}
    {query.isError && <div role="alert" className="px-4 py-3 text-sm text-destructive">
      {en ? 'Products could not be loaded.' : 'No se pudieron cargar los productos.'}
      <Button variant="ghost" onClick={() => void query.refetch()} aria-label={en ? 'Retry' : 'Reintentar'}><RefreshCw /></Button>
    </div>}
    {filter.search && query.isSuccess && !products.length && <p className="text-sm text-muted-foreground">{en ? 'No products found.' : 'No encontramos ese producto.'}</p>}
  </section>;
}
