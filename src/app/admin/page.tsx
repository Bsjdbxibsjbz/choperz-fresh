"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Activity, AlertTriangle, ArrowRight, ArrowUpRight, BarChart3, Boxes, MapPin, Users,
  CalendarDays, CheckCircle2, ClipboardList, Package, RefreshCw,
  ShoppingBag, TrendingUp, Warehouse,
} from "lucide-react";
import { useAdminSession } from "./admin-shell";

type Analytics = {
  range: "7d" | "30d";
  permissions: { orders: boolean; inventory: boolean };
  orders: null | {
    total: number;
    open: number;
    periodCount: number;
    paidRevenueAllTimePaise: number;
    paidRevenuePeriodPaise: number;
    previousPeriodPaidRevenuePaise: number;
    revenueChangePercent: number | null;
    daily: { date: string; label: string; orderCount: number; orderValuePaise: number; paidRevenuePaise: number }[];
    byStatus: { status: string; count: number }[];
  };
  inventory: null | {
    lowStockCount: number;
    lowStockItems: { id: string; productName: string; outletName: string; onHandGrams: number }[];
  };
  generatedAt: string;
};
type RecentOrder = {
  id: string;
  orderNumber: string;
  status: string;
  totalPaise: number;
  customer?: { name: string };
  shipping?: { name: string };
};
const money = (paise: number) => new Intl.NumberFormat("en-IN", {
  style: "currency", currency: "INR", maximumFractionDigits: 0,
}).format(paise / 100);

