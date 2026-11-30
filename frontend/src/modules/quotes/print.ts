import type { Quote } from "./api";

const esc = (s: string | null | undefined) =>
  (s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] as string);

function fmt(value: string | number, currency: string) {
  try {
    return new Intl.NumberFormat("en-US", { style: "currency", currency }).format(Number(value));
  } catch {
    return `${currency} ${Number(value).toFixed(2)}`;
  }
}

/** The quote as a plain page to print or save as PDF. Built from text that is escaped, so a product name can't inject markup. */
export function quoteHtml(q: Quote, business = "Windy City Wares"): string {
  const rows = q.items
    .map((i) => `<tr><td>${esc(i.name)}${i.sku ? `<br><small>${esc(i.sku)}</small>` : ""}</td><td class="n">${Number(i.quantity)}</td><td class="n">${fmt(i.unit_price, q.currency)}</td><td class="n">${fmt(i.total, q.currency)}</td></tr>`)
    .join("");
  const discount = Number(q.discount) > 0 ? `<tr><td colspan="3" class="n">Discount</td><td class="n">−${fmt(q.discount, q.currency)}</td></tr>` : "";
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Quote ${esc(q.number)}</title><style>
body{font:14px/1.5 system-ui,sans-serif;color:#222;max-width:720px;margin:32px auto;padding:0 16px}
h1{font-size:22px;margin:0}table{width:100%;border-collapse:collapse;margin-top:20px}
th,td{padding:8px 6px;border-bottom:1px solid #ddd;text-align:left;vertical-align:top}.n{text-align:right}
small{color:#666}.tot td{font-weight:700;border-bottom:0}.meta{color:#555;margin:4px 0 0}pre{white-space:pre-wrap;font:inherit}
</style></head><body>
<h1>${esc(business)}</h1><p class="meta">Quote ${esc(q.number)}${q.customer_name ? ` · for ${esc(q.customer_name)}` : ""}${q.valid_until ? ` · valid until ${esc(q.valid_until)}` : ""}</p>
<table><thead><tr><th>Item</th><th class="n">Qty</th><th class="n">Price</th><th class="n">Amount</th></tr></thead><tbody>${rows}${discount}
<tr class="tot"><td colspan="3" class="n">Total</td><td class="n">${fmt(q.total, q.currency)}</td></tr></tbody></table>
${q.notes ? `<h3>Notes</h3><pre>${esc(q.notes)}</pre>` : ""}${q.terms ? `<h3>Terms</h3><pre>${esc(q.terms)}</pre>` : ""}
</body></html>`;
}

/** Opens the printable quote in a new tab and starts the browser's print dialog. */
export function printQuote(q: Quote) {
  const w = window.open("", "_blank");
  if (!w) return false;
  w.document.open();
  w.document.write(quoteHtml(q));
  w.document.close();
  w.focus();
  w.print();
  return true;
}
