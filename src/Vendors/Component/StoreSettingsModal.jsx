import { useEffect, useRef, useState } from "react";
import { useDispatch } from "react-redux";
import { X, Store, MapPin, Upload, Loader2, AlertTriangle, Check } from "lucide-react";
import { axiosInstance } from "../../lib/axios"; // apna sahi path
import { GetUser } from "../../store/slices/authSlice";

const inputCls =
  "w-full rounded-lg border border-border bg-background px-3 py-2.5 text-sm text-foreground " +
  "placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/25";

const StoreSettingsModal = ({ open, user, onClose, onSaved }) => {
  const dispatch = useDispatch();
  const [form, setForm] = useState({ store_name: "", store_city: "", store_description: "" });
  const [logoFile, setLogoFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const fileRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    setForm({
      store_name: user?.store_name || "",
      store_city: user?.store_city || "",
      store_description: user?.store_description || "",
    });
    setLogoFile(null);
    setPreview(user?.store_logo?.url || null);
    setError("");
  }, [open, user]);

  useEffect(
    () => () => {
      if (preview?.startsWith("blob:")) URL.revokeObjectURL(preview);
    },
    [preview],
  );

  if (!open) return null;

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const pickLogo = (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) return setError("Logo must be an image");
    if (file.size > 2 * 1024 * 1024) return setError("Logo must be under 2 MB");
    setError("");
    setLogoFile(file);
    setPreview(URL.createObjectURL(file));
  };

  const submit = async (e) => {
    e.preventDefault();
    if (form.store_name.trim().length < 3)
      return setError("Store name must be at least 3 characters");
    setSaving(true);
    setError("");
    try {
      const data = new FormData();
      data.append("store_name", form.store_name.trim());
      data.append("store_city", form.store_city.trim());
      data.append("store_description", form.store_description.trim());
      if (logoFile) data.append("logo", logoFile);
      await axiosInstance.put("/stores/me", data, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      dispatch(GetUser()); // refresh authUser so the new store info shows everywhere
      onSaved?.();
      onClose();
    } catch (err) {
      setError(err?.response?.data?.message || "Could not save store settings");
    } finally {
      setSaving(false);
    }
  };

  const initial = (form.store_name || user?.name || "S")[0].toUpperCase();

  return (
    <div
      className="fixed inset-0 z-[60] flex items-end justify-center bg-black/70 backdrop-blur-sm sm:items-center sm:p-4"
      onMouseDown={(e) => e.target === e.currentTarget && !saving && onClose()}
    >
      <form
        onSubmit={submit}
        noValidate
        role="dialog"
        aria-modal="true"
        className="w-full max-w-lg rounded-t-2xl border border-border bg-card shadow-2xl sm:rounded-2xl"
      >
        <div className="flex items-center justify-between border-b border-border px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Store className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-foreground">Store settings</h2>
              <p className="text-xs text-muted-foreground">How customers see your store</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label="Close"
            className="rounded-lg p-2 text-muted-foreground hover:bg-secondary hover:text-foreground"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-5 px-6 py-5">
          <div className="flex items-center gap-4">
            {preview ? (
              <img src={preview} alt="" className="h-20 w-20 rounded-2xl border border-border object-cover" />
            ) : (
              <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-primary text-3xl font-bold text-primary-foreground">
                {initial}
              </div>
            )}
            <div>
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="inline-flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm font-medium text-foreground hover:bg-secondary"
              >
                <Upload className="h-4 w-4" /> {preview ? "Change logo" : "Upload logo"}
              </button>
              <p className="mt-1 text-xs text-muted-foreground">Square image, under 2 MB</p>
              <input ref={fileRef} type="file" accept="image/*" hidden onChange={pickLogo} />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-foreground">
              Store name <span className="text-red-500">*</span>
            </label>
            <input
              className={inputCls}
              value={form.store_name}
              onChange={set("store_name")}
              maxLength={60}
              placeholder="e.g. Arif Electronics"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-foreground">City</label>
            <div className="relative">
              <MapPin className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input
                className={`${inputCls} pl-9`}
                value={form.store_city}
                onChange={set("store_city")}
                maxLength={60}
                placeholder="e.g. Lahore"
              />
            </div>
          </div>

          <div>
            <div className="mb-1.5 flex justify-between">
              <label className="text-sm font-medium text-foreground">About your store</label>
              <span className="text-xs text-muted-foreground">
                {form.store_description.length}/300
              </span>
            </div>
            <textarea
              rows={3}
              maxLength={300}
              className={`${inputCls} resize-none`}
              value={form.store_description}
              onChange={set("store_description")}
              placeholder="What do you sell? What makes your store special?"
            />
          </div>

          {error && (
            <p className="flex items-center gap-2 rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-500">
              <AlertTriangle className="h-4 w-4 shrink-0" /> {error}
            </p>
          )}
        </div>

        <div className="flex justify-end gap-3 border-t border-border px-6 py-4">
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="rounded-lg border border-border px-4 py-2.5 text-sm font-medium text-foreground hover:bg-secondary disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="flex items-center gap-2 rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-60"
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
            {saving ? "Saving..." : "Save store"}
          </button>
        </div>
      </form>
    </div>
  );
};

export default StoreSettingsModal;