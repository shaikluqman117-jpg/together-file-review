import {describe,it,expect} from 'vitest';
const url=process.env['VOICE_TEST_URL'];
const token=process.env['VOICE_TEST_TOKEN'];
const key=process.env['VOICE_TEST_KEY'];
const live=Boolean(url&&token&&key);
async function request(path:string,data?:unknown) {
 if(!url||!token||!key) throw new Error('Authenticated test environment required');
 const response=await fetch(url+path,{method:data===undefined?'GET':'POST',headers:{Authorization:token,apikey:key,'Content-Type':'application/json'},...(data===undefined?{}:{body:JSON.stringify(data)})});
 return {ok:response.ok,data:await response.json()};
}
async function mutate(action:string,data:unknown,id=crypto.randomUUID()) {return request('rpc/ledger_mutate',{p_request:id,p_action:action,p_data:data});}
async function quantity(item:string) {const r=await request('products?name=eq.'+item+'&select=qty');return r.data[0]?.qty;}
describe.skipIf(!live)('Live business financial rules',()=>{
 it('10 kg minus sale 2 equals 8 and deleting sale restores 10',async()=>{
  const item='test-'+crypto.randomUUID();expect((await mutate('stock',{name:item,delta:10,unit:'kg'})).ok).toBe(true);
  const id=crypto.randomUUID();expect((await mutate('entry',{type:'sale',amount:120,item,qty:2,unit:'kg',note:'test'},id)).ok).toBe(true);expect(await quantity(item)).toBe(8);
  expect((await mutate('delete',{id})).ok).toBe(true);expect(await quantity(item)).toBe(10);
 });
 it('concurrent identical requests create one entry and one stock deduction',async()=>{
  const item='test-'+crypto.randomUUID();await mutate('stock',{name:item,delta:10,unit:'kg'});const id=crypto.randomUUID();const data={type:'sale',amount:120,item,qty:2,unit:'kg'};
  const responses=await Promise.all([mutate('entry',data,id),mutate('entry',data,id)]);expect(responses.map(r=>r.ok)).toEqual([true,true]);expect(await quantity(item)).toBe(8);expect((await request('transactions?id=eq.'+id+'&select=id')).data).toHaveLength(1);
 });
 it('unknown item sale fails without creating a negative product or entry',async()=>{
  const item='unknown-'+crypto.randomUUID();const id=crypto.randomUUID();expect((await mutate('entry',{type:'sale',amount:120,item,qty:2,unit:'kg'},id)).ok).toBe(false);expect(await quantity(item)).toBeUndefined();expect((await request('transactions?id=eq.'+id+'&select=id')).data).toHaveLength(0);
 });
 it('invoice numbers remain unique after deleting a sale',async()=>{
  const first=crypto.randomUUID();await mutate('entry',{type:'sale',amount:120},first);const a=(await request('invoices?transaction_id=eq.'+first+'&select=invoice_no')).data[0]?.invoice_no;await mutate('delete',{id:first});const second=crypto.randomUUID();await mutate('entry',{type:'sale',amount:120},second);const b=(await request('invoices?transaction_id=eq.'+second+'&select=invoice_no')).data[0]?.invoice_no;expect(a).toMatch(/^INV-\d{8}-\d{4,}$/);expect(b).toMatch(/^INV-\d{8}-\d{4,}$/);expect(b).not.toBe(a);
 });
 it('repeated browser import cannot replace account stock',async()=>{
  const item='test-'+crypto.randomUUID();await mutate('stock',{name:item,delta:10,unit:'kg'});expect((await request('rpc/import_browser',{p_data:{txs:[],stock:[{name:item,qty:999,unit:'kg'}]}})).ok).toBe(true);expect(await quantity(item)).toBe(10);
 });
 it('direct financial table writes are forbidden',async()=>{
  const b=(await request('businesses?select=id')).data[0]?.id;expect(b).toBeTruthy();expect((await request('transactions',{business_id:b,id:crypto.randomUUID(),type:'sale',amount:120})).ok).toBe(false);
 });
 it('negative stock and too precise money are rejected',async()=>{
  const item='test-'+crypto.randomUUID();await mutate('stock',{name:item,delta:1,unit:'kg'});expect((await mutate('stock',{name:item,delta:-2,unit:'kg'})).ok).toBe(false);expect(await quantity(item)).toBe(1);expect((await mutate('entry',{type:'sale',amount:120.001})).ok).toBe(false);
 });
});
