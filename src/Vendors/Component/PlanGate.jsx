import { Link } from "react-router-dom";
import { Lock, Loader2, Sparkles } from "lucide-react";
import useVendorPlan from "../hooks/useVendorPlan";

/*
  Shows children only when the vendor's plan includes `feature`.
  Otherwise shows an upgrade card (or your own `fallback`).

    <PlanGate feature="aiAssistant" title="AI shopping assistant">
      <VendorChatbot />
    </PlanGate>

  For a floating widget you don't want to show at all when locked:
    <PlanGate feature="aiAssistant" fallback={null}> <ChatWidget /> </PlanGate>
*/
const PlanGate = ({
  feature,
  title = "This is a Growth feature",
  description = "Upgrade your plan to unlock it.",
  fallback,
  children,
}) => {
  const { loading, can, plan } = useVendorPlan();

  if (loading) {
    if (fallback === null) return null; // floating widgets: show nothing until we know
    return (
      <div className="flex justify-center py-10">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (can(feature)) return children;
  if (fallback !== undefined) return fallback;

  return (
    <div className="flex flex-col items-center rounded-xl border border-border bg-card px-6 py-12 text-center">
      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-secondary text-muted-foreground">
        <Lock className="h-5 w-5" />
      </div>
      <p className="font-semibold text-foreground">{title}</p>
      <p className="mt-1 max-w-sm text-sm text-muted-foreground">
        {description}
        {plan && ` You're on the ${plan.name} plan.`}
      </p>
      <Link
        to="/vendor/billing"
        className="mt-5 inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground hover:opacity-90"
      >
        <Sparkles className="h-4 w-4" /> Upgrade to Growth
      </Link>
    </div>
  );
};

export default PlanGate;