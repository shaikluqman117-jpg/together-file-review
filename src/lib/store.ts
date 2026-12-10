import { useEffect, useState } from "react";
import type { TxType } from "./parser";

export interface Tx {
  id: string;
  type: TxType;
  amount: number;
  customer: string;
  note: string;
  date: string;
  invoiceNo?: string;
  demo?: boolean;
  item?: string;
  qty?: number | null;
  unit?: string;
}

const KEY = "voice-vyapar-txs";

export function useTransactions() {
  const [txs, setTxs] = useState<Tx[]>([]);
  useEffect(() => {
    try { setTxs(JSON.parse(localStorage.getItem(KEY) ?? "[]")); } catch { /* empty */ }
  }, []);
  const save = (next: Tx[]) => { setTxs(next); localStorage.setItem(KEY, JSON.stringify(next)); };
  return { txs, save };
}

export function nextInvoiceNo(txs: Tx[]) {
  const d = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  const n = Math.max(0, ...txs.map((t) => {
    const prefix = `INV-${d}-`;
    return t.invoiceNo?.startsWith(prefix) ? Number(t.invoiceNo.slice(prefix.length)) || 0 : 0;
  })) + 1;
  return `INV-${d}-${String(n).padStart(4, "0")}`;
}

export interface StockItem { name: string; qty: number; unit: string }
const SKEY = "voice-vyapar-stock";

export function useStock() {
  const [stock, setStock] = useState<StockItem[]>([]);
  useEffect(() => {
    try { setStock(JSON.parse(localStorage.getItem(SKEY) ?? "[]")); } catch { /* empty */ }
  }, []);
  const saveStock = (next: StockItem[]) => { setStock(next); localStorage.setItem(SKEY, JSON.stringify(next)); };
  return { stock, saveStock };
}

/** Add (positive) or remove (negative) quantity; creates the item if new. */
export function adjustStock(stock: StockItem[], name: string, delta: number, unit: string): StockItem[] {
  const key = name.trim().toLowerCase();
  if (!key) return stock;
  const found = stock.find((s) => s.name === key);
  if (found) return stock.map((s) => (s.name === key ? { ...s, qty: Math.round((s.qty + delta) * 100) / 100 } : s));
  return [...stock, { name: key, qty: delta, unit }];
}

function useLocal<T>(key: string, init: T) {
  const [v, setV] = useState<T>(init);
  useEffect(() => {
    try { const s = localStorage.getItem(key); if (s) setV(JSON.parse(s)); } catch { /* empty */ }
  }, [key]);
  const save = (next: T) => { setV(next); localStorage.setItem(key, JSON.stringify(next)); };
  return [v, save] as const;
}

export interface ShopSettings { shopName: string; upiId: string; ownerPhone?: string }
export const useSettings = () => useLocal<ShopSettings>("voice-vyapar-settings", { shopName: "My Shop", upiId: "" });
/** Customer name (lowercase) → phone number. */
export const usePhones = () => useLocal<Record<string, string>>("voice-vyapar-phones", {});
