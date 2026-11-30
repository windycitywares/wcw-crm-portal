"use client";

import { useCallback, useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/Modal";
import { Pill } from "@/components/ui/Pill";
import { useToast } from "@/components/ui/Toast";
import { cn } from "@/lib/utils";
import { money } from "@/modules/sales/api";
import { quotesApi, STATUS_LABEL, STATUS_TONE, type Quote, type QuoteStatus } from "./api";
import { printQuote } from "./print";

const INPUT = "min-w-0 rounded-md border border-line bg-transparent px-2 py-1 text-sm focus-visible:outline focus-visible:outline-1 focus-visible:outline-accent";

/** Where a quote may go next, with the words on the button (the verb is repeated in the toast). */
const NEXT: Record<QuoteStatus, { to: QuoteStatus; label: string; done: string }[]> = {
  draft: [{ to: "sent", label: "Mark as sent", done: "Quote marked as sent" }],
  sent: [
    { to: "accepted", label: "Mark accepted", done: "Quote marked accepted" },
    { to: "declined", label: "Mark declined", done: "Quote marked declined" },
    { to: "draft", label: "Back to draft", done: "Quote moved back to draft" },
  ],
  accepted: [],
  declined: [{ to: "sent", label: "Send again", done: "Quote marked as sent" }],
};

function QuoteRow({ quote, canEdit, onChanged }: { quote: Quote; canEdit: boolean; onChanged: () => void }) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  async function move(to: QuoteStatus, done: string) {
    setBusy(true);
    try {
      await quotesApi.setStatus(quote.id, to);
      toast.push({ title: done, description: quote.number });
      onChanged();
    } catch (err) {
      toast.push({ tone: "danger", title: "Couldn't change the quote", description: err instanceof Error ? err.message : undefined });
    } finally {
      setBusy(false);
    }
  }

  async function refresh() {
    setBusy(true);
    try {
      await quotesApi.update(quote.id, { refresh_lines: true });
      toast.push({ title: "Lines updated from the deal", description: quote.number });
      onChanged();
    } catch (err) {
      toast.push({ tone: "danger", title: "Couldn't update the lines", description: err instanceof Error ? err.message : undefined });
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    setBusy(true);
    try {
      await quotesApi.remove(quote.id);
      toast.push({ title: "Quote deleted", description: quote.number });
      setDeleting(false);
      onChanged();
    } catch (err) {
      toast.push({ tone: "danger", title: "Couldn't delete the quote", description: err instanceof Error ? err.message : undefined });
    } finally {
      setBusy(false);
    }
  }

  return (
    <li className="rounded-md border border-line p-2">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <button type="button" aria-expanded={open} onClick={() => setOpen((o) => !o)} className="text-sm font-medium text-accent-strong underline">
          {quote.number}
        </button>
        <Pill tone={STATUS_TONE[quote.status]}>{STATUS_LABEL[quote.status]}</Pill>
        {quote.expired && <Pill tone="warning">Expired</Pill>}
        <span className="num ml-auto text-sm font-medium">{money(quote.total, quote.currency)}</span>
      </div>
      <p className="mt-0.5 text-xs text-muted">
        {quote.valid_until ? `Valid until ${quote.valid_until}` : "No end date"} · {quote.items.length} line{quote.items.length === 1 ? "" : "s"}
      </p>
      {open && (
        <ul className="mt-2 grid gap-0.5 border-t border-line pt-2 text-sm">
          {quote.items.map((i, n) => (
            <li key={n} className="flex justify-between gap-2">
              <span className="min-w-0 truncate">{i.name} <span className="text-xs text-muted">× {Number(i.quantity)}</span></span>
              <span className="num">{money(i.total, quote.currency)}</span>
            </li>
          ))}
          {Number(quote.discount) > 0 && (
            <li className="flex justify-between text-muted"><span>Discount</span><span className="num">−{money(quote.discount, quote.currency)}</span></li>
          )}
          {quote.terms && <li className="mt-1 whitespace-pre-wrap text-xs text-muted">{quote.terms}</li>}
        </ul>
      )}
      <div className="mt-2 flex flex-wrap gap-1">
        <Button size="sm" variant="secondary" onClick={() => { if (!printQuote(quote)) toast.push({ tone: "danger", title: "Allow pop-ups to print the quote" }); }}>
          Print quote
        </Button>
        {canEdit && quote.status === "draft" && (
          <Button size="sm" variant="secondary" disabled={busy} onClick={() => void refresh()}>Update lines from deal</Button>
        )}
        {canEdit && NEXT[quote.status].map((n) => (
          <Button key={n.to} size="sm" variant="secondary" disabled={busy} onClick={() => void move(n.to, n.done)}>{n.label}</Button>
        ))}
        {canEdit && (quote.status === "draft" || quote.status === "declined") && (
          <Button size="sm" variant="ghost" disabled={busy} onClick={() => setDeleting(true)}>Delete quote</Button>
        )}
      </div>
      <ConfirmDialog
        open={deleting}
        title="Delete this quote?"
        message={`${quote.number} will be removed from the deal.`}
        confirmLabel="Delete quote"
        tone="danger"
        busy={busy}
        onConfirm={() => void remove()}
        onCancel={() => setDeleting(false)}
      />
    </li>
  );
}

/** The quotes made from a deal's product lines: make one, mark it sent, accepted or declined, print it. */
export function QuotesPanel({ dealId, canEdit }: { dealId: number; canEdit: boolean }) {
  const toast = useToast();
  const [quotes, setQuotes] = useState<Quote[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [making, setMaking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({ valid_until: "", discount: "", terms: "", notes: "" });

  const load = useCallback(async () => {
    try {
      setQuotes((await quotesApi.forDeal(dealId)).items);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't load the quotes");
    }
  }, [dealId]);

  useEffect(() => { void load(); }, [load]);

  async function make() {
    setBusy(true);
    try {
      const q = await quotesApi.create(dealId, {
        valid_until: form.valid_until || null,
        discount: form.discount.trim() || "0",
        terms: form.terms.trim() || null,
        notes: form.notes.trim() || null,
      });
      toast.push({ title: "Quote made", description: q.number });
      setMaking(false);
      setForm({ valid_until: "", discount: "", terms: "", notes: "" });
      await load();
    } catch (err) {
      toast.push({ tone: "danger", title: "Couldn't make the quote", description: err instanceof Error ? err.message : undefined });
    } finally {
      setBusy(false);
    }
  }

  const set = (k: keyof typeof form, v: string) => setForm((f) => ({ ...f, [k]: v }));

  return (
    <section aria-label="Quotes for this deal">
      <p className="mb-2 text-sm font-medium text-ink">
        Quotes {quotes && <span className="font-normal text-muted">· {quotes.length}</span>}
      </p>
      {error && <p role="alert" className="mb-2 text-sm text-danger">{error}</p>}
      {quotes === null ? (
        <p className="text-sm text-muted">Loading…</p>
      ) : quotes.length === 0 && !making ? (
        <p className="text-sm text-muted">No quote yet{canEdit ? " — add the products above, then make one." : "."}</p>
      ) : (
        <ul className="grid gap-2">
          {quotes.map((q) => <QuoteRow key={q.id} quote={q} canEdit={canEdit} onChanged={() => void load()} />)}
        </ul>
      )}
      {canEdit && (making ? (
        <div className="mt-2 grid gap-2 border-t border-line pt-2 sm:grid-cols-2">
          <label className="grid gap-1 text-xs text-muted">Valid until
            <input type="date" className={cn(INPUT, "text-ink")} value={form.valid_until} onChange={(e) => set("valid_until", e.target.value)} />
          </label>
          <label className="grid gap-1 text-xs text-muted">Discount
            <input type="number" min="0" step="0.01" placeholder="0.00" className={cn(INPUT, "num text-ink")} value={form.discount} onChange={(e) => set("discount", e.target.value)} />
          </label>
          <label className="grid gap-1 text-xs text-muted sm:col-span-2">Notes shown on the quote
            <textarea rows={2} maxLength={5000} className={cn(INPUT, "text-ink")} value={form.notes} onChange={(e) => set("notes", e.target.value)} />
          </label>
          <label className="grid gap-1 text-xs text-muted sm:col-span-2">Terms
            <textarea rows={2} maxLength={5000} className={cn(INPUT, "text-ink")} value={form.terms} onChange={(e) => set("terms", e.target.value)} />
          </label>
          <div className="flex gap-1 sm:col-span-2">
            <Button size="sm" disabled={busy} onClick={() => void make()}>{busy ? "Making…" : "Make quote"}</Button>
            <Button size="sm" variant="ghost" onClick={() => setMaking(false)}>Cancel</Button>
          </div>
        </div>
      ) : (
        <Button size="sm" variant="secondary" className="mt-2" onClick={() => setMaking(true)}>Make a quote</Button>
      ))}
    </section>
  );
}
