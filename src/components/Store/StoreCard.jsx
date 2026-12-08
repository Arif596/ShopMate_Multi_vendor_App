import { Link } from "react-router-dom";
import { Star, BadgeCheck, MapPin, Package } from "lucide-react";

// API row -> what the UI needs
export const normalizeStore = (s) => ({
  id: s.id,
  shop_name: s.shop_name || "Shop Mate seller",
  description: s.description || "Trusted seller on Shop Mate.",
  city: s.city || "Pakistan",
  rating: Number(s.rating) || 0,
  reviews: Number(s.reviews) || 0,
  products: Number(s.products) || 0,
  since: s.created_at ? new Date(s.created_at).getFullYear() : null,
  category: s.category || "General",
  logoUrl: s.logo?.url || s.avatar?.url || null,
});

export const StoreLogo = ({ store, size = "md" }) => {
  const sizes = {
    sm: "w-14 h-14 text-2xl rounded-xl",
    md: "w-20 h-20 text-3xl rounded-2xl",
    lg: "w-24 h-24 sm:w-28 sm:h-28 text-4xl rounded-2xl",
  };
  return store.logoUrl ? (
    <img
      src={store.logoUrl}
      alt={store.shop_name}
      className={`${sizes[size]} shrink-0 object-cover border border-border`}
    />
  ) : (
    <div
      className={`${sizes[size]} shrink-0 gradient-primary flex items-center justify-center font-bold text-primary-foreground`}
    >
      {store.shop_name[0]?.toUpperCase()}
    </div>
  );
};

export const StoreRating = ({ value, reviews }) =>
  reviews > 0 ? (
    <span className="inline-flex items-center gap-1 text-sm text-foreground">
      <Star className="w-4 h-4 fill-yellow-400 text-yellow-400" />
      <span className="font-semibold">{value.toFixed(1)}</span>
      <span className="text-muted-foreground">({reviews.toLocaleString()})</span>
    </span>
  ) : (
    <span className="inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full bg-primary/10 text-primary">
      New seller
    </span>
  );

const StoreCard = ({ store }) => (
  <Link
    to={`/store/${store.id}`}
    className="glass-card p-6 flex flex-col hover:glow-on-hover animate-smooth"
  >
    <div className="flex items-start justify-between mb-4">
      <StoreLogo store={store} size="sm" />
      <span className="text-xs px-2 py-1 rounded-full bg-secondary text-primary">
        {store.category}
      </span>
    </div>
    <h3 className="text-lg font-semibold text-foreground flex items-center gap-1.5">
      <span className="truncate">{store.shop_name}</span>
      <BadgeCheck className="w-5 h-5 text-primary shrink-0" />
    </h3>
    <p className="text-sm text-muted-foreground mt-1 mb-4 flex-1 line-clamp-2">
      {store.description}
    </p>
    <StoreRating value={store.rating} reviews={store.reviews} />
    <div className="flex items-center justify-between text-xs text-muted-foreground mt-3 pt-3 border-t border-border">
      <span className="inline-flex items-center gap-1">
        <MapPin className="w-3.5 h-3.5" /> {store.city}
      </span>
      <span className="inline-flex items-center gap-1">
        <Package className="w-3.5 h-3.5" /> {store.products} products
      </span>
    </div>
  </Link>
);

export default StoreCard;