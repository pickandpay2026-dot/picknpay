"use client";

import { useCallback, useEffect, useState } from "react";
import { authApi } from "@/lib/api";
import { useAuth } from "@/lib/AuthContext";
import { formatCents } from "@/lib/money";

function readableStatus(value) {
  return String(value || "unknown").replaceAll("_", " ");
}

function pageMeta(meta) {
  return meta || { current_page: 1, last_page: 1, total: 0 };
}

export default function AdminPaymentsPage() {
  const { token } = useAuth();
  const [section, setSection] = useState("receipts");
  const [destinationStatus, setDestinationStatus] = useState("pending_review");
  const [paymentStatus, setPaymentStatus] = useState("processing");
  const [refundStatus, setRefundStatus] = useState("pending");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [destinations, setDestinations] = useState([]);
  const [payments, setPayments] = useState([]);
  const [refunds, setRefunds] = useState([]);
  const [meta, setMeta] = useState(pageMeta());
  const [destinationForms, setDestinationForms] = useState({});
  const [paymentForms, setPaymentForms] = useState({});
  const [refundForms, setRefundForms] = useState({});
  const [openDestinationId, setOpenDestinationId] = useState(null);
  const [openPaymentId, setOpenPaymentId] = useState(null);
  const [openRefundId, setOpenRefundId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [savingAction, setSavingAction] = useState("");
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState("");

  const refresh = useCallback(async (signal) => {
    if (!token) return;
    setLoading(true);
    setError("");
    try {
      const response = section === "destinations"
        ? await authApi.adminPaymentDestinations(token, {
          ...(destinationStatus === "all" ? {} : { status: destinationStatus }),
          page,
        }, { signal })
        : section === "refunds"
          ? await authApi.adminPaymentRefunds(token, {
            ...(refundStatus === "all" ? {} : { status: refundStatus }),
            ...(search ? { search } : {}),
            page,
          }, { signal })
          : await authApi.adminManualPayments(token, {
          ...(paymentStatus === "all" ? {} : { status: paymentStatus }),
          ...(search ? { search } : {}),
          page,
        }, { signal });

      if (section === "destinations") setDestinations(response.data || []);
      else if (section === "refunds") setRefunds(response.data || []);
      else setPayments(response.data || []);
      setMeta(pageMeta(response.meta));
    } catch (requestError) {
      if (!signal?.aborted) setError(requestError.data?.message || "Payment operations could not be loaded.");
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, [destinationStatus, page, paymentStatus, refundStatus, search, section, token]);

  useEffect(() => {
    const controller = new AbortController();
    window.queueMicrotask(() => refresh(controller.signal));
    return () => controller.abort();
  }, [refresh]);

  function changeSection(nextSection) {
    setSection(nextSection);
    setPage(1);
    setError("");
    setFeedback("");
  }

  function submitSearch(event) {
    event.preventDefault();
    setSearch(searchInput.trim().replace(/^#/, ""));
    setPage(1);
  }

  function updateDestinationForm(destination, field, value) {
    setDestinationForms((current) => ({
      ...current,
      [destination.id]: { ...(current[destination.id] || {}), [field]: value },
    }));
  }

  function updatePaymentForm(payment, field, value) {
    setPaymentForms((current) => ({
      ...current,
      [payment.id]: { ...(current[payment.id] || {}), [field]: value },
    }));
  }

  function updateRefundForm(refund, field, value) {
    setRefundForms((current) => ({
      ...current,
      [refund.id]: { ...(current[refund.id] || {}), [field]: value },
    }));
  }

  async function reviewDestination(event, destination, decision) {
    event.preventDefault();
    const form = destinationForms[destination.id] || {};
    setSavingAction(`destination-${destination.id}`);
    setError("");
    setFeedback("");
    try {
      const response = decision === "verify"
        ? await authApi.verifyPaymentDestination(token, destination.id, {
          verification_reference: form.verification_reference?.trim(),
        })
        : await authApi.rejectPaymentDestination(token, destination.id, {
          reason: form.rejection_reason?.trim(),
        });
      setFeedback(response.message || "Payment destination review saved.");
      setOpenDestinationId(null);
      await refresh();
    } catch (requestError) {
      setError(requestError.data?.message || "Payment destination review could not be saved.");
    } finally {
      setSavingAction("");
    }
  }

  async function resolvePayment(event, payment, decision) {
    event.preventDefault();
    const form = {
      verification_reference: "",
      verification_notes: "",
      verified_receipt_number: payment.manual_receipt?.receipt_number || "",
      verified_amount_cents: String(payment.amount_cents || ""),
      verified_destination_number: payment.destination_snapshot?.destination_number || "",
      reason: "",
      ...(paymentForms[payment.id] || {}),
    };
    setSavingAction(`payment-${payment.id}`);
    setError("");
    setFeedback("");
    const payload = decision === "verified"
      ? {
        decision,
        verification_reference: form.verification_reference?.trim(),
        verification_notes: form.verification_notes?.trim() || null,
        verified_receipt_number: form.verified_receipt_number?.trim(),
        verified_amount_cents: Number(form.verified_amount_cents),
        verified_destination_number: form.verified_destination_number?.trim(),
      }
      : {
        decision,
        verification_reference: form.verification_reference?.trim(),
        reason: form.reason?.trim(),
      };

    try {
      const response = await authApi.resolveManualPayment(token, payment.id, payload);
      setFeedback(response.message || "Payment receipt resolution saved.");
      setOpenPaymentId(null);
      await refresh();
    } catch (requestError) {
      setError(requestError.data?.message || "Payment receipt could not be resolved.");
    } finally {
      setSavingAction("");
    }
  }

  async function resolveRefund(event, refund) {
    event.preventDefault();
    const form = refundForms[refund.id] || {};
    setSavingAction(`refund-${refund.id}`);
    setError("");
    setFeedback("");
    try {
      const response = await authApi.resolvePaymentRefund(token, refund.id, {
        provider_reference: form.provider_reference?.trim(),
        resolution_notes: form.resolution_notes?.trim() || null,
      });
      setFeedback(response.message || "Merchant refund recorded.");
      setOpenRefundId(null);
      await refresh();
    } catch (requestError) {
      setError(requestError.data?.message || "Merchant refund could not be recorded.");
    } finally {
      setSavingAction("");
    }
  }

  const activeRows = section === "destinations" ? destinations : section === "refunds" ? refunds : payments;

  return (
    <div className="space-y-6">
      <header>
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-brand">Administration</p>
        <h1 className="mt-2 text-2xl font-bold text-ink">Payment operations</h1>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-muted">
          Verify merchant destinations and compare customer receipt claims with merchant M-PESA statements. A customer-submitted receipt is not proof of payment.
        </p>
      </header>

      {feedback && <p role="status" className="rounded-xl border border-success/25 bg-success/10 p-4 text-sm text-success">{feedback}</p>}
      {error && (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-danger/30 bg-surface p-4 text-sm text-danger">
          <p>{error}</p>
          <button type="button" onClick={() => refresh()} className="min-h-10 rounded-lg border border-border px-3 font-semibold text-ink focus-visible:ring-2 focus-visible:ring-focus">Retry</button>
        </div>
      )}

      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Payment operations">
        <button type="button" role="tab" aria-selected={section === "receipts"} onClick={() => changeSection("receipts")} className={`min-h-11 rounded-xl px-4 text-sm font-semibold focus-visible:ring-2 focus-visible:ring-focus ${section === "receipts" ? "bg-brand text-white" : "border border-border bg-surface text-muted hover:text-ink"}`}>
          Receipt reconciliation
        </button>
        <button type="button" role="tab" aria-selected={section === "destinations"} onClick={() => changeSection("destinations")} className={`min-h-11 rounded-xl px-4 text-sm font-semibold focus-visible:ring-2 focus-visible:ring-focus ${section === "destinations" ? "bg-brand text-white" : "border border-border bg-surface text-muted hover:text-ink"}`}>
          Merchant destinations
        </button>
        <button type="button" role="tab" aria-selected={section === "refunds"} onClick={() => changeSection("refunds")} className={`min-h-11 rounded-xl px-4 text-sm font-semibold focus-visible:ring-2 focus-visible:ring-focus ${section === "refunds" ? "bg-brand text-white" : "border border-border bg-surface text-muted hover:text-ink"}`}>
          Merchant refunds
        </button>
      </div>

      {section !== "destinations" && (
        <form onSubmit={submitSearch} className="flex flex-wrap gap-2 rounded-2xl border border-border bg-surface p-4">
          <label className="sr-only" htmlFor="payment-order-search">Search by parent order or merchant order ID</label>
          <input id="payment-order-search" type="search" inputMode="numeric" pattern="#?[0-9]*" value={searchInput} onChange={(event) => setSearchInput(event.target.value)} placeholder="Parent or merchant order ID" className="min-h-11 min-w-0 flex-1 rounded-xl border border-border bg-surface-raised px-3 text-sm text-ink focus-visible:ring-2 focus-visible:ring-focus" />
          <button type="submit" className="min-h-11 rounded-xl bg-brand px-4 text-sm font-semibold text-white focus-visible:ring-2 focus-visible:ring-focus">Search</button>
          {search && <button type="button" onClick={() => { setSearchInput(""); setSearch(""); setPage(1); }} className="min-h-11 rounded-xl border border-border px-4 text-sm font-semibold text-ink focus-visible:ring-2 focus-visible:ring-focus">Clear</button>}
        </form>
      )}

      <section className="space-y-4 rounded-2xl border border-border bg-surface p-4 shadow-sm sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-ink">{section === "receipts" ? "Manual M-PESA receipts" : section === "refunds" ? "Merchant refunds" : "Merchant payment destinations"}</h2>
            <p className="mt-1 text-sm text-muted">{meta.total} record(s) · page {meta.current_page} of {meta.last_page}</p>
          </div>
          <label className="grid gap-1 text-xs font-semibold text-muted">
            Status
            {section === "receipts" ? (
              <select value={paymentStatus} onChange={(event) => { setPaymentStatus(event.target.value); setPage(1); }} className="min-h-11 rounded-lg border border-border bg-surface-raised px-3 text-sm text-ink focus-visible:ring-2 focus-visible:ring-focus">
                <option value="processing">Awaiting review</option>
                <option value="successful">Verified</option>
                <option value="failed">Rejected</option>
                <option value="all">All</option>
              </select>
            ) : section === "refunds" ? (
              <select value={refundStatus} onChange={(event) => { setRefundStatus(event.target.value); setPage(1); }} className="min-h-11 rounded-lg border border-border bg-surface-raised px-3 text-sm text-ink focus-visible:ring-2 focus-visible:ring-focus">
                <option value="pending">Awaiting refund record</option>
                <option value="confirmed">Recorded</option>
                <option value="rejected">Rejected</option>
                <option value="all">All</option>
              </select>
            ) : (
              <select value={destinationStatus} onChange={(event) => { setDestinationStatus(event.target.value); setPage(1); }} className="min-h-11 rounded-lg border border-border bg-surface-raised px-3 text-sm text-ink focus-visible:ring-2 focus-visible:ring-focus">
                <option value="pending_review">Awaiting review</option>
                <option value="verified">Verified</option>
                <option value="rejected">Rejected</option>
                <option value="suspended">Suspended</option>
                <option value="all">All</option>
              </select>
            )}
          </label>
        </div>

        {loading ? (
          <p role="status" className="rounded-xl bg-surface-raised p-5 text-sm text-muted">Loading payment records...</p>
        ) : activeRows.length === 0 ? (
          <p className="rounded-xl border border-dashed border-border p-8 text-center text-sm text-muted">
            {section === "receipts" ? "No manual payment receipts match this status." : section === "refunds" ? "No merchant refunds match this status." : "No merchant payment destinations match this status."}
          </p>
        ) : section === "destinations" ? destinations.map((destination) => {
          const form = destinationForms[destination.id] || {};
          const isOpen = openDestinationId === destination.id;
          return (
            <article key={destination.id} className="space-y-3 rounded-xl border border-border bg-surface-raised p-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-semibold text-ink">{destination.merchant_name || `Merchant #${destination.merchant_id}`}</h3>
                    <span className="rounded-full border border-brand/25 px-2.5 py-1 text-xs capitalize text-brand">{readableStatus(destination.status)}</span>
                  </div>
                  <p className="mt-1 text-sm text-muted">{destination.label} · {readableStatus(destination.type)} · {destination.destination_number}</p>
                  {destination.account_reference && <p className="mt-1 text-sm text-muted">Account reference: {destination.account_reference}</p>}
                  <p className="mt-1 text-xs text-muted">Submitted {new Date(destination.created_at).toLocaleString("en-KE")}</p>
                  {destination.rejection_reason && <p className="mt-2 text-sm text-danger">Review reason: {destination.rejection_reason}</p>}
                  {destination.verification_reference && <p className="mt-2 text-sm text-muted">Verification reference: {destination.verification_reference}</p>}
                </div>
                {destination.status === "pending_review" && (
                  <button type="button" onClick={() => setOpenDestinationId(isOpen ? null : destination.id)} className="min-h-11 shrink-0 rounded-lg border border-brand/35 px-4 text-sm font-semibold text-brand hover:bg-brand/5 focus-visible:ring-2 focus-visible:ring-focus">
                    {isOpen ? "Close review" : "Review destination"}
                  </button>
                )}
              </div>
              {isOpen && destination.status === "pending_review" && (
                <div className="grid gap-4 border-t border-border pt-4 lg:grid-cols-2">
                  <form onSubmit={(event) => reviewDestination(event, destination, "verify")} className="space-y-3 rounded-xl border border-success/20 bg-success/5 p-4">
                    <h4 className="font-semibold text-ink">Verify destination</h4>
                    <label className="grid gap-1 text-sm font-medium text-ink">
                      External account verification reference
                      <input required minLength={4} maxLength={120} value={form.verification_reference || ""} onChange={(event) => updateDestinationForm(destination, "verification_reference", event.target.value)} className="min-h-11 rounded-lg border border-border bg-surface px-3 text-ink focus-visible:ring-2 focus-visible:ring-focus" />
                    </label>
                    <button type="submit" disabled={savingAction === `destination-${destination.id}`} className="min-h-11 rounded-lg bg-success px-4 text-sm font-semibold text-white disabled:opacity-60 focus-visible:ring-2 focus-visible:ring-focus">{savingAction === `destination-${destination.id}` ? "Saving..." : "Confirm verification"}</button>
                  </form>
                  <form onSubmit={(event) => reviewDestination(event, destination, "reject")} className="space-y-3 rounded-xl border border-danger/20 bg-danger/5 p-4">
                    <h4 className="font-semibold text-ink">Reject destination</h4>
                    <label className="grid gap-1 text-sm font-medium text-ink">
                      Reason
                      <textarea required minLength={5} maxLength={1000} rows={3} value={form.rejection_reason || ""} onChange={(event) => updateDestinationForm(destination, "rejection_reason", event.target.value)} className="rounded-lg border border-border bg-surface px-3 py-2 text-ink focus-visible:ring-2 focus-visible:ring-focus" />
                    </label>
                    <button type="submit" disabled={savingAction === `destination-${destination.id}`} className="min-h-11 rounded-lg border border-danger/40 px-4 text-sm font-semibold text-danger disabled:opacity-60 focus-visible:ring-2 focus-visible:ring-focus">Reject destination</button>
                  </form>
                </div>
              )}
            </article>
          );
        }) : section === "refunds" ? refunds.map((refund) => {
          const form = refundForms[refund.id] || {};
          const isOpen = openRefundId === refund.id;
          const isPending = refund.status === "pending";
          return (
            <article key={refund.id} className="space-y-3 rounded-xl border border-border bg-surface-raised p-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-semibold text-ink">Parent order #{refund.order?.id} · Merchant order #{refund.payment?.merchant_order_id || "unavailable"} · {refund.merchant_name || "Merchant payment"}</h3>
                    <span className="rounded-full border border-brand/25 px-2.5 py-1 text-xs capitalize text-brand">{readableStatus(refund.status)}</span>
                  </div>
                  <p className="mt-1 text-sm text-muted">Customer: {refund.order?.customer_name || "Unknown"} · {refund.order?.customer_email || ""}</p>
                  <p className="mt-1 text-sm text-muted">Refund amount: <span className="font-semibold text-ink">{formatCents(refund.amount_cents)}</span> · Payment #{refund.payment?.id} · Receipt {refund.payment?.receipt_number || "unavailable"}</p>
                  <p className="mt-1 text-sm text-muted">Reason: {refund.reason}</p>
                  <p className="mt-1 text-xs text-muted">Requested {new Date(refund.created_at).toLocaleString("en-KE")}{refund.initiated_by ? ` by ${refund.initiated_by}` : ""}</p>
                  {refund.provider_reference && <p className="mt-2 text-sm text-muted">External refund reference: {refund.provider_reference}</p>}
                  {refund.resolution_notes && <p className="mt-1 text-sm text-muted">Admin note: {refund.resolution_notes}</p>}
                </div>
                {isPending && (
                  <button type="button" onClick={() => setOpenRefundId(isOpen ? null : refund.id)} className="min-h-11 shrink-0 rounded-lg border border-brand/35 px-4 text-sm font-semibold text-brand hover:bg-brand/5 focus-visible:ring-2 focus-visible:ring-focus">
                    {isOpen ? "Close record form" : "Record refund"}
                  </button>
                )}
              </div>
              {isOpen && isPending && (
                <form onSubmit={(event) => resolveRefund(event, refund)} className="space-y-3 border-t border-border pt-4">
                  <p className="text-sm leading-6 text-muted">The merchant must send this refund directly. Record it after checking the external merchant payment statement; this form does not move funds.</p>
                  <label className="grid gap-1 text-sm font-medium text-ink">External refund receipt or statement reference
                    <input required minLength={4} maxLength={120} value={form.provider_reference || ""} onChange={(event) => updateRefundForm(refund, "provider_reference", event.target.value)} className="min-h-11 rounded-lg border border-border bg-surface px-3 text-ink focus-visible:ring-2 focus-visible:ring-focus" />
                  </label>
                  <label className="grid gap-1 text-sm font-medium text-ink">Notes (optional)
                    <textarea maxLength={2000} rows={2} value={form.resolution_notes || ""} onChange={(event) => updateRefundForm(refund, "resolution_notes", event.target.value)} className="rounded-lg border border-border bg-surface px-3 py-2 text-ink focus-visible:ring-2 focus-visible:ring-focus" />
                  </label>
                  <button type="submit" disabled={savingAction === `refund-${refund.id}`} className="min-h-11 rounded-lg bg-success px-4 text-sm font-semibold text-white disabled:opacity-60 focus-visible:ring-2 focus-visible:ring-focus">{savingAction === `refund-${refund.id}` ? "Saving..." : "Confirm refund recorded"}</button>
                </form>
              )}
            </article>
          );
        }) : payments.map((payment) => {
          const form = {
            verification_reference: "",
            verification_notes: "",
            verified_receipt_number: payment.manual_receipt?.receipt_number || "",
            verified_amount_cents: String(payment.amount_cents || ""),
            verified_destination_number: payment.destination_snapshot?.destination_number || "",
            reason: "",
            ...(paymentForms[payment.id] || {}),
          };
          const isOpen = openPaymentId === payment.id;
          const isAwaitingReview = payment.manual_receipt?.status === "submitted" && payment.status === "processing";
          return (
            <article key={payment.id} className="space-y-3 rounded-xl border border-border bg-surface-raised p-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-semibold text-ink">Parent order #{payment.order?.id} · Merchant order #{payment.merchant_order_id || "unavailable"} · {payment.merchant_order?.merchant?.business_name || "Merchant payment"}</h3>
                    <span className="rounded-full border border-brand/25 px-2.5 py-1 text-xs capitalize text-brand">{readableStatus(payment.status)}</span>
                  </div>
                  <p className="mt-1 text-sm text-muted">Customer: {payment.user?.name || "Unknown"} · {payment.user?.email || ""}</p>
                  <p className="mt-1 text-sm text-muted">Claimed receipt: <span className="font-semibold text-ink">{payment.manual_receipt?.receipt_number || "Not available"}</span></p>
                  <p className="mt-1 text-sm text-muted">Amount: {formatCents(payment.amount_cents)} · Phone: {payment.phone}</p>
                  <p className="mt-1 text-sm text-muted">Destination: {payment.destination_snapshot?.type || "unknown"} · {payment.destination_snapshot?.destination_number || "unknown"}</p>
                  <p className="mt-1 text-xs text-muted">Submitted {payment.manual_receipt?.submitted_at ? new Date(payment.manual_receipt.submitted_at).toLocaleString("en-KE") : "date unavailable"}</p>
                  {payment.manual_receipt?.resolution_reference && <p className="mt-2 text-sm text-muted">Resolution reference: {payment.manual_receipt.resolution_reference}</p>}
                  {payment.manual_receipt?.resolution_notes && <p className="mt-1 text-sm text-muted">Resolution note: {payment.manual_receipt.resolution_notes}</p>}
                </div>
                {isAwaitingReview && (
                  <button type="button" onClick={() => setOpenPaymentId(isOpen ? null : payment.id)} className="min-h-11 shrink-0 rounded-lg border border-brand/35 px-4 text-sm font-semibold text-brand hover:bg-brand/5 focus-visible:ring-2 focus-visible:ring-focus">
                    {isOpen ? "Close review" : "Review receipt"}
                  </button>
                )}
              </div>

              {isOpen && isAwaitingReview && (
                <div className="grid gap-4 border-t border-border pt-4 lg:grid-cols-2">
                  <form onSubmit={(event) => resolvePayment(event, payment, "verified")} className="space-y-3 rounded-xl border border-success/20 bg-success/5 p-4">
                    <h4 className="font-semibold text-ink">Match against merchant statement</h4>
                    <p className="text-xs leading-5 text-muted">Confirm the receipt number, exact amount, and destination from the merchant&apos;s statement before approving.</p>
                    <label className="grid gap-1 text-sm font-medium text-ink">Statement line/reference
                      <input required minLength={4} maxLength={120} value={form.verification_reference} onChange={(event) => updatePaymentForm(payment, "verification_reference", event.target.value)} className="min-h-11 rounded-lg border border-border bg-surface px-3 text-ink focus-visible:ring-2 focus-visible:ring-focus" />
                    </label>
                    <label className="grid gap-1 text-sm font-medium text-ink">Verified receipt number
                      <input required minLength={8} maxLength={64} pattern="[A-Za-z0-9]+" value={form.verified_receipt_number} onChange={(event) => updatePaymentForm(payment, "verified_receipt_number", event.target.value)} className="min-h-11 rounded-lg border border-border bg-surface px-3 text-ink focus-visible:ring-2 focus-visible:ring-focus" />
                    </label>
                    <label className="grid gap-1 text-sm font-medium text-ink">Verified amount (cents)
                      <input required type="number" min="1" step="1" value={form.verified_amount_cents} onChange={(event) => updatePaymentForm(payment, "verified_amount_cents", event.target.value)} className="min-h-11 rounded-lg border border-border bg-surface px-3 text-ink focus-visible:ring-2 focus-visible:ring-focus" />
                    </label>
                    <label className="grid gap-1 text-sm font-medium text-ink">Verified destination number
                      <input required minLength={5} maxLength={12} pattern="[0-9]{5,12}" value={form.verified_destination_number} onChange={(event) => updatePaymentForm(payment, "verified_destination_number", event.target.value)} className="min-h-11 rounded-lg border border-border bg-surface px-3 text-ink focus-visible:ring-2 focus-visible:ring-focus" />
                    </label>
                    <label className="grid gap-1 text-sm font-medium text-ink">Notes (optional)
                      <textarea maxLength={2000} rows={2} value={form.verification_notes} onChange={(event) => updatePaymentForm(payment, "verification_notes", event.target.value)} className="rounded-lg border border-border bg-surface px-3 py-2 text-ink focus-visible:ring-2 focus-visible:ring-focus" />
                    </label>
                    <button type="submit" disabled={savingAction === `payment-${payment.id}`} className="min-h-11 rounded-lg bg-success px-4 text-sm font-semibold text-white disabled:opacity-60 focus-visible:ring-2 focus-visible:ring-focus">{savingAction === `payment-${payment.id}` ? "Saving..." : "Verify payment"}</button>
                  </form>

                  <form onSubmit={(event) => resolvePayment(event, payment, "rejected")} className="space-y-3 rounded-xl border border-danger/20 bg-danger/5 p-4">
                    <h4 className="font-semibold text-ink">Reject unmatched receipt</h4>
                    <label className="grid gap-1 text-sm font-medium text-ink">Resolution reference
                      <input required minLength={4} maxLength={120} value={form.verification_reference} onChange={(event) => updatePaymentForm(payment, "verification_reference", event.target.value)} className="min-h-11 rounded-lg border border-border bg-surface px-3 text-ink focus-visible:ring-2 focus-visible:ring-focus" />
                    </label>
                    <label className="grid gap-1 text-sm font-medium text-ink">Reason
                      <textarea required minLength={5} maxLength={1000} rows={4} value={form.reason} onChange={(event) => updatePaymentForm(payment, "reason", event.target.value)} className="rounded-lg border border-border bg-surface px-3 py-2 text-ink focus-visible:ring-2 focus-visible:ring-focus" />
                    </label>
                    <button type="submit" disabled={savingAction === `payment-${payment.id}`} className="min-h-11 rounded-lg border border-danger/40 px-4 text-sm font-semibold text-danger disabled:opacity-60 focus-visible:ring-2 focus-visible:ring-focus">Reject receipt</button>
                  </form>
                </div>
              )}
            </article>
          );
        })}

        <div className="flex items-center justify-between gap-3 border-t border-border pt-4">
          <button type="button" disabled={loading || meta.current_page <= 1} onClick={() => setPage((current) => Math.max(1, current - 1))} className="min-h-10 rounded-lg border border-border px-3 text-sm font-semibold text-ink disabled:opacity-40 focus-visible:ring-2 focus-visible:ring-focus">Previous</button>
          <span className="text-xs text-muted">Page {meta.current_page} / {meta.last_page}</span>
          <button type="button" disabled={loading || meta.current_page >= meta.last_page} onClick={() => setPage((current) => current + 1)} className="min-h-10 rounded-lg border border-border px-3 text-sm font-semibold text-ink disabled:opacity-40 focus-visible:ring-2 focus-visible:ring-focus">Next</button>
        </div>
      </section>
    </div>
  );
}
