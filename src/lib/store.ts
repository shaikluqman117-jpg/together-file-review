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
  const n = txs.filter((t) => t.invoiceNo?.includes(d)).length + 1;
  return `INV-${d}-${String(n).padStart(4, "0")}`;
}
