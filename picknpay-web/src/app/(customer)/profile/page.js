import Avatar from "@/components/ui/Avatar";
import Card from "@/components/ui/Card";

export default function ProfilePage() {
  return (
    <div className="space-y-6 pb-20">
      <div className="glass-panel rounded-3xl p-5">
        <div className="flex items-center gap-4">
          <Avatar name="Customer Name" size="lg" />
          <div>
            <p className="text-xs uppercase tracking-[0.18em] text-muted">Profile</p>
            <h1 className="mt-1 text-3xl font-bold text-ink">Customer Name</h1>
          </div>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <p className="text-xs uppercase tracking-[0.16em] text-muted">Email</p>
          <p className="mt-3 text-lg font-semibold text-ink">customer@example.com</p>
        </Card>
        <Card>
          <p className="text-xs uppercase tracking-[0.16em] text-muted">Location</p>
          <p className="mt-3 text-lg font-semibold text-ink">Nairobi, Kenya</p>
        </Card>
      </div>
    </div>
  );
}
