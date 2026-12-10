import { parseTranscript } from './parser';
import type { Tx, StockItem, ShopSettings } from './store';

export interface LegacyData { txs: Tx[]; stock: StockItem[]; settings: ShopSettings; phones: Record<string,string> }
export function readLegacy(): LegacyData {
  function read<T>(key: string, fallback: T): T {
    const raw = localStorage.getItem(key);
    if (raw === null) return fallback;
    return JSON.parse(raw) as T;
  }
  return { txs: read('voice-vyapar-txs', []), stock: read('voice-vyapar-stock', []), settings: read('voice-vyapar-settings', {shopName:'My Shop',upiId:''}), phones:read('voice-vyapar-phones',{}) };
}
export function prepareImport(data: LegacyData) {
  return { ...data, txs: data.txs.filter(t=>!t.demo).map(t=> {
    const parsed = parseTranscript(t.note);
    const item = t.item ?? parsed.item;
    const qty = t.qty ?? parsed.qty;
    const unit = t.unit ?? parsed.unit;
    const stockDelta = item && qty ? t.type==='stock_in' ? qty : t.type==='sale'||t.type==='credit_given' ? -qty : 0 : 0;
    return {...t,item,qty,unit,stockDelta};
  }) };
}