import { createClient } from '@supabase/supabase-js';
import { getRequestHost } from '@tanstack/react-start/server';
import { HOUSE_STORE_SLUG } from './house-store-rules';
import type { Database } from '@/integrations/supabase/types';

type CatalogProduct = Omit<Database['public']['Tables']['store_products']['Row'], 'created_at' | 'updated_at' | 'codigo_barras' | 'codigos_barras' | 'foto_original_url'> & { imagenUrl: string | null };

export function supermarketClient() {
  const key = process.env['SUPABASE_PUBLISHABLE_KEY'];
  const url = process.env['SUPABASE_URL'];
  if (!key || !url) throw new Error('Catálogo no disponible.');
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { fetch: (input, init) => {
      const headers = new Headers(init?.headers);
      if (key.startsWith('sb_') && headers.get('Authorization') === `Bearer ${key}`) headers.delete('Authorization');
      headers.set('apikey', key);
      return fetch(input, { ...init, headers });
    } },
  });
}

export async function supermarketStore(sb: ReturnType<typeof supermarketClient>) {
  const { data, error } = await sb.from('approved_businesses_public')
    .select('id, slug, business_name, stripe_environment')
    .eq('slug', HOUSE_STORE_SLUG).eq('status', 'aprobado').eq('activo', true).maybeSingle();
  if (error) throw error;
  if (!data) return null;
  const { paymentsEnvironmentForHost } = await import('./stripe.server');
  if (data.stripe_environment && data.stripe_environment !== paymentsEnvironmentForHost(getRequestHost())) return null;
  return data as { id: string; slug: string; business_name: string; stripe_environment: string | null };
}

// Only commercial fields needed by existing product cards and StoreCartBar.
export const PRODUCT_COLUMNS = 'id,business_id,category_id,nombre,nombre_en,descripcion,descripcion_en,precio,precio_anterior,peso_lb,peso_kg,vendido_por_lb,unidad,disponible,imagen_url,subcategoria,tamano,foto_credito,foto_licencia,foto_origen_url,foto_fondo_editado,is_cold,requires_safe_return,stock,orden';

export async function supermarketImages(sb: ReturnType<typeof supermarketClient>, products: any[]): Promise<CatalogProduct[]> {
  const external = (path: unknown): path is string => typeof path === 'string' && (/^https?:\/\//i.test(path) || path.startsWith('/'));
  const paths = [...new Set(products.map(p => p.imagen_url).filter((p): p is string => typeof p === 'string' && !!p && !external(p)))];
  const urls = new Map<string, string>();
  if (paths.length) {
    const { data, error } = await sb.storage.from('store-media').createSignedUrls(paths, 3600);
    if (error) throw error;
    for (const item of data ?? []) if (item.path && item.signedUrl) urls.set(item.path, item.signedUrl);
  }
  return products.map(p => ({ ...p, imagenUrl: external(p.imagen_url) ? p.imagen_url : (urls.get(p.imagen_url) ?? null) }));
}
