import { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import { axiosInstance } from "../../lib/axios"; // apna sahi path

/*
  Current vendor plan + feature flags, fetched once and shared by every component.

    const { plan, loading, can } = useVendorPlan();
    can("analytics")    -> Growth / Pro
    can("aiAssistant")  -> Growth / Pro  (chatbot)

  Call refreshVendorPlan() after an upgrade/cancel to fetch again.
*/

let cache = null; // { plan, usage, subscription }
let inflight = null;
const listeners = new Set();

const fetchPlan = () => {
  if (!inflight) {
    inflight = axiosInstance
      .get("/subscription/me")
      .then(({ data }) => {
        cache = { plan: data.plan, usage: data.usage, subscription: data.subscription };
        return cache;
      })
      .catch(() => {
        cache = { plan: null, usage: null, subscription: null };
        return cache;
      })
      .finally(() => {
        inflight = null;
        listeners.forEach((fn) => fn(cache));
      });
  }
  return inflight;
};

export const refreshVendorPlan = () => {
  cache = null;
  return fetchPlan();
};

const useVendorPlan = () => {
  const user = useSelector((s) => s.auth?.authUser);
  const isVendor = user?.role === "Vendor";
  const [state, setState] = useState(cache);

  useEffect(() => {
    if (!isVendor) return;
    listeners.add(setState);
    if (!cache) fetchPlan();
    else setState(cache);
    return () => listeners.delete(setState);
  }, [isVendor, user?.id]);

  const plan = isVendor ? state?.plan || null : null;
  return {
    isVendor,
    loading: isVendor && !state,
    plan,
    usage: state?.usage || null,
    can: (feature) => Boolean(plan?.[feature]),
  };
};

export default useVendorPlan;