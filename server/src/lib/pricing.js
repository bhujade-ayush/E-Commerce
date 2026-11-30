// Order totals. These rules match the frontend (CartContext and CheckoutPage).

export const PRICING = {
  freeDeliveryThreshold: 999,
  standardFee: 79,
  expressFee: 149,
};

// In a real store these would live in the database with start/end dates.
const PROMO_CODES = { SAVE10: 0.1 };

/**
 * @param lines    [{ unitPrice, qty }]
 * @param options  { shipping: 'standard' | 'express', promoCode?: string }
 */
export function priceOrder(lines, { shipping, promoCode } = {}) {
  const subtotal = lines.reduce((sum, l) => sum + l.unitPrice * l.qty, 0);

  let deliveryFee;
  if (shipping === 'express') deliveryFee = PRICING.expressFee;
  else deliveryFee = subtotal >= PRICING.freeDeliveryThreshold ? 0 : PRICING.standardFee;

  const code = promoCode?.trim().toUpperCase();
  const rate = code ? PROMO_CODES[code] : undefined;
  const discount = rate ? Math.round(subtotal * rate) : 0;

  return {
    subtotal,
    deliveryFee,
    discount,
    total: subtotal + deliveryFee - discount,
    promoCode: rate ? code : undefined,
    promoValid: !code || Boolean(rate),
  };
}
