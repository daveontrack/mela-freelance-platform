"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Download, Plus, Trash2, X } from "lucide-react";
import { useAuth } from "@/providers/auth-provider";
import { useFreelancing } from "@/hooks/use-ecosystem";
import { SimpleHeader } from "@/components/layout/headers";
import { AmbientGlows } from "@/components/layout/effects";
import { Spinner } from "@/components/ui/spinner";
import { Modal } from "@/components/ui/modal";
import { toast } from "@/components/ui/toast";
import { formatDate, uid } from "@/lib/utils";
import type { Invoice, InvoiceItem } from "@/types";
import { cn } from "@/lib/utils";

function emptyItem(): InvoiceItem {
  return { id: uid(), description: "", quantity: 1, rate: 0 };
}

function invoiceTotals(invoice: Pick<Invoice, "items" | "taxRate" | "discount">) {
  const subtotal = invoice.items.reduce((s, it) => s + it.quantity * it.rate, 0);
  const discountAmt = (subtotal * (invoice.discount ?? 0)) / 100;
  const afterDiscount = subtotal - discountAmt;
  const taxAmt = (afterDiscount * (invoice.taxRate ?? 0)) / 100;
  return { subtotal, discountAmt, taxAmt, total: afterDiscount + taxAmt };
}

const STATUS_STYLE: Record<string, string> = {
  draft: "bg-white/5 text-white/40",
  sent: "bg-amber-400/10 text-amber-300",
  paid: "bg-emerald-400/10 text-emerald-300",
};

