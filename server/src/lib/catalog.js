import { HttpError } from './httpError.js';

const SOURCE_URL = 'https://dummyjson.com/products?limit=0';
const CACHE_MS = 30 * 60 * 1000;
const USD_TO_INR = 85;
const SALE_THRESHOLD = 10;  

export const CATEGORY_MAP = {
  'mens-shirts': 'Clothing',
  'tops': 'Clothing',
  'womens-dresses': 'Clothing',
  'mens-shoes': 'Footwear',
  'womens-shoes': 'Footwear',
  'womens-bags': 'Accessories',
  'mens-watches': 'Accessories',
  'sunglasses': 'Accessories',
  'home-decoration': 'Home', 
  'kitchen-accessories': 'Home',
};
export const STORE_CATEGORIES = [...new Set(Object.values(CATEGORY_MAP))];

export function mapProduct(p) {
  const original = Math.round(p.price * USD_TO_INR);
  const onSale = p.discountPercentage > SALE_THRESHOLD;
  return {
    id: String(p.id),
    name: p.title,
    category: CATEGORY_MAP[p.category],
    price: onSale ? Math.round(original * (1 - p.discountPercentage / 100)) : original,
    was: onSale ? original : undefined,
    image: p.thumbnail,
    images: p.images,
    description: p.description,
    rating: p.rating,
    tint: "#F5F5F2",
    stock: p.stock,
  };
}

let cache = null; 
let loading = null; 

async function download() {
  const res = await fetch(SOURCE_URL, { signal: AbortSignal.timeout(10_000) });
  if (!res.ok) throw new Error(`DummyJSON replied ${res.status}`);
  const data = await res.json();
  const products = data.products.filter((p) => CATEGORY_MAP[p.category]).map(mapProduct);
  cache = { loadedAt: Date.now(), products, byId: new Map(products.map((p) => [p.id, p])) };
  return cache;
}

export async function getCatalog() {
  if (cache && Date.now() - cache.loadedAt < CACHE_MS) return cache;
  loading ??= download().finally(() => {
    loading = null;
  });
  try {
    return await loading;
  } catch (err) {
    if (cache) {
      console.warn('Using cached catalogue; refresh failed:', err.message);
      return cache;
    }
    console.error('Could not load the catalogue:', err.message);
    throw new HttpError(503, 'Products are unavailable right now. Please try again shortly.');
  }
}

export function searchCatalog(products, { query = '', category, maxPrice, onSale, limit = 6 } = {}) {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  return products
    .filter((p) => {
      const text = `${p.name} ${p.category} ${p.description}`.toLowerCase();
      return (
        words.every((w) => text.includes(w)) &&
        (!category || p.category === category) &&
        (maxPrice == null || p.price <= maxPrice) &&
        (!onSale || Boolean(p.was))
      );
    })
    .sort((a, b) => b.rating - a.rating)
    .slice(0, Math.min(Math.max(limit, 1), 8));
}
