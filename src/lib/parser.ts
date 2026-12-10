export type TxType = "sale" | "expense" | "credit_given" | "repayment" | "stock_in";

export interface ParsedTx {
  type: TxType | null;
  amount: number | null;
  customer: string;
  note: string;
  transcript: string;
  item: string;
  qty: number | null;
  unit: string;
}

const UNITS = "kg|kgs|g|gm|grams?|litres?|liters?|l|ltr|ml|pcs|pieces?|packets?|packs?|dozen|bags?|bottles?|boxes?";

/** "2 kg rice", "10 packets of biscuits" → item, qty, unit. */
export function detectItem(text: string): { item: string; qty: number | null; unit: string } {
  const m = text.toLowerCase().match(new RegExp(`(\\d+(?:\\.\\d+)?)\\s*(${UNITS})\\s+(?:of\\s+)?([a-z]+)`));
  if (m) return { qty: parseFloat(m[1]!), unit: m[2]!, item: m[3]! };
  return { item: "", qty: null, unit: "" };
}

const TAMIL_NUMS: Record<string, number> = {
  "ஒன்று": 1, "இரண்டு": 2, "மூன்று": 3, "நான்கு": 4, "ஐந்து": 5,
  "பத்து": 10, "நூறு": 100, "ஐநூறு": 500, "ஆயிரம்": 1000,
};

/** Parse Indian-style amounts: "1,25,000", "1.5 lakh", "2k". */
export function parseAmount(text: string): number | null {
  const t = text.toLowerCase();
  const lakh = t.match(/(\d+(?:\.\d+)?)\s*(lakh|lac)/);
  if (lakh) return Math.round(parseFloat(lakh[1]!) * 100000);
  const k = t.match(/(\d+(?:\.\d+)?)\s*k\b/);
  if (k) return Math.round(parseFloat(k[1]!) * 1000);
  // Prefer a number tied to a currency word.
  const cur =
    t.match(/(?:₹|rs\.?|inr)\s*([\d,]+(?:\.\d+)?)/) ??
    t.match(/([\d,]+(?:\.\d+)?)\s*(?:rupees?|rs\b|ரூபாய்)/);
  if (cur) return parseFloat(cur[1]!.replace(/,/g, ""));
  const nums = [...t.matchAll(/[\d,]*\d(?:\.\d+)?/g)].map((m) => parseFloat(m[0].replace(/,/g, "")));
  if (nums.length) return nums[nums.length - 1]!;
  for (const [w, n] of Object.entries(TAMIL_NUMS)) if (text.includes(w)) return n;
  return null;
}

export function detectType(text: string): TxType | null {
  const t = text.toLowerCase();
  if (/(stock|restock|received|arrived|add .* to stock|purchased from|from supplier)/.test(t)) return "stock_in";
  if (/(repaid|paid back|returned|repay|settled|thirupi|kuduthutan)/.test(t)) return "repayment";
  if (/(credit|udhaar|udhar|kadan|கடன்|on loan|will pay later)/.test(t)) return "credit_given";
  if (/(expense|spent|paid for|rent|bill|salary|kharcha|selavu|செலவு)/.test(t)) return "expense";
  if (/(bought|sold|sale|purchased|vaangi|vikri|விற்)/.test(t)) return "sale";
  return null;
}

const STOP = new Set(["i", "paid", "spent", "sold", "the", "for", "rupees", "rs", "today", "credit", "expense", "sale"]);

export function detectCustomer(text: string): string {
  const m = text.match(/^\s*([A-Z\u0B80-\u0BFF][\p{L}\p{M}]+)/u);
  if (m && !STOP.has(m[1]!.toLowerCase())) return m[1]!;
  const to = text.match(/(?:to|from)\s+([A-Z][a-z]+)/);
  return to ? to[1]! : "";
}

export function parseTranscript(transcript: string): ParsedTx {
  const it = detectItem(transcript);
  // Don't mistake the quantity for the amount when no money is mentioned.
  const hasMoney = /(₹|rs\b|rs\.|rupee|inr|ரூபாய்)/i.test(transcript);
  const amount = it.qty !== null && !hasMoney ? null : parseAmount(transcript);
  return {
    ...it,
    type: detectType(transcript),
    amount,
    customer: detectCustomer(transcript),
    note: transcript.trim(),
    transcript,
  };
}

/** Outstanding credit per customer = credit given − repayments. */
export function balances(txs: { type: TxType; amount: number; customer: string }[]) {
  const map = new Map<string, number>();
  const names = new Map<string, string>();
  for (const t of txs) {
    const name = t.customer.trim();
    if (!name) continue;
    const key = name.toLowerCase();
    const display = names.get(key) ?? name;
    names.set(key, display);
    const d = t.type === "credit_given" ? t.amount : t.type === "repayment" ? -t.amount : 0;
    map.set(display, (map.get(display) ?? 0) + d);
  }
  return map;
}

export const TYPE_LABEL: Record<TxType, string> = {
  sale: "Sale",
  expense: "Expense",
  credit_given: "Credit given",
  repayment: "Repayment",
  stock_in: "Stock added",
};

export const inr = (n: number) => "₹" + n.toLocaleString("en-IN");

/** Spoken read-back so the shopkeeper can cross-check the entry. */
export function readBack(p: Pick<ParsedTx, "type" | "amount" | "customer" | "item" | "qty" | "unit">): string {
  const parts: string[] = [];
  parts.push(p.type ? TYPE_LABEL[p.type] : "Type not clear");
  if (p.qty && p.item) parts.push(`${p.qty} ${p.unit} ${p.item}`);
  if (p.amount) parts.push(`${p.amount} rupees`);
  if (p.customer) parts.push(`for ${p.customer}`);
  return parts.join(", ") + ". Is this correct?";
}
