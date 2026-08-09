import { NextRequest, NextResponse } from "next/server";
import { resolveServerUser } from "@/lib/server-auth";
import { getServiceClient } from "@/lib/supabase-admin";
import type { Invoice } from "@/types";

export const runtime = "nodejs";

function mapInvoice(r: Record<string, unknown>): Invoice {
  return {
    id: String(r.id),
    uid: String(r.uid),
    number: String(r.number),
    clientName: String(r.client_name),
    clientEmail: String(r.client_email ?? ""),
    companyName: String(r.company_name ?? ""),
    companyEmail: String(r.company_email ?? ""),
    issueDate: String(r.issue_date),
    dueDate: String(r.due_date ?? ""),
    items: (r.items as Invoice["items"]) ?? [],
    taxRate: Number(r.tax_rate ?? 0),
    discount: Number(r.discount ?? 0),
    notes: String(r.notes ?? ""),
    paymentInstructions: String(r.payment_instructions ?? ""),
    currency: (r.currency as Invoice["currency"]) ?? "ETB",
    status: (r.status as Invoice["status"]) ?? "draft",
    createdAt: String(r.created_at ?? new Date().toISOString()),
  };
}

/**
 * GET /api/invoices
 * Lists the verified session user's invoices. Reads are served by the service
 * client because the RLS select policy is scoped to auth.uid.
 */
export async function GET(req: NextRequest) {
  const client = getServiceClient();
  if (!client) {
    return NextResponse.json({ error: "Supabase is not configured." }, { status: 501 });
  }
  const identity = await resolveServerUser(req);
  if (!identity) {
    return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  }

  const { data, error } = await client
    .from("invoices")
    .select("*")
    .eq("uid", identity.id)
    .order("created_at", { ascending: false });
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json(((data ?? []) as Record<string, unknown>[]).map(mapInvoice));
}

/**
 * POST /api/invoices
 * Create or update an invoice (upsert by id when an existing id is passed).
 * uid is always the verified session user.
 */
export async function POST(req: NextRequest) {
  const client = getServiceClient();
  if (!client) {
    return NextResponse.json({ error: "Supabase is not configured." }, { status: 501 });
  }
  const identity = await resolveServerUser(req);
  if (!identity) {
    return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  }
  const uid = identity.id;

  const body = (await req.json()) as Record<string, unknown>;
  const payload: Record<string, unknown> = {
    uid,
    number: String(body.number ?? ""),
    client_name: String(body.clientName ?? ""),
    client_email: String(body.clientEmail ?? ""),
    company_name: String(body.companyName ?? ""),
    company_email: String(body.companyEmail ?? ""),
    issue_date: String(body.issueDate ?? new Date().toISOString().slice(0, 10)),
    due_date: String(body.dueDate ?? ""),
    items: Array.isArray(body.items) ? body.items : [],
    tax_rate: Number(body.taxRate ?? 0),
    discount: Number(body.discount ?? 0),
    notes: String(body.notes ?? ""),
    payment_instructions: String(body.paymentInstructions ?? ""),
    currency: body.currency ?? "ETB",
    status: body.status ?? "draft",
  };

  const existingId = typeof body.id === "string" && body.id ? body.id : null;
  if (existingId) {
    const owner = await client.from("invoices").select("uid").eq("id", existingId).maybeSingle();
    if (!owner.data) {
      return NextResponse.json({ error: "Invoice not found" }, { status: 404 });
    }
    if ((owner.data as Record<string, unknown>).uid !== uid) {
      return NextResponse.json({ error: "You do not own this invoice" }, { status: 403 });
    }
    const { data, error } = await client
      .from("invoices")
      .update(payload)
      .eq("id", existingId)
      .select("*")
      .single();
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    return NextResponse.json(mapInvoice(data as Record<string, unknown>));
  }

  const { data, error } = await client.from("invoices").insert(payload).select("*").single();
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json(mapInvoice(data as Record<string, unknown>));
}

/**
 * DELETE /api/invoices  { id }
 * Delete one of the verified session user's invoices.
 */
export async function DELETE(req: NextRequest) {
  const client = getServiceClient();
  if (!client) {
    return NextResponse.json({ error: "Supabase is not configured." }, { status: 501 });
  }
  const identity = await resolveServerUser(req);
  if (!identity) {
    return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  }

  const body = (await req.json()) as Record<string, unknown>;
  const id = typeof body.id === "string" ? body.id : "";
  if (!id) {
    return NextResponse.json({ error: "Missing invoice id" }, { status: 400 });
  }

  const owner = await client.from("invoices").select("uid").eq("id", id).maybeSingle();
  if (!owner.data) {
    return NextResponse.json({ error: "Invoice not found" }, { status: 404 });
  }
  if ((owner.data as Record<string, unknown>).uid !== identity.id) {
    return NextResponse.json({ error: "You do not own this invoice" }, { status: 403 });
  }

  const { error } = await client.from("invoices").delete().eq("id", id);
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}
