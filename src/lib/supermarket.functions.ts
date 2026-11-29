import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';

export const getSupermarketHeader = createServerFn({ method: 'GET' }).handler(async () => {
  const { supermarketClient, supermarketStore } = await import('./supermarket.server');
  const sb = supermarketClient();
  const store = await supermarketStore(sb);
  if (!store) return null;
  const { data, error } = await sb.from('store_categories').select('id,nombre,orden').eq('business_id', store.id).order('orden');
  if (error) throw error;
  return { store, categories: (data ?? []) as { id: string; nombre: string; orden: number }[] };
});

export const getSupermarketProducts = createServerFn({ method: 'GET' })
  .inputValidator((raw: unknown) => z.object({
    category: z.string().uuid().optional(), subcategory: z.string().max(120).optional(),
    search: z.string().max(100).optional(), offers: z.boolean().optional(),
    ids: z.array(z.string().uuid()).max(2000).optional(), offset: z.number().int().min(0).max(100000).default(0),
  }).parse(raw))
  .handler(async ({ data }) => {
    const { supermarketClient, supermarketStore, supermarketImages, PRODUCT_COLUMNS } = await import('./supermarket.server');
    const sb = supermarketClient();
    const store = await supermarketStore(sb);
    if (!store) throw new Error('Supermercado no disponible.');
    let query = sb.from('store_products').select(PRODUCT_COLUMNS, { count: 'exact' }).eq('business_id', store.id);
    if (!data.ids) query = query.eq('disponible', true);
    if (data.category) query = query.eq('category_id', data.category);
    if (data.subcategory) query = query.eq('subcategoria', data.subcategory);
    if (data.offers) query = query.gt('precio_anterior', 0);
    if (data.ids) {
      if (!data.ids.length) return { products: [], total: 0, next: null };
      query = query.in('id', data.ids);
    }
    if (data.search?.trim()) {
      const term = data.search.trim().replace(/[\\%_]/g, '\\$&').replace(/"/g, '\\"');
      query = query.or(`nombre.ilike."%${term}%",nombre_en.ilike."%${term}%"`);
    }
    const size = 20;
    const { data: rows, count, error } = await query.order('orden').order('id').range(data.offset, data.offset + size - 1);
    if (error) throw error;
    const products = await supermarketImages(sb, rows ?? []);
    return { products, total: count ?? 0, next: data.offset + size < (count ?? 0) ? data.offset + size : null };
  });

/** Restore all selected items without depending on which category has been viewed. */
export const getSupermarketCartProducts = createServerFn({ method: 'GET' })
  .inputValidator((raw: unknown) => z.object({ ids: z.array(z.string().uuid()).max(2000) }).parse(raw))
  .handler(async ({ data }) => {
    if (!data.ids.length) return [];
    const { supermarketClient, supermarketStore, supermarketImages, PRODUCT_COLUMNS } = await import('./supermarket.server');
    const { readCatalogPages } = await import('./catalog-pages');
    const sb = supermarketClient();
    const store = await supermarketStore(sb);
    if (!store) throw new Error('Supermercado no disponible.');
    const rows = await readCatalogPages<any>((from, to) => sb.from('store_products').select(PRODUCT_COLUMNS)
      .eq('business_id', store.id).in('id', data.ids).order('orden').order('id').range(from, to));
    return supermarketImages(sb, rows);
  });
