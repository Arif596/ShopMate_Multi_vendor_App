import { useNavigate } from "react-router-dom";
import { Store } from "lucide-react";

/*
  "Sold by <store>" link for product cards and the product page.

  Product card (list from all-product API):
    <SoldBy vendorId={product.vendor_id} storeName={product.store_name} role={product.seller_role} />

  Product detail (single product API):
    <SoldBy vendorId={product.seller?.id} storeName={product.seller?.store_name} role={product.seller?.role} size="lg" />

  It is a <span>, not a <Link>, so it is safe inside a card that is already a link.
*/
const SoldBy = ({ vendorId, storeName, role, size = "sm", className = "" }) => {
  const navigate = useNavigate();
  const text = size === "lg" ? "text-sm" : "text-xs";

  if (!vendorId || role !== "Vendor") {
    return (
      <span className={`inline-flex items-center gap-1 ${text} text-muted-foreground ${className}`}>
        <Store className="h-3.5 w-3.5" /> Sold by Shop Mate
      </span>
    );
  }

  const go = (e) => {
    e.preventDefault();
    e.stopPropagation();
    navigate(`/store/${vendorId}`);
  };

  return (
    <span
      role="link"
      tabIndex={0}
      onClick={go}
      onKeyDown={(e) => e.key === "Enter" && go(e)}
      className={`inline-flex max-w-full cursor-pointer items-center gap-1 ${text} text-muted-foreground hover:text-primary ${className}`}
    >
      <Store className="h-3.5 w-3.5 shrink-0" />
      Sold by
      <span className="truncate font-medium text-primary hover:underline">{storeName}</span>
    </span>
  );
};

export default SoldBy;