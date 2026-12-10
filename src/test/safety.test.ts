import { describe, expect, it, vi } from 'vitest';
import { adjustStock, nextInvoiceNo } from '@/lib/store';
import { balances, parseTranscript, readBack } from '@/lib/parser';
import { customerHistory, detectCommand, reminderMessage } from '@/lib/ledger';
describe('Phase 0 existing behavior', () => {
 it('10 kg rice minus 2 kg is 8 kg', () => expect(adjustStock(adjustStock([], 'Rice', 10, 'kg'), 'rice', -2, 'kg')).toEqual([{ name:'rice', qty:8, unit:'kg' }]));
 it('partial payments reduce udhaar', () => expect(balances([{type:'credit_given',amount:500,customer:'Ravi'},{type:'repayment',amount:200,customer:'Ravi'}]).get('Ravi')).toBe(300));
 it('ledger matches mixed case and orders newest first', () => { const h=customerHistory([{type:'credit_given',amount:500,customer:'Ravi',date:'2026-01-01',note:''},{type:'repayment',amount:200,customer:'ravi',date:'2026-01-02',note:''}], 'RAVI'); expect(h.balance).toBe(300); expect(h.rows[0]?.balance).toBe(300); });
 it('invoice preserves existing daily format', () => { vi.useFakeTimers(); vi.setSystemTime(new Date('2026-12-10T12:00:00Z')); expect(nextInvoiceNo([])).toBe('INV-20261210-0001'); vi.useRealTimers(); });
 it('all three voice commands remain available', () => { expect(detectCommand('Remind Ravi')?.kind).toBe('remind'); expect(detectCommand('Show Ravi ledger')?.kind).toBe('ledger'); expect(detectCommand('How much rice left')?.kind).toBe('stock_check'); });
 it('review keeps type amount and quantity distinct', () => { const p=parseTranscript('Ravi bought 2 kg rice for 120 rupees'); expect(p).toMatchObject({type:'sale',amount:120,item:'rice',qty:2}); expect(readBack(p)).toContain('120 rupees'); });
 it('reminder includes collection link', () => expect(reminderMessage('Ravi',300,'My Shop','shop@upi')).toContain('am=300.00'));
});
