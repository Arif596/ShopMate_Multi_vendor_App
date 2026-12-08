import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSelector } from "react-redux";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  Package,
  PackagePlus,
  PackageCheck,
  PackageOpen,
  PackageX,
  ShoppingBag,
  Wallet,
  AlertTriangle,
  Plus,
  X,
  ImagePlus,
  Images,
  Upload,
  Trash2,
  Loader2,
  Pencil,
  Search,
  RefreshCw,
  CheckCircle2,
  XCircle,
  Tag,
  Type,
  LayoutGrid,
  Boxes,
  Banknote,
  FileText,
  Star,
  Eye,
  Sparkles,
  ChevronDown,
  CalendarDays,
  Store,
  Receipt,
  Truck,
  Clock,
  ArrowLeft,
  Info,
  Settings,
  ExternalLink,
  Crown,
  BarChart3,
  Lock,
  TrendingUp,
  Percent,
  Wand2,
  Ban,
} from "lucide-react";
// change this path to wherever your axiosInstance lives
import { axiosInstance } from "../../lib/axios";
import StoreSettingsModal from "../Component/StoreSettingsModal";
import useVendorPlan from "../hooks/useVendorPlan";

const CATEGORIES = ["Electronics", "Fashion", "Home", "Beauty", "Sports", "Books", "Other"];
const MAX_IMAGES = 5;
const MAX_MB = 5;
const LOW_STOCK = 5;
const DESC_MAX = 2000;
const EMPTY_FORM = { name: "", category: "", price: "", stock: "", description: "" };
const MULTIPART = { headers: { "Content-Type": "multipart/form-data" } };

/* ------------------------- helpers ------------------------- */
const formatRs = (n) =>
  `Rs ${Number(n || 0).toLocaleString("en-PK", { maximumFractionDigits: 2 })}`;

const formatDate = (d) =>
  d
    ? new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })
    : "";

const apiError = (err, fallback) =>
  err?.response?.data?.message || err?.message || fallback;

const parseImages = (imgs) => {
  if (Array.isArray(imgs)) return imgs;
  try {
    const p = JSON.parse(imgs || "[]");
    return Array.isArray(p) ? p : [];
  } catch {
    return [];
  }
};

const coverOf = (p) => parseImages(p.images)[0]?.url;

// "M. Arif Jamal" -> "Arif"
const getFirstName = (name) => {
  const parts = (name || "").trim().split(/\s+/).filter(Boolean);
  return parts.find((p) => p.replace(/\./g, "").length > 1) || parts[0] || "there";
};

const stockLevel = (stock) =>
  Number(stock) === 0 ? "out" : Number(stock) <= LOW_STOCK ? "low" : "in";

const inputCls = (error) =>
  "w-full rounded-lg border bg-background px-3 py-2.5 text-sm text-foreground transition " +
  "placeholder:text-muted-foreground focus:outline-none focus:ring-2 " +
  (error
    ? "border-red-500/60 focus:border-red-500 focus:ring-red-500/20"
    : "border-border hover:border-muted-foreground/40 focus:border-primary focus:ring-primary/25");

/* ---------------------- small components ---------------------- */
const Field = ({ label, error, hint, name, right, children }) => (
  <div data-field={name}>
    <div className="mb-1.5 flex items-center justify-between gap-2">
      <label className="text-sm font-medium text-foreground">
        {label} <span className="text-red-500">*</span>
      </label>
      {right}
    </div>
    {children}
    {error ? (
      <p className="mt-1.5 flex items-center gap-1 text-xs text-red-500">
        <AlertTriangle className="h-3 w-3" /> {error}
      </p>
    ) : hint ? (
      <p className="mt-1.5 text-xs text-muted-foreground">{hint}</p>
    ) : null}
  </div>
);

const LeadIcon = ({ icon: Icon, text, children }) => (
  <div className="relative">
    <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">
      {Icon ? <Icon className="h-4 w-4" /> : <span className="text-xs font-semibold">{text}</span>}
    </span>
    {children}
  </div>
);

const Section = ({ icon: Icon, title, desc, children }) => (
  <section className="rounded-xl border border-border bg-background/40 p-4 sm:p-5">
    <div className="mb-4 flex items-start gap-3">
      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
        <Icon className="h-4 w-4" />
      </div>
      <div>
        <h3 className="text-sm font-semibold text-foreground">{title}</h3>
        {desc && <p className="text-xs text-muted-foreground">{desc}</p>}
      </div>
    </div>
    <div className="space-y-4">{children}</div>
  </section>
);

const StockBadge = ({ stock }) => {
  const level = stockLevel(stock);
  const map = {
    out: { cls: "bg-red-500/10 text-red-500", Icon: XCircle, text: "Out of stock" },
    low: { cls: "bg-amber-500/10 text-amber-500", Icon: AlertTriangle, text: `${stock} left` },
    in: { cls: "bg-emerald-500/10 text-emerald-500", Icon: CheckCircle2, text: `${stock} in stock` },
  };
  const { cls, Icon, text } = map[level];
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium ${cls}`}>
      <Icon className="h-3.5 w-3.5" /> {text}
    </span>
  );
};

const StatusPill = ({ status }) => {
  const s = String(status || "").toLowerCase();
  const [cls, Icon] = s.includes("deliver")
    ? ["bg-emerald-500/10 text-emerald-500", CheckCircle2]
    : s.includes("ship")
      ? ["bg-blue-500/10 text-blue-500", Truck]
      : s.includes("cancel")
        ? ["bg-red-500/10 text-red-500", XCircle]
        : ["bg-amber-500/10 text-amber-500", Clock];
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium capitalize ${cls}`}>
      <Icon className="h-3.5 w-3.5" /> {status || "Processing"}
    </span>
  );
};

const TONES = {
  primary: { box: "bg-primary/10 text-primary", bar: "bg-primary" },
  green: { box: "bg-emerald-500/10 text-emerald-500", bar: "bg-emerald-500" },
  blue: { box: "bg-blue-500/10 text-blue-500", bar: "bg-blue-500" },
  amber: { box: "bg-amber-500/10 text-amber-500", bar: "bg-amber-500" },
};

