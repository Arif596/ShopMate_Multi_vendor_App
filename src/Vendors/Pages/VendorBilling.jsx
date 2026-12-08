import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import {
  Check,
  Percent,
  Loader2,
  CreditCard,
  Crown,
  Package,
  CalendarDays,
  CheckCircle2,
  XCircle,
  Info,
  ArrowLeft,
  Receipt,
  ShieldCheck,
} from "lucide-react";
import { axiosInstance } from "../../lib/axios"; // apna sahi path
import { refreshVendorPlan } from "../hooks/useVendorPlan";

const formatRs = (n) => `Rs ${Number(n || 0).toLocaleString("en-PK")}`;
const formatDate = (d) =>
  d ? new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "-";
const apiError = (err, fb) => err?.response?.data?.message || fb;
const RANK = { starter: 0, growth: 1, pro: 2 };

const STATUS_PILL = {
  active: "bg-emerald-500/10 text-emerald-500",
  cancelled: "bg-amber-500/10 text-amber-500",
  replaced: "bg-secondary text-muted-foreground",
  expired: "bg-secondary text-muted-foreground",
};

const VendorBilling = () => {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(""); // plan id being bought, or "cancel"
  const [notice, setNotice] = useState(null); // { type, msg }
  const verifiedRef = useRef(false);

  const load = useCallback(async () => {
    try {
      const { data: res } = await axiosInstance.get("/subscription/me");
      setData(res);
    } catch (err) {
      setNotice({ type: "error", msg: apiError(err, "Could not load your plan") });
    } finally {
      setLoading(false);
    }
  }, []);

  // coming back from Stripe
  useEffect(() => {
    const sessionId = params.get("session_id");
    const canceled = params.get("canceled");
    if (sessionId && !verifiedRef.current) {
      verifiedRef.current = true;
      setNotice({ type: "info", msg: "Confirming your payment..." });
      axiosInstance
        .post("/subscription/verify", { session_id: sessionId })
        .then(({ data: res }) => {
          setNotice({ type: "success", msg: res.message });
          refreshVendorPlan();
        })
        .catch((err) => setNotice({ type: "error", msg: apiError(err, "Could not confirm payment") }))
        .finally(() => {
          navigate("/vendor/billing", { replace: true });
          load();
        });
      return;
    }
    if (canceled) {
      setNotice({ type: "info", msg: "Checkout was cancelled. You have not been charged." });
      navigate("/vendor/billing", { replace: true });
    }
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const choosePlan = async (planId) => {
    setBusy(planId);
    setNotice(null);
    try {
      const { data: res } = await axiosInstance.post("/subscription/checkout", { plan: planId });
      window.location.href = res.url; // Stripe checkout page
    } catch (err) {
      setNotice({ type: "error", msg: apiError(err, "Could not start checkout") });
      setBusy("");
    }
  };

  const cancelPlan = async () => {
    if (!window.confirm("Cancel your plan? You keep it until the end of this billing period.")) return;
    setBusy("cancel");
    try {
      const { data: res } = await axiosInstance.post("/subscription/cancel");
      setNotice({ type: "success", msg: res.message });
      refreshVendorPlan();
      load();
    } catch (err) {
      setNotice({ type: "error", msg: apiError(err, "Could not cancel the plan") });
    } finally {
      setBusy("");
    }
  };

  const current = data?.currentPlan || "starter";
  const sub = data?.subscription;
  const usage = data?.usage;
  const pct =
    usage?.maxProducts ? Math.min(100, Math.round((usage.products / usage.maxProducts) * 100)) : 0;

  return (
    <div className="mx-auto max-w-6xl px-4 pb-32 pt-24 sm:px-6">
      <Link
        to="/vendor/dashboard"
        className="mb-6 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-primary"
      >
        <ArrowLeft className="h-4 w-4" /> Back to dashboard
      </Link>

      <div className="mb-8">
        <p className="flex items-center gap-1.5 text-sm font-medium text-primary">
          <CreditCard className="h-4 w-4" /> Plan & billing
        </p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          Choose the plan that fits your store
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Upgrade any time. Higher plans let you list more products and pay less commission per sale.
        </p>
      </div>

      {notice && (
        <div
          className={`mb-6 flex items-start gap-2 rounded-xl border p-4 text-sm ${
            notice.type === "success"
              ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-500"
              : notice.type === "error"
                ? "border-red-500/30 bg-red-500/10 text-red-500"
                : "border-primary/30 bg-primary/5 text-foreground"
          }`}
        >
          {notice.type === "success" ? (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          ) : notice.type === "error" ? (
            <XCircle className="mt-0.5 h-4 w-4 shrink-0" />
          ) : (
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
          )}
          {notice.msg}
        </div>
      )}

      {/* Current plan */}
      {loading ? (
        <div className="mb-10 h-36 animate-pulse rounded-2xl bg-secondary" />
      ) : (
        data && (
          <div className="mb-10 grid gap-6 rounded-2xl border border-border bg-card p-6 md:grid-cols-[1fr_1fr_auto] md:items-center">
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <Crown className="h-6 w-6" />
              </div>
              <div>
                <p className="text-xs uppercase tracking-wider text-muted-foreground">Current plan</p>
                <p className="text-xl font-bold text-foreground">
                  {data.plan.name}
                  {sub?.status === "cancelled" && (
                    <span className="ml-2 rounded-full bg-amber-500/10 px-2 py-0.5 align-middle text-xs font-medium text-amber-500">
                      Ends {formatDate(sub.expires_at)}
                    </span>
                  )}
                </p>
                <p className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground">
                  <Percent className="h-3 w-3" /> {data.plan.commission}% commission per sale
                  {sub?.status === "active" && (
                    <>
                      <span className="mx-1">·</span>
                      <CalendarDays className="h-3 w-3" /> Renews {formatDate(sub.expires_at)}
                    </>
                  )}
                </p>
              </div>
            </div>

            <div>
              <div className="mb-1.5 flex justify-between text-sm">
                <span className="flex items-center gap-1.5 text-muted-foreground">
                  <Package className="h-4 w-4" /> Products used
                </span>
                <span className="font-medium text-foreground">
                  {usage.products} / {usage.maxProducts ?? "Unlimited"}
                </span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-secondary">
                <div
                  className={`h-full rounded-full ${pct >= 90 ? "bg-red-500" : pct >= 70 ? "bg-amber-500" : "bg-primary"}`}
                  style={{ width: usage.maxProducts ? `${pct}%` : "100%" }}
                />
              </div>
            </div>

            {sub?.status === "active" && (
              <button
                onClick={cancelPlan}
                disabled={busy === "cancel"}
                className="flex items-center justify-center gap-2 rounded-lg border border-border px-4 py-2.5 text-sm font-medium text-muted-foreground hover:border-red-500/50 hover:text-red-500 disabled:opacity-50"
              >
                {busy === "cancel" && <Loader2 className="h-4 w-4 animate-spin" />}
                Cancel plan
              </button>
            )}
          </div>
        )
      )}

      {/* Plans */}
      <div className="grid gap-6 md:grid-cols-3">
        {(data?.plans || []).map((p) => {
          const isCurrent = p.id === current;
          const isUpgrade = RANK[p.id] > RANK[current];
          return (
            <div
              key={p.id}
              className={`relative flex flex-col rounded-2xl border bg-card p-6 ${
                p.popular ? "border-2 border-primary shadow-lg shadow-primary/10" : "border-border"
              }`}
            >
              {p.popular && (
                <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-primary px-3 py-0.5 text-xs font-semibold text-primary-foreground">
                  Most popular
                </span>
              )}
              <h3 className="text-lg font-semibold text-foreground">{p.name}</h3>
              <p className="text-sm text-muted-foreground">{p.tagline}</p>
              <p className="mt-5 text-4xl font-bold tracking-tight text-foreground">
                {p.price === 0 ? "Free" : formatRs(p.price)}
                {p.price > 0 && <span className="text-base font-normal text-muted-foreground">/month</span>}
              </p>

              <div className="mt-5">
                {isCurrent ? (
                  <div className="flex w-full items-center justify-center gap-2 rounded-lg bg-secondary py-3 text-sm font-semibold text-foreground">
                    <Check className="h-4 w-4" /> Current plan
                  </div>
                ) : p.price === 0 ? (
                  <div className="w-full rounded-lg py-3 text-center text-xs text-muted-foreground">
                    Cancel your paid plan to move back to Starter
                  </div>
                ) : (
                  <button
                    onClick={() => choosePlan(p.id)}
                    disabled={!!busy}
                    className={`flex w-full items-center justify-center gap-2 rounded-lg py-3 text-sm font-semibold transition disabled:opacity-60 ${
                      p.popular
                        ? "bg-primary text-primary-foreground hover:opacity-90"
                        : "bg-secondary text-foreground hover:bg-secondary/70"
                    }`}
                  >
                    {busy === p.id && <Loader2 className="h-4 w-4 animate-spin" />}
                    {isUpgrade ? `Upgrade to ${p.name}` : `Switch to ${p.name}`}
                  </button>
                )}
              </div>

              <div className="mt-5 flex items-center justify-between rounded-lg bg-secondary/60 px-4 py-3 text-sm">
                <span className="flex items-center gap-2 text-muted-foreground">
                  <Percent className="h-4 w-4" /> Commission per sale
                </span>
                <span className="font-bold text-foreground">{p.commission}%</span>
              </div>

              <ul className="mt-5 space-y-3">
                {p.features.map((f) => (
                  <li key={f} className="flex items-center gap-2.5 text-sm text-foreground">
                    <span className="flex h-5 w-5 items-center justify-center rounded-full bg-secondary">
                      <Check className="h-3 w-3" />
                    </span>
                    {f}
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>

      <p className="mt-6 flex items-center justify-center gap-2 text-center text-xs text-muted-foreground">
        <ShieldCheck className="h-4 w-4" />
        Payments are processed securely by Stripe. Test mode: use card 4242 4242 4242 4242, any
        future date and any CVC.
      </p>

      {/* History */}
      {data?.history?.length > 0 && (
        <section className="mt-12 rounded-xl border border-border bg-card">
          <div className="flex items-center gap-3 border-b border-border px-5 py-4">
            <Receipt className="h-5 w-5 text-primary" />
            <h2 className="font-semibold text-foreground">Billing history</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border text-left text-xs uppercase tracking-wider text-muted-foreground">
                  <th className="px-5 py-3 font-medium">Date</th>
                  <th className="px-5 py-3 font-medium">Plan</th>
                  <th className="px-5 py-3 font-medium">Amount</th>
                  <th className="px-5 py-3 font-medium">Period ends</th>
                  <th className="px-5 py-3 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {data.history.map((h) => (
                  <tr key={h.id}>
                    <td className="px-5 py-3 text-foreground">{formatDate(h.created_at)}</td>
                    <td className="px-5 py-3 capitalize text-foreground">{h.plan}</td>
                    <td className="px-5 py-3 font-medium text-foreground">{formatRs(h.amount)}</td>
                    <td className="px-5 py-3 text-muted-foreground">{formatDate(h.expires_at)}</td>
                    <td className="px-5 py-3">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${
                          STATUS_PILL[h.status] || STATUS_PILL.expired
                        }`}
                      >
                        {h.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
};

export default VendorBilling;