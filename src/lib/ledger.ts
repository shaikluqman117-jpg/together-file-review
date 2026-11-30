import type { TxType } from "./parser";

export interface LedgerTx { type: TxType; amount: number; customer: string; date: string; note: string }

/** All entries for one customer (case-insensitive), newest first, with running udhaar balance. */
export function customerHistory<T extends LedgerTx>(txs: T[], name: string) {
  const key = name.trim().toLowerCase();
  const mine = txs.filter((t) => t.customer.trim().toLowerCase() === key).sort((a, b) => a.date.localeCompare(b.date));
  let bal = 0;
  const rows = mine.map((t) => {
    bal += t.type === "credit_given" ? t.amount : t.type === "repayment" ? -t.amount : 0;
    return { ...t, balance: bal };
  });
  return { rows: rows.reverse(), balance: bal };
}

/** UPI collect link; amount in rupees. */
export function upiLink(upiId: string, payee: string, amount: number) {
  const p = new URLSearchParams({ pa: upiId, pn: payee, am: amount.toFixed(2), cu: "INR", tn: "Udhaar payment" });
  return `upi://pay?${p.toString()}`;
}

/** Digits only, adds India code 91 for 10-digit numbers. */
export function waNumber(phone: string) {
  const d = phone.replace(/\D/g, "");
  return d.length === 10 ? `91${d}` : d;
}

export function reminderMessage(customer: string, amount: number, shop: string, upiId?: string) {
  let msg = `Namaste ${customer}, a friendly reminder from ${shop}: your pending udhaar is ₹${amount.toLocaleString("en-IN")}. Please pay at your earliest convenience.`;
  if (upiId) msg += `\nPay by UPI: ${upiLink(upiId, shop, amount)}\nUPI ID: ${upiId}`;
  return msg + "\nThank you!";
}

export type VoiceCommand =
  | { kind: "remind"; customer: string }
  | { kind: "ledger"; customer: string }
  | { kind: "stock_check"; item: string }
  | null;

/** Voice commands that don't create an entry: reminders, ledger lookup, stock check. */
export function detectCommand(text: string): VoiceCommand {
  const t = text.trim();
  let m = t.match(/(?:remind|reminder\s+(?:to|for)?|send reminder\s+(?:to)?)\s*([A-Za-z\u0B80-\u0BFF]+)/i);
  if (m) return { kind: "remind", customer: m[1]! };
  m = t.match(/(?:show|open)\s+([A-Za-z\u0B80-\u0BFF]+?)(?:'s)?\s+(?:ledger|account|history|khata)/i)
    ?? t.match(/(?:ledger|history|khata)\s+(?:of|for)\s+([A-Za-z\u0B80-\u0BFF]+)/i);
  if (m) return { kind: "ledger", customer: m[1]! };
  m = t.match(/(?:how much|check|kitna)\s+([a-z]+)\s+(?:is\s+)?(?:left|in stock|stock|available)/i)
    ?? t.match(/(?:check|stock of)\s+(?:stock\s+(?:of\s+)?)?([a-z]+)$/i);
  if (m) return { kind: "stock_check", item: m[1]!.toLowerCase() };
  return null;
}
