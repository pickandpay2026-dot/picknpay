"use client";

import { useCallback, useEffect, useState } from "react";
import { authApi } from "@/lib/api";
import { useAuth } from "@/lib/AuthContext";

const applicationStatuses = {
  pending: {
    label: "Pending review",
    description: "Your application is with the PicknPay team for review.",
    className: "border-amber-400/30 bg-amber-400/10 text-amber-200",
  },
  approved: {
    label: "Approved",
    description: "Your rider application has been approved.",
    className: "border-emerald-400/30 bg-emerald-400/10 text-emerald-200",
  },
  rejected: {
    label: "Not approved",
    description: "Your rider application was not approved.",
    className: "border-rose-400/30 bg-rose-400/10 text-rose-200",
  },
  suspended: {
    label: "Suspended",
    description: "Your rider profile is currently suspended.",
    className: "border-rose-400/30 bg-rose-400/10 text-rose-200",
  },
};

export default function RiderApplicationPage() {
  const { token, user } = useAuth();
  const [application, setApplication] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [phone, setPhone] = useState("");
  const [vehicleType, setVehicleType] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submissionError, setSubmissionError] = useState("");

  const loadApplication = useCallback(async (signal) => {
    try {
      const response = await authApi.riderApplication(token, { signal });
      if (!signal?.aborted) {
        setApplication(response.data);
      }
    } catch (error) {
      if (signal?.aborted) return;

      if (error.status === 404) {
        setApplication(null);
      } else {
        setLoadError(error.data?.message || "Your application status could not be loaded.");
      }
    } finally {
      if (!signal?.aborted) {
        setLoading(false);
      }
    }
  }, [token]);

  useEffect(() => {
    const controller = new AbortController();

    authApi.riderApplication(token, { signal: controller.signal })
      .then((response) => {
        if (!controller.signal.aborted) {
          setApplication(response.data);
        }
      })
      .catch((error) => {
        if (controller.signal.aborted) return;

        if (error.status === 404) {
          setApplication(null);
        } else {
          setLoadError(error.data?.message || "Your application status could not be loaded.");
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });

    return () => controller.abort();
  }, [token]);

  function refreshApplication() {
    setLoading(true);
    setLoadError("");
    loadApplication();
  }

  async function submitApplication(event) {
    event.preventDefault();
    setSubmitting(true);
    setSubmissionError("");

    try {
      const response = await authApi.submitRiderApplication(token, {
        phone,
        vehicle_type: vehicleType,
      });
      setApplication(response.data);
    } catch (error) {
      const validationMessage = Object.values(error.data?.errors || {}).flat()[0];
      setSubmissionError(
        validationMessage || error.data?.message || "Your application could not be submitted. Please try again.",
      );
      if (error.status === 409) {
        setLoading(true);
        await loadApplication();
      }
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return <p role="status" className="mx-auto max-w-3xl rounded-2xl border border-border bg-surface p-5 text-sm text-muted">Loading rider application…</p>;
  }

  if (loadError) {
    return (
      <section className="mx-auto max-w-3xl space-y-4 rounded-2xl border border-rose-400/20 bg-rose-400/10 p-5">
        <p role="alert" className="text-sm text-rose-200">{loadError}</p>
        <button type="button" onClick={refreshApplication} className="rounded-xl border border-border px-4 py-2 text-sm font-semibold text-ink hover:border-brand/50">
          Try again
        </button>
      </section>
    );
  }

  if (application) {
    const status = applicationStatuses[application.status] || {
      label: application.status,
      description: "Your rider application status is shown below.",
      className: "border-border bg-surface text-ink",
    };

    return (
      <div className="mx-auto max-w-3xl space-y-5 pb-12">
        <header>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand">Rider application</p>
          <h1 className="mt-2 text-3xl font-bold text-ink">Your application status</h1>
        </header>

        <section className="glass-panel space-y-4 rounded-2xl p-5 sm:p-6">
          <div className={`inline-flex rounded-full border px-3 py-1.5 text-sm font-semibold ${status.className}`}>
            {status.label}
          </div>
          <p className="text-sm text-muted">{status.description}</p>
          {application.rejection_reason && (
            <div className="rounded-xl border border-border bg-surface/70 p-4">
              <h2 className="text-sm font-semibold text-ink">Review note</h2>
              <p className="mt-1 text-sm text-muted">{application.rejection_reason}</p>
            </div>
          )}
          {application.status === "rejected" && (
            <p className="text-sm text-muted">A new application cannot be submitted from this page. Contact PicknPay support if you believe this decision needs review.</p>
          )}
          <dl className="grid gap-3 border-t border-border pt-4 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-muted">Applicant</dt>
              <dd className="mt-1 font-medium text-ink">{application.full_name}</dd>
            </div>
            <div>
              <dt className="text-muted">Delivery method</dt>
              <dd className="mt-1 font-medium capitalize text-ink">{application.vehicle_type}</dd>
            </div>
          </dl>
          <button type="button" onClick={refreshApplication} className="rounded-xl border border-border px-4 py-2 text-sm font-semibold text-ink transition hover:border-brand/50">
            Refresh status
          </button>
        </section>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-5 pb-12">
      <header>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand">Join the delivery team</p>
        <h1 className="mt-2 text-3xl font-bold text-ink">Apply to become a PicknPay rider</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">
          Send a few details so our team can review your application. Your account name is used as your applicant name.
        </p>
      </header>

      <section className="glass-panel rounded-2xl p-5 sm:p-6">
        <h2 className="text-base font-semibold text-ink">Before you apply</h2>
        <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-6 text-muted">
          <li>Use an active customer account and a Kenyan mobile number we can reach.</li>
          <li>Choose the delivery method you currently use.</li>
          <li>Your application will remain pending until reviewed. No ID or document upload is required here.</li>
        </ul>
      </section>

      {submissionError && (
        <p role="alert" className="rounded-xl border border-rose-400/20 bg-rose-400/10 px-4 py-3 text-sm text-rose-200">
          {submissionError}
        </p>
      )}

      <form onSubmit={submitApplication} className="glass-panel space-y-5 rounded-2xl p-5 sm:p-6">
        <div>
          <label htmlFor="applicant-name" className="mb-2 block text-sm font-semibold text-ink">Applicant name</label>
          <input id="applicant-name" value={user?.name || ""} readOnly className="h-11 w-full rounded-xl border border-border bg-surface px-3 text-sm text-muted" />
          <p className="mt-1.5 text-xs text-muted">To change this name, update your account profile first.</p>
        </div>

        <div>
          <label htmlFor="rider-phone" className="mb-2 block text-sm font-semibold text-ink">Contact mobile number</label>
          <input
            id="rider-phone"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            required
            value={phone}
            onChange={(event) => setPhone(event.target.value)}
            pattern="(?:\\+?254|0)(?:7|1)[0-9]{8}"
            title="Use a Kenyan mobile number such as 0712345678 or +254712345678."
            placeholder="0712345678"
            aria-describedby="rider-phone-help"
            className="h-11 w-full rounded-xl border border-border bg-surface px-3 text-sm text-ink placeholder:text-muted focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
          />
          <p id="rider-phone-help" className="mt-1.5 text-xs text-muted">Enter a Kenyan mobile number, for example 0712345678 or +254712345678.</p>
        </div>

        <div>
          <label htmlFor="rider-vehicle" className="mb-2 block text-sm font-semibold text-ink">Delivery method</label>
          <select
            id="rider-vehicle"
            required
            value={vehicleType}
            onChange={(event) => setVehicleType(event.target.value)}
            className="h-11 w-full rounded-xl border border-border bg-surface px-3 text-sm text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
          >
            <option value="" disabled>Select a delivery method</option>
            <option value="bicycle">Bicycle</option>
            <option value="motorcycle">Motorcycle</option>
            <option value="car">Car</option>
          </select>
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="min-h-11 rounded-xl border border-brand/40 bg-brand/15 px-5 py-2.5 text-sm font-semibold text-brand transition hover:bg-brand/20 focus:outline-none focus:ring-2 focus:ring-brand/50 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {submitting ? "Submitting…" : "Submit rider application"}
        </button>
        {submitting && <span role="status" className="sr-only">Submitting rider application</span>}
      </form>
    </div>
  );
}
