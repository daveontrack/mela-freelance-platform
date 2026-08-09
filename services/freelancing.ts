import type { FeedEvent, FreelancerProfile, Gig, GigStatus, Invoice, InvoiceInput } from "@/types";
import { db } from "@/lib/adapters";

export async function getFreelancerProfile(uid: string): Promise<FreelancerProfile | null> {
  return db().getFreelancerProfile(uid);
}

export async function upsertFreelancerProfile(
  uid: string,
  data: Partial<FreelancerProfile>
): Promise<void> {
  return db().upsertFreelancerProfile(uid, data);
}

export async function listFreelancerProfiles(): Promise<FreelancerProfile[]> {
  return db().listFreelancerProfiles();
}

export async function listGigs(activeOnly = true): Promise<Gig[]> {
  return db().listGigs(activeOnly);
}

export async function listMyGigs(uid: string): Promise<Gig[]> {
  return db().listMyGigs(uid);
}

export async function createGig(
  uid: string,
  data: Omit<Gig, "id" | "ownerUid" | "createdAt" | "updatedAt">
): Promise<Gig> {
  return db().createGig(uid, data);
}

export async function updateGigStatus(gigId: string, status: GigStatus): Promise<void> {
  return db().updateGigStatus(gigId, status);
}

export async function updateGig(
  gigId: string,
  uid: string,
  patch: Partial<Omit<Gig, "id" | "ownerUid" | "createdAt" | "updatedAt">>
): Promise<Gig> {
  return db().updateGig(gigId, uid, patch);
}

export async function deleteGig(gigId: string, uid: string): Promise<void> {
  return db().deleteGig(gigId, uid);
}

export async function listHubFeed(): Promise<FeedEvent[]> {
  return db().listHubFeed();
}

export async function addFeedEvent(
  event: Omit<FeedEvent, "id" | "createdAt">
): Promise<void> {
  return db().addFeedEvent(event);
}

/* ---------- invoices ---------- */
export async function listInvoices(uid: string): Promise<Invoice[]> {
  return db().listInvoices(uid);
}

export async function saveInvoice(
  uid: string,
  invoice: InvoiceInput
): Promise<Invoice> {
  return db().saveInvoice(uid, invoice);
}

export async function deleteInvoice(uid: string, invoiceId: string): Promise<void> {
  return db().deleteInvoice(uid, invoiceId);
}
