import {
  X,
  Home,
  Package,
  Info,
  HelpCircle,
  ShoppingCart,
  List,
  Phone,
  LayoutDashboard,
  PlusSquare,
  ClipboardList,
  Store,
  CreditCard,
  BarChart3,
} from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { toggleSidebar } from "../../store/slices/popupSlice";

// ================= USER MENU =================
const userMenu = (authUser) =>
  [
    { name: "Home", icon: Home, path: "/" },
    { name: "Products", icon: Package, path: "/products" },
    { name: "Stores", icon: Store, path: "/stores" },
    { name: "About", icon: Info, path: "/about" },
    { name: "FAQ", icon: HelpCircle, path: "/faq" },
    { name: "Contact", icon: Phone, path: "/contact" },
    { name: "Cart", icon: ShoppingCart, path: "/cart" },
    authUser && { name: "My Orders", icon: List, path: "/orders" },
  ].filter(Boolean);

// ================= VENDOR MENU =================
const vendorMenu = (authUser) => [
  { name: "Dashboard", icon: LayoutDashboard, path: "/vendor/dashboard" },
  { name: "My Products", icon: Package, path: "/vendor/dashboard#products" },
  { name: "Add Product", icon: PlusSquare, path: "/vendor/dashboard?add=1" },
  { name: "Orders", icon: ClipboardList, path: "/vendor/dashboard#orders" },
  { name: "Analytics", icon: BarChart3, path: "/vendor/analytics" },
  { name: "My Store", icon: Store, path: `/store/${authUser?.id}` },
  { name: "Plan & Billing", icon: CreditCard, path: "/vendor/billing" },
];

const Sidebar = () => {
  const { authUser } = useSelector((state) => state.auth);
  const { isSidebarOpen } = useSelector((state) => state.popup);
  const dispatch = useDispatch();
  const { pathname, hash, search } = useLocation();
  const here = pathname + search + hash;

  if (!isSidebarOpen) return null;

  const isVendor = authUser?.role === "Vendor";
  const menuItems = isVendor ? vendorMenu(authUser) : userMenu(authUser);
  const close = () => dispatch(toggleSidebar());

  return (
    <>
      {/* Overlay */}
      <div className="fixed inset-0 z-40 bg-black/50 backdrop-blur-sm" onClick={close} />

      {/* Sidebar */}
      <aside className="glass-panel animate-slide-in-left fixed left-0 top-0 z-50 flex h-full w-80 flex-col">
        <div className="flex items-center justify-between border-b border-[hsla(var(--glass-border))] p-6">
          <h2 className="text-xl font-semibold text-primary">
            {isVendor ? "Vendor Menu" : "Menu"}
          </h2>
          <button
            onClick={close}
            aria-label="Close menu"
            className="glass-card hover:glow-on-hover animate-smooth rounded-lg p-2"
          >
            <X className="h-5 w-5 text-primary" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto p-6">
          <ul className="space-y-2">
            {menuItems.map((item) => {
              const active =
                item.path.includes("#") || item.path.includes("?")
                  ? here === item.path
                  : item.path === "/"
                    ? pathname === "/"
                    : pathname === item.path && !hash && !search;
              return (
                <li key={item.name}>
                  <Link
                    to={item.path}
                    onClick={close}
                    aria-current={active ? "page" : undefined}
                    className={`glass-card hover:glow-on-hover animate-smooth group flex items-center space-x-3 rounded-lg p-3 ${
                      active
                        ? "border-l-4 border-primary text-primary"
                        : "text-foreground hover:text-primary"
                    }`}
                  >
                    <item.icon
                      className={`h-5 w-5 ${active ? "text-primary" : "group-hover:text-primary"}`}
                    />
                    <span className="font-medium">{item.name}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      </aside>
    </>
  );
};

export default Sidebar;