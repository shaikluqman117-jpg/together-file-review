import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import type { User } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import type { Database, Json } from '@/integrations/supabase/types';
import type { Tx, StockItem, ShopSettings } from './store';
import { prepareImport, readLegacy } from './legacy-import';

type Table = 'transactions'|'products'|'customers'|'invoices';
type Row<T extends Table> = Database['public']['Tables'][T]['Row'];
const EMPTY = { txs:[] as Tx[], stock:[] as StockItem[], settings:{shopName:'My Shop',upiId:'',ownerPhone:''} as ShopSettings, phones:{} as Record<string,string> };
type Action = 'entry'|'delete'|'stock'|'remove_stock'|'settings'|'phone';
interface BusinessState {
  user: User|null; ready:boolean; busy:boolean; error:string; imported:boolean;
  txs:Tx[]; stock:StockItem[]; settings:ShopSettings; phones:Record<string,string>;
  mutate:(action:Action,data:Record<string,unknown>,id?:string)=>Promise<boolean>;
  refresh:()=>Promise<void>; signOut:()=>Promise<void>; demo:()=>void;
}
const Context = createContext<BusinessState|null>(null);
export function useBusiness() { const value=useContext(Context); if(!value) throw new Error('Business provider missing'); return value; }
function errorText(e: unknown) {
  const text=e instanceof Error ? e.message : typeof e==='object' && e && 'message' in e ? String(e.message) : 'Unable to connect';
  return /fetch|network|offline|timeout/i.test(text) ? 'Connection failed. Your entry was not cleared. Reconnect and retry.' : text;
}
async function allRows<T extends Table>(table:T, businessId:string):Promise<Row<T>[]> {
  const rows:Row<T>[]=[];
  for(let offset=0;;offset+=500) {
    // Stable pagination prevents the Data API's row cap from silently losing records.
    const {data,error}=await supabase.from(table as Table).select('*').eq('business_id',businessId).order(table==='invoices'?'transaction_id':'id').range(offset,offset+499);
    if(error) throw error;
    const page=data as unknown as Row<T>[]; rows.push(...page); if(page.length<500) return rows;
  }
}
export function BusinessProvider({children}:{children:ReactNode}) {
  const queryClient=useQueryClient();
  const [user,setUser]=useState<User|null>(null);
  const [ready,setReady]=useState(false); const [busy,setBusy]=useState(false); const [error,setError]=useState('');
  const [imported,setImported]=useState(false); const [records,setRecords]=useState(EMPTY); const [demos,setDemos]=useState<Tx[]>([]);
  const userRef=useRef<User|null>(null); const epoch=useRef(0); const lock=useRef(false);
  const pending=useRef<{fingerprint:string,id:string}|null>(null);
  async function refresh() {
    const current=userRef.current; if(!current) return;
    const version=epoch.current;
    try {
      setError(''); setReady(false);
      const ensured=await supabase.rpc('ensure_business'); if(ensured.error) throw ensured.error;
      const businessId=ensured.data;
      const profile=await supabase.from('businesses').select('*').eq('id',businessId).single(); if(profile.error) throw profile.error;
      if(!profile.data.imported_at) {
        const importedOwner=localStorage.getItem('voice-vyapar-imported-owner');
        const legacy=prepareImport(importedOwner && importedOwner!==current.id ? {...EMPTY,txs:[],stock:[]} : readLegacy());
        const importedResult=await supabase.rpc('import_browser',{p_data:legacy as unknown as Json});
        if(importedResult.error) throw new Error(`Browser import did not finish: ${importedResult.error.message}. Original records are still on this device. Retry after correcting the records.`);
        localStorage.setItem('voice-vyapar-imported-owner',current.id);
      }
      const [txs,products,customers,invoices,latest]=await Promise.all([allRows('transactions',businessId),allRows('products',businessId),allRows('customers',businessId),allRows('invoices',businessId),supabase.from('businesses').select('*').eq('id',businessId).single()]);
      if(latest.error) throw latest.error;
      if(version!==epoch.current) return;
      const invoiceMap=new Map(invoices.map(i=>[i.transaction_id,i.invoice_no]));
      setRecords({txs:txs.filter(t=>!t.deleted_at).map(t=>({id:t.id,type:t.type as Tx['type'],amount:Number(t.amount),customer:t.customer,note:t.note,date:t.date,item:t.item,qty:t.qty,unit:t.unit,...(invoiceMap.has(t.id)?{invoiceNo:invoiceMap.get(t.id) as string}:{})})).sort((a,b)=>b.date.localeCompare(a.date)),stock:products.filter(p=>!p.archived).map(p=>({name:p.name,qty:Number(p.qty),unit:p.unit})),settings:{shopName:latest.data.shop_name,upiId:latest.data.upi_id,ownerPhone:latest.data.owner_phone},phones:Object.fromEntries(customers.map(c=>[c.name_key,c.whatsapp_number]))});
      setImported(true); setReady(true);
    } catch(e) { if(version===epoch.current) {setError(errorText(e));setReady(true);} }
  }
  useEffect(()=> {
    let alive=true;
    const transition=(next:User|null)=> {
      if(!alive) return; epoch.current++; userRef.current=next; setUser(next); setImported(false); setRecords(EMPTY); setDemos([]); pending.current=null; lock.current=false;setBusy(false);
      try {
        const owner=localStorage.getItem('voice-vyapar-imported-owner');
        if(!owner || next?.id===owner) setRecords(readLegacy());
      } catch(e) {setError(errorText(e));}
      if(next) void refresh(); else setReady(true);
    };
    // One identity listener; Auth server validation owns the initial session check.
    let unsubscribe=()=>{};
    try {
      const {data}=supabase.auth.onAuthStateChange((event,session)=> {
        if(event==='SIGNED_OUT') {queryClient.clear(); transition(null);}
        else if(event==='SIGNED_IN' && session?.user.id!==userRef.current?.id) transition(session?.user??null);
        else if(event==='USER_UPDATED') {userRef.current=session?.user??null;setUser(session?.user??null);}
      }); unsubscribe=()=>data.subscription.unsubscribe();
      void supabase.auth.getUser().then(({data})=>{if(alive && !userRef.current) transition(data.user);}).catch(()=>transition(null));
    } catch {transition(null);}
    return ()=>{alive=false;unsubscribe();epoch.current++;};
  },[]);
  async function mutate(action:Action,data:Record<string,unknown>,id?:string) {
    if(action==='delete' && typeof data['id']==='string' && data['id'].startsWith('demo-')) {
      setDemos(current=>current.filter(t=>t.id!==data['id'])); return true;
    }
    if(!userRef.current || !imported) {setError('Sign in and finish importing browser records before saving.');return false;}
    if(lock.current) return false;
    lock.current=true;setBusy(true);setError('');
    const fingerprint=JSON.stringify({action,data});
    const request=id??(pending.current?.fingerprint===fingerprint?pending.current.id:crypto.randomUUID());
    pending.current={fingerprint,id:request};
    const version=epoch.current;
    try {
      const result=await supabase.rpc('ledger_mutate',{p_request:request,p_action:action,p_data:data as Json});
      if(result.error) throw result.error;
      if(version!==epoch.current) return false;
      pending.current=null;
      await refresh();
      return true;
    } catch(e) {if(version===epoch.current) setError(errorText(e));return false;}
    finally {if(version===epoch.current) {lock.current=false;setBusy(false);}}
  }
  async function signOut() {
    await queryClient.cancelQueries();queryClient.clear();
    const {error}=await supabase.auth.signOut(); if(error) {setError(errorText(error));return;}
    // There is no protected route in this single-page app; replace its history entry.
    window.history.replaceState(null,'','/');
  }
  function demo() {
    const date=new Date().toISOString(); setDemos([
      {id:'demo-sale',type:'sale',amount:450,customer:'Ravi',note:'[DEMO] Ravi bought rice and dal',date,demo:true,invoiceNo:'INV-DEMO-0001'},
      {id:'demo-credit',type:'credit_given',amount:800,customer:'Raghul',note:'[DEMO] Raghul took groceries on credit',date,demo:true},
      {id:'demo-expense',type:'expense',amount:300,customer:'',note:'[DEMO] Paid electricity bill',date,demo:true}
    ]);
  }
  const combined={...records,txs:[...demos,...records.txs]};
  return <Context.Provider value={{...combined,user,ready,busy,error,imported,mutate,refresh,signOut,demo}}>{children}</Context.Provider>;
}