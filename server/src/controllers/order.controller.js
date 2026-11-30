import crypto from 'node:crypto';
import mongoose from 'mongoose';
import { Order } from '../models/Order.js';
import { getCatalog } from '../lib/catalog.js';
import { priceOrder } from '../lib/pricing.js';
import { HttpError } from '../lib/httpError.js';

function makeOrderNumber() {
  const time = Date.now().toString(36).toUpperCase().slice(-6);
  const random = crypto.randomBytes(2).toString('hex').toUpperCase();
  return `SF-${time}${random}`;
}

export async function createOrder(req, res) {
  const { items, shipping, payment, promoCode, contact, address } = req.body;
  const { byId } = await getCatalog();

  const lines = items.map(({ productId, variant, qty }) => {
    const product = byId.get(productId);
    if (!product) throw new HttpError(400, 'One of the products in your cart is no longer available. Please remove it and try again.');
    if (product.stock === 0) throw new HttpError(409, `Sorry, ${product.name} is out of stock.`);
    return {
      productId,
      name: product.name,
      image: product.image,
      variant,
      unitPrice: product.price,
      qty,
      lineTotal: product.price * qty,
    };
  });

  const totals = priceOrder(lines, { shipping, promoCode });
  if (!totals.promoValid) {
    throw new HttpError(400, 'That promo code isn’t valid.', { fields: { promoCode: 'That promo code isn’t valid.' } });
  }

  const order = await Order.create({
    orderNumber: makeOrderNumber(),
    user: req.user._id,
    items: lines,
    contact,
    address,
    shipping,
    payment,
    subtotal: totals.subtotal,
    deliveryFee: totals.deliveryFee,
    discount: totals.discount,
    promoCode: totals.promoCode,
    total: totals.total,
  });

  res.status(201).json({ order });
}

export async function listOrders(req, res) {
  const orders = await Order.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(50);
  res.json({ orders });
}

export async function getOrder(req, res) {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) throw new HttpError(404, 'Order not found.');
  const order = await Order.findOne({ _id: id, user: req.user._id });
  if (!order) throw new HttpError(404, 'Order not found.');
  res.json({ order });
}
