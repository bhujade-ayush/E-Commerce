// The AI shopping assistant.
//
// How it works:
//  1. The chat history is sent to Claude together with a list of "tools" it may use.
//  2. Claude decides which tool to call (e.g. search_products); this server runs it
//     against the real catalogue or database and sends the result back.
//  3. That repeats until Claude calls `reply`, a tool whose input is exactly the
//     shape the chat panel knows how to draw (text, product cards, a table…).
//
// The API key stays on this server. The browser only ever talks to /api/assistant.
import Anthropic from '@anthropic-ai/sdk';
import { config } from '../config.js';
import { HttpError } from '../lib/httpError.js';
import { getCatalog, searchCatalog, STORE_CATEGORIES } from '../lib/catalog.js';
import { PRICING } from '../lib/pricing.js';
import { toOrderCard } from '../lib/orderCard.js';
import { Order } from '../models/Order.js';

const client = config.anthropicApiKey ? new Anthropic({ apiKey: config.anthropicApiKey }) : null;
const MAX_TOOL_ROUNDS = 6;

const SYSTEM_PROMPT = `You are the shopping assistant for Storefront, an Indian online fashion store selling ${STORE_CATEGORIES.join(', ').toLowerCase()}.

How to help:
- Find products with search_products (and get_product for details) before recommending anything. Only recommend products those tools returned, and refer to them by their real names and prices. Never invent products, prices, stock or features.
- Prices are in Indian rupees (₹). "original_price" is the price before a sale discount.
- For order questions, use get_my_orders. If it says the shopper isn't signed in, ask them to sign in first.
- Store policies: free standard delivery on orders over ₹${PRICING.freeDeliveryThreshold} (otherwise ₹${PRICING.standardFee}); express delivery ₹${PRICING.expressFee}, 1–2 days; free returns within 30 days; payment by UPI, card, net banking or cash on delivery.
- If you can't help with something (e.g. changing a shipped order), say so and suggest contacting support, available 9am–9pm.
- Stay on shopping topics. Politely decline unrelated requests.

How to answer:
- Always finish by calling the reply tool. Never answer in plain text.
- Keep "text" short and friendly: 1–3 sentences. Let product cards, lists and tables carry the detail.
- Show at most 4 products. Use "compare" only when comparing 2–3 specific products.
- Offer up to 3 short follow-up "chips" the shopper is likely to tap next.`;

const TOOLS = [
  {
    name: 'search_products',
    description: 'Search the store catalogue. Returns up to 8 matching products, best-rated first. Every word in "query" must appear in the product name, category or description, so use one or two simple keywords (e.g. "shirt", "leather bag").',
    input_schema: {
      type: 'object',
      properties: {
        query: { type: 'string', description: 'Keywords; may be empty to browse with filters only.' },
        category: { type: 'string', enum: STORE_CATEGORIES },
        max_price: { type: 'number', description: 'Maximum price in rupees.' },
        on_sale: { type: 'boolean', description: 'Only products currently discounted.' },
        limit: { type: 'integer', minimum: 1, maximum: 8 },
      },
    },
  },
  {
    name: 'get_product',
    description: 'Full details of one product by id, including its description, rating and stock.',
    input_schema: {
      type: 'object',
      properties: { id: { type: 'string' } },
      required: ['id'],
    },
  },
  {
    name: 'get_my_orders',
    description: 'The signed-in shopper’s 5 most recent orders with their status. Returns an error if nobody is signed in.',
    input_schema: { type: 'object', properties: {} },
  },
  {
    name: 'reply',
    description: 'Send the final answer to the shopper. Call this exactly once, at the end.',
    input_schema: {
      type: 'object',
      properties: {
        text: { type: 'string', description: 'The message, 1–3 sentences.' },
        product_ids: { type: 'array', items: { type: 'string' }, maxItems: 4, description: 'Products to show as cards with an Add to cart button.' },
        list: { type: 'array', items: { type: 'string' }, maxItems: 8, description: 'Short bullet points, e.g. a size guide.' },
        compare: {
          type: 'object',
          description: 'A comparison table.',
          properties: {
            columns: { type: 'array', items: { type: 'string' }, description: 'First column header is usually empty, then one per product.' },
            rows: { type: 'array', items: { type: 'array', items: { type: 'string' } }, description: 'Each row: feature name, then one value per product.' },
          },
          required: ['columns', 'rows'],
        },
        order_id: { type: 'string', description: 'An order number from get_my_orders to show as a tracking card.' },
        chips: { type: 'array', items: { type: 'string' }, maxItems: 3, description: 'Suggested follow-up questions, each under 40 characters.' },
      },
      required: ['text'],
    },
  },
];

