import { useState } from 'react';
import { LogOut } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useBusiness } from '@/lib/business-context';
import { Button } from '@/components/ui/button';
export function normalizeLoginPhone(phone:string) {
  const digits=phone.replace(/\D/g,'');
  return digits.length===10 ? `+91${digits}` : `+${digits}`;
}
export function PhoneAccount() {
  const {user,signOut,ready}=useBusiness();
  const [phone,setPhone]=useState('');const [code,setCode]=useState('');const [sent,setSent]=useState(false);const [busy,setBusy]=useState(false);const [error,setError]=useState('');
  async function submit() {
    const normalized=normalizeLoginPhone(phone);
    if(!/^\+[1-9]\d{9,14}$/.test(normalized)) {setError('Enter a valid mobile number, including country code outside India.');return;}
    setBusy(true);setError('');
    try {
      const result=sent ? await supabase.auth.verifyOtp({phone:normalized,token:code.trim(),type:'sms'}) : await supabase.auth.signInWithOtp({phone:normalized,options:{shouldCreateUser:true}});
      if(result.error) throw result.error;
      if(!sent) setSent(true);
    } catch(e) {
      const message=e instanceof Error ? e.message : 'Could not connect. Try again.';
      setError(/phone.*(disabled|not enabled)|sms.*provider|unsupported phone/i.test(message)?'SMS sign-in is not connected yet. The shop owner needs to enable Phone and connect an SMS provider in More → Users → Auth settings → Phone settings.':message);
    } finally {setBusy(false);}
  }
  if(!ready && !user) return <p className="text-sm text-muted-foreground">Loading account…</p>;
  if(user) return <div className="flex flex-wrap items-center justify-between gap-2"><p className="text-sm">Signed in {user.phone ? `· ${user.phone}`:''}</p><Button variant="outline" size="sm" onClick={()=>void signOut()}><LogOut/>Sign out</Button></div>;
  return <section className="border-b border-border pb-5">
    <h2 className="font-display text-lg font-bold">Your shop account</h2>
    <form onSubmit={e=>{e.preventDefault();void submit();}} className="mt-3 flex flex-wrap items-end gap-3">
      <label className="text-sm">Mobile number<input aria-label="Login mobile number" type="tel" autoComplete="tel" disabled={sent||busy} placeholder="+91 mobile number" value={phone} onChange={e=>setPhone(e.target.value)} className="mt-1 block w-full rounded-lg border border-input bg-background p-2"/></label>
      {sent && <label className="text-sm">SMS code<input aria-label="SMS code" inputMode="numeric" autoComplete="one-time-code" value={code} onChange={e=>setCode(e.target.value)} className="mt-1 block w-36 rounded-lg border border-input bg-background p-2"/></label>}
      <Button type="submit" disabled={busy||(sent&&!code.trim())}>{busy?'Connecting…':sent?'Verify & sign in':'Send OTP'}</Button>
      {sent && <Button type="button" variant="outline" disabled={busy} onClick={()=>{setSent(false);setCode('');}}>Change number / resend</Button>}
    </form>
    {sent && <p className="mt-2 text-sm text-muted-foreground">Enter the code sent to your phone.</p>}
    {error && <p role="alert" className="mt-2 text-sm text-destructive">{error}</p>}
  </section>;
}