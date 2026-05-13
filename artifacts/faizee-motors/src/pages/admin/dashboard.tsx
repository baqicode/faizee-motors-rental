import { useEffect } from "react";
import { useLocation, Link } from "wouter";
import {
  useGetMe, getGetMeQueryKey,
  useGetDashboardSummary, getGetDashboardSummaryQueryKey,
  useGetRevenueAnalytics, getGetRevenueAnalyticsQueryKey,
} from "@workspace/api-client-react";
import { AdminLayout } from "@/components/AdminLayout";
import { StatusBadge } from "@/components/StatusBadge";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";
import { TrendingUp, Clock, Bike, Wallet, ChevronRight, Loader2 } from "lucide-react";
import { useState } from "react";

type Period = "daily" | "weekly" | "monthly";

const SGD = (amount: number) => `S$ ${amount.toFixed(2)}`;

const fmtDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-SG", { timeZone: "Asia/Singapore" });

export default function AdminDashboard() {
  const [, setLocation] = useLocation();
  const [period, setPeriod] = useState<Period>("monthly");

  const { data: me, isLoading: meLoading } = useGetMe({ query: { queryKey: getGetMeQueryKey() } });
  const { data: summary, isLoading: summaryLoading } = useGetDashboardSummary({
    query: { queryKey: getGetDashboardSummaryQueryKey() },
  });
  const { data: revenue, isLoading: revenueLoading } = useGetRevenueAnalytics(
    { period },
    { query: { queryKey: getGetRevenueAnalyticsQueryKey({ period }) } }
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

  const stats = [
    {
      label: "Total Bookings",
      value: summary?.totalBookings ?? 0,
      icon: Bike,
      color: "text-blue-600",
      bg: "bg-blue-50",
    },
    {
      label: "Pending Review",
      value: summary?.pendingBookings ?? 0,
      icon: Clock,
      color: "text-amber-600",
      bg: "bg-amber-50",
    },
    {
      label: "Active Rentals",
      value: summary?.activeBookings ?? 0,
      icon: TrendingUp,
      color: "text-green-600",
      bg: "bg-green-50",
    },
    {
      label: "Total Revenue",
      value: SGD(summary?.totalRevenue ?? 0),
      icon: Wallet,
      color: "text-primary",
      bg: "bg-amber-50",
    },
  ];

  return (
    <AdminLayout>
      <div className="p-6 space-y-6">
        <div>
          <h1 className="text-xl font-bold text-foreground">Dashboard</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Overview of your rental business</p>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {stats.map(({ label, value, icon: Icon, color, bg }) => (
            <div key={label} className="bg-card border border-card-border rounded-xl p-4">
              <div className={`w-9 h-9 rounded-lg ${bg} flex items-center justify-center mb-3`}>
                <Icon className={`w-4 h-4 ${color}`} />
              </div>
              {summaryLoading ? (
                <div className="h-7 w-16 bg-muted animate-pulse rounded" />
              ) : (
                <div
                  className="text-xl font-bold text-foreground"
                  data-testid={`stat-${label.toLowerCase().replace(/\s+/g, "-")}`}
                >
                  {value}
                </div>
              )}
              <div className="text-xs text-muted-foreground mt-0.5">{label}</div>
            </div>
          ))}
        </div>

        {/* Revenue Chart */}
        <div className="bg-card border border-card-border rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-foreground">Revenue Overview (SGD)</h2>
            <div className="flex gap-1">
              {(["daily", "weekly", "monthly"] as Period[]).map((p) => (
                <button
                  key={p}
                  data-testid={`button-period-${p}`}
                  onClick={() => setPeriod(p)}
                  className={`px-3 py-1 rounded-lg text-xs font-medium transition-colors capitalize ${
                    period === p
                      ? "bg-primary text-white"
                      : "bg-muted text-muted-foreground hover:bg-accent"
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>
          </div>

          {revenueLoading ? (
            <div className="h-48 bg-muted animate-pulse rounded-lg" />
          ) : (revenue?.dataPoints?.length ?? 0) === 0 ? (
            <div className="h-48 flex items-center justify-center text-muted-foreground text-sm">
              No revenue data for this period
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={revenue?.dataPoints ?? []} barSize={24}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => `S$${v}`}
                />
                <Tooltip
                  formatter={(value: number) => [SGD(value), "Revenue"]}
                  contentStyle={{ borderRadius: 8, border: "1px solid hsl(var(--border))", fontSize: 12 }}
                />
                <Bar dataKey="revenue" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Recent Bookings */}
        <div className="bg-card border border-card-border rounded-xl">
          <div className="flex items-center justify-between px-5 py-4 border-b border-border">
            <h2 className="font-semibold text-foreground">Recent Bookings</h2>
            <Link
              href="/admin/bookings"
              data-testid="link-all-bookings"
              className="text-xs text-primary hover:underline flex items-center gap-1"
            >
              View all <ChevronRight className="w-3 h-3" />
            </Link>
          </div>

          {summaryLoading ? (
            <div className="p-5 space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-12 bg-muted animate-pulse rounded-lg" />
              ))}
            </div>
          ) : (summary?.recentBookings?.length ?? 0) === 0 ? (
            <div className="p-8 text-center text-muted-foreground text-sm">No bookings yet</div>
          ) : (
            <div className="divide-y divide-border">
              {(summary?.recentBookings ?? []).map((b) => (
                <Link
                  key={b.id}
                  href={`/admin/bookings/${b.id}`}
                  data-testid={`row-booking-${b.id}`}
                  className="flex items-center justify-between px-5 py-3.5 hover:bg-muted/50 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <div>
                      <p className="text-sm font-medium text-foreground">{b.customerName}</p>
                      <p className="text-xs text-muted-foreground">{b.bookingId}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-xs text-muted-foreground">{fmtDate(b.createdAt)}</span>
                    <StatusBadge status={b.status} />
                    <ChevronRight className="w-4 h-4 text-muted-foreground" />
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </AdminLayout>
  );
}
