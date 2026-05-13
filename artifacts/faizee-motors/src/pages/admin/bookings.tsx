import { useEffect, useState } from "react";
import { useLocation, Link } from "wouter";
import { useGetMe, getGetMeQueryKey, useGetBookings, getGetBookingsQueryKey } from "@workspace/api-client-react";
import { AdminLayout } from "@/components/AdminLayout";
import { StatusBadge } from "@/components/StatusBadge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ChevronRight, Search, Loader2, ClipboardList } from "lucide-react";

const STATUSES = ["all", "pending", "approved", "rejected", "active", "completed"];

const fmtDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-SG", { timeZone: "Asia/Singapore" });

export default function AdminBookings() {
  const [, setLocation] = useLocation();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");

  const { data: me, isLoading: meLoading } = useGetMe({ query: { queryKey: getGetMeQueryKey() } });
  const { data: bookings, isLoading } = useGetBookings(
    status !== "all" ? { status: status as "pending" | "approved" | "rejected" | "active" | "completed" } : {},
    {
      query: {
        queryKey: getGetBookingsQueryKey(
          status !== "all" ? { status: status as "pending" | "approved" | "rejected" | "active" | "completed" } : {}
        ),
      },
    }
  );

  useEffect(() => {
    if (!meLoading && !me) setLocation("/admin/login");
  }, [me, meLoading, setLocation]);

  if (meLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-6 h-6 animate-spin text-primary" />
      </div>
    );
  }
  if (!me) return null;

  const filtered = (bookings ?? []).filter((b) => {
    if (!search) return true;
    const q = search.toLowerCase();
    return (
      b.customerName.toLowerCase().includes(q) ||
      b.bookingId.toLowerCase().includes(q) ||
      b.customerPhone.includes(q) ||
      b.icNumber.includes(q)
    );
  });

  return (
    <AdminLayout>
      <div className="p-6 space-y-5">
        <div>
          <h1 className="text-xl font-bold text-foreground">All Bookings</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            {filtered.length} booking{filtered.length !== 1 ? "s" : ""} found
          </p>
        </div>

        {/* Filters */}
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-2.5 w-4 h-4 text-muted-foreground" />
            <Input
              data-testid="input-search"
              className="pl-9"
              placeholder="Search by name, booking ID, phone, NRIC..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <Select value={status} onValueChange={setStatus}>
            <SelectTrigger className="w-full sm:w-44" data-testid="select-status">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {STATUSES.map((s) => (
                <SelectItem key={s} value={s}>
                  {s === "all" ? "All Statuses" : s.charAt(0).toUpperCase() + s.slice(1)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Table / Cards */}
        <div className="bg-card border border-card-border rounded-xl overflow-hidden">
          {isLoading ? (
            <div className="p-6 space-y-3">
              {[1, 2, 3, 4, 5].map((i) => (
                <div key={i} className="h-14 bg-muted animate-pulse rounded-lg" />
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <div className="p-12 text-center">
              <ClipboardList className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
              <p className="text-sm font-medium text-foreground">No bookings found</p>
              <p className="text-xs text-muted-foreground mt-1">Try adjusting your filters</p>
            </div>
          ) : (
            <>
              {/* Desktop table */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border bg-muted/30">
                      <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground">Booking ID</th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground">Customer</th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground">Phone</th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground">Vehicle</th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground">Amount (SGD)</th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground">Status</th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground">Date</th>
                      <th className="px-4 py-3" />
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {filtered.map((b) => (
                      <tr
                        key={b.id}
                        data-testid={`row-booking-${b.id}`}
                        className="hover:bg-muted/30 transition-colors"
                      >
                        <td className="px-4 py-3 font-mono text-xs text-primary font-medium">{b.bookingId}</td>
                        <td className="px-4 py-3">
                          <div className="font-medium text-foreground">{b.customerName}</div>
                          <div className="text-xs text-muted-foreground">{b.icNumber}</div>
                        </td>
                        <td className="px-4 py-3 text-muted-foreground">{b.customerPhone}</td>
                        <td className="px-4 py-3 text-muted-foreground text-xs">
                          {b.vehicleModel ? `${b.vehicleModel} (${b.vehicleNumber})` : "-"}
                        </td>
                        <td className="px-4 py-3 text-foreground font-medium">
                          {b.rentalAmount != null ? `S$ ${Number(b.rentalAmount).toFixed(2)}` : "-"}
                        </td>
                        <td className="px-4 py-3">
                          <StatusBadge status={b.status} />
                        </td>
                        <td className="px-4 py-3 text-xs text-muted-foreground">{fmtDate(b.createdAt)}</td>
                        <td className="px-4 py-3">
                          <Link
                            href={`/admin/bookings/${b.id}`}
                            data-testid={`link-booking-detail-${b.id}`}
                            className="text-primary hover:underline flex items-center gap-1 text-xs"
                          >
                            View <ChevronRight className="w-3 h-3" />
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Mobile cards */}
              <div className="md:hidden divide-y divide-border">
                {filtered.map((b) => (
                  <Link
                    key={b.id}
                    href={`/admin/bookings/${b.id}`}
                    data-testid={`card-booking-${b.id}`}
                    className="flex items-center justify-between p-4 hover:bg-muted/30 transition-colors"
                  >
                    <div className="space-y-1">
                      <div className="font-medium text-foreground text-sm">{b.customerName}</div>
                      <div className="text-xs font-mono text-primary">{b.bookingId}</div>
                      <div className="text-xs text-muted-foreground">{b.customerPhone}</div>
                    </div>
                    <div className="flex flex-col items-end gap-2">
                      <StatusBadge status={b.status} />
                      <ChevronRight className="w-4 h-4 text-muted-foreground" />
                    </div>
                  </Link>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </AdminLayout>
  );
}
