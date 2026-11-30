
import { GoogleGenAI, FunctionCallingConfigMode, Type } from '@google/genai';
import { config } from '../config.js';
import { HttpError } from '../lib/httpError.js';
import { getCatalog, searchCatalog, STORE_CATEGORIES } from '../lib/catalog.js';
import { PRICING } from '../lib/pricing.js';
import { toOrderCard } from '../lib/orderCard.js';
import { Order } from '../models/Order.js';

const ai = config.geminiApiKey ? new GoogleGenAI({ apiKey: config.geminiApiKey }) : null;
const MAX_TOOL_ROUNDS = 6;

const SYSTEM_PROMPT = `You are the shopping assistant for Storefront, an Indian online fashion store selling ${STORE_CATEGORIES.join(', ').toLowerCase()}.

How to help:
- Find products with search_products (and get_product for details) before recommending anything. Only recommend products those functions returned, and refer to them by their real names and prices. Never invent products, prices, stock or features.
- Prices are in Indian rupees (₹). "original_price" is the price before a sale discount.
- For order questions, use get_my_orders. If it says the shopper isn't signed in, ask them to sign in first.
- Store policies: free standard delivery on orders over ₹${PRICING.freeDeliveryThreshold} (otherwise ₹${PRICING.standardFee}); express delivery ₹${PRICING.expressFee}, 1–2 days; free returns within 30 days; payment by UPI, card, net banking or cash on delivery.
- If you can't help with something (e.g. changing a shipped order), say so and suggest contacting support, available 9am-9pm.
- Stay on shopping topics. Politely decline unrelated requests.

How to answer:
- Always finish by calling the reply function. Never answer in plain text.
- Keep "text" short and friendly: 1-3 sentences. Let product cards, lists and tables carry the detail.
- Show at most 4 products. Use "compare" only when comparing 2-3 specific products.
- Offer up to 3 short follow-up "chips" the shopper is likely to tap next.`;

const FUNCTIONS = [
  {
    name: 'search_products',
    description:
      'Search the store catalogue. Returns up to 8 matching products, best-rated first. Every word in "query" must appear in the product name, category or description, so use one or two simple keywords (e.g. "shirt", "leather bag").',
    parameters: {
      type: Type.OBJECT,
      properties: {
        query: { type: Type.STRING, description: 'Keywords; may be empty to browse with filters only.' },
        category: { type: Type.STRING, enum: STORE_CATEGORIES },
        max_price: { type: Type.NUMBER, description: 'Maximum price in rupees.' },
        on_sale: { type: Type.BOOLEAN, description: 'Only products currently discounted.' },
        limit: { type: Type.INTEGER, description: 'How many results, 1 to 8.' },
      },
    },
  },
  {
    name: 'get_product',
    description: 'Full details of one product by id, including its description, rating and stock.',
    parameters: {
      type: Type.OBJECT,
      properties: { id: { type: Type.STRING } },
      required: ['id'],
    },
  },
  {

    name: 'get_my_orders',
    description: 'The signed-in shopper\'s 5 most recent orders with their status. Returns an error if nobody is signed in.',
  },
  {
    name: 'reply',
    description: 'Send the final answer to the shopper. Call this exactly once, at the end.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        text: { type: Type.STRING, description: 'The message, 1-3 sentences.' },
        product_ids: { type: Type.ARRAY, items: { type: Type.STRING }, description: 'Up to 4 products to show as cards with an Add to cart button.' },
        list: { type: Type.ARRAY, items: { type: Type.STRING }, description: 'Short bullet points, e.g. a size guide.' },
        compare: {
          type: Type.OBJECT,
          description: 'A comparison table.',
          properties: {
            columns: { type: Type.ARRAY, items: { type: Type.STRING }, description: 'First column header is usually empty, then one per product.' },
            rows: {
              type: Type.ARRAY,
              items: { type: Type.ARRAY, items: { type: Type.STRING } },
              description: 'Each row: feature name, then one value per product.',
            },
          },
          required: ['columns', 'rows'],
        },
        order_id: { type: Type.STRING, description: 'An order number from get_my_orders to show as a tracking card.' },
        chips: { type: Type.ARRAY, items: { type: Type.STRING }, description: 'Up to 3 suggested follow-up questions, each under 40 characters.' },
      },
      required: ['text'],
    },
  },
];


const forModel = (p) => ({
  id: p.id,
  name: p.name,
  category: p.category,
  price: p.price,
  original_price: p.was ?? null,
  on_sale: Boolean(p.was),
  rating: p.rating,
  in_stock: p.stock > 0,
});

