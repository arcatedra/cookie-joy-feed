import { beforeEach, describe, expect, it, vi } from 'vitest';

const state = vi.hoisted(() => ({ calls: [] as { method: string; args: unknown[] }[], total: 1298 }));
vi.mock('@tanstack/react-start', () => ({ createServerFn: () => {
  const builder = {
    inputValidator: (_validator: unknown) => builder,
    handler: (handler: (input: { data: any }) => unknown) => (input: { data: any }) => handler(input),
  };
  return builder;
} }));
vi.mock('./supermarket.server', () => ({
  supermarketStore: async () => ({ id: 'house-store' }),
  PRODUCT_COLUMNS: 'public-product-fields',
  supermarketImages: async (_sb: unknown, rows: unknown[]) => rows,
  supermarketClient: () => ({ from: (table: string) => {
    state.calls.push({ method: 'from', args: [table] });
    const query: any = {};
    for (const method of ['select', 'eq', 'gt', 'in', 'or', 'order']) {
      query[method] = (...args: unknown[]) => { state.calls.push({ method, args }); return query; };
    }
    query.range = async (from: number, to: number) => {
      state.calls.push({ method: 'range', args: [from, to] });
      return { data: Array.from({ length: Math.min(20, Math.max(0, state.total - from)) }, (_, i) => ({ id: String(from + i), precio: 3.75 })), count: state.total, error: null };
    };
    return query;
  } }),
}));
import { getSupermarketProducts } from './supermarket.functions';

describe('incremental supermarket reads', () => {
  beforeEach(() => { state.calls = []; state.total = 1298; });
  it('reads only the first page, scoped to the house store and available products', async () => {
    const result = await getSupermarketProducts({ data: { offset: 0 } });
    expect(result.products).toHaveLength(20);
    expect(result.total).toBe(1298);
    expect(result.next).toBe(20);
    expect(state.calls).toContainEqual({ method: 'eq', args: ['business_id', 'house-store'] });
    expect(state.calls).toContainEqual({ method: 'eq', args: ['disponible', true] });
    expect(state.calls).toContainEqual({ method: 'range', args: [0, 19] });
  });
  it('preserves ordering and reaches the last page without skipping items', async () => {
    const result = await getSupermarketProducts({ data: { offset: 1280 } });
    expect(result.products).toHaveLength(18);
    expect(result.products.at(-1)?.id).toBe('1297');
    expect(result.next).toBeNull();
    expect(state.calls.filter(c => c.method === 'order').map(c => c.args)).toEqual([['orden'], ['id']]);
  });
  it('sends category, subcategory and bilingual search to the server, not the already loaded subset', async () => {
    await getSupermarketProducts({ data: { offset: 0, category: 'category-id', subcategory: 'Arena para gatos', search: 'Goya' } });
    expect(state.calls).toContainEqual({ method: 'eq', args: ['category_id', 'category-id'] });
    expect(state.calls).toContainEqual({ method: 'eq', args: ['subcategoria', 'Arena para gatos'] });
    expect(state.calls).toContainEqual({ method: 'or', args: ['nombre.ilike."%Goya%",nombre_en.ilike."%Goya%"'] });
  });
});