// ── Tools: run against the real catalogue and database ──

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
        items: o.items.map((i) => `${i.name} × ${i.qty}`),
      })),
    };
  }

  return { error: `Unknown tool ${name}` };
}

// ── Turn the model's `reply` into the shape the chat panel expects ──

const strings = (value, max, maxLength) =>
  Array.isArray(value) ? value.filter((s) => typeof s === 'string' && s.trim()).map((s) => s.trim().slice(0, maxLength)).slice(0, max) : [];

async function buildReply(input, user) {
  const { byId } = await getCatalog();
  const reply = { text: String(input.text || '').trim() || 'Here you go.' };

  const productIds = strings(input.product_ids, 4, 20).filter((id) => byId.has(id)); // drop anything made up
  if (productIds.length) reply.productIds = productIds;

  const list = strings(input.list, 8, 160);
  if (list.length) reply.list = list;

  const columns = strings(input.compare?.columns, 4, 40);
  const rows = Array.isArray(input.compare?.rows) ? input.compare.rows.map((r) => strings(r, 4, 60)).filter((r) => r.length >= 2).slice(0, 8) : [];
  if (columns.length >= 2 && rows.length) reply.compare = { columns, rows };

  if (input.order_id && user) {
    const order = await Order.findOne({ orderNumber: String(input.order_id), user: user._id });
    if (order) reply.order = toOrderCard(order);
  }

  const chips = strings(input.chips, 3, 60);
  if (chips.length) reply.chips = chips;

  return reply;
}

/** The API needs user/assistant turns in order, starting with the shopper. */
function toApiMessages(history) {
  const messages = [];
  for (const { role, text } of history.slice(-12)) {
    if (!messages.length && role !== 'user') continue; // drop the greeting at the start
    const last = messages[messages.length - 1];
    if (last?.role === role) last.content += `\n\n${text}`;
    else messages.push({ role, content: text });
  }
  return messages;
}

/** POST /api/assistant  { messages: [{ role: 'user' | 'assistant', text }] } */
export async function chat(req, res) {
  if (!client) throw new HttpError(503, 'The assistant isn’t configured on the server.');

  const messages = toApiMessages(req.body.messages);

  try {
    for (let round = 0; round < MAX_TOOL_ROUNDS; round++) {
      const response = await client.messages.create({
        model: config.anthropicModel,
        max_tokens: 1024,
        system: SYSTEM_PROMPT,
        tools: TOOLS,
        tool_choice: { type: 'any' }, // must use a tool every turn, so it always ends with `reply`
        messages,
      });

      const toolCalls = response.content.filter((block) => block.type === 'tool_use');
      const final = toolCalls.find((call) => call.name === 'reply');
      if (final) return res.json(await buildReply(final.input, req.user));

      if (!toolCalls.length) {
        const text = response.content.filter((b) => b.type === 'text').map((b) => b.text).join('\n').trim();
        return res.json({ text: text || 'Sorry, I didn’t catch that. Could you say it another way?' });
      }

      // Run the requested tools and hand the results back for the next round.
      messages.push({ role: 'assistant', content: response.content });
      const results = await Promise.all(
        toolCalls.map(async (call) => ({
          type: 'tool_result',
          tool_use_id: call.id,
          content: JSON.stringify(await runTool(call.name, call.input ?? {}, req.user)),
        })),
      );
      messages.push({ role: 'user', content: results });
    }
    res.json({ text: 'Sorry, that took me too long. Could you ask in a simpler way?' });
  } catch (err) {
    if (err instanceof HttpError) throw err;
    if (err?.status === 401 || err?.status === 403) {
      console.error('Anthropic API key rejected:', err.message);
      throw new HttpError(503, 'The assistant isn’t configured correctly on the server.');
    }
    if (err?.status === 429 || err?.status === 529) {
      throw new HttpError(503, 'The assistant is busy right now. Please try again in a minute.');
    }
    console.error('Assistant error:', err);
    throw new HttpError(502, 'The assistant ran into a problem. Please try again.');
  }
}
