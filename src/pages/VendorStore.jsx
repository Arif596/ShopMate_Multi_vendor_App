import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  BadgeCheck,
  MapPin,
  Package,
  CalendarDays,
  Search,
  Star,
  ChevronDown,
  ArrowLeft,
  StoreIcon,
  SearchX,
  Loader2,
  Share2,
  Check,
} from "lucide-react";
import { axiosInstance } from "../lib/axios"; // apna sahi path
import { normalizeStore, StoreLogo, StoreRating } from "../components/Store/StoreCard";

const SORTS = [
  { id: "newest", label: "Newest" },
  { id: "price_asc", label: "Price: low to high" },
  { id: "price_desc", label: "Price: high to low" },
  { id: "rating", label: "Top rated" },
];

const formatRs = (n) =>
  `Rs ${Number(n || 0).toLocaleString("en-PK", { maximumFractionDigits: 2 })}`;

const imagesOf = (imgs) => {
  if (Array.isArray(imgs)) return imgs;
  try {
    return JSON.parse(imgs || "[]");
  } catch {
    return [];
  }
};

const ProductTile = ({ p }) => {
  const cover = imagesOf(p.images)[0]?.url;
  const stock = Number(p.stock);
  const rating = Number(p.ratings) || 0;
  return (
    <Link
      to={`/product/${p.id}`}
      className="group glass-card overflow-hidden flex flex-col hover:glow-on-hover animate-smooth"
    >
      <div className="relative aspect-square bg-secondary overflow-hidden">
        {cover ? (
          <img
            src={cover}
            alt={p.name}
            loading="lazy"
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <Package className="w-10 h-10 text-muted-foreground/50" />
          </div>
        )}
        {stock === 0 && (
          <span className="absolute top-2 left-2 text-xs font-semibold px-2 py-1 rounded-md bg-red-600 text-white">
            Out of stock
          </span>
        )}
        {stock > 0 && stock <= 5 && (
          <span className="absolute top-2 left-2 text-xs font-semibold px-2 py-1 rounded-md bg-amber-500 text-white">
            Only {stock} left
          </span>
        )}
      </div>
      <div className="p-4 flex flex-col flex-1">
        <span className="text-xs text-primary font-medium">{p.category}</span>
        <h3 className="mt-1 font-semibold text-foreground line-clamp-2 flex-1">{p.name}</h3>
        <div className="mt-2 flex items-center gap-1 text-xs text-muted-foreground">
          <Star
            className={`w-3.5 h-3.5 ${rating > 0 ? "fill-yellow-400 text-yellow-400" : ""}`}
          />
          {rating > 0 ? (
            <>
              <span className="font-medium text-foreground">{rating.toFixed(1)}</span>(
              {p.review_count})
            </>
          ) : (
            "No reviews yet"
          )}
        </div>
        <p className="mt-2 text-lg font-bold text-foreground">{formatRs(p.price)}</p>
      </div>
    </Link>
  );
};

