import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { Mic, MicOff, Trash2, FileText, Share2, Sparkles, Printer, Volume2, Package, Plus, Minus, BookOpen, MessageCircle, X } from "lucide-react";
import { parseTranscript, balances, TYPE_LABEL, inr, readBack, type TxType, type ParsedTx } from "@/lib/parser";
import { type Tx } from "@/lib/store";
import { customerHistory, detectCommand, reminderMessage, upiLink, waNumber } from "@/lib/ledger";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useBusiness } from "@/lib/business-context";
import { PhoneAccount } from "@/components/phone-account";
import { Button } from "@/components/ui/button";
import { VOICE_LANGUAGES, recognitionLocale, type VoiceLanguage } from "@/lib/voice-languages";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Voice Vyapar — Speak. Record. Grow." },
      { name: "description", content: "Voice-first bookkeeping, stock and customer ledgers for Indian shopkeepers with English, Tamil, Hindi and Hinglish voice input." },
      { property: "og:title", content: "Voice Vyapar — Speak. Record. Grow." },
      { property: "og:description", content: "Manage shop entries, stock and udhaar with English, Tamil, Hindi and Hinglish voice input." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Index,
});

const TYPES: TxType[] = ["sale", "expense", "credit_given", "repayment", "stock_in"];

function Index() {
  const { txs, stock, settings, phones, mutate, busy, error, ready, user, imported, refresh, demo } = useBusiness();
  const [settingsDraft, setSettingsDraft] = useState(settings);
  const [phoneDraft, setPhoneDraft] = useState<Record<string,string>>({});
  useEffect(() => setSettingsDraft(settings), [settings]);
  const canSave = Boolean(user && imported && ready && !busy);
  const [lang, setLang] = useState<VoiceLanguage>("en-IN");
  const [listening, setListening] = useState(false);
  const [text, setText] = useState("");
  const [review, setReview] = useState<ParsedTx | null>(null);
  const [invoice, setInvoice] = useState<Tx | null>(null);
  const recRef = useRef<any>(null);
  const [micError, setMicError] = useState("");
  const [ledgerOf, setLedgerOf] = useState<string | null>(null);
  const [payAmt, setPayAmt] = useState("");
  const [newItem, setNewItem] = useState({ name: "", qty: "", unit: "kg" });
  useEffect(() => {
    setText(""); setReview(null); setInvoice(null); setLedgerOf(null); setPayAmt(""); setPhoneDraft({});
    recRef.current?.abort?.(); setListening(false);
    if (typeof window !== "undefined") window.speechSynthesis?.cancel();
  }, [user?.id]);

  const speak = (msg: string) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(msg);
    u.lang = lang === "hinglish" ? "en-IN" : lang;
    window.speechSynthesis.speak(u);
  };

  const findCustomer = (name: string) => {
    const k = name.trim().toLowerCase();
    return txs.find((t) => t.customer.trim().toLowerCase() === k)?.customer ?? null;
  };

  const sendReminder = (name: string) => {
    const bal = customerHistory(txs, name).balance;
    if (bal <= 0) { speak(`${name} has no pending udhaar`); return; }
    const phone = phones[name.toLowerCase()];
    if (!phone) { setLedgerOf(name); speak(`Please add a phone number for ${name}`); return; }
    window.open(`https://wa.me/${waNumber(phone)}?text=${encodeURIComponent(reminderMessage(name, bal, settings.shopName, settings.upiId || undefined))}`, "_blank");
    speak(`Reminder for ${bal} rupees ready for ${name}`);
  };

  const openReview = (t: string) => {
    const cmd = detectCommand(t);
    if (cmd) {
      setText("");
      if (cmd.kind === "stock_check") {
        const it = stock.find((s) => s.name === cmd.item);
        speak(it ? `${it.qty} ${it.unit} ${it.name} in stock` : `${cmd.item} is not in your stock list`);
        return;
      }
      const c = findCustomer(cmd.customer);
      if (!c) { speak(`I could not find ${cmd.customer}`); return; }
      if (cmd.kind === "ledger") { setLedgerOf(c); speak(`${c} owes ${customerHistory(txs, c).balance} rupees`); }
      else sendReminder(c);
      return;
    }
    const p = parseTranscript(t);
    setReview(p);
    speak(readBack(p));
  };

  useEffect(() => () => recRef.current?.stop(), []);

  const startMic = async () => {
    setMicError("");
    const SR = (window as any).SpeechRecognition ?? (window as any).webkitSpeechRecognition;
    if (!SR) { setMicError("This browser has no voice input. Please open the app in Google Chrome, or type below."); return; }
    try {
      // Ask for microphone permission first so the browser shows its prompt.
      const s = await navigator.mediaDevices?.getUserMedia({ audio: true });
      s?.getTracks().forEach((t) => t.stop());
    } catch {
      setMicError("Microphone is blocked. Allow microphone access in the address bar, or open the app in its own tab (the editor preview can block it).");
      return;
    }
    const rec = new SR();
    rec.lang = recognitionLocale(lang); rec.interimResults = true; rec.continuous = false; rec.maxAlternatives = 1;
    let finalText = "";
    rec.onresult = (e: any) => {
      const all = Array.from(e.results as ArrayLike<any>).map((r: any) => r[0].transcript).join(" ").trim();
      setText(all);
      if (e.results[e.results.length - 1].isFinal) finalText = all;
    };
    rec.onerror = (e: any) => {
      const msg: Record<string, string> = {
        "not-allowed": "Microphone permission denied. Allow it in the address bar and try again.",
        "no-speech": "I didn't hear anything. Tap the mic and speak clearly.",
        network: "Voice needs an internet connection. Check your connection and try again.",
        "audio-capture": "No microphone found on this device.",
      };
      setMicError(msg[e.error] ?? "Voice input stopped. Please try again.");
      setListening(false);
    };
    rec.onend = () => { setListening(false); if (finalText) openReview(finalText); };
    try { rec.start(); recRef.current = rec; setListening(true); }
    catch { setMicError("Couldn't start the microphone. Please try again."); }
  };

  const real = txs.filter((t) => !t.demo);
  const sum = (ty: TxType) => txs.filter((t) => t.type === ty).reduce((a, t) => a + t.amount, 0);
  const owed = [...balances(txs)].filter(([, v]) => v > 0);

  const confirm = async () => {
    if (!review?.type || busy) return;
    const ok = await mutate("entry", { type: review.type, amount: review.amount ?? 0,
      customer: review.customer.trim(), note: review.note, item: review.item.trim(), qty: review.qty, unit: review.unit || "pcs" });
    if (ok) { setReview(null); setText(""); speak("Saved"); }
  };

  const addStock = async () => {
    const q = Number(newItem.qty);
    if (!newItem.name.trim() || !Number.isFinite(q) || q <= 0) return;
    if (await mutate("stock", { name:newItem.name, delta:q, unit:newItem.unit }))
      setNewItem({ name:"", qty:"", unit:newItem.unit });
  };

  const share = (t: Tx) => {
    const msg = `Invoice ${t.invoiceNo}\n${t.customer || "Customer"}: ${inr(t.amount)}\n${t.note}\n— Voice Vyapar`;
    window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, "_blank");
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border bg-primary text-primary-foreground">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-4">
          <div>
            <h1 className="font-display text-2xl font-bold tracking-tight">Voice Vyapar</h1>
            <p className="text-xs opacity-80">Speak. Record. Understand. Grow.</p>
          </div>
          <Select value={lang} disabled={listening} onValueChange={(value) => {
            const choice = VOICE_LANGUAGES.find((option) => option.id === value);
            if (choice) setLang(choice.id);
          }}>
            <SelectTrigger aria-label="Voice language" className="w-36 border-primary-foreground/30 bg-primary-foreground/15 text-primary-foreground">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {VOICE_LANGUAGES.map((option) => <SelectItem key={option.id} value={option.id}>{option.label}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-8 px-4 py-8">
        <PhoneAccount />
        {!user && txs.some(t=>!t.demo) && <p className="text-sm text-muted-foreground">Your previous records are still on this device. Sign in to import them safely.</p>}
        {user && !imported && <p className="text-sm text-muted-foreground">{ready ? "Browser records have not been imported yet." : "Importing and loading your shop…"}</p>}
        {error && <div role="alert" className="flex flex-wrap items-center gap-3 rounded-lg border border-destructive p-3 text-sm text-destructive"><p className="min-w-0 flex-1">{error}</p><Button variant="outline" disabled={busy} onClick={()=>void refresh()}>Retry connection / import</Button></div>}
        <section className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {[["Sales", sum("sale")], ["Expenses", sum("expense")], ["Credit out", sum("credit_given") - sum("repayment")], ["Net cash", sum("sale") + sum("repayment") - sum("expense")]].map(([l, v]) => (
            <div key={l as string} className="rounded-xl border border-border bg-card p-4">
              <p className="text-xs uppercase tracking-wider text-muted-foreground">{l}</p>
              <p className="mt-1 font-display text-2xl font-bold">{inr(v as number)}</p>
            </div>
          ))}
        </section>

        <section className="rounded-2xl border border-border bg-card p-6 text-center">
          <button onClick={listening ? () => recRef.current?.stop() : startMic}
            aria-label={listening ? "Stop listening" : "Start speaking"}
            className={`mx-auto flex h-32 w-32 items-center justify-center rounded-full text-primary-foreground shadow-lg transition ${listening ? "animate-pulse bg-destructive" : "bg-accent-strong hover:scale-105"}`}>
            {listening ? <MicOff className="h-12 w-12" /> : <Mic className="h-12 w-12" />}
          </button>
          <p className="mt-3 text-sm text-muted-foreground">
            {listening ? "Listening… speak now" : "Tap and say: “Ravi bought 2 kg rice for 120 rupees”"}
          </p>
          {micError && <p role="alert" className="mx-auto mt-2 max-w-md rounded-lg bg-destructive/10 p-2 text-sm text-destructive">{micError}</p>}
          <textarea value={text} onChange={(e) => setText(e.target.value)} rows={3}
            placeholder="Or type / dictate with Wispr Flow here…"
            className="mt-5 w-full rounded-xl border border-input bg-background p-3 text-base outline-hidden focus:ring-3 focus:ring-ring" />
          <div className="mt-3 flex flex-wrap justify-center gap-2">
            <button disabled={!text.trim()} onClick={() => openReview(text)}
              className="rounded-lg bg-primary px-5 py-2 font-medium text-primary-foreground disabled:opacity-40">Review entry</button>
            {txs.length === 0 && (
              <button onClick={demo} className="inline-flex items-center gap-1 rounded-lg border border-border px-4 py-2 text-sm">
                <Sparkles className="h-4 w-4" /> Try demo data
              </button>
            )}
          </div>
        </section>

        {review && (
          <section className="rounded-2xl border-2 border-accent-strong bg-card p-6">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-lg font-bold">Review before saving</h2>
              <button onClick={() => speak(readBack(review))} className="inline-flex items-center gap-1 rounded-lg border border-border px-3 py-1 text-sm"><Volume2 className="h-4 w-4" />Read back</button>
            </div>
            <p className="mt-2 rounded-lg bg-muted p-2 text-sm font-medium">I understood: {readBack(review)}</p>
            <p className="mt-1 text-sm italic text-muted-foreground">“{review.transcript}”</p>
            {!review.type && <p className="mt-2 text-sm text-destructive">Is this a sale, expense, credit or repayment? Please choose.</p>}
            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              <label className="text-sm">Type
                <select value={review.type ?? ""} onChange={(e) => setReview({ ...review, type: e.target.value as TxType })}
                  className="mt-1 w-full rounded-lg border border-input bg-background p-2">
                  <option value="" disabled>Choose…</option>
                  {TYPES.map((t) => <option key={t} value={t}>{TYPE_LABEL[t]}</option>)}
                </select>
              </label>
              <label className="text-sm">Amount (₹)
                <input type="number" value={review.amount ?? ""} onChange={(e) => setReview({ ...review, amount: Number(e.target.value) || null })}
                  className="mt-1 w-full rounded-lg border border-input bg-background p-2" />
              </label>
              <label className="text-sm">Customer
                <input value={review.customer} onChange={(e) => setReview({ ...review, customer: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-input bg-background p-2" />
              </label>
              <label className="text-sm">Item
                <input value={review.item} onChange={(e) => setReview({ ...review, item: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-input bg-background p-2" />
              </label>
              <label className="text-sm">Quantity
                <input type="number" value={review.qty ?? ""} onChange={(e) => setReview({ ...review, qty: Number(e.target.value) || null })}
                  className="mt-1 w-full rounded-lg border border-input bg-background p-2" />
              </label>
              <label className="text-sm">Unit
                <input value={review.unit} onChange={(e) => setReview({ ...review, unit: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-input bg-background p-2" />
              </label>
            </div>
            <div className="mt-4 flex gap-2">
              <button disabled={!canSave || !review.type || (review.type !== "stock_in" && !review.amount) || (review.type === "stock_in" && (!review.item || !review.qty))} onClick={confirm}
                className="rounded-lg bg-primary px-5 py-2 font-medium text-primary-foreground disabled:opacity-40">{busy ? "Saving…" : "Confirm & Save"}</button>
              <button onClick={() => setReview(null)} className="rounded-lg border border-border px-4 py-2">Cancel</button>
            </div>
          </section>
        )}

        <div className="grid gap-6 md:grid-cols-[2fr_1fr]">
          <section>
            <h2 className="mb-3 font-display text-lg font-bold">Entries {real.length !== txs.length && <span className="text-xs font-normal text-muted-foreground">(includes demo)</span>}</h2>
            {txs.length === 0 ? <p className="text-sm text-muted-foreground">No entries yet. Start at ₹0 — speak your first sale.</p> : (
              <ul className="divide-y divide-border rounded-xl border border-border bg-card">
                {txs.map((t) => (
                  <li key={t.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 p-3">
                    <div className="min-w-0">
                      <p className="truncate font-medium">{t.customer ? <button onClick={() => setLedgerOf(t.customer)} className="hover:underline">{t.customer}</button> : "—"} · <span className="text-muted-foreground">{TYPE_LABEL[t.type]}</span>{t.demo && <span className="ml-1 text-xs text-accent-strong">[DEMO]</span>}</p>
                      <p className="truncate text-xs text-muted-foreground">{t.note}</p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <span className={`font-semibold ${t.type === "expense" ? "text-destructive" : ""}`}>{inr(t.amount)}</span>
                      {t.invoiceNo && <button aria-label="Invoice" onClick={() => setInvoice(t)}><FileText className="h-4 w-4" /></button>}
                      <button aria-label="Delete" disabled={busy || (!t.demo && !canSave)} onClick={() => void mutate("delete", {id:t.id})}><Trash2 className="h-4 w-4 text-muted-foreground" /></button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
          <section>
            <h2 className="mb-1 font-display text-lg font-bold">Who owes you (Udhaar)</h2>
            <p className="mb-3 text-xs text-muted-foreground">Say “Remind Ravi” or “Show Ravi ledger”. Tap a name for full history.</p>
            {owed.length === 0 ? <p className="text-sm text-muted-foreground">Nobody owes you right now.</p> : (
              <ul className="space-y-2">
                {owed.map(([c, v]) => (
                  <li key={c} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 rounded-lg border border-border bg-card p-3">
                    <button onClick={() => setLedgerOf(c)} className="min-w-0 truncate text-left font-medium underline-offset-2 hover:underline">{c} <b className="ml-1">{inr(v)}</b></button>
                    <button aria-label={`Remind ${c}`} onClick={() => sendReminder(c)} className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-primary px-2 py-1 text-xs text-primary-foreground"><MessageCircle className="h-3 w-3" />Remind</button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <section>
          <h2 className="mb-3 flex items-center gap-2 font-display text-lg font-bold"><Package className="h-5 w-5" />Stock list</h2>
          <p className="mb-3 text-sm text-muted-foreground">Say “Add 10 kg rice to stock” or “How much rice left”. Sales reduce stock automatically.</p>
          <form className="mb-3 grid grid-cols-[minmax(0,1fr)_5rem_5rem_auto] gap-2"
            onSubmit={(e) => { e.preventDefault(); void addStock(); }}>
            <input aria-label="Item name" placeholder="Item (e.g. rice)" value={newItem.name} onChange={(e) => setNewItem({ ...newItem, name: e.target.value })} className="min-w-0 rounded-lg border border-input bg-background p-2" />
            <input aria-label="Quantity" type="number" placeholder="Qty" value={newItem.qty} onChange={(e) => setNewItem({ ...newItem, qty: e.target.value })} className="rounded-lg border border-input bg-background p-2" />
            <input aria-label="Unit" value={newItem.unit} onChange={(e) => setNewItem({ ...newItem, unit: e.target.value })} className="rounded-lg border border-input bg-background p-2" />
            <button disabled={!canSave} className="rounded-lg bg-primary px-3 text-primary-foreground">Add</button>
          </form>
          {stock.length === 0 ? <p className="text-sm text-muted-foreground">No stock yet.</p> : (
            <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {stock.map((it) => (
                <li key={it.name} className={`grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 rounded-lg border bg-card p-3 ${it.qty <= 5 ? "border-destructive" : "border-border"}`}>
                  <div className="min-w-0">
                    <p className="truncate font-medium capitalize">{it.name}</p>
                    <p className={`text-sm ${it.qty <= 5 ? "text-destructive" : "text-muted-foreground"}`}>{it.qty} {it.unit}{it.qty <= 5 && " · low stock"}</p>
                  </div>
                  <div className="flex shrink-0 gap-1">
                    <button aria-label={`Less ${it.name}`} disabled={!canSave} onClick={() => void mutate("stock", {name:it.name,delta:-1,unit:it.unit})} className="rounded border border-border p-1"><Minus className="h-4 w-4" /></button>
                    <button aria-label={`More ${it.name}`} disabled={!canSave} onClick={() => void mutate("stock", {name:it.name,delta:1,unit:it.unit})} className="rounded border border-border p-1"><Plus className="h-4 w-4" /></button>
                    <button aria-label={`Remove ${it.name}`} disabled={!canSave} onClick={() => void mutate("remove_stock", {name:it.name})} className="rounded p-1"><Trash2 className="h-4 w-4 text-muted-foreground" /></button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
        <section className="rounded-xl border border-border bg-card p-4">
          <h2 className="mb-3 font-display text-lg font-bold">Shop details for reminders</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="text-sm">Shop name
              <input value={settingsDraft.shopName} onChange={(e) => setSettingsDraft({ ...settingsDraft, shopName: e.target.value })} className="mt-1 w-full rounded-lg border border-input bg-background p-2" />
            </label>
            <label className="text-sm">Your UPI ID
              <input placeholder="e.g. myshop@okaxis" value={settingsDraft.upiId} onChange={(e) => setSettingsDraft({ ...settingsDraft, upiId: e.target.value.trim() })} className="mt-1 w-full rounded-lg border border-input bg-background p-2" />
            </label>
            <label className="text-sm">Owner phone
              <input type="tel" value={settingsDraft.ownerPhone ?? ""} onChange={e=>setSettingsDraft({...settingsDraft,ownerPhone:e.target.value})} className="mt-1 w-full rounded-lg border border-input bg-background p-2" />
            </label>
          </div>
          <Button className="mt-3" disabled={!canSave || !settingsDraft.shopName.trim()} onClick={()=>void mutate("settings",{...settingsDraft})}>Save shop details</Button>
        </section>
      </main>

      {ledgerOf && (() => {
        const h = customerHistory(txs, ledgerOf);
        const key = ledgerOf.toLowerCase();
        const recordPay = async () => {
          const a = Number(payAmt); if (!Number.isFinite(a) || a <= 0 || busy) return;
          if (await mutate("entry",{type:"repayment",amount:a,customer:ledgerOf,note:`${ledgerOf} paid back ${a} rupees`})) {
            setPayAmt(""); speak(`Saved ${a} rupees from ${ledgerOf}`);
          }
        };
        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/50 p-4" onClick={() => setLedgerOf(null)}>
            <div role="dialog" aria-label={`${ledgerOf} ledger`} className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-xl bg-card p-6 text-card-foreground" onClick={(e) => e.stopPropagation()}>
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <h3 className="flex items-center gap-2 truncate font-display text-xl font-bold"><BookOpen className="h-5 w-5 shrink-0" />{ledgerOf}</h3>
                  <p className={`text-sm ${h.balance > 0 ? "text-destructive" : "text-muted-foreground"}`}>{h.balance > 0 ? `Owes you ${inr(h.balance)}` : "No pending udhaar"}</p>
                </div>
                <button aria-label="Close ledger" onClick={() => setLedgerOf(null)}><X className="h-5 w-5" /></button>
              </div>
              <label className="mt-4 block text-sm">WhatsApp number
                <input type="tel" placeholder="10-digit mobile" value={phoneDraft[key] ?? phones[key] ?? ""} onChange={(e) => setPhoneDraft({ ...phoneDraft, [key]: e.target.value })} className="mt-1 w-full rounded-lg border border-input bg-background p-2" />
              </label>
              <Button className="mt-2" variant="outline" disabled={!canSave} onClick={async()=>{if(await mutate("phone",{name:ledgerOf,phone:phoneDraft[key] ?? phones[key] ?? ""})) setPhoneDraft(current=>{const next={...current};delete next[key];return next;});}}>Save WhatsApp number</Button>
              <div className="mt-3 flex flex-wrap gap-2">
                <button disabled={h.balance <= 0 || !phones[key]} onClick={() => sendReminder(ledgerOf)} className="inline-flex items-center gap-1 rounded-lg bg-primary px-3 py-2 text-sm text-primary-foreground disabled:opacity-40"><MessageCircle className="h-4 w-4" />WhatsApp reminder</button>
                {settings.upiId && h.balance > 0 && <a href={upiLink(settings.upiId, settings.shopName, h.balance)} className="rounded-lg border border-border px-3 py-2 text-sm">UPI pay link</a>}
              </div>
              {!settings.upiId && <p className="mt-2 text-xs text-muted-foreground">Add your UPI ID in “Shop details” to include a pay link.</p>}
              <div className="mt-3 flex gap-2">
                <input type="number" aria-label="Payment received" placeholder="Payment received ₹" value={payAmt} onChange={(e) => setPayAmt(e.target.value)} className="min-w-0 flex-1 rounded-lg border border-input bg-background p-2" />
                <button disabled={!canSave || Number(payAmt)<=0} onClick={recordPay} className="rounded-lg border border-border px-3 text-sm">Record payment</button>
              </div>
              <h4 className="mt-5 font-medium">History</h4>
              <ul className="mt-2 divide-y divide-border rounded-lg border border-border text-sm">
                {h.rows.map((t, i) => (
                  <li key={i} className="grid grid-cols-[minmax(0,1fr)_auto] gap-2 p-2">
                    <div className="min-w-0"><p>{TYPE_LABEL[t.type]} · {new Date(t.date).toLocaleDateString("en-IN")}</p><p className="truncate text-xs text-muted-foreground">{t.note}</p></div>
                    <div className="text-right"><p className="font-semibold">{inr(t.amount)}</p><p className="text-xs text-muted-foreground">Bal {inr(t.balance)}</p></div>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        );
      })()}

      {invoice && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/50 p-4 print:static print:bg-transparent" onClick={() => setInvoice(null)}>
          <div className="w-full max-w-md rounded-xl bg-card p-6 text-card-foreground" onClick={(e) => e.stopPropagation()}>
            <h3 className="font-display text-xl font-bold">Voice Vyapar</h3>
            <p className="text-sm text-muted-foreground">Invoice {invoice.invoiceNo} · {new Date(invoice.date).toLocaleDateString("en-IN")}</p>
            <div className="my-4 border-y border-border py-3">
              <p>Bill to: <b>{invoice.customer || "Customer"}</b></p>
              <p className="text-sm text-muted-foreground">{invoice.note}</p>
            </div>
            <p className="text-right font-display text-2xl font-bold">{inr(invoice.amount)}</p>
            <div className="mt-5 flex gap-2 print:hidden">
              <button onClick={() => window.print()} className="inline-flex items-center gap-1 rounded-lg border border-border px-3 py-2 text-sm"><Printer className="h-4 w-4" />Print / PDF</button>
              <button onClick={() => share(invoice)} className="inline-flex items-center gap-1 rounded-lg bg-primary px-3 py-2 text-sm text-primary-foreground"><Share2 className="h-4 w-4" />WhatsApp</button>
              <button onClick={() => setInvoice(null)} className="ml-auto text-sm text-muted-foreground">Close</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