export default function InvoicesPage() {
  const router = useRouter();
  const { user, profile, initializing } = useAuth();
  const { invoices, saveInvoice, deleteInvoice, loading } = useFreelancing();

  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [clientName, setClientName] = useState("");
  const [clientEmail, setClientEmail] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [items, setItems] = useState<InvoiceItem[]>([emptyItem()]);
  const [taxRate, setTaxRate] = useState("");
  const [discount, setDiscount] = useState("");
  const [notes, setNotes] = useState("");
  const [dueDays, setDueDays] = useState("14");

  useEffect(() => {
    if (initializing) return;
    if (!user) router.replace("/");
  }, [initializing, user, router]);

  const draft = useMemo(
    () => ({ items, taxRate: Number(taxRate) || 0, discount: Number(discount) || 0 }),
    [items, taxRate, discount]
  );
  const totals = invoiceTotals(draft);

  if (initializing || !user || !profile) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#020203]">
        <Spinner className="h-8 w-8" />
      </div>
    );
  }

  const resetForm = () => {
    setClientName("");
    setClientEmail("");
    setCompanyName("");
    setItems([emptyItem()]);
    setTaxRate("");
    setDiscount("");
    setNotes("");
    setDueDays("14");
  };

  const submit = async () => {
    if (!clientName.trim()) {
      toast({ title: "Client is required", description: "Who are you invoicing?" });
      return;
    }
    const clean = items.filter((it) => it.description.trim() && it.rate > 0);
    if (!clean.length) {
      toast({ title: "Add an item", description: "An invoice needs at least one line item." });
      return;
    }
    setSaving(true);
    try {
      const today = new Date();
      const due = new Date(today);
      due.setDate(due.getDate() + (Number(dueDays) || 14));
      const num = `INV-${String(invoices.length + 1).padStart(3, "0")}-${today.getFullYear()}`;
      await saveInvoice({
        number: num,
        clientName: clientName.trim(),
        clientEmail: clientEmail.trim(),
        companyName: companyName.trim() || profile.displayName,
        companyEmail: profile.email || "",
        issueDate: today.toISOString(),
        dueDate: due.toISOString(),
        items: clean,
        taxRate: Number(taxRate) || 0,
        discount: Number(discount) || 0,
        notes: notes.trim(),
        paymentInstructions: "Telebirr 09•• ••• ••• · CBE Birr 1••••••••••••",
        currency: "ETB",
        status: "draft",
      });
      setOpen(false);
      resetForm();
      toast({ title: "Invoice created", description: `${num} saved as draft.` });
    } catch (e) {
      toast({ title: "Couldn't save", description: e instanceof Error ? e.message : "Try again." });
    } finally {
      setSaving(false);
    }
  };

  const updateItem = (id: string, patch: Partial<InvoiceItem>) =>
    setItems((prev) => prev.map((it) => (it.id === id ? { ...it, ...patch } : it)));

  const download = (inv: Invoice) => {
    const t = invoiceTotals(inv);
    const sym = inv.currency === "ETB" ? "Br" : "$";
    const rows = inv.items
      .map(
        (it, i) => `<tr>
          <td style="padding:10px 12px;border-bottom:1px solid #eee">${i + 1}</td>
          <td style="padding:10px 12px;border-bottom:1px solid #eee">${it.description}</td>
          <td style="padding:10px 12px;border-bottom:1px solid #eee;text-align:right">${it.quantity}</td>
          <td style="padding:10px 12px;border-bottom:1px solid #eee;text-align:right">${sym}${it.rate.toLocaleString()}</td>
          <td style="padding:10px 12px;border-bottom:1px solid #eee;text-align:right">${sym}${(it.quantity * it.rate).toLocaleString()}</td>
        </tr>`
      )
      .join("");
    const html = `<!doctype html><html><head><title>${inv.number}</title><style>
      body{font-family:Georgia,serif;color:#111;max-width:720px;margin:40px auto;padding:0 24px}
      h1{font-size:26px;font-weight:400}.muted{color:#666;font-size:13px}
      table{width:100%;border-collapse:collapse;margin-top:24px;font-size:14px}
      th{text-align:right;padding:10px 12px;border-bottom:2px solid #111;font-size:12px;text-transform:uppercase}
      th:nth-child(1),th:nth-child(2){text-align:left}
      .totals{width:320px;margin-left:auto;margin-top:20px;font-size:14px}
      .totals td{padding:6px 12px}.totals .grand{font-size:18px;border-top:2px solid #111}
    </style></head><body>
      <div style="display:flex;justify-content:space-between;align-items:flex-start">
        <div><h1>INVOICE</h1><p class="muted">${inv.number}</p></div>
        <div style="text-align:right"><p style="font-size:18px">${inv.companyName}</p><p class="muted">${inv.companyEmail}</p></div>
      </div>
      <div style="display:flex;justify-content:space-between;margin-top:28px">
        <div><p class="muted">BILL TO</p><p style="font-size:15px">${inv.clientName}</p><p class="muted">${inv.clientEmail}</p></div>
        <div style="text-align:right">
          <p class="muted">Issued: ${formatDate(inv.issueDate)}</p>
          <p class="muted">Due: ${formatDate(inv.dueDate)}</p>
        </div>
      </div>
      <table><thead><tr><th>#</th><th>Description</th><th>Qty</th><th>Rate</th><th>Amount</th></tr></thead><tbody>${rows}</tbody></table>
      <table class="totals">
        <tr><td>Subtotal</td><td style="text-align:right">${sym}${t.subtotal.toLocaleString()}</td></tr>
        <tr><td>Discount</td><td style="text-align:right">-${sym}${t.discountAmt.toLocaleString()}</td></tr>
        <tr><td>Tax</td><td style="text-align:right">${sym}${t.taxAmt.toLocaleString()}</td></tr>
        <tr class="grand"><td>Total due</td><td style="text-align:right">${sym}${t.total.toLocaleString()}</td></tr>
      </table>
      ${inv.notes ? `<p style="margin-top:24px;font-size:13px;color:#555">${inv.notes}</p>` : ""}
      <p style="margin-top:24px;font-size:13px;color:#555">${inv.paymentInstructions}</p>
    </body></html>`;
    const win = window.open("", "_blank");
    if (!win) return;
    win.document.write(html);
    win.document.close();
    win.print();
  };

  return (
    <div className="relative min-h-screen bg-[#020203] text-[var(--color-ink)]">
      <AmbientGlows />
      <SimpleHeader backTo="/freelancing" />
      <main className="relative mx-auto max-w-4xl px-4 pb-24 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4 pt-10">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.4em] text-[#c9a86a]/60">Invoices</p>
            <h1 className="mt-3 font-display text-4xl font-light text-[#f4f1ea]">Get paid in ETB</h1>
          </div>
          <button
            onClick={() => setOpen(true)}
            className="flex items-center gap-2 rounded-xl px-5 py-3 font-sans text-[11px] font-semibold uppercase tracking-[0.2em] text-black transition hover:brightness-110"
            style={{ background: "linear-gradient(90deg, #c9a86a, #e6cca0)" }}
          >
            <Plus className="h-4 w-4" />
            New invoice
          </button>
        </div>

        <div className="mt-8 flex flex-col gap-3">
          {loading ? (
            <div className="flex justify-center py-20">
              <Spinner className="h-8 w-8" />
            </div>
          ) : invoices.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-white/10 py-20 text-center">
              <p className="font-sans text-[13px] text-white/40">No invoices yet. Send your first one.</p>
            </div>
          ) : (
            invoices.map((inv) => {
              const t = invoiceTotals(inv);
              return (
                <div key={inv.id} className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="font-sans text-[14px] font-medium text-[#f4f1ea]">{inv.number}</h3>
                        <span className={cn("rounded-full px-2.5 py-0.5 font-mono text-[9px] uppercase tracking-widest", STATUS_STYLE[inv.status])}>
                          {inv.status}
                        </span>
                      </div>
                      <p className="mt-1 font-sans text-[11px] text-white/40">
                        {inv.clientName} · issued {formatDate(inv.issueDate)} · due {formatDate(inv.dueDate)}
                      </p>
                    </div>
                    <span className="font-sans text-[17px] font-semibold text-[#e6cca0]">
                      {inv.currency === "ETB" ? "Br" : "$"}
                      {t.total.toLocaleString()}
                    </span>
                  </div>
                  <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-white/[0.06] pt-4">
                    {inv.status === "draft" && (
                      <button
                        onClick={async () => {
                          await saveInvoice({ ...inv, status: "sent" });
                          toast({ title: "Marked as sent", description: `${inv.number} is with your client.` });
                        }}
                        className="rounded-lg border border-white/10 px-3 py-1.5 font-mono text-[9px] uppercase tracking-widest text-white/50 transition hover:border-amber-400/40 hover:text-amber-300"
                      >
                        Mark sent
                      </button>
                    )}
                    {inv.status !== "paid" && (
                      <button
                        onClick={async () => {
                          await saveInvoice({ ...inv, status: "paid" });
                          toast({ title: "Payment recorded", description: "The mela score rewards this." });
                        }}
                        className="rounded-lg border border-white/10 px-3 py-1.5 font-mono text-[9px] uppercase tracking-widest text-white/50 transition hover:border-emerald-400/40 hover:text-emerald-300"
                      >
                        Mark paid
                      </button>
                    )}
                    <button
                      onClick={() => download(inv)}
                      className="flex items-center gap-1.5 rounded-lg border border-white/10 px-3 py-1.5 font-mono text-[9px] uppercase tracking-widest text-white/50 transition hover:border-[#c9a86a]/40 hover:text-[#c9a86a]"
                    >
                      <Download className="h-3.5 w-3.5" />
                      Print / PDF
                    </button>
                    <button
                      onClick={async () => {
                        await deleteInvoice(inv.id);
                        toast({ title: "Invoice deleted", description: inv.number });
                      }}
                      className="ml-auto rounded-lg border border-white/10 px-3 py-1.5 font-mono text-[9px] uppercase tracking-widest text-white/40 transition hover:border-red-400/40 hover:text-red-300"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </main>

      <Modal open={open} onClose={() => setOpen(false)} title="New invoice" wide>
        <div className="flex flex-col gap-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <input value={clientName} onChange={(e) => setClientName(e.target.value)} placeholder="Client name *" className="h-11 rounded-xl border border-white/10 bg-white/[0.03] px-4 font-sans text-[13px] text-[#f4f1ea] outline-none transition placeholder:text-white/25 focus:border-[#c9a86a]/60" />
            <input value={clientEmail} onChange={(e) => setClientEmail(e.target.value)} placeholder="Client email" className="h-11 rounded-xl border border-white/10 bg-white/[0.03] px-4 font-sans text-[13px] text-[#f4f1ea] outline-none transition placeholder:text-white/25 focus:border-[#c9a86a]/60" />
          </div>
          <input value={companyName} onChange={(e) => setCompanyName(e.target.value)} placeholder="Your company (defaults to your display name)" className="h-11 w-full rounded-xl border border-white/10 bg-white/[0.03] px-4 font-sans text-[13px] text-[#f4f1ea] outline-none transition placeholder:text-white/25 focus:border-[#c9a86a]/60" />

          <div>
            <div className="flex items-center justify-between">
              <label className="font-mono text-[10px] uppercase tracking-[0.3em] text-white/40">Line items</label>
              <button onClick={() => setItems((p) => [...p, emptyItem()])} className="font-mono text-[10px] uppercase tracking-widest text-[#c9a86a] hover:text-[#e6cca0]">
                + Add item
              </button>
            </div>
            <div className="mt-2 flex flex-col gap-2">
              {items.map((it, i) => (
                <div key={it.id} className="flex items-center gap-2">
                  <span className="font-mono text-[10px] text-white/30">{i + 1}</span>
                  <input
                    value={it.description}
                    onChange={(e) => updateItem(it.id, { description: e.target.value })}
                    placeholder="Description"
                    className="h-10 flex-[2] rounded-lg border border-white/10 bg-white/[0.03] px-3 font-sans text-[12px] text-[#f4f1ea] outline-none placeholder:text-white/25 focus:border-[#c9a86a]/60"
                  />
                  <input
                    type="number"
                    min="1"
                    value={it.quantity}
                    onChange={(e) => updateItem(it.id, { quantity: Number(e.target.value) || 0 })}
                    placeholder="Qty"
                    className="h-10 w-16 rounded-lg border border-white/10 bg-white/[0.03] px-2 font-sans text-[12px] text-[#f4f1ea] outline-none placeholder:text-white/25 focus:border-[#c9a86a]/60"
                  />
                  <input
                    type="number"
                    min="0"
                    value={it.rate}
                    onChange={(e) => updateItem(it.id, { rate: Number(e.target.value) || 0 })}
                    placeholder="Rate"
                    className="h-10 w-24 rounded-lg border border-white/10 bg-white/[0.03] px-2 font-sans text-[12px] text-[#f4f1ea] outline-none placeholder:text-white/25 focus:border-[#c9a86a]/60"
                  />
                  <button
                    onClick={() => setItems((p) => (p.length > 1 ? p.filter((x) => x.id !== it.id) : p))}
                    className="flex h-10 w-9 items-center justify-center rounded-lg text-white/30 transition hover:text-red-300"
                    aria-label="Remove item"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <input type="number" value={taxRate} onChange={(e) => setTaxRate(e.target.value)} placeholder="Tax %" className="h-11 rounded-xl border border-white/10 bg-white/[0.03] px-4 font-sans text-[13px] text-[#f4f1ea] outline-none placeholder:text-white/25 focus:border-[#c9a86a]/60" />
            <input type="number" value={discount} onChange={(e) => setDiscount(e.target.value)} placeholder="Discount %" className="h-11 rounded-xl border border-white/10 bg-white/[0.03] px-4 font-sans text-[13px] text-[#f4f1ea] outline-none placeholder:text-white/25 focus:border-[#c9a86a]/60" />
            <input type="number" value={dueDays} onChange={(e) => setDueDays(e.target.value)} placeholder="Due in days" className="h-11 rounded-xl border border-white/10 bg-white/[0.03] px-4 font-sans text-[13px] text-[#f4f1ea] outline-none placeholder:text-white/25 focus:border-[#c9a86a]/60" />
          </div>
          <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} placeholder="Notes (optional)" className="w-full resize-none rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3 font-sans text-[12px] text-[#f4f1ea] outline-none placeholder:text-white/25 focus:border-[#c9a86a]/60" />

          <div className="flex items-center justify-between rounded-2xl border border-[#c9a86a]/20 bg-[#c9a86a]/5 px-5 py-3">
            <span className="font-mono text-[10px] uppercase tracking-[0.25em] text-white/45">
              Subtotal {totals.subtotal.toLocaleString()} · Tax {totals.taxAmt.toLocaleString()}
            </span>
            <span className="font-sans text-[17px] font-semibold text-[#e6cca0]">Br {totals.total.toLocaleString()}</span>
          </div>

          <button
            onClick={submit}
            disabled={saving}
            className="flex h-12 items-center justify-center gap-2 rounded-xl font-sans text-[12px] font-semibold uppercase tracking-[0.2em] text-black transition hover:brightness-110 disabled:opacity-50"
            style={{ background: "linear-gradient(90deg, #c9a86a, #e6cca0)" }}
          >
            {saving ? <Spinner className="h-4 w-4 text-black" /> : "Create invoice"}
          </button>
        </div>
      </Modal>
    </div>
  );
}
