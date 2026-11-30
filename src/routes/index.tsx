import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { Mic, MicOff, Trash2, FileText, Share2, Sparkles, Printer } from "lucide-react";
import { parseTranscript, balances, TYPE_LABEL, inr, type TxType, type ParsedTx } from "@/lib/parser";
import { useTransactions, nextInvoiceNo, type Tx } from "@/lib/store";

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

  useEffect(() => () => recRef.current?.stop(), []);

  const startMic = () => {
    const SR = (window as any).SpeechRecognition ?? (window as any).webkitSpeechRecognition;
    if (!SR) { alert("Voice input needs Chrome. You can type or use Wispr Flow instead."); return; }
    const rec = new SR();
    rec.lang = lang; rec.interimResults = true; rec.continuous = false;
    rec.onresult = (e: any) => setText(Array.from(e.results).map((r: any) => r[0].transcript).join(" "));
    rec.onend = () => setListening(false);
    rec.start(); recRef.current = rec; setListening(true);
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
    save([tx, ...txs]); setReview(null); setText("");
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
          <textarea value={text} onChange={(e) => setText(e.target.value)} rows={3}
            placeholder="Or type / dictate with Wispr Flow here…"
            className="mt-5 w-full rounded-xl border border-input bg-background p-3 text-base outline-hidden focus:ring-3 focus:ring-ring" />
          <div className="mt-3 flex flex-wrap justify-center gap-2">
            <button disabled={!text.trim()} onClick={() => setReview(parseTranscript(text))}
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
          <section>
            <h2 className="mb-3 font-display text-lg font-bold">Who owes you</h2>
            {owed.length === 0 ? <p className="text-sm text-muted-foreground">Nobody owes you right now.</p> : (
              <ul className="space-y-2">
                {owed.map(([c, v]) => (
                  <li key={c} className="flex justify-between rounded-lg border border-border bg-card p-3"><span>{c}</span><b>{inr(v)}</b></li>
                ))}
              </ul>
            )}
          </section>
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
