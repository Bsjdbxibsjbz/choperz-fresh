"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Activity, AlertTriangle, ArrowDownRight, ArrowRight, ArrowUpRight,
  BarChart3, Boxes, CalendarDays, ClipboardList, Package, RefreshCw,
  ShoppingBag, TrendingUp, Users, Warehouse,
} from "lucide-react";
import { useAdminSession } from "./admin-shell";

type Order = {
  id: string;
  orderNumber: string;
  status: string;
  paymentStatus: string;
  totalPaise: number;
  customer?: { name: string };
  shipping?: { name: string; city: string };
  createdAt: string;
};
type Inventory = {
  id: string;
  stock: { onHandGrams: number };
  product: { name: string };
  outlet: { name: string };
};
const money = (paise: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(paise / 100);

function Sparkline({ values }: { values: number[] }) {
  const max = Math.max(...values, 1);
  const points = values.map((value, index) => {
    const x = values.length <= 1 ? 50 : (index / (values.length - 1)) * 100;
    const y = 34 - (value / max) * 28;
    return `${x},${y}`;
  }).join(" ");
  return (
    <svg viewBox="0 0 100 40" className="h-10 w-28 overflow-visible" aria-hidden="true">
      <polyline points={points} fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export default function AdminDashboard() {
  const { permissions, name, role } = useAdminSession() as ReturnType<typeof useAdminSession> & { name: string; role: string };
  const [orders, setOrders] = useState<Order[]>([]);
  const [inventory, setInventory] = useState<Inventory[]>([]);
  const [orderTotal, setOrderTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updatedAt, setUpdatedAt] = useState<Date | null>(null);
  const canOrders = permissions.includes("orders.read");
  const canInventory = permissions.includes("inventory.read");

  async function load() {
    const jobs: Promise<void>[] = [];
    if (canOrders) {
      jobs.push(fetch("/api/admin/orders?page=1&pageSize=100", { cache: "no-store" }).then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Orders could not be loaded");
        setOrders(data.data || []);
        setOrderTotal(data.pagination?.total || 0);
      }));
    }
    if (canInventory) {
      jobs.push(fetch("/api/admin/inventory?page=1&limit=100", { cache: "no-store" }).then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Inventory could not be loaded");
        setInventory(data.inventory || []);
      }));
    }
    try {
      await Promise.all(jobs);
      setUpdatedAt(new Date());
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Dashboard data could not be loaded");
    } finally {
      setLoading(false);
    }
  }

  // The dashboard loads role-scoped operational data once on mount.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { void Promise.resolve().then(load); }, []);

  const openOrders = orders.filter((order) => !["delivered", "cancelled"].includes(order.status)).length;
  const lowStock = inventory.filter((item) => item.stock.onHandGrams <= 1000);
  const recentOrders = orders.slice(0, 6);
  const revenueFromLoadedOrders = orders.reduce((sum, order) => sum + order.totalPaise, 0);
  const paidOrders = orders.filter((order) => order.paymentStatus === "PAID");
  const paidRevenue = paidOrders.reduce((sum, order) => sum + order.totalPaise, 0);
  const dailyRevenue = useMemo(() => {
    const days = Array.from({ length: 7 }, (_, index) => {
      const date = new Date();
      date.setHours(0, 0, 0, 0);
      date.setDate(date.getDate() - (6 - index));
      return { date, label: date.toLocaleDateString("en-IN", { weekday: "short" }), total: 0, count: 0 };
    });
    for (const order of orders) {
      const orderDate = new Date(order.createdAt);
      const day = days.find((item) => item.date.toDateString() === orderDate.toDateString());
      if (day) {
        day.total += order.totalPaise;
        day.count += 1;
      }
    }
    return days;
  }, [orders]);
  const maxDaily = Math.max(...dailyRevenue.map((day) => day.total), 1);
  const chartPoints = dailyRevenue.map((day, index) => {
    const x = 34 + index * 92;
    const y = 170 - (day.total / maxDaily) * 132;
    return `${x},${y}`;
  }).join(" ");
  const chartArea = `34,170 ${chartPoints} 586,170`;

  const metrics = [
    { label: "Total orders", value: loading ? "—" : orderTotal.toLocaleString("en-IN"), note: "All orders in the system", icon: ShoppingBag, color: "text-cyan-300", tint: "bg-cyan-300/10", trend: "Live count" },
    { label: "Open orders", value: loading ? "—" : openOrders.toLocaleString("en-IN"), note: "From the latest 100 loaded", icon: ClipboardList, color: "text-amber-300", tint: "bg-amber-300/10", trend: "Needs attention" },
    { label: "Paid revenue", value: loading ? "—" : money(paidRevenue), note: "Paid orders in latest 100", icon: TrendingUp, color: "text-emerald-300", tint: "bg-emerald-300/10", trend: "Collected" },
    { label: "Low stock", value: loading ? "—" : lowStock.length.toLocaleString("en-IN"), note: "At or below 1 kg · loaded records", icon: AlertTriangle, color: "text-rose-300", tint: "bg-rose-300/10", trend: "Stock alert" },
  ];

  const shortcuts = [
    { href: "/admin/orders", label: "Order management", detail: "Review, process and dispatch orders", icon: ClipboardList, permission: "orders.read" },
    { href: "/admin/inventory", label: "Inventory control", detail: "Stock levels, batches and movements", icon: Warehouse, permission: "inventory.read" },
    { href: "/admin/catalogue", label: "Product catalogue", detail: "Products, variants and availability", icon: Package, permission: "products.read" },
    { href: "/admin/team", label: "People & drivers", detail: "Staff accounts, roles and delivery team", icon: Users, permission: "staff.manage" },
  ];

  return (
    <div className="space-y-7">
      <section className="relative overflow-hidden rounded-[28px] border border-[#203D49] bg-[radial-gradient(ellipse_at_top_right,_rgba(22,132,119,.28),_transparent_48%),linear-gradient(135deg,#102D38_0%,#0B202A_65%,#102D38_100%)] p-6 text-white shadow-[0_18px_60px_rgba(8,31,40,.18)] sm:p-8">
        <div className="pointer-events-none absolute -right-16 -top-24 size-72 rounded-full border border-white/[.06]" />
        <div className="pointer-events-none absolute -right-4 -top-12 size-48 rounded-full border border-white/[.06]" />
        <div className="relative flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div>
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-emerald-300/20 bg-emerald-300/10 px-3 py-1.5 text-[9px] font-bold uppercase tracking-[.2em] text-emerald-200">
              <span className="size-1.5 rounded-full bg-emerald-300 shadow-[0_0_10px_#6ee7b7]" /> Operations intelligence
            </div>
            <h1 className="font-[family-name:var(--font-manrope)] text-3xl font-extrabold tracking-[-.045em] sm:text-4xl">Welcome back, {name.split(" ")[0]}.</h1>
            <p className="mt-3 max-w-xl text-sm leading-6 text-[#B4C8C8]">Your Choperz Fresh business overview, operational signals and performance at a glance.</p>
            <p className="mt-5 text-[10px] font-semibold uppercase tracking-[.16em] text-[#7FA7A6]">{role.replaceAll("_", " ")} workspace · Secure access</p>
          </div>
          <button onClick={() => { setLoading(true); setError(""); void load(); }} className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/[.08] px-4 text-xs font-bold text-white transition hover:bg-white/[.14]">
            <RefreshCw size={14} className={loading ? "animate-spin" : ""} /> Refresh analytics
          </button>
        </div>
      </section>

      {error && <div className="rounded-xl border border-rose-300/30 bg-rose-50 px-4 py-3 text-xs text-rose-700">{error}</div>}

      <section className="grid gap-4 sm:grid-cols-2 2xl:grid-cols-4">
        {metrics.filter((metric) => metric.label === "Low stock" ? canInventory : canOrders).map((metric) => {
          const Icon = metric.icon;
          return (
            <article key={metric.label} className="group rounded-2xl border border-[#DCE5E2] bg-white p-5 shadow-[0_6px_24px_rgba(16,45,56,.045)] transition hover:-translate-y-0.5 hover:shadow-[0_12px_32px_rgba(16,45,56,.08)]">
              <div className="flex items-start justify-between gap-3">
                <div><p className="text-[11px] font-semibold text-[#74847F]">{metric.label}</p><p className="mt-3 font-[family-name:var(--font-manrope)] text-[27px] font-extrabold tracking-tight text-[#102D38]">{metric.value}</p></div>
                <span className={`flex size-10 items-center justify-center rounded-xl ${metric.tint} ${metric.color}`}><Icon size={18}/></span>
              </div>
              <div className="mt-4 flex items-center justify-between gap-2 border-t border-[#EEF1EF] pt-3"><span className="text-[10px] text-[#89958F]">{metric.note}</span><span className={`text-[9px] font-bold uppercase tracking-wider ${metric.color}`}>{metric.trend}</span></div>
            </article>
          );
        })}
      </section>

      <section className="grid gap-5 2xl:grid-cols-[1.6fr_1fr]">
        <article className="overflow-hidden rounded-2xl border border-[#DCE5E2] bg-white shadow-[0_6px_24px_rgba(16,45,56,.045)]">
          <div className="flex flex-col justify-between gap-3 border-b border-[#EDF1EE] px-5 py-5 sm:flex-row sm:items-center sm:px-6">
            <div><div className="flex items-center gap-2"><BarChart3 size={16} className="text-[#168477]"/><h2 className="text-sm font-extrabold text-[#102D38]">Revenue activity</h2></div><p className="mt-1.5 text-[10px] text-[#87958F]">Order value recorded across the last 7 days · latest 100 orders loaded</p></div>
            <span className="inline-flex items-center gap-1.5 self-start rounded-full bg-[#EAF5F0] px-3 py-1.5 text-[9px] font-bold text-[#24765F] sm:self-auto"><CalendarDays size={12}/> Last 7 days</span>
          </div>
          <div className="p-5 sm:p-6">
            <div className="mb-4 flex items-end justify-between gap-3"><div><p className="text-[10px] font-semibold text-[#84928C]">Paid revenue · loaded orders</p><p className="mt-1 text-2xl font-extrabold tracking-tight text-[#102D38]">{loading ? "—" : money(paidRevenue)}</p></div><p className="text-right text-[10px] text-[#89958F]">{orders.length} orders loaded<br/>{money(revenueFromLoadedOrders)} total order value</p></div>
            <div className="h-[210px] w-full">
              <svg viewBox="0 0 620 205" className="h-full w-full" role="img" aria-label="Seven day order value chart">
                {[38,82,126,170].map((y) => <line key={y} x1="34" x2="586" y1={y} y2={y} stroke="#EAF0ED" strokeDasharray="4 5"/>)}
                <defs><linearGradient id="revenueFill" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#168477" stopOpacity=".22"/><stop offset="100%" stopColor="#168477" stopOpacity="0"/></linearGradient></defs>
                <polygon points={chartArea} fill="url(#revenueFill)"/>
                <polyline points={chartPoints} fill="none" stroke="#168477" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round"/>
                {dailyRevenue.map((day,index) => { const x=34+index*92; const y=170-(day.total/maxDaily)*132; return <g key={day.label}><circle cx={x} cy={y} r="4.5" fill="#fff" stroke="#168477" strokeWidth="2.5"/><text x={x} y="195" textAnchor="middle" fontSize="10" fill="#87958F">{day.label}</text></g>; })}
              </svg>
            </div>
            <div className="mt-2 flex items-center gap-2 text-[10px] text-[#83918A]"><span className="size-2 rounded-full bg-[#168477]"/> Daily order value · based on loaded orders, not a full historical aggregation</div>
          </div>
        </article>

        <article className="rounded-2xl border border-[#DCE5E2] bg-white p-5 shadow-[0_6px_24px_rgba(16,45,56,.045)] sm:p-6">
          <div className="flex items-center justify-between"><div><h2 className="text-sm font-extrabold text-[#102D38]">Operational pulse</h2><p className="mt-1 text-[10px] text-[#87958F]">Live signals from accessible records</p></div><Activity size={17} className="text-[#168477]"/></div>
          <div className="mt-6 space-y-5">
            <div><div className="mb-2 flex items-center justify-between text-xs"><span className="font-semibold text-[#52645E]">Paid orders</span><span className="font-bold text-[#102D38]">{paidOrders.length} / {orders.length}</span></div><div className="h-2 overflow-hidden rounded-full bg-[#EDF2EF]"><div className="h-full rounded-full bg-[#168477] transition-all" style={{width:`${orders.length ? (paidOrders.length/orders.length)*100 : 0}%`}}/></div></div>
            <div><div className="mb-2 flex items-center justify-between text-xs"><span className="font-semibold text-[#52645E]">Orders still in progress</span><span className="font-bold text-[#102D38]">{openOrders}</span></div><div className="h-2 overflow-hidden rounded-full bg-[#EDF2EF]"><div className="h-full rounded-full bg-[#D99A4E] transition-all" style={{width:`${orders.length ? (openOrders/orders.length)*100 : 0}%`}}/></div></div>
            <div className="rounded-xl border border-[#F1E2D8] bg-[#FFF9F5] p-4"><div className="flex items-center gap-2 text-[#B96B42]"><AlertTriangle size={15}/><span className="text-[10px] font-extrabold uppercase tracking-wider">Inventory watch</span></div><p className="mt-2 text-2xl font-extrabold text-[#102D38]">{loading ? "—" : lowStock.length}</p><p className="mt-1 text-[10px] leading-4 text-[#8D8178]">Records at or below 1 kg in the inventory page loaded for your role.</p></div>
          </div>
        </article>
      </section>

      <section className="grid gap-5 2xl:grid-cols-[1.45fr_1fr]">
        <article className="overflow-hidden rounded-2xl border border-[#DCE5E2] bg-white shadow-[0_6px_24px_rgba(16,45,56,.045)]">
          <div className="flex items-center justify-between border-b border-[#EDF1EE] px-5 py-4 sm:px-6"><div><h2 className="text-sm font-extrabold text-[#102D38]">Latest orders</h2><p className="mt-1 text-[10px] text-[#87958F]">Most recent orders visible to your role</p></div>{canOrders && <Link href="/admin/orders" className="inline-flex items-center gap-1 text-[10px] font-bold text-[#168477] hover:text-[#105F56]">View all <ArrowRight size={13}/></Link>}</div>
          {!canOrders ? <p className="px-6 py-12 text-center text-xs text-[#87958F]">Order access is not assigned to your role.</p> : loading ? <p className="px-6 py-12 text-center text-xs text-[#87958F]">Loading orders…</p> : recentOrders.length === 0 ? <p className="px-6 py-12 text-center text-xs text-[#87958F]">No orders found yet.</p> : <div className="overflow-x-auto"><table className="w-full min-w-[560px] text-left"><thead className="bg-[#FAFCFB] text-[9px] font-bold uppercase tracking-wider text-[#8A9690]"><tr><th className="px-5 py-3">Order</th><th className="px-5 py-3">Customer</th><th className="px-5 py-3">Status</th><th className="px-5 py-3 text-right">Total</th></tr></thead><tbody>{recentOrders.map((order) => <tr key={order.id} className="border-t border-[#EEF1EF] text-xs"><td className="px-5 py-3.5 font-bold text-[#102D38]">{order.orderNumber}</td><td className="px-5 py-3.5 text-[#65766F]">{order.customer?.name || order.shipping?.name || "Customer"}</td><td className="px-5 py-3.5"><span className="rounded-full bg-[#EDF4F1] px-2.5 py-1 text-[9px] font-bold capitalize text-[#28715D]">{order.status.replaceAll("_"," ")}</span></td><td className="px-5 py-3.5 text-right font-bold tabular-nums text-[#102D38]">{money(order.totalPaise)}</td></tr>)}</tbody></table></div>}
        </article>

        <article className="rounded-2xl border border-[#DCE5E2] bg-white p-5 shadow-[0_6px_24px_rgba(16,45,56,.045)] sm:p-6">
          <div className="flex items-center gap-2"><Boxes size={16} className="text-[#168477]"/><h2 className="text-sm font-extrabold text-[#102D38]">Stock requiring attention</h2></div>
          <p className="mt-1 text-[10px] text-[#87958F]">Inventory records at or below 1 kg</p>
          {!canInventory ? <p className="py-10 text-center text-xs text-[#87958F]">Inventory access is not assigned.</p> : loading ? <p className="py-10 text-center text-xs text-[#87958F]">Checking inventory…</p> : lowStock.length === 0 ? <p className="py-10 text-center text-xs text-[#87958F]">No low-stock records in the loaded page.</p> : <div className="mt-5 space-y-3">{lowStock.slice(0,5).map((item) => <div key={item.id} className="flex items-center justify-between gap-3 rounded-xl bg-[#F8FAF9] px-3.5 py-3"><div className="min-w-0"><p className="truncate text-xs font-bold text-[#233E45]">{item.product.name}</p><p className="mt-1 text-[10px] text-[#87958F]">{item.outlet.name}</p></div><span className="shrink-0 text-xs font-extrabold text-[#B85B42]">{item.stock.onHandGrams.toLocaleString("en-IN")} g</span></div>)}</div>}
        </article>
      </section>

      <section className="rounded-2xl border border-[#DCE5E2] bg-white p-5 shadow-[0_6px_24px_rgba(16,45,56,.045)] sm:p-6">
        <div className="mb-4 flex items-center justify-between"><div><h2 className="text-sm font-extrabold text-[#102D38]">Workspace shortcuts</h2><p className="mt-1 text-[10px] text-[#87958F]">Jump into the tools available to your role</p></div><ArrowUpRight size={17} className="text-[#9BA9A2]"/></div>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{shortcuts.filter((item) => permissions.includes(item.permission)).map((item) => { const Icon=item.icon; return <Link key={item.href} href={item.href} className="group rounded-xl border border-[#E6ECE8] p-4 transition hover:border-[#A6CEC0] hover:bg-[#F8FBF9]"><span className="flex size-9 items-center justify-center rounded-lg bg-[#E5F2EC] text-[#168477]"><Icon size={17}/></span><span className="mt-3 block text-xs font-bold text-[#203B42]">{item.label}</span><span className="mt-1 block text-[10px] leading-4 text-[#87958F]">{item.detail}</span><span className="mt-3 inline-flex items-center gap-1 text-[10px] font-bold text-[#168477]">Open workspace <ArrowRight size={12}/></span></Link>; })}</div>
      </section>
      <p className="text-right text-[10px] text-[#87938D]">{updatedAt ? `Updated ${updatedAt.toLocaleTimeString("en-IN",{hour:"2-digit",minute:"2-digit"})}` : "Loading dashboard"} · Metrics are scoped to the records loaded for your role.</p>
    </div>
  );
}
