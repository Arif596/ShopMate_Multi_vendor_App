import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { BadgeCheck, MapPin, Package, ArrowRight, Crown, Store } from "lucide-react";
import { axiosInstance } from "../lib/axios"; // apna sahi path
import StoreCard, { normalizeStore, StoreLogo, StoreRating } from "../components/Store/StoreCard";

const TopVendors = () => {
  const [vendors, setVendors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [cat, setCat] = useState("All");

  useEffect(() => {
    let alive = true;
    axiosInstance
      .get("/stores", { params: { limit: 9 } })
      .then(({ data }) => alive && setVendors((data.stores || []).map(normalizeStore)))
      .catch(() => alive && setVendors([]))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, []);

  // best-rated store gets the spotlight
  const featured = vendors[0];
  const categories = useMemo(
    () => ["All", ...new Set(vendors.slice(1).map((v) => v.category))],
    [vendors],
  );
  const list = useMemo(
    () => vendors.slice(1).filter((v) => cat === "All" || v.category === cat),
    [vendors, cat],
  );

  if (!loading && vendors.length === 0) return null;

  return (
    <section className="py-16">
      <div className="text-center mb-10">
        <h2 className="text-4xl font-bold text-foreground mb-4">Shop by Store</h2>
        <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
          Browse products from independent sellers on Shop Mate
        </p>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-56 rounded-xl bg-secondary animate-pulse" />
          ))}
        </div>
      ) : (
        <>
          {/* Featured store */}
          {featured && (
            <Link
              to={`/store/${featured.id}`}
              className="glass-panel mb-8 grid grid-cols-1 md:grid-cols-[auto_1fr_auto] gap-6 items-center hover:glow-on-hover animate-smooth"
            >
              <StoreLogo store={featured} size="lg" />
              <div>
                <span className="inline-flex items-center gap-1 text-xs font-semibold px-3 py-1 rounded-full bg-yellow-400/20 text-yellow-500 mb-2">
                  <Crown className="w-3.5 h-3.5" /> Top store
                </span>
                <h3 className="text-3xl font-bold text-foreground flex items-center gap-2">
                  {featured.shop_name} <BadgeCheck className="w-6 h-6 text-primary" />
                </h3>
                <p className="text-muted-foreground mt-1 max-w-xl">{featured.description}</p>
                <div className="flex flex-wrap items-center gap-x-5 gap-y-2 mt-3 text-sm text-muted-foreground">
                  <StoreRating value={featured.rating} reviews={featured.reviews} />
                  <span className="inline-flex items-center gap-1">
                    <Package className="w-4 h-4" /> {featured.products} products
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-4 h-4" /> {featured.city}
                  </span>
                </div>
              </div>
              <span className="inline-flex items-center justify-center gap-2 px-6 py-3 gradient-primary text-primary-foreground rounded-lg font-semibold">
                <Store className="w-4 h-4" /> Visit store <ArrowRight className="w-4 h-4" />
              </span>
            </Link>
          )}

          {list.length > 0 && categories.length > 2 && (
            <div className="flex flex-wrap justify-center gap-2 mb-8">
              {categories.map((c) => (
                <button
                  key={c}
                  onClick={() => setCat(c)}
                  className={`px-4 py-2 rounded-full text-sm font-medium transition-colors ${
                    c === cat
                      ? "gradient-primary text-primary-foreground"
                      : "bg-secondary text-foreground hover:bg-secondary/70"
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>
          )}

          {list.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {list.map((v) => (
                <StoreCard key={v.id} store={v} />
              ))}
            </div>
          )}

          <div className="text-center mt-10">
            <Link
              to="/stores"
              className="inline-flex items-center gap-2 text-primary font-semibold hover:underline"
            >
              View all stores <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </>
      )}
    </section>
  );
};

export default TopVendors;