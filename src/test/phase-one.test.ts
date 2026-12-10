import { describe,it,expect,vi } from 'vitest';
import { prepareImport,readLegacy } from '@/lib/legacy-import';
import { balances } from '@/lib/parser';
import { nextInvoiceNo } from '@/lib/store';
import { normalizeLoginPhone } from '@/components/phone-account';
describe('Phase 1 rules',()=>{
 it('Who owes you merges case-insensitive customer names',()=>{expect([...balances([{type:'credit_given',amount:500,customer:' Ravi '},{type:'repayment',amount:200,customer:'ravi'}])]).toEqual([['Ravi',300]]);});
 it('invoice counter advances past gaps instead of counting entries',()=>{vi.useFakeTimers();vi.setSystemTime(new Date('2026-12-10T10:00:00Z'));expect(nextInvoiceNo([{id:'x',type:'sale',amount:120,customer:'Ravi',note:'',date:'2026-12-10',invoiceNo:'INV-20261210-0002'}])).toBe('INV-20261210-0003');vi.useRealTimers();});
 it('legacy stock is imported as its current balance, not replayed twice',()=>{const result=prepareImport({txs:[{id:'legacy',type:'sale',amount:120,customer:'Ravi',note:'Ravi bought 2 kg rice for 120 rupees',date:'2026-12-10'}],stock:[{name:'rice',qty:8,unit:'kg'}],settings:{shopName:'My Shop',upiId:''},phones:{}});expect(result.stock).toEqual([{name:'rice',qty:8,unit:'kg'}]);expect(result.txs[0]).toMatchObject({item:'rice',qty:2,stockDelta:-2});});
 it('import keeps all real entries and excludes only marked demo rows',()=>{const base={id:'real',type:'expense' as const,amount:300,customer:'',note:'bill',date:'2026-12-10'};expect(prepareImport({txs:[base,{...base,id:'demo',demo:true}],stock:[],settings:{shopName:'Shop',upiId:'shop@upi'},phones:{ravi:'9876543210'}}).txs.map(t=>t.id)).toEqual(['real']);});
 it('legacy reader never clears records when JSON is invalid',()=>{localStorage.setItem('voice-vyapar-txs','bad json');expect(()=>readLegacy()).toThrow();expect(localStorage.getItem('voice-vyapar-txs')).toBe('bad json');localStorage.clear();});
 it('phone OTP uses Indian country code for a ten-digit number',()=>{expect(normalizeLoginPhone('98765 43210')).toBe('+919876543210');expect(normalizeLoginPhone('+44 7700 900123')).toBe('+447700900123');});
});