const StatCard = ({ title, value, sub, subIcon: SubIcon, icon: Icon, tone = "primary" }) => (
  <div className="group relative overflow-hidden rounded-xl border border-border bg-card p-5 transition hover:-translate-y-0.5 hover:shadow-lg">
    <span className={`absolute inset-x-0 top-0 h-0.5 ${TONES[tone].bar} opacity-70`} />
    <div className="flex items-start justify-between">
      <p className="text-sm font-medium text-muted-foreground">{title}</p>
      <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${TONES[tone].box}`}>
        <Icon className="h-5 w-5" />
      </div>
    </div>
    <p className="mt-2 text-3xl font-bold tracking-tight text-foreground">{value}</p>
    {sub && (
      <p className="mt-1.5 flex items-center gap-1 text-xs text-muted-foreground">
        {SubIcon && <SubIcon className="h-3.5 w-3.5" />} {sub}
      </p>
    )}
  </div>
);

const Skeleton = ({ className = "" }) => (
  <div className={`animate-pulse rounded-lg bg-secondary ${className}`} />
);

/* ===================== PRODUCT MODAL (add + edit) ===================== */
const ProductModal = ({ open, product, onClose, onSubmit }) => {
  const isEdit = Boolean(product);
  const [form, setForm] = useState(EMPTY_FORM);
  // existing: { key, url, public_id }   new: { key, url, file }
  const [images, setImages] = useState([]);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [serverError, setServerError] = useState("");
  const [aiBusy, setAiBusy] = useState(false);
  const { can } = useVendorPlan();
  const aiAllowed = can("aiDescriptions");
  const fileRef = useRef(null);
  const savingRef = useRef(false);
  const blobUrls = useRef(new Set());
  savingRef.current = saving;

  useEffect(() => {
    if (!open) return;
    setForm(
      product
        ? {
            name: product.name || "",
            category: product.category || "",
            price: String(product.price ?? ""),
            stock: String(product.stock ?? ""),
            description: product.description || "",
          }
        : EMPTY_FORM,
    );
    setImages(
      product
        ? parseImages(product.images).map((img) => ({
            key: img.public_id,
            url: img.url,
            public_id: img.public_id,
          }))
        : [],
    );
    setErrors({});
    setServerError("");
    setDragging(false);

    const onKey = (e) => e.key === "Escape" && !savingRef.current && onClose();
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    const urls = blobUrls.current;
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
      urls.forEach((u) => URL.revokeObjectURL(u));
      urls.clear();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, product]);

  if (!open) return null;

  const categories =
    form.category && !CATEGORIES.includes(form.category)
      ? [...CATEGORIES, form.category]
      : CATEGORIES;

  const set = (key) => (e) => {
    setForm((f) => ({ ...f, [key]: e.target.value }));
    if (errors[key]) setErrors((p) => ({ ...p, [key]: "" }));
  };

  const addFiles = (fileList) => {
    const picked = Array.from(fileList || []);
    if (picked.length === 0) return;
    const valid = [];
    let msg = "";
    for (const file of picked) {
      if (!file.type.startsWith("image/")) msg = "Only image files are allowed";
      else if (file.size > MAX_MB * 1024 * 1024) msg = `Each image must be under ${MAX_MB} MB`;
      else valid.push(file);
    }
    const room = MAX_IMAGES - images.length;
    if (valid.length > room) msg = `You can upload up to ${MAX_IMAGES} images`;
    const added = valid.slice(0, Math.max(room, 0)).map((file) => {
      const url = URL.createObjectURL(file);
      blobUrls.current.add(url);
      return { key: url, url, file };
    });
    setImages((prev) => [...prev, ...added]);
    setErrors((p) => ({ ...p, images: msg }));
  };

  const removeImage = (idx) => {
    const img = images[idx];
    if (img?.file) {
      URL.revokeObjectURL(img.url);
      blobUrls.current.delete(img.url);
    }
    setImages((prev) => prev.filter((_, i) => i !== idx));
  };

  // Growth / Pro: let Gemini draft the description from name + category (+ any notes already typed)
  const writeWithAI = async () => {
    if (form.name.trim().length < 3) {
      setErrors((p) => ({ ...p, name: "Enter the product name first, then use AI" }));
      return;
    }
    setAiBusy(true);
    setServerError("");
    try {
      const { data } = await axiosInstance.post("/vendor/ai/description", {
        name: form.name.trim(),
        category: form.category,
        notes: form.description.trim(),
      });
      setForm((f) => ({ ...f, description: data.description }));
      setErrors((p) => ({ ...p, description: "" }));
    } catch (err) {
      setServerError(apiError(err, "AI could not write a description right now"));
    } finally {
      setAiBusy(false);
    }
  };

  const makeCover = (idx) =>
    setImages((prev) => [prev[idx], ...prev.filter((_, i) => i !== idx)]);

  const validate = () => {
    const e = {};
    if (form.name.trim().length < 3) e.name = "Enter a name with at least 3 characters";
    if (!form.category) e.category = "Choose a category";
    if (!(Number(form.price) > 0)) e.price = "Enter a price greater than 0";
    if (form.stock === "" || !Number.isInteger(Number(form.stock)) || Number(form.stock) < 0)
      e.stock = "Enter a whole number, 0 or more";
    if (form.description.trim().length < 20)
      e.description = "Describe the product in at least 20 characters";
    if (images.length === 0) e.images = "Add at least one product image";
    setErrors(e);
    const firstKey = Object.keys(e)[0];
    if (firstKey) {
      requestAnimationFrame(() =>
        document
          .querySelector(`[data-field="${firstKey}"]`)
          ?.scrollIntoView({ behavior: "smooth", block: "center" }),
      );
    }
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setSaving(true);
    setServerError("");
    try {
      const data = new FormData();
      data.append("name", form.name.trim());
      data.append("category", form.category);
      data.append("price", form.price);
      data.append("stock", form.stock);
      data.append("description", form.description.trim());
      images.filter((i) => i.file).forEach((i) => data.append("images", i.file));
      if (isEdit) {
        let n = 0;
        data.append(
          "keepImages",
          JSON.stringify(images.filter((i) => i.public_id).map((i) => i.public_id)),
        );
        // final order (cover first): existing public_ids + "new:0", "new:1"...
        data.append(
          "imageOrder",
          JSON.stringify(images.map((i) => (i.file ? `new:${n++}` : i.public_id))),
        );
      }
      await onSubmit(data);
      onClose();
    } catch (err) {
      setServerError(err?.message || "Could not save the product. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const descLen = form.description.trim().length;
  const firstError = serverError || Object.values(errors).find(Boolean);
  const cover = images[0]?.url;

  return (
    <div
      className="fixed inset-0 z-[60] flex items-end justify-center bg-black/70 backdrop-blur-sm sm:items-center sm:p-4"
      onMouseDown={(e) => e.target === e.currentTarget && !saving && onClose()}
    >
      <form
        onSubmit={handleSubmit}
        role="dialog"
        aria-modal="true"
        aria-labelledby="product-modal-title"
        noValidate
        className="flex max-h-[94vh] w-full max-w-5xl flex-col overflow-hidden rounded-t-2xl border border-border bg-card shadow-2xl sm:rounded-2xl"
      >
        <div className="mx-auto mt-2 h-1.5 w-10 rounded-full bg-border sm:hidden" />

        {/* Header */}
        <div className="flex items-center justify-between gap-4 border-b border-border px-5 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
              {isEdit ? <Pencil className="h-5 w-5" /> : <PackagePlus className="h-5 w-5" />}
            </div>
            <div>
              <h2 id="product-modal-title" className="text-lg font-semibold text-foreground">
                {isEdit ? "Edit product" : "Add new product"}
              </h2>
              <p className="text-sm text-muted-foreground">
                {isEdit
                  ? "Changes go live on your listing as soon as you save."
                  : "Fill in the details customers will see on your listing."}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label="Close"
            className="rounded-lg p-2 text-muted-foreground transition hover:bg-secondary hover:text-foreground disabled:opacity-50"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="grid flex-1 overflow-y-auto lg:grid-cols-[minmax(0,1fr)_300px]">
          <div className="space-y-5 p-5 sm:p-6">
            {/* Basic info */}
            <Section icon={FileText} title="Basic information" desc="Name, category and description">
              <Field label="Product name" name="name" error={errors.name}>
                <LeadIcon icon={Type}>
                  <input
                    className={`${inputCls(errors.name)} pl-9`}
                    value={form.name}
                    onChange={set("name")}
                    placeholder="e.g. Wireless noise-cancelling headphones"
                    maxLength={120}
                    autoFocus
                  />
                </LeadIcon>
              </Field>

              <Field label="Category" name="category" error={errors.category}>
                <LeadIcon icon={LayoutGrid}>
                  <select
                    className={`${inputCls(errors.category)} appearance-none pl-9 pr-9`}
                    value={form.category}
                    onChange={set("category")}
                  >
                    <option value="">Select a category</option>
                    {categories.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                </LeadIcon>
              </Field>

              <Field
                label="Description"
                name="description"
                error={errors.description}
                right={
                  <div className="flex items-center gap-2">
                    {aiAllowed ? (
                      <button
                        type="button"
                        onClick={writeWithAI}
                        disabled={aiBusy}
                        title="Write the description with AI (uses the name, category and any notes you typed)"
                        className="inline-flex items-center gap-1 rounded-md bg-primary/10 px-2 py-1 text-xs font-medium text-primary transition hover:bg-primary/20 disabled:opacity-60"
                      >
                        {aiBusy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Wand2 className="h-3.5 w-3.5" />}
                        {aiBusy ? "Writing..." : "Write with AI"}
                      </button>
                    ) : (
                      <Link
                        to="/vendor/billing"
                        title="AI descriptions are included in Growth and Pro"
                        className="inline-flex items-center gap-1 rounded-md bg-secondary px-2 py-1 text-xs font-medium text-muted-foreground hover:text-foreground"
                      >
                        <Lock className="h-3 w-3" /> AI · Growth
                      </Link>
                    )}
                    <span
                      className={`text-xs ${descLen >= 20 ? "text-emerald-500" : "text-muted-foreground"}`}
                    >
                      {descLen < 20 ? `${descLen}/20 min` : `${descLen}/${DESC_MAX}`}
                    </span>
                  </div>
                }
                hint={
                  aiAllowed
                    ? "Tip: type a few facts (size, material, what's in the box), then click Write with AI."
                    : "Materials, size, what's in the box, warranty."
                }
              >
                <textarea
                  rows={5}
                  maxLength={DESC_MAX}
                  className={`${inputCls(errors.description)} resize-none leading-relaxed`}
                  value={form.description}
                  onChange={set("description")}
                  disabled={aiBusy}
                  placeholder="Tell customers what makes this product great..."
                />
              </Field>
            </Section>

            {/* Pricing & inventory */}
            <Section icon={Banknote} title="Pricing & inventory" desc="What it costs and how many you have">
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Price" name="price" error={errors.price}>
                  <LeadIcon text="Rs">
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      inputMode="decimal"
                      className={`${inputCls(errors.price)} pl-10`}
                      value={form.price}
                      onChange={set("price")}
                      placeholder="0.00"
                    />
                  </LeadIcon>
                </Field>
                <Field
                  label="Stock quantity"
                  name="stock"
                  error={errors.stock}
                  hint={`Shows as "low stock" at ${LOW_STOCK} or fewer`}
                >
                  <LeadIcon icon={Boxes}>
                    <input
                      type="number"
                      min="0"
                      step="1"
                      inputMode="numeric"
                      className={`${inputCls(errors.stock)} pl-9`}
                      value={form.stock}
                      onChange={set("stock")}
                      placeholder="0"
                    />
                  </LeadIcon>
                </Field>
              </div>
            </Section>

            {/* Media */}
            <Section
              icon={Images}
              title="Product images"
              desc={`Up to ${MAX_IMAGES} images, ${MAX_MB} MB each. The first one is the cover.`}
            >
              <div data-field="images" className="space-y-3">
                {images.length < MAX_IMAGES && (
                  <div
                    role="button"
                    tabIndex={0}
                    onClick={() => fileRef.current?.click()}
                    onKeyDown={(e) =>
                      (e.key === "Enter" || e.key === " ") &&
                      (e.preventDefault(), fileRef.current?.click())
                    }
                    onDragOver={(e) => {
                      e.preventDefault();
                      setDragging(true);
                    }}
                    onDragLeave={() => setDragging(false)}
                    onDrop={(e) => {
                      e.preventDefault();
                      setDragging(false);
                      addFiles(e.dataTransfer.files);
                    }}
                    className={`flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed px-4 py-7 text-center transition ${
                      dragging
                        ? "border-primary bg-primary/5"
                        : errors.images
                          ? "border-red-500/50 hover:border-red-500"
                          : "border-border hover:border-primary hover:bg-primary/5"
                    }`}
                  >
                    <div className="flex h-11 w-11 items-center justify-center rounded-full bg-primary/10 text-primary">
                      <Upload className="h-5 w-5" />
                    </div>
                    <p className="text-sm font-medium text-foreground">
                      Drag & drop images here, or <span className="text-primary">browse</span>
                    </p>
                    <p className="text-xs text-muted-foreground">
                      PNG, JPG or WEBP · {images.length}/{MAX_IMAGES} added
                    </p>
                  </div>
                )}

                {images.length > 0 && (
                  <div className="grid grid-cols-3 gap-3 sm:grid-cols-5">
                    {images.map((img, idx) => (
                      <div
                        key={img.key}
                        className={`group relative aspect-square overflow-hidden rounded-xl border-2 ${
                          idx === 0 ? "border-primary" : "border-border"
                        }`}
                      >
                        <img src={img.url} alt="" className="h-full w-full object-cover" />
                        {idx === 0 && (
                          <span className="absolute bottom-1 left-1 inline-flex items-center gap-1 rounded-md bg-primary px-1.5 py-0.5 text-[10px] font-semibold text-primary-foreground">
                            <Star className="h-2.5 w-2.5 fill-current" /> Cover
                          </span>
                        )}
                        <div className="absolute right-1 top-1 flex gap-1 opacity-100 transition sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100">
                          {idx !== 0 && (
                            <button
                              type="button"
                              onClick={() => makeCover(idx)}
                              title="Make cover"
                              aria-label="Make cover image"
                              className="rounded-md bg-black/70 p-1 text-white hover:bg-black"
                            >
                              <Star className="h-3.5 w-3.5" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => removeImage(idx)}
                            title="Remove"
                            aria-label="Remove image"
                            className="rounded-md bg-black/70 p-1 text-white hover:bg-red-600"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {errors.images && (
                  <p className="flex items-center gap-1 text-xs text-red-500">
                    <AlertTriangle className="h-3 w-3" /> {errors.images}
                  </p>
                )}
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/*"
                  multiple
                  hidden
                  onChange={(e) => {
                    addFiles(e.target.files);
                    e.target.value = "";
                  }}
                />
              </div>
            </Section>
          </div>

          {/* Live preview */}
          <aside className="hidden border-l border-border bg-background/30 p-5 lg:block">
            <div className="sticky top-0 space-y-4">
              <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                <Eye className="h-3.5 w-3.5" /> Live preview
              </p>
              <div className="overflow-hidden rounded-xl border border-border bg-card shadow-sm">
                <div className="flex aspect-square items-center justify-center bg-secondary">
                  {cover ? (
                    <img src={cover} alt="" className="h-full w-full object-cover" />
                  ) : (
                    <ImagePlus className="h-10 w-10 text-muted-foreground/50" />
                  )}
                </div>
                <div className="space-y-2 p-4">
                  {form.category && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-medium text-primary">
                      <Tag className="h-3 w-3" /> {form.category}
                    </span>
                  )}
                  <p className="line-clamp-2 font-semibold text-foreground">
                    {form.name.trim() || "Product name"}
                  </p>
                  <p className="text-lg font-bold text-foreground">{formatRs(form.price)}</p>
                  {form.stock !== "" && Number.isInteger(Number(form.stock)) && (
                    <StockBadge stock={Number(form.stock)} />
                  )}
                  <p className="line-clamp-3 text-xs leading-relaxed text-muted-foreground">
                    {form.description.trim() || "Your description will appear here."}
                  </p>
                </div>
              </div>
              <div className="flex gap-2 rounded-xl border border-border bg-card p-3 text-xs text-muted-foreground">
                <Sparkles className="h-4 w-4 shrink-0 text-amber-500" />
                <p>
                  Listings with a clear cover photo on a plain background and a detailed
                  description get more clicks.
                </p>
              </div>
            </div>
          </aside>
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-end gap-3 border-t border-border bg-card px-5 py-4 sm:px-6">
          {firstError ? (
            <p className="mr-auto flex items-center gap-1.5 text-xs text-red-500">
              <AlertTriangle className="h-4 w-4 shrink-0" /> {firstError}
            </p>
          ) : (
            <p className="mr-auto hidden items-center gap-1.5 text-xs text-muted-foreground sm:flex">
              <Info className="h-3.5 w-3.5" /> Fields marked * are required
            </p>
          )}
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="rounded-lg border border-border px-4 py-2.5 text-sm font-medium text-foreground transition hover:bg-secondary disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="flex items-center gap-2 rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground shadow-sm transition hover:opacity-90 disabled:opacity-60"
          >
            {saving ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <PackageCheck className="h-4 w-4" />
            )}
            {saving ? "Saving..." : isEdit ? "Save changes" : "Publish product"}
          </button>
        </div>
      </form>
    </div>
  );
};

/* ===================== DELETE CONFIRM ===================== */
const ConfirmDelete = ({ product, deleting, onCancel, onConfirm }) => {
  if (!product) return null;
  return (
    <div
      className="fixed inset-0 z-[65] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      onMouseDown={(e) => e.target === e.currentTarget && !deleting && onCancel()}
    >
      <div
        role="alertdialog"
        aria-modal="true"
        className="w-full max-w-md rounded-2xl border border-border bg-card p-6 shadow-2xl"
      >
        <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-red-500/10 text-red-500">
          <Trash2 className="h-5 w-5" />
        </div>
        <h3 className="text-lg font-semibold text-foreground">Delete this product?</h3>
        <div className="mt-3 flex items-center gap-3 rounded-lg border border-border bg-background/50 p-3">
          {coverOf(product) ? (
            <img src={coverOf(product)} alt="" className="h-10 w-10 rounded-md object-cover" />
          ) : (
            <Package className="h-5 w-5 text-muted-foreground" />
          )}
          <div className="min-w-0">
            <p className="truncate text-sm font-medium text-foreground">{product.name}</p>
            <p className="text-xs text-muted-foreground">{formatRs(product.price)}</p>
          </div>
        </div>
        <p className="mt-3 text-sm text-muted-foreground">
          It will be removed from your store along with its images. This can't be undone.
        </p>
        <div className="mt-6 flex justify-end gap-3">
          <button
            onClick={onCancel}
            disabled={deleting}
            className="rounded-lg border border-border px-4 py-2 text-sm font-medium text-foreground transition hover:bg-secondary disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            onClick={onConfirm}
            disabled={deleting}
            className="flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-red-700 disabled:opacity-60"
          >
            {deleting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
            {deleting ? "Deleting..." : "Delete product"}
          </button>
        </div>
      </div>
    </div>
  );
};

/* ===================== SALES CHART (30 days) ===================== */
const SalesChart = ({ days }) => {
  const [hover, setHover] = useState(null);
  const max = Math.max(...days.map((d) => d.revenue), 1);
  const total = days.reduce((s, d) => s + d.revenue, 0);
  const orders = days.reduce((s, d) => s + d.orders, 0);
  const label = (d) =>
    new Date(d + "T00:00:00").toLocaleDateString("en-GB", { day: "numeric", month: "short" });
  const shown = hover !== null ? days[hover] : null;

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
        <div>
          <p className="text-2xl font-bold text-foreground">{formatRs(shown ? shown.revenue : total)}</p>
          <p className="text-xs text-muted-foreground">
            {shown
              ? `${label(shown.date)} · ${shown.orders} order${shown.orders === 1 ? "" : "s"}`
              : `Last 30 days · ${orders} order${orders === 1 ? "" : "s"}`}
          </p>
        </div>
      </div>
      <div className="flex h-40 items-end gap-[3px]" onMouseLeave={() => setHover(null)}>
        {days.map((d, i) => (
          <div
            key={d.date}
            onMouseEnter={() => setHover(i)}
            className="group flex h-full flex-1 cursor-default items-end"
            title={`${label(d.date)}: ${formatRs(d.revenue)}`}
          >
            <div
              className={`w-full rounded-t transition-colors ${
                hover === i ? "bg-primary" : d.revenue > 0 ? "bg-primary/60" : "bg-secondary"
              }`}
              style={{ height: `${Math.max((d.revenue / max) * 100, d.revenue > 0 ? 4 : 2)}%` }}
            />
          </div>
        ))}
      </div>
      <div className="mt-2 flex justify-between text-[11px] text-muted-foreground">
        <span>{label(days[0].date)}</span>
        <span>{label(days[Math.floor(days.length / 2)].date)}</span>
        <span>Today</span>
      </div>
    </div>
  );
};

const ORDER_STEPS = ["Processing", "Shipped", "Delivered"];

/* ======================= DASHBOARD PAGE ======================= */
const STOCK_TABS = [
  { id: "all", label: "All" },
  { id: "in", label: "In stock" },
  { id: "low", label: "Low" },
  { id: "out", label: "Out" },
];

const VendorDashboard = () => {
  const user = useSelector((state) => state.auth?.authUser);

  const [data, setData] = useState({
    stats: null,
    products: [],
    orders: [],
    plan: null,
    analytics: null,
    suspended: false,
  });
  const [statusBusy, setStatusBusy] = useState("");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState("");

  const [modal, setModal] = useState({ open: false, product: null });
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [toast, setToast] = useState(null); // { type, msg }
  const [storeOpen, setStoreOpen] = useState(false);

  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");
  const [stockTab, setStockTab] = useState("all");
  const productsRef = useRef(null);
  const ordersRef = useRef(null);
  const location = useLocation();
  const navigate = useNavigate();

  // sidebar deep links: ?add=1 opens the form, #products / #orders scroll there
  useEffect(() => {
    if (new URLSearchParams(location.search).get("add") === "1") {
      setModal({ open: true, product: null });
      navigate("/vendor/dashboard", { replace: true });
      return;
    }
    const target =
      location.hash === "#products" ? productsRef : location.hash === "#orders" ? ordersRef : null;
    if (target) {
      setTimeout(() => target.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 100);
    } else if (!location.hash) {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }, [location.search, location.hash, navigate]);

  const load = useCallback(async () => {
    setLoadError("");
    try {
      const { data: res } = await axiosInstance.get("/vendor/dashboard");
      setData({
        stats: res.stats,
        products: res.products || [],
        orders: res.orders || [],
        plan: res.plan || null,
        analytics: res.analytics || null,
        suspended: Boolean(res.suspended),
      });
    } catch (err) {
      setLoadError(apiError(err, "Could not load your dashboard"));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3000);
    return () => clearTimeout(t);
  }, [toast]);

  const refresh = () => {
    setRefreshing(true);
    load();
  };

  const saveProduct = async (formData) => {
    try {
      if (modal.product) {
        await axiosInstance.put(`/vendor/products/${modal.product.id}`, formData, MULTIPART);
        setToast({ type: "success", msg: "Product updated" });
      } else {
        await axiosInstance.post("/vendor/products", formData, MULTIPART);
        setToast({ type: "success", msg: "Product published" });
      }
      load();
    } catch (err) {
      throw new Error(apiError(err, "Could not save the product. Please try again."));
    }
  };

  const confirmDelete = async () => {
    setDeleting(true);
    try {
      await axiosInstance.delete(`/vendor/products/${toDelete.id}`);
      setToast({ type: "success", msg: "Product deleted" });
      load();
    } catch (err) {
      setToast({ type: "error", msg: apiError(err, "Could not delete the product") });
    } finally {
      setToDelete(null);
      setDeleting(false);
    }
  };

  const { stats, products, orders, plan, analytics, suspended } = data;
  const atLimit = plan?.maxProducts != null && plan.used >= plan.maxProducts;
  const planPct = plan?.maxProducts
    ? Math.min(100, Math.round((plan.used / plan.maxProducts) * 100))
    : 0;

  const updateOrderStatus = async (orderId, status) => {
    setStatusBusy(orderId);
    try {
      await axiosInstance.patch(`/vendor/orders/${orderId}/status`, { status });
      setData((d) => ({
        ...d,
        orders: d.orders.map((o) => (o.id === orderId ? { ...o, status } : o)),
      }));
      setToast({ type: "success", msg: `Order marked as ${status}` });
    } catch (err) {
      setToast({ type: "error", msg: apiError(err, "Could not update the order") });
    } finally {
      setStatusBusy("");
    }
  };

  const categories = useMemo(
    () => ["All", ...new Set(products.map((p) => p.category).filter(Boolean))],
    [products],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return products.filter(
      (p) =>
        (category === "All" || p.category === category) &&
        (stockTab === "all" || stockLevel(p.stock) === stockTab) &&
        (!q || p.name?.toLowerCase().includes(q)),
    );
  }, [products, query, category, stockTab]);

  const needAttention = (stats?.lowStock ?? 0) + (stats?.outOfStock ?? 0);

  const showAttention = () => {
    setStockTab((stats?.outOfStock ?? 0) > 0 ? "out" : "low");
    productsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
  const today = new Date().toLocaleDateString("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
  const openAdd = () => {
    if (atLimit) {
      setToast({
        type: "error",
        msg: `Your ${plan.name} plan allows ${plan.maxProducts} products. Upgrade to add more.`,
      });
      navigate("/vendor/billing");
      return;
    }
    setModal({ open: true, product: null });
  };

  return (
    <div className="mx-auto max-w-7xl px-4 pb-32 pt-24 sm:px-6">
      {/* Header */}
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="hidden h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary sm:flex">
            <Store className="h-7 w-7" />
          </div>
          <div>
            <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
              <CalendarDays className="h-3.5 w-3.5" /> {today}
            </p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              {greeting}, {getFirstName(user?.name)}
            </h1>
            <p className="mt-0.5 text-sm text-muted-foreground">
              Here's what's happening in your store today.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {user?.id && (
            <Link
              to={`/store/${user.id}`}
              className="flex items-center gap-2 rounded-lg border border-border px-3 py-2.5 text-sm font-medium text-foreground transition hover:bg-secondary"
            >
              <ExternalLink className="h-4 w-4" />
              <span className="hidden sm:inline">View my store</span>
            </Link>
          )}
          <button
            onClick={() => setStoreOpen(true)}
            className="flex items-center gap-2 rounded-lg border border-border px-3 py-2.5 text-sm font-medium text-foreground transition hover:bg-secondary"
          >
            <Settings className="h-4 w-4" />
            <span className="hidden sm:inline">Store settings</span>
          </button>
          <button
            onClick={refresh}
            disabled={loading || refreshing}
            title="Refresh"
            aria-label="Refresh"
            className="rounded-lg border border-border p-2.5 text-muted-foreground transition hover:bg-secondary hover:text-foreground disabled:opacity-50"
          >
            <RefreshCw className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`} />
          </button>
          <button
            onClick={openAdd}
            className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground shadow-sm transition hover:opacity-90"
          >
            <Plus className="h-4 w-4" /> Add product
          </button>
        </div>
      </div>

      {/* Suspended */}
      {suspended && (
        <div className="mb-6 flex items-start gap-3 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm">
          <Ban className="mt-0.5 h-5 w-5 shrink-0 text-red-500" />
          <div>
            <p className="font-semibold text-red-500">Your store is suspended</p>
            <p className="mt-0.5 text-muted-foreground">
              Shoppers can't see your store or products right now, and you can't add new products.
              Please contact the Shop Mate team to reactivate your account.
            </p>
          </div>
        </div>
      )}

      {/* Store setup hint */}
      {user && !user.store_name && (
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-primary/30 bg-primary/5 px-4 py-3 text-sm">
          <span className="flex items-center gap-2 text-foreground">
            <Store className="h-4 w-4 text-primary" />
            Give your store a name and logo so customers can recognise it.
          </span>
          <button
            onClick={() => setStoreOpen(true)}
            className="font-medium text-primary hover:underline"
          >
            Set up store →
          </button>
        </div>
      )}

      {/* Load error */}
      {loadError && (
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-500">
          <span className="flex items-center gap-2">
            <XCircle className="h-4 w-4" /> {loadError}
          </span>
          <button onClick={refresh} className="flex items-center gap-1 font-medium underline">
            <RefreshCw className="h-3.5 w-3.5" /> Try again
          </button>
        </div>
      )}

      {/* Stats */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {loading ? (
          Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-[132px]" />)
        ) : (
          <>
            <StatCard
              title="Total revenue"
              value={formatRs(stats?.revenue)}
              sub={
                stats?.commissionRate != null
                  ? `You earn ${formatRs(stats.netEarnings)} after ${stats.commissionRate}% fee`
                  : "Excludes cancelled orders"
              }
              subIcon={Percent}
              icon={Wallet}
              tone="green"
            />
            <StatCard
              title="Orders"
              value={stats?.totalOrders ?? 0}
              sub={`${stats?.unitsSold ?? 0} units sold`}
              subIcon={Boxes}
              icon={ShoppingBag}
              tone="blue"
            />
            <StatCard
              title="Products"
              value={stats?.totalProducts ?? 0}
              sub={`${stats?.outOfStock ?? 0} out of stock`}
              subIcon={PackageX}
              icon={Package}
            />
            <StatCard
              title="Low stock"
              value={stats?.lowStock ?? 0}
              sub={`${LOW_STOCK} or fewer units left`}
              subIcon={AlertTriangle}
              icon={AlertTriangle}
              tone="amber"
            />
          </>
        )}
      </div>

      {/* Plan */}
      {!loading && plan && (
        <div className="mt-4 grid gap-4 rounded-xl border border-border bg-card p-4 sm:grid-cols-[auto_1fr_auto] sm:items-center sm:p-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Crown className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-semibold text-foreground">
                {plan.name} plan
                {plan.status === "cancelled" && (
                  <span className="ml-2 rounded-full bg-amber-500/10 px-2 py-0.5 text-[11px] font-medium text-amber-500">
                    Ends {formatDate(plan.expires_at)}
                  </span>
                )}
              </p>
              <p className="text-xs text-muted-foreground">{plan.commission}% commission per sale</p>
            </div>
          </div>
          <div className="sm:px-4">
            <div className="mb-1 flex justify-between text-xs">
              <span className="text-muted-foreground">Products</span>
              <span className={`font-medium ${atLimit ? "text-red-500" : "text-foreground"}`}>
                {plan.used} / {plan.maxProducts ?? "Unlimited"}
              </span>
            </div>
            <div className="h-1.5 overflow-hidden rounded-full bg-secondary">
              <div
                className={`h-full rounded-full ${planPct >= 90 ? "bg-red-500" : planPct >= 70 ? "bg-amber-500" : "bg-primary"}`}
                style={{ width: plan.maxProducts ? `${planPct}%` : "100%" }}
              />
            </div>
          </div>
          <Link
            to="/vendor/billing"
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-4 py-2 text-sm font-semibold transition ${
              plan.id === "pro"
                ? "border border-border text-foreground hover:bg-secondary"
                : "bg-primary text-primary-foreground hover:opacity-90"
            }`}
          >
            {plan.id === "pro" ? "Manage plan" : "Upgrade plan"}
          </Link>
        </div>
      )}

      {/* Analytics (Growth / Pro) */}
      {!loading && plan && (
        <section className="mt-6 rounded-xl border border-border bg-card">
          <div className="flex items-center gap-3 border-b border-border px-5 py-4">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-500">
              <BarChart3 className="h-[18px] w-[18px]" />
            </div>
            <h2 className="font-semibold text-foreground">Sales analytics</h2>
            {analytics && (
              <Link
                to="/vendor/analytics"
                className="ml-auto text-sm font-medium text-primary hover:underline"
              >
                View full analytics →
              </Link>
            )}
          </div>
          {analytics ? (
            <div className="grid gap-6 p-5 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
              <SalesChart days={analytics.salesByDay} />
              <div>
                <p className="mb-3 flex items-center gap-1.5 text-sm font-medium text-foreground">
                  <TrendingUp className="h-4 w-4 text-primary" /> Best sellers
                </p>
                {analytics.topProducts.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No sales yet.</p>
                ) : (
                  <ul className="space-y-3">
                    {analytics.topProducts.map((tp, i) => (
                      <li key={tp.id} className="flex items-center gap-3">
                        <span className="w-4 text-xs font-semibold text-muted-foreground">{i + 1}</span>
                        {tp.image ? (
                          <img src={tp.image} alt="" className="h-9 w-9 rounded-md object-cover" />
                        ) : (
                          <div className="flex h-9 w-9 items-center justify-center rounded-md bg-secondary">
                            <Package className="h-4 w-4 text-muted-foreground" />
                          </div>
                        )}
                        <p className="min-w-0 flex-1 truncate text-sm text-foreground">{tp.name}</p>
                        <span className="text-xs font-medium text-muted-foreground">{tp.sold} sold</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center px-6 py-10 text-center">
              <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-secondary text-muted-foreground">
                <Lock className="h-5 w-5" />
              </div>
              <p className="font-medium text-foreground">Sales analytics is a Growth feature</p>
              <p className="mt-1 max-w-sm text-sm text-muted-foreground">
                See your daily revenue for the last 30 days and your best-selling products.
              </p>
              <Link
                to="/vendor/billing"
                className="mt-4 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:opacity-90"
              >
                Upgrade to Growth
              </Link>
            </div>
          )}
        </section>
      )}

      {/* Attention banner */}
      {!loading && needAttention > 0 && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm">
          <span className="flex items-center gap-2 text-amber-500">
            <AlertTriangle className="h-4 w-4" />
            {needAttention} product{needAttention > 1 ? "s" : ""} need restocking
          </span>
          <button onClick={showAttention} className="font-medium text-amber-500 hover:underline">
            Review now →
          </button>
        </div>
      )}

      {/* Products */}
      <section ref={productsRef} className="mt-8 scroll-mt-24 rounded-xl border border-border bg-card">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <Package className="h-[18px] w-[18px]" />
            </div>
            <div>
              <h2 className="font-semibold text-foreground">Your products</h2>
              {!loading && (
                <p className="text-xs text-muted-foreground">
                  {filtered.length} of {products.length} shown
                </p>
              )}
            </div>
          </div>
          {products.length > 0 && (
            <div className="flex w-full flex-wrap gap-2 lg:w-auto">
              <div className="flex rounded-lg border border-border bg-background p-0.5">
                {STOCK_TABS.map((t) => (
                  <button
                    key={t.id}
                    onClick={() => setStockTab(t.id)}
                    className={`rounded-md px-3 py-1.5 text-xs font-medium transition ${
                      stockTab === t.id
                        ? "bg-primary text-primary-foreground shadow-sm"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
              <div className="relative min-w-[180px] flex-1 lg:w-56 lg:flex-none">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search products"
                  className={`${inputCls(false)} py-2 pl-9`}
                />
              </div>
              <div className="relative">
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className={`${inputCls(false)} w-auto appearance-none py-2 pr-9`}
                >
                  {categories.map((c) => (
                    <option key={c} value={c}>
                      {c === "All" ? "All categories" : c}
                    </option>
                  ))}
                </select>
                <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              </div>
            </div>
          )}
        </div>

        {loading ? (
          <div className="space-y-3 p-5">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-14" />
            ))}
          </div>
        ) : products.length === 0 ? (
          <div className="flex flex-col items-center px-6 py-16 text-center">
            <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10 text-primary">
              <PackageOpen className="h-8 w-8" />
            </div>
            <p className="text-lg font-semibold text-foreground">No products yet</p>
            <p className="mt-1 max-w-xs text-sm text-muted-foreground">
              Add your first product to start selling on Shop Mate.
            </p>
            <button
              onClick={openAdd}
              className="mt-5 flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground hover:opacity-90"
            >
              <PackagePlus className="h-4 w-4" /> Add your first product
            </button>
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center px-6 py-12 text-center">
            <Search className="mb-3 h-8 w-8 text-muted-foreground/50" />
            <p className="text-sm text-muted-foreground">No products match these filters.</p>
            <button
              onClick={() => {
                setQuery("");
                setCategory("All");
                setStockTab("all");
              }}
              className="mt-2 text-sm font-medium text-primary hover:underline"
            >
              Clear filters
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-background/40 text-left text-xs uppercase tracking-wider text-muted-foreground">
                  <th className="px-5 py-3 font-medium">Product</th>
                  <th className="px-5 py-3 font-medium">Price</th>
                  <th className="px-5 py-3 font-medium">Stock</th>
                  <th className="hidden px-5 py-3 font-medium md:table-cell">Sold</th>
                  <th className="px-5 py-3 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filtered.map((p) => (
                  <tr key={p.id} className="transition hover:bg-secondary/40">
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-3">
                        {coverOf(p) ? (
                          <img
                            src={coverOf(p)}
                            alt=""
                            className="h-12 w-12 shrink-0 rounded-lg border border-border object-cover"
                          />
                        ) : (
                          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-secondary text-muted-foreground">
                            <Package className="h-5 w-5" />
                          </div>
                        )}
                        <div className="min-w-0">
                          <p className="max-w-[240px] truncate font-medium text-foreground">
                            {p.name}
                          </p>
                          <span className="mt-0.5 inline-flex items-center gap-1 text-xs text-muted-foreground">
                            <Tag className="h-3 w-3" /> {p.category}
                          </span>
                        </div>
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-5 py-3 font-semibold text-foreground">
                      {formatRs(p.price)}
                    </td>
                    <td className="whitespace-nowrap px-5 py-3">
                      <StockBadge stock={Number(p.stock)} />
                    </td>
                    <td className="hidden px-5 py-3 md:table-cell">
                      <span className="inline-flex items-center gap-1 text-muted-foreground">
                        <ShoppingBag className="h-3.5 w-3.5" /> {p.sold ?? 0}
                      </span>
                    </td>
                    <td className="px-5 py-3">
                      <div className="flex justify-end gap-1.5">
                        <button
                          onClick={() => setModal({ open: true, product: p })}
                          title="Edit"
                          aria-label={`Edit ${p.name}`}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-border px-2.5 py-1.5 text-xs font-medium text-foreground transition hover:border-primary hover:text-primary"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          <span className="hidden sm:inline">Edit</span>
                        </button>
                        <button
                          onClick={() => setToDelete(p)}
                          title="Delete"
                          aria-label={`Delete ${p.name}`}
                          className="inline-flex items-center rounded-lg border border-border p-1.5 text-muted-foreground transition hover:border-red-500/50 hover:bg-red-500/10 hover:text-red-500"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Orders */}
      <section ref={ordersRef} className="mt-6 scroll-mt-24 rounded-xl border border-border bg-card">
        <div className="flex items-center justify-between border-b border-border px-5 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-500/10 text-blue-500">
              <Receipt className="h-[18px] w-[18px]" />
            </div>
            <h2 className="font-semibold text-foreground">Recent orders</h2>
          </div>
          {!loading && orders.length > 0 && (
            <span className="text-xs text-muted-foreground">
              Showing {Math.min(orders.length, 8)} of {orders.length}
            </span>
          )}
        </div>
        {loading ? (
          <div className="space-y-3 p-5">
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-14" />
            ))}
          </div>
        ) : orders.length === 0 ? (
          <div className="flex flex-col items-center px-6 py-14 text-center">
            <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-500/10 text-blue-500">
              <ShoppingBag className="h-8 w-8" />
            </div>
            <p className="text-lg font-semibold text-foreground">No orders yet</p>
            <p className="mt-1 max-w-xs text-sm text-muted-foreground">
              When customers buy your products, their orders will show up here.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-border">
            {orders.slice(0, 8).map((o) => (
              <li
                key={o.id}
                className="flex flex-wrap items-center gap-4 px-5 py-3.5 transition hover:bg-secondary/40"
              >
                <div className="flex -space-x-2">
                  {o.items.slice(0, 3).map((it, i) =>
                    it.image ? (
                      <img
                        key={i}
                        src={it.image}
                        alt=""
                        className="h-10 w-10 rounded-full border-2 border-card object-cover"
                      />
                    ) : (
                      <div
                        key={i}
                        className="flex h-10 w-10 items-center justify-center rounded-full border-2 border-card bg-secondary"
                      >
                        <Package className="h-4 w-4 text-muted-foreground" />
                      </div>
                    ),
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-foreground">
                    {o.items.map((it) => `${it.name} ×${it.quantity}`).join(", ")}
                  </p>
                  <p className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground">
                    <Receipt className="h-3 w-3" /> #{String(o.id).slice(0, 8)}
                    <span className="mx-1">·</span>
                    <CalendarDays className="h-3 w-3" /> {formatDate(o.created_at)}
                  </p>
                </div>
                {o.status === "Cancelled" ? (
                  <StatusPill status={o.status} />
                ) : (
                  <div className="flex items-center gap-2">
                    <StatusPill status={o.status} />
                    <div className="relative">
                      <select
                        value={o.status}
                        disabled={statusBusy === o.id}
                        onChange={(e) => updateOrderStatus(o.id, e.target.value)}
                        aria-label="Update order status"
                        className="appearance-none rounded-lg border border-border bg-background py-1.5 pl-2.5 pr-7 text-xs font-medium text-foreground focus:outline-none focus:ring-2 focus:ring-primary/25 disabled:opacity-50"
                      >
                        {ORDER_STEPS.map((st) => (
                          <option key={st} value={st}>
                            {st === "Processing" ? "Mark processing" : `Mark ${st.toLowerCase()}`}
                          </option>
                        ))}
                      </select>
                      {statusBusy === o.id ? (
                        <Loader2 className="pointer-events-none absolute right-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 animate-spin text-muted-foreground" />
                      ) : (
                        <ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                      )}
                    </div>
                  </div>
                )}
                <p className="w-28 text-right text-sm font-semibold text-foreground">
                  {formatRs(o.total)}
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>

      <Link
        to="/"
        className="mt-8 inline-flex items-center gap-1.5 text-sm text-muted-foreground transition hover:text-primary"
      >
        <ArrowLeft className="h-4 w-4" /> Back to store
      </Link>

      <ProductModal
        open={modal.open}
        product={modal.product}
        onClose={() => setModal({ open: false, product: null })}
        onSubmit={saveProduct}
      />

      <StoreSettingsModal
        open={storeOpen}
        user={user}
        onClose={() => setStoreOpen(false)}
        onSaved={() => setToast({ type: "success", msg: "Store updated" })}
      />

      <ConfirmDelete
        product={toDelete}
        deleting={deleting}
        onCancel={() => setToDelete(null)}
        onConfirm={confirmDelete}
      />

      {toast && (
        <div
          role="status"
          className="fixed bottom-6 left-1/2 z-[70] flex -translate-x-1/2 items-center gap-2 rounded-xl border border-border bg-card px-4 py-3 text-sm font-medium text-foreground shadow-2xl"
        >
          {toast.type === "error" ? (
            <XCircle className="h-5 w-5 text-red-500" />
          ) : (
            <CheckCircle2 className="h-5 w-5 text-emerald-500" />
          )}
          {toast.msg}
        </div>
      )}
    </div>
  );
};

export default VendorDashboard;