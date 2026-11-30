import mongoose from 'mongoose';

// Each item is a snapshot of the product at the moment of purchase, so an old
// order still shows what was paid even if the product's price or name changes later.
const orderItemSchema = new mongoose.Schema(
  {
    productId: { type: String, required: true },
    name: { type: String, required: true },
    image: String,
    variant: { type: String, default: 'Standard' },
    unitPrice: { type: Number, required: true },
    qty: { type: Number, required: true, min: 1 },
    lineTotal: { type: Number, required: true },
  },
  { _id: false },
);

export const ORDER_STATUSES = ['placed', 'shipped', 'out_for_delivery', 'delivered', 'cancelled'];

const orderSchema = new mongoose.Schema(
  {
    orderNumber: { type: String, required: true, unique: true }, // shown to shoppers, e.g. SF-M3K9QZ7A
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    items: { type: [orderItemSchema], validate: (v) => v.length > 0 },

    contact: { email: String, phone: String },
    address: { name: String, line1: String, city: String, state: String, pin: String },
    shipping: { type: String, enum: ['standard', 'express'], required: true },
    // Only the method is stored. Card numbers must never reach this server:
    // a payment gateway (Razorpay, Stripe…) handles those directly.
    payment: { type: String, enum: ['upi', 'card', 'net', 'cod'], required: true },

    subtotal: { type: Number, required: true },
    deliveryFee: { type: Number, required: true },
    discount: { type: Number, default: 0 },
    promoCode: String,
    total: { type: Number, required: true },

    status: { type: String, enum: ORDER_STATUSES, default: 'placed' },
  },
  { timestamps: true },
);

orderSchema.set('toJSON', {
  transform(_doc, ret) {
    ret.id = ret._id.toString();
    delete ret._id;
    delete ret.__v;
    delete ret.user;
    return ret;
  },
});

export const Order = mongoose.model('Order', orderSchema);
