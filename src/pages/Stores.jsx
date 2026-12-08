import { useEffect, useState } from "react";
import { Search, Store, SearchX } from "lucide-react";
import { axiosInstance } from "../lib/axios"; // apna sahi path
import StoreCard, { normalizeStore } from "../components/Store/StoreCard";

const Stores = () => {
  const [stores, setStores] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");

  // fetch again 350ms after the user stops typing
  useEffect(() => {
    let alive = true;
    const t = setTimeout(() => {
      setLoading(true);
      axiosInstance
        .get("/stores", { params: { search: search.trim() || undefined, limit: 100 } })
        .then(({ data }) => {
          if (!alive) return;
          setStores((data.stores || []).map(normalizeStore));
          setError("");
        })
        .catch((err) => alive && setError(err?.response?.data?.message || "Could not load stores"))
        .finally(() => alive && setLoading(false));
    }, 350);
    return () => {
      alive = false;
      clearTimeout(t);
    };
  }, [search]);

  return (
    <div className="min-h-screen pt-24 pb-20">
      <div className="container mx-auto px-4">
        <div className="text-center mb-10">
          <div className="mx-auto mb-4 w-14 h-14 rounded-2xl gradient-primary flex items-center justify-center">
            <Store className="w-7 h-7 text-primary-foreground" />
          </div>
          <h1 className="text-4xl font-bold text-foreground mb-3">All Stores</h1>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Discover independent sellers and shop directly from their stores.
          </p>
        </div>

        <div className="relative max-w-xl mx-auto mb-10">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground pointer-events-none" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search stores by name or city"
            className="w-full pl-12 pr-4 py-3 rounded-xl border border-border bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
          />
        </div>

        {error ? (
          <p className="text-center text-red-500">{error}</p>
        ) : loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="h-56 rounded-xl bg-secondary animate-pulse" />
            ))}
          </div>
        ) : stores.length === 0 ? (
          <div className="text-center py-16">
            <SearchX className="w-12 h-12 mx-auto text-muted-foreground/60 mb-3" />
            <p className="text-foreground font-medium">No stores found</p>
            <p className="text-sm text-muted-foreground mt-1">Try a different name or city.</p>
          </div>
        ) : (
          <>
            <p className="text-sm text-muted-foreground mb-4">
              {stores.length} store{stores.length > 1 ? "s" : ""}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {stores.map((s) => (
                <StoreCard key={s.id} store={s} />
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default Stores;