"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/AuthContext";
import { authApi } from "@/lib/api";
import DashboardHero from "@/components/admin/DashboardHero";
import MarketplaceMetrics from "@/components/admin/MarketplaceMetrics";
import ActivityStream from "@/components/admin/ActivityStream";
import QuickActions from "@/components/admin/QuickActions";

export default function AdministratorDashboardPage() {
  const router = useRouter();
  const { token, logout, isAdministrator } = useAuth();
  const [summary, setSummary] = useState(null);
  const [activity, setActivity] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!token) return;

    const controller = new AbortController();

    async function loadDashboard() {
      setLoading(true);
      setError("");

      try {
        const [summaryResponse, activityResponse] = await Promise.all([
          authApi.adminDashboardSummary(token, 30, { signal: controller.signal }),
          authApi.adminDashboardActivity(token, 10, { signal: controller.signal }),
        ]);

        setSummary(summaryResponse.data);
        setActivity(activityResponse.data.activity);
      } catch (requestError) {
        if (controller.signal.aborted) return;

        if (requestError.status === 401) {
          await logout();
          router.replace("/login");
          return;
        }

        if (requestError.status === 403) {
          if (!isAdministrator) {
            router.replace("/dashboard");
            return;
          }

          setError("Administrator access was denied by the API.");
          return;
        }

        setError(
          requestError.status
            ? "Dashboard data could not be loaded. Please try again."
            : "The dashboard API is unavailable. Check your connection and try again.",
        );
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadDashboard();

    return () => controller.abort();
  }, [token, logout, router, isAdministrator]);

  return (
    <div className="space-y-5">
      <DashboardHero />

      <MarketplaceMetrics
        summary={summary}
        loading={loading}
        error={error}
      />

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.45fr)_minmax(280px,0.55fr)]">
        <ActivityStream
          activity={activity}
          loading={loading}
          error={error}
        />
        <QuickActions />
      </div>
    </div>
  );
}