export default function AdminDashboard() {
  const { permissions, name, role } = useAdminSession();
  const canOrders = permissions.includes("orders.read");
  const canInventory = permissions.includes("inventory.read");
  const [range, setRange] = useState<"7d" | "30d">("7d");
  const [analytics, setAnalytics] = useState<Analytics | null>(null);
  const [recentOrders, setRecentOrders] = useState<RecentOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updatedAt, setUpdatedAt] = useState<Date | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const requests: Promise<Response>[] = [
        fetch(`/api/admin/analytics?range=${range}`, { cache: "no-store" }),
      ];
      if (canOrders) {
        requests.push(fetch("/api/admin/orders?page=1&pageSize=6", { cache: "no-store" }));
      }
      const responses = await Promise.all(requests);
      const analyticsResponse = responses[0];
      const analyticsData = await analyticsResponse.json();
      if (!analyticsResponse.ok) throw new Error(analyticsData.error || "Analytics could not be loaded");
      setAnalytics(analyticsData as Analytics);
      if (canOrders && responses[1]) {
        const orderData = await responses[1].json();
        if (!responses[1].ok) throw new Error(orderData.error || "Recent orders could not be loaded");
        setRecentOrders(orderData.data || []);
      } else {
        setRecentOrders([]);
      }
      setUpdatedAt(new Date());
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Dashboard data could not be loaded");
    } finally {
      setLoading(false);
    }
  }, [canOrders, range]);

  useEffect(() => { void Promise.resolve().then(load); }, [load]);

  const orderStats = analytics?.orders;
  const inventoryStats = analytics?.inventory;
  const daily = orderStats?.daily ?? [];
  const maxRevenue = Math.max(...daily.map((day) => day.paidRevenuePaise), 1);
  const chartPoints = daily.map((day, index) => {
    const x = daily.length <= 1 ? 310 : 34 + (index / (daily.length - 1)) * 552;
    const y = 168 - (day.paidRevenuePaise / maxRevenue) * 130;
    return { x, y, ...day };
  });
  const line = chartPoints.map((point) => `${point.x},${point.y}`).join(" ");
  const area = chartPoints.length ? `34,168 ${line} 586,168` : "";
  const maxStatus = Math.max(...(orderStats?.byStatus.map((item) => item.count) ?? [1]), 1);
  const statusColors: Record<string, string> = {
    pending: "bg-amber-400", confirmed: "bg-sky-500", processing: "bg-indigo-500",
    packed: "bg-violet-500", picked_up: "bg-cyan-500", out_for_delivery: "bg-orange-500",
    delivered: "bg-emerald-500", cancelled: "bg-rose-500",
  };
  const revenueChange = orderStats?.revenueChangePercent;
  const metrics = [
    { label: "Total orders", value: orderStats?.total.toLocaleString("en-IN") ?? "—", detail: "All-time orders", icon: ShoppingBag, accent: "text-sky-700", background: "bg-sky-50", show: canOrders },
    { label: "Open orders", value: orderStats?.open.toLocaleString("en-IN") ?? "—", detail: "Awaiting completion", icon: ClipboardList, accent: "text-amber-700", background: "bg-amber-50", show: canOrders },
    { label: "Paid revenue", value: orderStats ? money(orderStats.paidRevenuePeriodPaise) : "—", detail: `Selected ${range === "7d" ? "7-day" : "30-day"} period`, icon: TrendingUp, accent: "text-emerald-700", background: "bg-emerald-50", show: canOrders },
    { label: "Low-stock items", value: inventoryStats?.lowStockCount.toLocaleString("en-IN") ?? "—", detail: "At or below 1 kg", icon: AlertTriangle, accent: "text-rose-700", background: "bg-rose-50", show: canInventory },
  ];

  return (
    <div className="space-y-7">
      <section className="relative overflow-hidden rounded-[28px] border border-[#203D49] bg-[radial-gradient(ellipse_at_top_right,_rgba(22,132,119,.30),_transparent_48%),linear-gradient(135deg,#102D38_0%,#0B202A_65%,#102D38_100%)] p-6 text-white shadow-[0_18px_60px_rgba(8,31,40,.18)] sm:p-8">
        <div className="pointer-events-none absolute -right-16 -top-24 size-72 rounded-full border border-white/[.06]" />
        <div className="pointer-events-none absolute -right-4 -top-12 size-48 rounded-full border border-white/[.06]" />
        <div className="relative flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div>
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-emerald-300/20 bg-emerald-300/10 px-3 py-1.5 text-[9px] font-bold uppercase tracking-[.2em] text-emerald-200"><span className="size-1.5 rounded-full bg-emerald-300 shadow-[0_0_10px_#6ee7b7]" /> Business intelligence</div>
            <h1 className="font-[family-name:var(--font-manrope)] text-3xl font-extrabold tracking-[-.045em] sm:text-4xl">Good to see you, {name.split(" ")[0]}.</h1>
            <p className="mt-3 max-w-xl text-sm leading-6 text-[#B4C8C8]">A clear view of Choperz Fresh performance, orders and operational priorities.</p>
            <p className="mt-5 text-[10px] font-semibold uppercase tracking-[.16em] text-[#7FA7A6]">{role.replaceAll("_", " ")} · Private operations workspace</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-xl border border-white/10 bg-white/[.06] p-1">
              {(["7d", "30d"] as const).map((value) => <button key={value} onClick={() => setRange(value)} className={`rounded-lg px-3 py-2 text-[10px] font-bold transition ${range === value ? "bg-[#168477] text-white shadow" : "text-[#C4D5D2] hover:bg-white/10"}`}>{value === "7d" ? "7 days" : "30 days"}</button>)}
            </div>
            <button onClick={() => void load()} disabled={loading} className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/[.08] px-4 text-xs font-bold text-white transition hover:bg-white/[.14] disabled:opacity-60"><RefreshCw size={13} className={loading ? "animate-spin" : ""}/> Refresh</button>
          </div>
        </div>
      </section>

      {error && <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700"><AlertTriangle size={15}/>{error}</div>}

      <section className="grid gap-4 sm:grid-cols-2 2xl:grid-cols-4">
        {metrics.filter((metric) => metric.show).map((metric) => {
          const Icon = metric.icon;
          return <article key={metric.label} className="rounded-2xl border border-[#DCE5E2] bg-white p-5 shadow-[0_6px_24px_rgba(16,45,56,.045)] transition hover:-translate-y-0.5 hover:shadow-[0_12px_32px_rgba(16,45,56,.08)]">
            <div className="flex items-start justify-between gap-3"><div><p className="text-[11px] font-semibold text-[#74847F]">{metric.label}</p><p className="mt-3 font-[family-name:var(--font-manrope)] text-[27px] font-extrabold tracking-tight text-[#102D38]">{loading ? "—" : metric.value}</p></div><span className={`flex size-10 items-center justify-center rounded-xl ${metric.background} ${metric.accent}`}><Icon size={18}/></span></div>
            <p className="mt-4 border-t border-[#EEF1EF] pt-3 text-[10px] text-[#89958F]">{metric.detail}</p>
          </article>;
        })}
      </section>

      <section className="grid gap-5 2xl:grid-cols-[1.6fr_1fr]">
        {canOrders && <article className="overflow-hidden rounded-2xl border border-[#DCE5E2] bg-white shadow-[0_6px_24px_rgba(16,45,56,.045)]">
          <div className="flex flex-col justify-between gap-3 border-b border-[#EDF1EE] px-5 py-5 sm:flex-row sm:items-center sm:px-6"><div><div className="flex items-center gap-2"><BarChart3 size={16} className="text-[#168477]"/><h2 className="text-sm font-extrabold text-[#102D38]">Paid revenue trend</h2></div><p className="mt-1.5 text-[10px] text-[#87958F]">Daily paid order value for the selected period</p></div><span className="inline-flex items-center gap-1.5 self-start rounded-full bg-[#EAF5F0] px-3 py-1.5 text-[9px] font-bold text-[#24765F] sm:self-auto"><CalendarDays size={12}/>{range === "7d" ? "Last 7 days" : "Last 30 days"}</span></div>
          <div className="p-5 sm:p-6">
            <div className="mb-4 flex flex-wrap items-end justify-between gap-3"><div><p className="text-[10px] font-semibold text-[#84928C]">Paid revenue · selected period</p><p className="mt-1 text-2xl font-extrabold tracking-tight text-[#102D38]">{loading || !orderStats ? "—" : money(orderStats.paidRevenuePeriodPaise)}</p></div>
              {revenueChange !== null && revenueChange !== undefined ? <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-bold ${revenueChange >= 0 ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700"}`}>{revenueChange >= 0 ? <TrendingUp size={12}/> : <ArrowUpRight size={12} className="rotate-90"/>}{Math.abs(revenueChange)}% vs previous period</span> : <span className="text-[10px] text-[#89958F]">No previous-period baseline</span>}</div>
            <div className="h-[220px] w-full">
              {daily.length ? <svg viewBox="0 0 620 205" className="h-full w-full" role="img" aria-label="Paid revenue over selected period">
                {[38,82,126,168].map((y) => <line key={y} x1="34" x2="586" y1={y} y2={y} stroke="#EAF0ED" strokeDasharray="4 5"/>)}
                <defs><linearGradient id="paidRevenueFill" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#168477" stopOpacity=".22"/><stop offset="100%" stopColor="#168477" stopOpacity="0"/></linearGradient></defs>
                <polygon points={area} fill="url(#paidRevenueFill)"/><polyline points={line} fill="none" stroke="#168477" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round"/>
                {chartPoints.map((point,index) => <circle key={point.date} cx={point.x} cy={point.y} r={range === "7d" ? 4 : 2.5} fill="#fff" stroke="#168477" strokeWidth="2"/>)}
                {chartPoints.filter((_,index) => range === "7d" || index % 5 === 0 || index === chartPoints.length - 1).map((point) => <text key={point.date} x={point.x} y="195" textAnchor="middle" fontSize="9" fill="#87958F">{point.label}</text>)}
              </svg> : <div className="flex h-full items-center justify-center text-xs text-[#87958F]">No order data for this period yet.</div>}
            </div>
            <p className="mt-2 text-[10px] text-[#83918A]">Only orders marked PAID are included. Values are aggregated across the full selected period.</p>
          </div>
        </article>}

        <article className="rounded-2xl border border-[#DCE5E2] bg-white p-5 shadow-[0_6px_24px_rgba(16,45,56,.045)] sm:p-6">
          <div className="flex items-center justify-between"><div><h2 className="text-sm font-extrabold text-[#102D38]">Order status</h2><p className="mt-1 text-[10px] text-[#87958F]">All-time order distribution</p></div><Activity size={17} className="text-[#168477]"/></div>
          {!canOrders ? <p className="py-12 text-center text-xs text-[#87958F]">Order analytics are not assigned to your role.</p> : <div className="mt-5 space-y-4">{(orderStats?.byStatus ?? []).length ? orderStats?.byStatus.map((item) => <div key={item.status}><div className="mb-1.5 flex items-center justify-between gap-3 text-[10px]"><span className="font-semibold capitalize text-[#52645E]">{item.status.replaceAll("_", " ")}</span><span className="font-bold tabular-nums text-[#102D38]">{item.count.toLocaleString("en-IN")}</span></div><div className="h-2 overflow-hidden rounded-full bg-[#EDF2EF]"><div className={`h-full rounded-full ${statusColors[item.status] ?? "bg-slate-400"}`} style={{ width: `${(item.count / maxStatus) * 100}%` }}/></div></div>) : <p className="py-10 text-center text-xs text-[#87958F]">No orders recorded yet.</p>}</div>}
          {canOrders && orderStats && <div className="mt-5 rounded-xl bg-[#F5F9F7] p-3.5"><div className="flex items-center gap-2 text-[#24765F]"><CheckCircle2 size={14}/><span className="text-[10px] font-bold">Paid revenue, all time</span></div><p className="mt-1 text-xl font-extrabold text-[#102D38]">{money(orderStats.paidRevenueAllTimePaise)}</p></div>}
        </article>
      </section>

      <section className="grid gap-5 2xl:grid-cols-[1.45fr_1fr]">
        {canOrders && <article className="overflow-hidden rounded-2xl border border-[#DCE5E2] bg-white shadow-[0_6px_24px_rgba(16,45,56,.045)]">
          <div className="flex items-center justify-between border-b border-[#EDF1EE] px-5 py-4 sm:px-6"><div><h2 className="text-sm font-extrabold text-[#102D38]">Latest orders</h2><p className="mt-1 text-[10px] text-[#87958F]">Most recent orders visible to your role</p></div><Link href="/admin/orders" className="inline-flex items-center gap-1 text-[10px] font-bold text-[#168477] hover:text-[#105F56]">View all <ArrowRight size={13}/></Link></div>
          {loading ? <p className="px-6 py-12 text-center text-xs text-[#87958F]">Loading orders…</p> : recentOrders.length === 0 ? <p className="px-6 py-12 text-center text-xs text-[#87958F]">No orders found yet.</p> : <div className="overflow-x-auto"><table className="w-full min-w-[540px] text-left"><thead className="bg-[#FAFCFB] text-[9px] font-bold uppercase tracking-wider text-[#8A9690]"><tr><th className="px-5 py-3">Order</th><th className="px-5 py-3">Customer</th><th className="px-5 py-3">Status</th><th className="px-5 py-3 text-right">Total</th></tr></thead><tbody>{recentOrders.map((order) => <tr key={order.id} className="border-t border-[#EEF1EF] text-xs"><td className="px-5 py-3.5 font-bold text-[#102D38]">{order.orderNumber}</td><td className="px-5 py-3.5 text-[#65766F]">{order.customer?.name || order.shipping?.name || "Customer"}</td><td className="px-5 py-3.5"><span className="rounded-full bg-[#EDF4F1] px-2.5 py-1 text-[9px] font-bold capitalize text-[#28715D]">{order.status.replaceAll("_", " ")}</span></td><td className="px-5 py-3.5 text-right font-bold tabular-nums text-[#102D38]">{money(order.totalPaise)}</td></tr>)}</tbody></table></div>}
        </article>}
        {canInventory && <article className="rounded-2xl border border-[#DCE5E2] bg-white p-5 shadow-[0_6px_24px_rgba(16,45,56,.045)] sm:p-6">
          <div className="flex items-center gap-2"><Warehouse size={16} className="text-[#168477]"/><h2 className="text-sm font-extrabold text-[#102D38]">Stock watchlist</h2></div><p className="mt-1 text-[10px] text-[#87958F]">Lowest available stock · active products</p>
          {!inventoryStats ? <p className="py-10 text-center text-xs text-[#87958F]">No inventory data available.</p> : inventoryStats.lowStockItems.length === 0 ? <div className="py-10 text-center"><CheckCircle2 size={22} className="mx-auto text-emerald-600"/><p className="mt-2 text-xs font-semibold text-[#52645E]">No low-stock alerts</p></div> : <div className="mt-5 space-y-3">{inventoryStats.lowStockItems.map((item) => <div key={item.id} className="flex items-center justify-between gap-3 rounded-xl bg-[#F8FAF9] px-3.5 py-3"><div className="min-w-0"><p className="truncate text-xs font-bold text-[#233E45]">{item.productName}</p><p className="mt-1 text-[10px] text-[#87958F]">{item.outletName}</p></div><span className="shrink-0 text-xs font-extrabold text-[#B85B42]">{item.onHandGrams.toLocaleString("en-IN")} g</span></div>)}</div>}
          <Link href="/admin/inventory" className="mt-4 inline-flex items-center gap-1 text-[10px] font-bold text-[#168477]">Open inventory <ArrowRight size={12}/></Link>
        </article>}
      </section>

      <section className="rounded-2xl border border-[#DCE5E2] bg-white p-5 shadow-[0_6px_24px_rgba(16,45,56,.045)] sm:p-6">
        <div className="mb-4 flex items-center justify-between"><div><h2 className="text-sm font-extrabold text-[#102D38]">Workspace shortcuts</h2><p className="mt-1 text-[10px] text-[#87958F]">Tools available to your role</p></div><ArrowUpRight size={17} className="text-[#9BA9A2]"/></div>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {[
            { href: "/admin/orders", label: "Order management", detail: "Review and dispatch orders", icon: ClipboardList, permission: "orders.read", superAdmin: false },
            { href: "/admin/inventory", label: "Inventory control", detail: "Stock, batches and movements", icon: Warehouse, permission: "inventory.read", superAdmin: false },
            { href: "/admin/catalogue", label: "Product catalogue", detail: "Products and availability", icon: Package, permission: "products.read", superAdmin: false },
            { href: "/admin/team", label: "People & drivers", detail: "Staff, roles and delivery team", icon: ShoppingBag, permission: "staff.manage" },
          ].filter((item) => permissions.includes(item.permission)).map((item) => { const Icon = item.icon; return <Link key={item.href} href={item.href} className="group rounded-xl border border-[#E6ECE8] p-4 transition hover:border-[#A6CEC0] hover:bg-[#F8FBF9]"><span className="flex size-9 items-center justify-center rounded-lg bg-[#E5F2EC] text-[#168477]"><Icon size={17}/></span><span className="mt-3 block text-xs font-bold text-[#203B42]">{item.label}</span><span className="mt-1 block text-[10px] leading-4 text-[#87958F]">{item.detail}</span></Link>; })}
        </div>
      </section>
      <p className="text-right text-[10px] text-[#87938D]">{updatedAt ? `Analytics updated ${updatedAt.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}` : "Preparing analytics"} · Figures are calculated from database records and scoped to your permissions.</p>
    </div>
  );
}
