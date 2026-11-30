// Run with: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { priceOrder } from '../src/lib/pricing.js';
import { mapProduct, searchCatalog } from '../src/lib/catalog.js';
import { toOrderCard } from '../src/lib/orderCard.js';

const line = (unitPrice, qty = 1) => ({ unitPrice, qty });

test('standard delivery costs ₹79 below ₹999 and is free from ₹999', () => {
  assert.equal(priceOrder([line(500)], { shipping: 'standard' }).deliveryFee, 79);
  assert.equal(priceOrder([line(999)], { shipping: 'standard' }).deliveryFee, 0);
  assert.equal(priceOrder([line(500, 2)], { shipping: 'standard' }).deliveryFee, 0);
});

test('express delivery is always ₹149', () => {
  assert.equal(priceOrder([line(5000)], { shipping: 'express' }).deliveryFee, 149);
});

test('SAVE10 takes 10% off the subtotal, any letter case', () => {
  const t = priceOrder([line(1899), line(899)], { shipping: 'standard', promoCode: 'save10' });
  assert.equal(t.subtotal, 2798);
  assert.equal(t.discount, 280);
  assert.equal(t.total, 2798 + 0 - 280);
  assert.equal(t.promoCode, 'SAVE10');
  assert.equal(t.promoValid, true);
});

test('an unknown promo code is flagged and gives no discount', () => {
  const t = priceOrder([line(1000)], { shipping: 'standard', promoCode: 'FREEMONEY' });
  assert.equal(t.discount, 0);
  assert.equal(t.promoValid, false);
});

test('mapProduct converts to rupees and only treats >10% discounts as a sale', () => {
  const sale = mapProduct({ id: 83, title: 'Blue & Black Check Shirt', category: 'mens-shirts', price: 29.99, discountPercentage: 15, thumbnail: 't.webp', description: 'd', rating: 4, stock: 5 });
  assert.equal(sale.id, '83');
  assert.equal(sale.category, 'Clothing');
  assert.equal(sale.was, Math.round(29.99 * 85)); // 2549
  assert.equal(sale.price, Math.round(2549 * 0.85));

  const small = mapProduct({ id: 1, title: 'X', category: 'tops', price: 10, discountPercentage: 5 });
  assert.equal(small.was, undefined);
  assert.equal(small.price, 850);
});

test('searchCatalog needs every word, filters, and sorts best-rated first', () => {
  const products = [
    { id: '1', name: 'Check Shirt', category: 'Clothing', description: 'cotton', price: 1500, rating: 3, stock: 1 },
    { id: '2', name: 'Short Sleeve Shirt', category: 'Clothing', description: 'linen', price: 900, was: 1200, rating: 4.5, stock: 1 },
    { id: '3', name: 'Leather Bag', category: 'Accessories', description: 'brown', price: 3000, rating: 5, stock: 0 },
  ];
  assert.deepEqual(searchCatalog(products, { query: 'shirt' }).map((p) => p.id), ['2', '1']);
  assert.deepEqual(searchCatalog(products, { query: 'check shirt' }).map((p) => p.id), ['1']);
  assert.deepEqual(searchCatalog(products, { maxPrice: 1000 }).map((p) => p.id), ['2']);
  assert.deepEqual(searchCatalog(products, { onSale: true }).map((p) => p.id), ['2']);
  assert.deepEqual(searchCatalog(products, { category: 'Accessories' }).map((p) => p.id), ['3']);
});

test('toOrderCard marks steps done up to the current status', () => {
  const card = toOrderCard({
    orderNumber: 'SF-TEST01',
    status: 'shipped',
    shipping: 'standard',
    total: 4096,
    createdAt: new Date('2026-11-20T10:00:00Z'),
    items: [{ qty: 1 }, { qty: 2 }],
  });
  assert.equal(card.id, 'SF-TEST01');
  assert.equal(card.summary, '3 items · ₹4,096');
  assert.deepEqual(card.steps.map((s) => s.done), [true, true, false, false]);
  assert.match(card.steps[3].when, /^Expected /);
});
