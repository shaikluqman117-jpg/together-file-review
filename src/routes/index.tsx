import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { Mic, MicOff, Trash2, FileText, Volume2, Package, Share2, Sparkles, Printer } from "lucide-react";
import { parseTranscript, balances, TYPE_LABEL, inr, type TxType, type ParsedTx } from "@/lib/parser";
import { useTransactions, nextInvoiceNo, useStock, adjustStock, type Tx } from "@/lib/store";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Voice Vyapar — Speak. Record. Grow." },
      { name: "description", content: "Voice-first bookkeeping and invoices for Indian shopkeepers in English, Tamil or Tanglish." },
    ],
  }),
  component: Index,
});

const TYPES: TxType[] = ["sale", "expense", "credit_given", "repayment"];

function Index() {
  const { txs, save } = useTransactions();
  const [lang, setLang] = useState<"en-IN" | "ta-IN">("en-IN");
  const [listening, setListening] = useState(false);
  const [text, setText] = useState("");
  const [review, setReview] = useState<ParsedTx | null>(null);
  const [invoice, setInvoice] = useState<Tx | null>(null);
  const recRef = useRef<any>(null);
  const { stock, saveStock } = useStock();
  const [micError, setMicError] = useState("");
  const [newItem, setNewItem] = useState({ name: "", qty: "", unit: "kg" });

  const speak = (msg: string) => {
    if (!("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(msg);
    u.lang = lang;
    window.speechSynthesis.speak(u);
  };

  const summary = (r: ParsedTx) => {
    if (!r.type || !r.amount) return "I could not understand fully. Please check the type and amount.";
    const who = r.customer ? `${r.customer}, ` : "";
    const item = r.item ? `, ${r.qty ?? ""} ${r.item}` : "";
    return `You said: ${who}${TYPE_LABEL[r.type]} of ${r.amount} rupees${item}. Is this correct?`;
  };

  const openReview = (t: string) => {
    const r = parseTranscript(t);
    setReview(r);
    speak(summary(r));
  };

  useEffect(() => () => recRef.current?.stop(), []);

  const startMic = () => {
    const SR = (window as any).SpeechRecognition ?? (window as any).webkitSpeechRecognition;
    setMicError("");
    if (!SR) { setMicError("This browser has no voice input. Please use Google Chrome, or type below."); return; }
    const rec = new SR();
    let finalText = "";
    rec.lang = lang; rec.interimResults = true; rec.continuous = false;
    rec.onresult = (e: any) => {
      finalText = Array.from(e.results).map((r: any) => r[0].transcript).join(" ");
      setText(finalText);
    };
    rec.onerror = (e: any) => {
      setListening(false);
      setMicError(
        e.error === "not-allowed" || e.error === "service-not-allowed"
          ? "Microphone is blocked. Open the app in its own browser tab, then click Allow when Chrome asks for the microphone."
          : e.error === "no-speech" ? "I didn't hear anything. Tap the mic and speak again."
          : e.error === "network" ? "Voice needs internet. Check your connection and try again."
          : `Microphone problem (${e.error}). Try again or type below.`,
      );
    };
    rec.onend = () => { setListening(false); if (finalText.trim()) openReview(finalText); };
    try { rec.start(); recRef.current = rec; setListening(true); }
    catch { setMicError("Couldn't start the microphone. Open the app in its own tab and try again."); }
  };

  const real = txs.filter((t) => !t.demo);
  const sum = (ty: TxType) => txs.filter((t) => t.type === ty).reduce((a, t) => a + t.amount, 0);
  const owed = [...balances(txs)].filter(([, v]) => v > 0);

  const confirm = () => {
    if (!review?.type || !review.amount) return;
    const tx: Tx = {
      id: crypto.randomUUID(), type: review.type, amount: review.amount,
      customer: review.customer.trim(), note: review.note, date: new Date().toISOString(),
      invoiceNo: review.type === "sale" ? nextInvoiceNo(txs) : undefined,
    } as Tx;
    save([tx, ...txs]);
    if (review.item && review.qty && review.type === "sale") saveStock(adjustStock(stock, review.item, -review.qty));
    speak("Saved.");
    setReview(null); setText("");
  };

  const loadDemo = () => {
    const d = new Date().toISOString();
    const demo: Tx[] = [
      { id: crypto.randomUUID(), type: "sale", amount: 450, customer: "Ravi", note: "[DEMO] Ravi bought rice and dal", date: d, demo: true, invoiceNo: "INV-DEMO-0001" },
      { id: crypto.randomUUID(), type: "credit_given", amount: 800, customer: "Raghul", note: "[DEMO] Raghul took groceries on credit", date: d, demo: true },
      { id: crypto.randomUUID(), type: "expense", amount: 300, customer: "", note: "[DEMO] Paid electricity bill", date: d, demo: true },
    ];
    save([...demo, ...txs]);
  };

  const share = (t: Tx) => {
    const msg = `Invoice ${t.invoiceNo}\n${t.customer || "Customer"}: ${inr(t.amount)}\n${t.note}\n— Voice Vyapar`;
    window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, "_blank");
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border bg-primary text-primary-foreground">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4">
          <div>
            <h1 className="font-display text-2xl font-bold tracking-tight">Voice Vyapar</h1>
            <p className="text-xs opacity-80">Speak. Record. Understand. Grow.</p>
          </div>
          <div className="flex rounded-full bg-primary-foreground/15 p-1 text-sm">
            {(["en-IN", "ta-IN"] as const).map((l) => (
              <button key={l} onClick={() => setLang(l)}
                className={`rounded-full px-3 py-1 ${lang === l ? "bg-primary-foreground text-primary" : ""}`}>
                {l === "en-IN" ? "English" : "தமிழ்"}
              </button>
            ))}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-8 px-4 py-8">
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
            {listening ? "Listening…" : "Tap and say: “Ravi bought 2 kg rice for 120 rupees”"}
          </p>
          {micError && <p role="alert" className="mx-auto mt-2 max-w-md rounded-lg bg-destructive/10 p-2 text-sm text-destructive">{micError}</p>}
          <textarea value={text} onChange={(e) => setText(e.target.value)} rows={3}
            placeholder="Or type / dictate with Wispr Flow here…"
            className="mt-5 w-full rounded-xl border border-input bg-background p-3 text-base outline-hidden focus:ring-3 focus:ring-ring" />
          <div className="mt-3 flex flex-wrap justify-center gap-2">
            <button disabled={!text.trim()} onClick={() => openReview(text)}
              className="rounded-lg bg-primary px-5 py-2 font-medium text-primary-foreground disabled:opacity-40">Review entry</button>
            {txs.length === 0 && (
              <button onClick={loadDemo} className="inline-flex items-center gap-1 rounded-lg border border-border px-4 py-2 text-sm">
                <Sparkles className="h-4 w-4" /> Try demo data
              </button>
            )}
          </div>
        </section>

        {review && (
          <section className="rounded-2xl border-2 border-accent-strong bg-card p-6">
            <h2 className="font-display text-lg font-bold">Review before saving</h2>
            <p className="mt-1 text-sm italic text-muted-foreground">“{review.transcript}”</p>
            <div className="mt-3 flex items-start gap-2 rounded-lg bg-secondary p-3">
              <p className="flex-1 font-medium">{summary(review)}</p>
              <button aria-label="Read aloud again" onClick={() => speak(summary(review))}><Volume2 className="h-5 w-5" /></button>
            </div>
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
              <label className="text-sm">Item (stock)
                <input value={review.item} onChange={(e) => setReview({ ...review, item: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-input bg-background p-2" />
              </label>
              <label className="text-sm">Quantity
                <input type="number" value={review.qty ?? ""} onChange={(e) => setReview({ ...review, qty: Number(e.target.value) || null })}
                  className="mt-1 w-full rounded-lg border border-input bg-background p-2" />
              </label>
            </div>
            <div className="mt-4 flex gap-2">
              <button disabled={!review.type || !review.amount} onClick={confirm}
                className="rounded-lg bg-primary px-5 py-2 font-medium text-primary-foreground disabled:opacity-40">Confirm & Save</button>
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
                      <p className="truncate font-medium">{t.customer || "—"} · <span className="text-muted-foreground">{TYPE_LABEL[t.type]}</span>{t.demo && <span className="ml-1 text-xs text-accent-strong">[DEMO]</span>}</p>
                      <p className="truncate text-xs text-muted-foreground">{t.note}</p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <span className={`font-semibold ${t.type === "expense" ? "text-destructive" : ""}`}>{inr(t.amount)}</span>
                      {t.invoiceNo && <button aria-label="Invoice" onClick={() => setInvoice(t)}><FileText className="h-4 w-4" /></button>}
                      <button aria-label="Delete" onClick={() => save(txs.filter((x) => x.id !== t.id))}><Trash2 className="h-4 w-4 text-muted-foreground" /></button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
          <div className="space-y-6"><section>
            <h2 className="mb-3 flex items-center gap-2 font-display text-lg font-bold"><Package className="h-5 w-5" /> Stock list</h2>
            <form className="mb-3 grid grid-cols-[minmax(0,1fr)_4rem_4rem_auto] gap-1" onSubmit={(e) => {
              e.preventDefault();
              const q = Number(newItem.qty);
              if (!newItem.name.trim() || !q) return;
              saveStock(adjustStock(stock, newItem.name, q, newItem.unit));
              setNewItem({ name: "", qty: "", unit: newItem.unit });
            }}>
              <input aria-label="Item name" placeholder="Item" value={newItem.name} onChange={(e) => setNewItem({ ...newItem, name: e.target.value })} className="min-w-0 rounded-lg border border-input bg-background p-2 text-sm" />
              <input aria-label="Quantity to add" type="number" placeholder="Qty" value={newItem.qty} onChange={(e) => setNewItem({ ...newItem, qty: e.target.value })} className="min-w-0 rounded-lg border border-input bg-background p-2 text-sm" />
              <select aria-label="Unit" value={newItem.unit} onChange={(e) => setNewItem({ ...newItem, unit: e.target.value })} className="rounded-lg border border-input bg-background text-sm">
                {["kg", "g", "L", "pcs", "packet"].map((u) => <option key={u}>{u}</option>)}
              </select>
              <button className="rounded-lg bg-primary px-3 text-sm text-primary-foreground">Add</button>
            </form>
            {stock.length === 0 ? <p className="text-sm text-muted-foreground">No stock yet. Add items above; sales with a quantity reduce stock automatically.</p> : (
              <ul className="space-y-1">
                {stock.map((it) => (
                  <li key={it.name} className="grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-2 rounded-lg border border-border bg-card p-2 text-sm">
                    <span className="truncate capitalize">{it.name}</span>
                    <b className={it.qty <= 2 ? "text-destructive" : ""}>{it.qty} {it.unit}{it.qty <= 2 && " · low"}</b>
                    <button aria-label={`Remove ${it.name}`} onClick={() => saveStock(stock.filter((x) => x.name !== it.name))}><Trash2 className="h-4 w-4 text-muted-foreground" /></button>
                  </li>
                ))}
              </ul>
            )}
          </section>
          <section>
            <h2 className="mb-3 font-display text-lg font-bold">Who owes you</h2>
            {owed.length === 0 ? <p className="text-sm text-muted-foreground">Nobody owes you right now.</p> : (
              <ul className="space-y-2">
                {owed.map(([c, v]) => (
                  <li key={c} className="flex justify-between rounded-lg border border-border bg-card p-3"><span>{c}</span><b>{inr(v)}</b></li>
                ))}
              </ul>
            )}
          </section></div>
        </div>
      </main>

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