async function runTool(name, input, user) {
  const { products, byId } = await getCatalog();

  if (name === 'search_products') {
    const found = searchCatalog(products, {
      query: input.query,
      category: input.category,
      maxPrice: input.max_price,
      onSale: input.on_sale,
      limit: input.limit,
    });
    return found.length ? { products: found.map(forModel) } : { products: [], note: 'No matches. Try a simpler or different keyword.' };
  }

  if (name === 'get_product') {
    const p = byId.get(String(input.id));
    return p ? { ...forModel(p), description: p.description, stock: p.stock } : { error: 'not_found' };
  }

  if (name === 'get_my_orders') {
    if (!user) return { error: 'not_signed_in' };
    const orders = await Order.find({ user: user._id }).sort({ createdAt: -1 }).limit(5);
    return {
      orders: orders.map((o) => ({
        order_id: o.orderNumber,
        placed_at: o.createdAt.toISOString().slice(0, 10),
        status: o.status,
        total: o.total,
        items: o.items.map((i) => `${i.name} x ${i.qty}`),
      })),
    };
  }

  return { error: `Unknown function ${name}` };
}

const strings = (value, max, maxLength) =>
  Array.isArray(value) ? value.filter((s) => typeof s === 'string' && s.trim()).map((s) => s.trim().slice(0, maxLength)).slice(0, max) : [];

const cells = (value, max, maxLength) =>
  Array.isArray(value) ? value.slice(0, max).map((s) => (typeof s === 'string' ? s.trim().slice(0, maxLength) : String(s ?? ''))) : [];

async function buildReply(input, user) {
  const { byId } = await getCatalog();
  const reply = { text: String(input.text || '').trim() || 'Here you go.' };

  const productIds = strings(input.product_ids, 4, 20).filter((id) => byId.has(id));
  if (productIds.length) reply.productIds = productIds;

  const list = strings(input.list, 8, 160);
  if (list.length) reply.list = list;

  const columns = cells(input.compare?.columns, 4, 40);
  const rows = Array.isArray(input.compare?.rows)
    ? input.compare.rows.map((r) => cells(r, 4, 60)).filter((r) => r.length === columns.length && r[0]).slice(0, 8)
    : [];
  if (columns.length >= 2 && rows.length) reply.compare = { columns, rows };

  if (input.order_id && user) {
    const order = await Order.findOne({ orderNumber: String(input.order_id), user: user._id });
    if (order) reply.order = toOrderCard(order);
  }

  const chips = strings(input.chips, 3, 60);
  if (chips.length) reply.chips = chips;

  return reply;
}

function toContents(history) {
  const contents = [];
  for (const { role, text } of history.slice(-12)) {
    const geminiRole = role === 'assistant' ? 'model' : 'user';
    if (!contents.length && geminiRole !== 'user') continue; // drop the greeting at the start
    const last = contents[contents.length - 1];
    if (last?.role === geminiRole) last.parts[0].text += `\n\n${text}`;
    else contents.push({ role: geminiRole, parts: [{ text }] });
  }
  return contents;
}

export async function chat(req, res) {
  if (!ai) throw new HttpError(503, 'The assistant isn\'t configured on the server.');

  const contents = toContents(req.body.messages);
  const requestConfig = {
    systemInstruction: SYSTEM_PROMPT,
    tools: [{ functionDeclarations: FUNCTIONS }],
    toolConfig: { functionCallingConfig: { mode: FunctionCallingConfigMode.ANY } },
  };

  try {
    for (let round = 0; round < MAX_TOOL_ROUNDS; round++) {
      const response = await ai.models.generateContent({ model: config.geminiModel, contents, config: requestConfig });

      const calls = response.functionCalls ?? [];
      const final = calls.find((call) => call.name === 'reply');
      if (final) return res.json(await buildReply(final.args ?? {}, req.user));

      if (!calls.length) {
        const text = (response.text ?? '').trim();
        return res.json({ text: text || 'Sorry, I didn\'t catch that. Could you say it another way?' });
      }

      contents.push(response.candidates[0].content);

      const parts = await Promise.all(
        calls.map(async (call) => ({
          functionResponse: {
            name: call.name,
            response: await runTool(call.name, call.args ?? {}, req.user),
            ...(call.id && { id: call.id }),
          },
        })),
      );
      contents.push({ role: 'user', parts });
    }
    res.json({ text: 'Sorry, that took me too long. Could you ask in a simpler way?' });
  } catch (err) {
    if (err instanceof HttpError) throw err;
    const status = err?.status ?? err?.code;
    const message = String(err?.message ?? '');

    if (status === 401 || status === 403 || /api key/i.test(message)) {
      console.error('Gemini API key rejected:', message);
      throw new HttpError(503, 'The assistant isn\'t configured correctly on the server.');
    }
    if (status === 429 || status === 503) {
      console.warn('Gemini unavailable or over quota:', message);
      throw new HttpError(503, 'The assistant is busy right now. Please try again in a minute.');
    }
    console.error('Assistant error:', err);
    throw new HttpError(502, 'The assistant ran into a problem. Please try again.');
  }
}