const VendorStore = () => {
  const { vendorId } = useParams();

  const [store, setStore] = useState(null);
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [sort, setSort] = useState("newest");

  // first page: reload whenever store or filters change (search is debounced)
  useEffect(() => {
    let alive = true;
    const t = setTimeout(async () => {
      setLoading(true);
      setError("");
      try {
        const { data } = await axiosInstance.get(`/stores/${vendorId}`, {
          params: { search: search.trim() || undefined, category, sort, page: 1 },
        });
        if (!alive) return;
        setStore(normalizeStore(data.store));
        setProducts(data.products || []);
        setCategories(data.categories || []);
        setTotal(data.total || 0);
        setPage(1);
        setTotalPages(data.totalPages || 1);
        setNotFound(false);
      } catch (err) {
        if (!alive) return;
        const status = err?.response?.status;
        const apiMessage = err?.response?.data?.message;
        if (status === 404 && apiMessage) setNotFound(true);
        else if (status === 404)
          // Express default 404 (no JSON) = the /stores route isn't mounted in app.js
          setError("Store service not found on the server. Check that storeRoutes is added in app.js.");
        else setError(apiMessage || "Could not load this store");
      } finally {
        if (alive) setLoading(false);
      }
    }, 300);
    return () => {
      alive = false;
      clearTimeout(t);
    };
  }, [vendorId, search, category, sort]);

  const loadMore = async () => {
    setLoadingMore(true);
    try {
      const next = page + 1;
      const { data } = await axiosInstance.get(`/stores/${vendorId}`, {
        params: { search: search.trim() || undefined, category, sort, page: next },
      });
      setProducts((prev) => [...prev, ...(data.products || [])]);
      setPage(next);
    } catch {
      setError("Could not load more products");
    } finally {
      setLoadingMore(false);
    }
  };

  const share = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard blocked */
    }
  };

  if (notFound) {
    return (
      <div className="min-h-screen pt-32 pb-20 text-center px-4">
        <StoreIcon className="w-14 h-14 mx-auto text-muted-foreground/50 mb-4" />
        <h1 className="text-2xl font-bold text-foreground">Store not found</h1>
        <p className="text-muted-foreground mt-2">This store may have closed or the link is wrong.</p>
        <Link
          to="/stores"
          className="inline-flex items-center gap-2 mt-6 px-5 py-2.5 gradient-primary text-primary-foreground rounded-lg font-semibold"
        >
          <ArrowLeft className="w-4 h-4" /> Browse all stores
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen pt-20 pb-20">
      {/* Banner */}
      <div className="h-40 sm:h-52 gradient-primary opacity-90" />

      <div className="container mx-auto px-4">
        {/* Store header */}
        <div className="glass-panel -mt-16 sm:-mt-20 relative">
          {!store ? (
            <div className="flex gap-5 items-center">
              <div className="w-24 h-24 rounded-2xl bg-secondary animate-pulse" />
              <div className="space-y-3 flex-1">
                <div className="h-7 w-1/3 rounded bg-secondary animate-pulse" />
                <div className="h-4 w-2/3 rounded bg-secondary animate-pulse" />
              </div>
            </div>
          ) : (
            <div className="flex flex-col sm:flex-row gap-5 sm:items-center">
              <StoreLogo store={store} size="lg" />
              <div className="flex-1 min-w-0">
                <h1 className="text-2xl sm:text-3xl font-bold text-foreground flex items-center gap-2">
                  <span className="truncate">{store.shop_name}</span>
                  <BadgeCheck className="w-6 h-6 text-primary shrink-0" />
                </h1>
                <p className="text-muted-foreground mt-1 max-w-2xl">{store.description}</p>
                <div className="flex flex-wrap items-center gap-x-5 gap-y-2 mt-3 text-sm text-muted-foreground">
                  <StoreRating value={store.rating} reviews={store.reviews} />
                  <span className="inline-flex items-center gap-1">
                    <Package className="w-4 h-4" /> {store.products} products
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-4 h-4" /> {store.city}
                  </span>
                  {store.since && (
                    <span className="inline-flex items-center gap-1">
                      <CalendarDays className="w-4 h-4" /> Selling since {store.since}
                    </span>
                  )}
                </div>
              </div>
              <button
                onClick={share}
                className="self-start sm:self-center inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-border text-sm font-medium text-foreground hover:bg-secondary transition"
              >
                {copied ? <Check className="w-4 h-4 text-emerald-500" /> : <Share2 className="w-4 h-4" />}
                {copied ? "Link copied" : "Share store"}
              </button>
            </div>
          )}
        </div>

        {/* Toolbar */}
        <div className="mt-8 flex flex-col lg:flex-row gap-4 lg:items-center lg:justify-between">
          <div className="flex flex-wrap gap-2">
            {["All", ...categories].map((c) => (
              <button
                key={c}
                onClick={() => setCategory(c)}
                className={`px-4 py-2 rounded-full text-sm font-medium transition-colors ${
                  c === category
                    ? "gradient-primary text-primary-foreground"
                    : "bg-secondary text-foreground hover:bg-secondary/70"
                }`}
              >
                {c}
              </button>
            ))}
          </div>
          <div className="flex gap-2">
            <div className="relative flex-1 lg:w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search in this store"
                className="w-full pl-9 pr-3 py-2.5 rounded-lg border border-border bg-background text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
              />
            </div>
            <div className="relative">
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value)}
                className="appearance-none pl-3 pr-9 py-2.5 rounded-lg border border-border bg-background text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30"
              >
                {SORTS.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.label}
                  </option>
                ))}
              </select>
              <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
            </div>
          </div>
        </div>

        {/* Products */}
        {error && <p className="mt-6 text-center text-red-500">{error}</p>}

        {loading ? (
          <div className="mt-6 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="aspect-[3/4] rounded-xl bg-secondary animate-pulse" />
            ))}
          </div>
        ) : products.length === 0 ? (
          <div className="text-center py-16">
            <SearchX className="w-12 h-12 mx-auto text-muted-foreground/60 mb-3" />
            <p className="text-foreground font-medium">No products found</p>
            <p className="text-sm text-muted-foreground mt-1">Try another category or search.</p>
          </div>
        ) : (
          <>
            <p className="mt-6 mb-4 text-sm text-muted-foreground">
              {total} product{total > 1 ? "s" : ""}
            </p>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
              {products.map((p) => (
                <ProductTile key={p.id} p={p} />
              ))}
            </div>
            {page < totalPages && (
              <div className="text-center mt-10">
                <button
                  onClick={loadMore}
                  disabled={loadingMore}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-lg border border-border font-semibold text-foreground hover:bg-secondary transition disabled:opacity-60"
                >
                  {loadingMore && <Loader2 className="w-4 h-4 animate-spin" />}
                  Load more
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default VendorStore;