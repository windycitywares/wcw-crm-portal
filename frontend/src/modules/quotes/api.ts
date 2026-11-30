"use client";

import { apiFetch, qs } from "@/lib/client-api";

export type QuoteStatus = "draft" | "sent" | "accepted" | "declined";

export interface QuoteLine {
  name: string;
  sku: string | null;
  quantity: string;
  unit_price: string;
  total: string;
}

export interface Quote {
  id: number;
  number: string;
  deal_id: number;
  deal_title: string | null;
  customer_id: number | null;
  customer_name: string | null;
  status: QuoteStatus;
  expired: boolean;
  currency: string;
  items: QuoteLine[];
  subtotal: string;
  discount: string;
  total: string;
  valid_until: string | null;
  terms: string | null;
  notes: string | null;
  sent_at: string | null;
  decided_at: string | null;
  created_at: string;
}

export interface QuoteInput {
  valid_until?: string | null;
  discount?: string;
  terms?: string | null;
  notes?: string | null;
  refresh_lines?: boolean;
}

const json = (method: string, body: unknown): RequestInit => ({ method, body: JSON.stringify(body) });

export const quotesApi = {
  forDeal: (dealId: number) => apiFetch<{ items: Quote[]; count: number }>(`/quotes${qs({ deal_id: dealId })}`),
  create: (dealId: number, data: QuoteInput) => apiFetch<Quote>("/quotes", json("POST", { deal_id: dealId, ...data })),
  update: (id: number, data: QuoteInput) => apiFetch<Quote>(`/quotes/${id}`, json("PATCH", data)),
  setStatus: (id: number, status: QuoteStatus) => apiFetch<Quote>(`/quotes/${id}/status`, json("POST", { status })),
  remove: (id: number) => apiFetch<void>(`/quotes/${id}`, { method: "DELETE" }),
};

export const STATUS_LABEL: Record<QuoteStatus, string> = { draft: "Draft", sent: "Sent", accepted: "Accepted", declined: "Declined" };
export const STATUS_TONE: Record<QuoteStatus, "neutral" | "info" | "success" | "danger"> = {
  draft: "neutral", sent: "info", accepted: "success", declined: "danger",
};
