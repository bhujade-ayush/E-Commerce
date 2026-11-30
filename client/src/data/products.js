// Sample catalogue. Replace with data from your backend / API.
// `tint` is the placeholder image colour until real photos are added.

const CATEGORY_MAP = {
  'mens-shirts': 'Clothing', 'tops': 'Clothing', 'womens-dresses': 'Clothing',
  'mens-shoes': 'Footwear', 'womens-shoes': 'Footwear',
  'womens-bags': 'Accessories', 'mens-watches': 'Accessories', 'sunglasses': 'Accessories',
  'home-decoration': 'Home', 'kitchen-accessories': 'Home',
};

export const CATEGORIES = ['Clothing', 'Footwear', 'Accessories', 'Home'];

function mapProduct(p){
  const price = Math.round(p.price * 85);

  return{
    id: String(p.id),
    name: p.title,
    description: p.description,
    category: CATEGORY_MAP[p.category],
    price,
    was: p.discountPercentage > 10 ? Math.round(price / (1-p.discountPercentage/100)) : undefined,
    image: p.thumbnail,
    images: p.images,
    tint: "#F5F5F2",
    rating: p.rating,
    stock: p.stock,
  }
}

export async function fetchProducts(){
  const res = await fetch('https://dummyjson.com/products?limit=0');
  if(!res.ok) throw new Error(`Unable to load products (${res.status})`)
  const data = await res.json();
  const list = data.products.filter((p) => CATEGORY_MAP[p.category]).map(mapProduct);
  const top8 = [...list].sort((a, b) => b.rating - a.rating).splice(0,8).map((p) => p.id);
  return list.map((p) => ({...p, popular: top8.includes(p.id)}));
}

// Shared options used on the product page (per-product in a real catalogue).

export const SIZES_BY_CATEGORY = {
  Clothing: [ { label: 'XS', soldOut: true }, { label: 'S' }, { label: 'M' }, { label: 'L' }, { label: 'XL' }, ],
  Footwear: [ { label: 'UK 6', soldOut: true }, { label: 'UK 7' }, { label: 'UK 8' }, { label: 'UK 9' }, { label: 'UK 10' }, ],
};

export const FREE_DELIVERY_THRESHOLD = 999;
export const STANDARD_DELIVERY_FEE = 79;

export function getProduct(id) {
  return products.find((p) => p.id === id);
}

export function discountPercent(product) {
  return product.was ? Math.round((1 - product.price / product.was) * 100) : 0;
}

/** Simple keyword search: every word must appear in the name or category. */
export function searchProducts(list, query) {
  const words = query.toLowerCase().split(/[\s,]+/).filter(Boolean);
  if (words.length === 0) return list;
  return list.filter((p) => {
    const haystack = `${p.name} ${p.category}`.toLowerCase();
    return words.every((w) => haystack.includes(w));
  });
}

export const SEARCH_TERMS = [
  'shirt', 'check shirt', 'short sleeve', 'dress',
  'shoes', 'sneakers', 'heel', 'watch', 'bag', 'sunglasses',
  'clothing', 'footwear', 'accessories',
];
export const POPULAR_SEARCHES = ['shirt', 'shoes', 'watch', 'bag'];
