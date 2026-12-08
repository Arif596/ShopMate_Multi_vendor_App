import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  BarChart3,
  Wallet,
  ShoppingBag,
  Boxes,
  Receipt,
  ArrowUpRight,
  ArrowDownRight,
  Minus,
  TrendingUp,
  LayoutGrid,
  Package,
  Clock,
  Truck,
  CheckCircle2,
  XCircle,
  Table2,
  LineChart,
  Loader2,
  AlertTriangle,
} from "lucide-react";
import { axiosInstance } from "../../lib/axios"; // apna sahi path
import PlanGate from "../Component/PlanGate";
import { AreaTrend, ColumnTrend, BarList } from "../Component/SalesCharts";

const RANGES = [
  { id: "7d", label: "7 days" },
  { id: "30d", label: "30 days" },
  { id: "90d", label: "90 days" },
  { id: "12m", label: "12 months" },
];
const GROUP_LABEL = { day: "Daily", week: "Weekly", month: "Monthly" };

const formatRs = (n) => `Rs ${Number(n || 0).toLocaleString("en-PK", { maximumFractionDigits: 0 })}`;

const bucketLabel = (key, group, long = false) => {
  const d = new Date(`${key}T00:00:00`);
  if (group === "month")
    return d.toLocaleDateString("en-GB", { month: long ? "long" : "short", year: "numeric" });
  const s = d.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
  return group === "week" ? (long ? `Week of ${s}` : s) : s;
};

/* ---------- KPI tile with change vs previous period ---------- */
const Kpi = ({ icon: Icon, title, kpi, format }) => {
  const ch = kpi?.change;
  const up = ch > 0;
  const flat = ch === 0;
  return (
    <div className="rounded-xl border border-border bg-card p-5">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">{title}</p>
        <Icon className="h-[18px] w-[18px] text-muted-foreground" />
      </div>
      <p className="mt-2 text-2xl font-bold tracking-tight text-foreground">{format(kpi?.value)}</p>
      <p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
        {ch === null ? (
          <span className="rounded bg-primary/10 px-1.5 py-0.5 font-medium text-primary">New</span>
        ) : (
          <span
            className={`inline-flex items-center gap-0.5 font-medium ${
              flat ? "text-muted-foreground" : up ? "text-emerald-500" : "text-red-500"
            }`}
          >
            {flat ? <Minus className="h-3.5 w-3.5" /> : up ? <ArrowUpRight className="h-3.5 w-3.5" /> : <ArrowDownRight className="h-3.5 w-3.5" />}
            {Math.abs(ch)}%
          </span>
        )}
        vs previous period
      </p>
    </div>
  );
};

const Panel = ({ icon: Icon, title, right, children, className = "" }) => (
  <section className={`rounded-xl border border-border bg-card ${className}`}>
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4">
      <h2 className="flex items-center gap-2 font-semibold text-foreground">
        <Icon className="h-[18px] w-[18px] text-primary" /> {title}
      </h2>
      {right}
    </div>
    <div className="p-5">{children}</div>
  </section>
);

const Segmented = ({ options, value, onChange }) => (
  <div className="flex rounded-lg border border-border bg-background p-0.5">
    {options.map((o) => (
      <button
        key={o.id}
        onClick={() => onChange(o.id)}
        className={`rounded-md px-3 py-1.5 text-xs font-medium transition ${
          value === o.id ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
        }`}
      >
        {o.label}
      </button>
    ))}
  </div>
);

const STATUS = [
  { id: "Processing", icon: Clock, cls: "text-amber-500 bg-amber-500/10" },
  { id: "Shipped", icon: Truck, cls: "text-blue-500 bg-blue-500/10" },
  { id: "Delivered", icon: CheckCircle2, cls: "text-emerald-500 bg-emerald-500/10" },
  { id: "Cancelled", icon: XCircle, cls: "text-red-500 bg-red-500/10" },
];

