"use client";

import { useAuth } from "@/lib/AuthContext";
import Avatar from "@/components/ui/Avatar";
import Card from "@/components/ui/Card";

export default function ProfilePage() {
  const { user } = useAuth();

  return (
    <div className="space-y-6 pb-20">
      <div className="glass-panel rounded-3xl p-5">
        <div className="flex items-center gap-4">
          <Avatar name={user?.name || "Customer"} size="lg" />
          <div>
            <p className="text-xs uppercase tracking-[0.18em] text-muted">Profile</p>
            <h1 className="mt-1 text-3xl font-bold text-ink">{user?.name || "Customer"}</h1>
          </div>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <p className="text-xs uppercase tracking-[0.16em] text-muted">Email</p>
          <p className="mt-3 text-lg font-semibold text-ink">{user?.email || "Not available"}</p>
        </Card>
        <Card>
          <p className="text-xs uppercase tracking-[0.16em] text-muted">Location</p>
          <p className="mt-3 text-lg font-semibold text-ink">{user?.location || "Location not set"}</p>
        </Card>
      </div>
    </div>
  );
}