/* ======================= PAGE ======================= */
const AnalyticsContent = () => {
  const [range, setRange] = useState("30d");
  const [group, setGroup] = useState(null); // null = backend default for the range
  const [view, setView] = useState("chart");
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setError("");
    axiosInstance
      .get("/vendor/analytics", { params: { range, group: group || undefined } })
      .then(({ data: res }) => alive && setData(res.analytics))
      .catch((err) => alive && setError(err?.response?.data?.message || "Could not load analytics"))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [range, group]);

  const changeRange = (r) => {
    setRange(r);
    setGroup(null); // let each range pick a sensible grouping
  };

  const g = data?.group || "day";
  const labels = (data?.series || []).map((s) => bucketLabel(s.key, g));
  const revenueData = (data?.series || []).map((s) => ({ ...s, value: s.revenue }));
  const ordersData = (data?.series || []).map((s) => ({ ...s, value: s.orders }));
  const hasSales = (data?.kpis?.orders?.value || 0) > 0;

  return (
    <>
      {/* Filters: one row above the charts */}
      <div className="mb-6 flex flex-wrap items-center gap-3">
        <Segmented options={RANGES} value={range} onChange={changeRange} />
        {data?.groups?.length > 1 && (
          <Segmented
            options={data.groups.map((id) => ({ id, label: GROUP_LABEL[id] }))}
            value={g}
            onChange={setGroup}
          />
        )}
        {loading && <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />}
        {data && (
          <span className="ml-auto text-xs text-muted-foreground">
            {bucketLabel(data.from, "day")} – {bucketLabel(data.to, "day")}
          </span>
        )}
      </div>

      {error && (
        <div className="mb-6 flex items-center gap-2 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-500">
          <AlertTriangle className="h-4 w-4" /> {error}
        </div>
      )}

      {!data && loading ? (
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-28 animate-pulse rounded-xl bg-secondary" />
            ))}
          </div>
          <div className="h-80 animate-pulse rounded-xl bg-secondary" />
        </div>
      ) : (
        data && (
          <div className={`space-y-6 transition-opacity ${loading ? "opacity-60" : ""}`}>
            {/* KPIs */}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Kpi icon={Wallet} title="Revenue" kpi={data.kpis.revenue} format={formatRs} />
              <Kpi icon={ShoppingBag} title="Orders" kpi={data.kpis.orders} format={(v) => v ?? 0} />
              <Kpi icon={Boxes} title="Units sold" kpi={data.kpis.units} format={(v) => v ?? 0} />
              <Kpi icon={Receipt} title="Avg. order value" kpi={data.kpis.avgOrderValue} format={formatRs} />
            </div>

            {/* Revenue trend */}
            <Panel
              icon={TrendingUp}
              title={`${GROUP_LABEL[g]} revenue`}
              right={
                <Segmented
                  options={[
                    { id: "chart", label: "Chart" },
                    { id: "table", label: "Table" },
                  ]}
                  value={view}
                  onChange={setView}
                />
              }
            >
              {view === "chart" ? (
                <AreaTrend
                  data={revenueData}
                  labels={labels}
                  format={formatRs}
                  tooltip={(d) => [
                    `Revenue: ${formatRs(d.revenue)}`,
                    `${d.orders} order${d.orders === 1 ? "" : "s"} · ${d.units} unit${d.units === 1 ? "" : "s"}`,
                  ]}
                />
              ) : (
                <div className="max-h-80 overflow-y-auto">
                  <table className="w-full text-sm">
                    <thead className="sticky top-0 bg-card">
                      <tr className="border-b border-border text-left text-xs uppercase tracking-wider text-muted-foreground">
                        <th className="py-2 font-medium">{{ day: "Day", week: "Week", month: "Month" }[g]}</th>
                        <th className="py-2 text-right font-medium">Orders</th>
                        <th className="py-2 text-right font-medium">Units</th>
                        <th className="py-2 text-right font-medium">Revenue</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {[...data.series].reverse().map((s) => (
                        <tr key={s.key}>
                          <td className="py-2 text-foreground">{bucketLabel(s.key, g, true)}</td>
                          <td className="py-2 text-right text-muted-foreground">{s.orders}</td>
                          <td className="py-2 text-right text-muted-foreground">{s.units}</td>
                          <td className="py-2 text-right font-medium text-foreground">{formatRs(s.revenue)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
              {!hasSales && (
                <p className="mt-3 flex items-center gap-1.5 text-xs text-muted-foreground">
                  <LineChart className="h-3.5 w-3.5" /> No sales in this period yet. The chart fills in as orders come in.
                </p>
              )}
            </Panel>

            <div className="grid gap-6 lg:grid-cols-2">
              {/* Orders per period */}
              <Panel icon={BarChart3} title={`${GROUP_LABEL[g]} orders`}>
                <ColumnTrend
                  data={ordersData}
                  labels={labels}
                  tooltip={(d) => [
                    `${d.orders} order${d.orders === 1 ? "" : "s"}`,
                    `${d.units} unit${d.units === 1 ? "" : "s"} sold`,
                  ]}
                />
              </Panel>

              {/* Category split */}
              <Panel icon={LayoutGrid} title="Revenue by category">
                {data.categories.length === 0 ? (
                  <p className="py-10 text-center text-sm text-muted-foreground">No sales yet.</p>
                ) : (
                  <BarList
                    items={data.categories.map((c) => ({ label: c.name, value: c.revenue }))}
                    format={formatRs}
                  />
                )}
              </Panel>
            </div>

            <div className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
              {/* Top products */}
              <Panel icon={Package} title="Top products">
                {data.topProducts.length === 0 ? (
                  <p className="py-10 text-center text-sm text-muted-foreground">No sales yet.</p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b border-border text-left text-xs uppercase tracking-wider text-muted-foreground">
                          <th className="pb-2 font-medium">#</th>
                          <th className="pb-2 font-medium">Product</th>
                          <th className="pb-2 text-right font-medium">Units</th>
                          <th className="pb-2 text-right font-medium">Revenue</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border">
                        {data.topProducts.map((p, i) => (
                          <tr key={p.id}>
                            <td className="py-2.5 text-muted-foreground">{i + 1}</td>
                            <td className="py-2.5">
                              <div className="flex items-center gap-3">
                                {p.image ? (
                                  <img src={p.image} alt="" className="h-9 w-9 rounded-md object-cover" />
                                ) : (
                                  <div className="flex h-9 w-9 items-center justify-center rounded-md bg-secondary">
                                    <Package className="h-4 w-4 text-muted-foreground" />
                                  </div>
                                )}
                                <span className="max-w-[220px] truncate text-foreground">{p.name}</span>
                              </div>
                            </td>
                            <td className="py-2.5 text-right text-muted-foreground">{p.units}</td>
                            <td className="py-2.5 text-right font-medium text-foreground">{formatRs(p.revenue)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </Panel>

              {/* Order status */}
              <Panel icon={Table2} title="Order status">
                <ul className="space-y-3">
                  {STATUS.map(({ id, icon: Icon, cls }) => (
                    <li key={id} className="flex items-center justify-between">
                      <span className="flex items-center gap-2.5 text-sm text-foreground">
                        <span className={`flex h-8 w-8 items-center justify-center rounded-lg ${cls}`}>
                          <Icon className="h-4 w-4" />
                        </span>
                        {id}
                      </span>
                      <span className="text-lg font-semibold text-foreground">
                        {data.statusBreakdown[id] || 0}
                      </span>
                    </li>
                  ))}
                </ul>
              </Panel>
            </div>
          </div>
        )
      )}
    </>
  );
};

const VendorAnalytics = () => (
  <div className="mx-auto max-w-7xl px-4 pb-32 pt-24 sm:px-6">
    <Link
      to="/vendor/dashboard"
      className="mb-6 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-primary"
    >
      <ArrowLeft className="h-4 w-4" /> Back to dashboard
    </Link>
    <div className="mb-6">
      <p className="flex items-center gap-1.5 text-sm font-medium text-primary">
        <BarChart3 className="h-4 w-4" /> Analytics
      </p>
      <h1 className="mt-1 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
        Sales & performance
      </h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Daily, weekly and monthly view of your revenue, orders and best sellers.
      </p>
    </div>

    <PlanGate
      feature="analytics"
      title="Analytics is a Growth feature"
      description="See daily, weekly and monthly sales, revenue by category and your best-selling products."
    >
      <AnalyticsContent />
    </PlanGate>
  </div>
);

export default VendorAnalytics;