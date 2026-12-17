"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/lib/AuthContext";
import { authApi } from "@/lib/api";
import { centsToKshInput, parseKshToCents } from "@/lib/money";

const emptyProduct = {
  name: "",
  description: "",
  category: "",
  price: "",
  stock: "0",
  is_available: true,
};

export default function MerchantShopPage() {
  const { id } = useParams();
  const { token } = useAuth();
  const [shop, setShop] = useState(null);
  const [products, setProducts] = useState([]);
  const [shopForm, setShopForm] = useState({ name: "", description: "", category: "", address_line: "" });
  const [productForm, setProductForm] = useState(emptyProduct);
  const [image, setImage] = useState(null);
  const [editingProduct, setEditingProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState("");

  const loadShop = useCallback(async (signal) => {
    if (!token || !id) return;
    setLoading(true);
    setError("");
    try {
      const [shopResponse, productResponse] = await Promise.all([
        authApi.merchantShop(token, id, { signal }),
        authApi.merchantProducts(token, id, {}, { signal }),
      ]);
      setShop(shopResponse.data);
      setShopForm({
        name: shopResponse.data.name || "",
        description: shopResponse.data.description || "",
        category: shopResponse.data.category || "",
        address_line: shopResponse.data.address_line || "",
      });
      setProducts(productResponse.data || []);
    } catch (requestError) {
      if (signal.aborted) return;
      setError(requestError.data?.message || "Shop data could not be loaded.");
    } finally {
      if (!signal.aborted) setLoading(false);
    }
  }, [id, token]);

  useEffect(() => {
    const controller = new AbortController();
    window.queueMicrotask(() => loadShop(controller.signal));
    return () => controller.abort();
  }, [loadShop]);

  async function saveShop(event) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setFeedback("");
    try {
      await authApi.updateMerchantShop(token, id, shopForm);
      setFeedback(shop?.status === "approved"
        ? "Shop details saved and sent for administrator review."
        : "Shop details saved.");
      await loadShop(new AbortController().signal);
    } catch (requestError) {
      setError(requestError.data?.message || "Shop details could not be saved.");
    } finally {
      setSaving(false);
    }
  }

  function startProductEdit(product) {
    setEditingProduct(product.id);
    setProductForm({
      name: product.name || "",
      description: product.description || "",
      category: product.category || "",
      price: centsToKshInput(product.price_cents || 0),
      stock: String(product.stock ?? 0),
      is_available: Boolean(product.is_available),
    });
    setImage(null);
  }

  function cancelProductEdit() {
    setEditingProduct(null);
    setProductForm(emptyProduct);
    setImage(null);
  }

  async function saveProduct(event) {
    event.preventDefault();
    setError("");
    setFeedback("");
    const priceCents = parseKshToCents(productForm.price);
    if (priceCents === null) {
      setError("Enter a product price using up to two decimal places.");
      return;
    }

    setSaving(true);
    const payload = new FormData();
    payload.set("name", productForm.name);
    payload.set("description", productForm.description);
    payload.set("category", productForm.category);
    payload.set("price_cents", priceCents);
    payload.set("stock", productForm.stock);
    payload.set("is_available", productForm.is_available ? "1" : "0");
    if (image) payload.set("image", image);

    try {
      if (editingProduct) {
        await authApi.updateMerchantProduct(token, editingProduct, payload);
        setFeedback("Product updated. Content changes to approved listings require administrator review.");
      } else {
        await authApi.createMerchantProduct(token, id, payload);
        setFeedback("Product created as a draft.");
      }
      cancelProductEdit();
      await loadShop(new AbortController().signal);
    } catch (requestError) {
      setError(requestError.data?.message || "Product could not be saved.");
    } finally {
      setSaving(false);
    }
  }

  async function runProductAction(action, product) {
    setError("");
    setFeedback("");
    try {
      if (action === "submit") {
        await authApi.submitMerchantProduct(token, product.id);
        setFeedback("Product submitted for approval.");
      } else if (action === "delete") {
        if (!window.confirm(`Delete draft product "${product.name}"?`)) return;
        await authApi.deleteMerchantProduct(token, product.id);
        setFeedback("Product deleted.");
      } else {
        await authApi.updateMerchantProductAvailability(token, product.id, !product.is_available);
        setFeedback(product.is_available ? "Product marked unavailable." : "Product marked available.");
      }
      await loadShop(new AbortController().signal);
    } catch (requestError) {
      setError(requestError.data?.message || "The product action could not be completed.");
    }
  }

  async function submitShop() {
    setError("");
    setFeedback("");
    try {
      await authApi.submitMerchantShop(token, id);
      setFeedback("Shop submitted for approval.");
      await loadShop(new AbortController().signal);
    } catch (requestError) {
      setError(requestError.data?.message || "Shop could not be submitted.");
    }
  }

  const inputClass = "min-h-11 w-full rounded-xl border border-border bg-surface-raised px-3 text-sm text-ink focus-visible:ring-2 focus-visible:ring-focus";
  const textareaClass = "w-full rounded-xl border border-border bg-surface-raised px-3 py-2 text-sm text-ink focus-visible:ring-2 focus-visible:ring-focus";

  if (loading) return <p role="status" className="text-sm text-muted">Loading shop…</p>;

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <Link href="/merchant/dashboard" className="text-sm font-semibold text-brand focus-visible:ring-2 focus-visible:ring-focus">Back to merchant dashboard</Link>
          <h1 className="mt-2 text-2xl font-bold">{shop?.name || "Shop management"}</h1>
          {shop && <p className="mt-1 text-sm capitalize text-muted">{shop.status}</p>}
        </div>
        {shop?.merchant?.status === "approved" && ["draft", "rejected"].includes(shop.status) && (
          <button type="button" onClick={submitShop} className="min-h-11 rounded-xl bg-brand px-4 text-sm font-semibold text-white hover:bg-brand-hover focus-visible:ring-2 focus-visible:ring-focus">
            Submit shop for approval
          </button>
        )}
      </header>
      {feedback && <p role="status" className="rounded-xl border border-success/25 bg-success/10 px-4 py-3 text-sm text-success">{feedback}</p>}
      {error && <p role="alert" className="rounded-xl border border-danger/30 bg-surface px-4 py-3 text-sm text-danger">{error}</p>}
      {shop?.rejection_reason && <p className="rounded-xl border border-danger/30 bg-surface px-4 py-3 text-sm text-danger">Rejection reason: {shop.rejection_reason}</p>}

      {shop?.merchant?.status === "approved" && !["pending", "suspended"].includes(shop.status) && (
        <form onSubmit={saveShop} className="space-y-3 rounded-2xl border border-border bg-surface p-4">
          <h2 className="font-semibold">Shop details</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="space-y-1 text-xs text-muted">Name<input required maxLength={255} className={inputClass} value={shopForm.name} onChange={(event) => setShopForm({ ...shopForm, name: event.target.value })} /></label>
            <label className="space-y-1 text-xs text-muted">Category<input maxLength={100} className={inputClass} value={shopForm.category} onChange={(event) => setShopForm({ ...shopForm, category: event.target.value })} /></label>
            <label className="space-y-1 text-xs text-muted sm:col-span-2">Address<input maxLength={255} className={inputClass} value={shopForm.address_line} onChange={(event) => setShopForm({ ...shopForm, address_line: event.target.value })} /></label>
          </div>
          <label className="block space-y-1 text-xs text-muted">Description<textarea maxLength={2000} rows={3} className={textareaClass} value={shopForm.description} onChange={(event) => setShopForm({ ...shopForm, description: event.target.value })} /></label>
          <button disabled={saving} className="min-h-11 rounded-xl bg-brand px-4 text-sm font-semibold text-white hover:bg-brand-hover disabled:opacity-50 focus-visible:ring-2 focus-visible:ring-focus">{saving ? "Saving..." : "Save shop"}</button>
        </form>
      )}

      {shop && shop.merchant?.status === "approved" && shop.status !== "suspended" && (
        <form onSubmit={saveProduct} className="space-y-3 rounded-2xl border border-border bg-surface p-4">
          <h2 className="font-semibold">{editingProduct ? "Edit product" : "Add a product"}</h2>
          {shop.status !== "approved" && <p className="text-xs text-muted">Products can be saved as drafts here, but cannot be submitted until the shop is approved.</p>}
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="space-y-1 text-xs text-muted">Name<input required maxLength={255} className={inputClass} value={productForm.name} onChange={(event) => setProductForm({ ...productForm, name: event.target.value })} /></label>
            <label className="space-y-1 text-xs text-muted">Category<input maxLength={100} className={inputClass} value={productForm.category} onChange={(event) => setProductForm({ ...productForm, category: event.target.value })} /></label>
            <label className="space-y-1 text-xs text-muted">Price (KES)<input type="number" min="0" step="0.01" required className={inputClass} value={productForm.price} onChange={(event) => setProductForm({ ...productForm, price: event.target.value })} /><span className="block text-[11px] leading-5">Up to 2 decimal places. Each merchant subtotal must settle to a whole KSh for manual M-PESA; checkout never rounds.</span></label>
            <label className="space-y-1 text-xs text-muted">Stock<input type="number" min="0" max="1000000" required className={inputClass} value={productForm.stock} onChange={(event) => setProductForm({ ...productForm, stock: event.target.value })} /></label>
          </div>
          <label className="block space-y-1 text-xs text-muted">Description<textarea maxLength={2000} rows={3} className={textareaClass} value={productForm.description} onChange={(event) => setProductForm({ ...productForm, description: event.target.value })} /></label>
          <label className="block space-y-1 text-xs text-muted">Product image (JPEG, PNG or WebP, max 5 MB)<input type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => setImage(event.target.files?.[0] || null)} className="block min-h-11 w-full text-sm text-ink file:mr-3 file:min-h-11 file:rounded-lg file:border file:border-border file:bg-surface-raised file:px-3 file:font-medium" /></label>
          <label className="flex items-center gap-2 text-sm text-muted"><input type="checkbox" checked={productForm.is_available} onChange={(event) => setProductForm({ ...productForm, is_available: event.target.checked })} />Available for customers</label>
          {shop?.merchant?.status === "approved" && <div className="flex flex-wrap gap-2">
            <button disabled={saving} className="min-h-11 rounded-xl bg-brand px-4 text-sm font-semibold text-white hover:bg-brand-hover disabled:opacity-50 focus-visible:ring-2 focus-visible:ring-focus">{saving ? "Saving..." : editingProduct ? "Save product" : "Create draft product"}</button>
            {editingProduct && <button type="button" onClick={cancelProductEdit} className="min-h-11 rounded-xl border border-border px-4 text-sm text-ink focus-visible:ring-2 focus-visible:ring-focus">Cancel</button>}
          </div>}
        </form>
      )}

      <section className="overflow-hidden rounded-2xl border border-border bg-surface">
        <h2 className="border-b border-border p-4 font-semibold">Products</h2>
        {products.length === 0 ? <p className="p-5 text-sm text-muted">No products in this shop.</p> : (
          <div className="divide-y divide-border">
            {products.map((product) => (
              <article key={product.id} className="space-y-2 p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold">{product.name}</p>
                    <p className="text-xs capitalize text-muted">{product.status} · {product.stock} in stock · {product.is_available ? "available" : "unavailable"}</p>
                    {product.rejection_reason && <p className="mt-1 text-xs text-danger">Reason: {product.rejection_reason}</p>}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {["draft", "rejected"].includes(product.status) && <button type="button" onClick={() => startProductEdit(product)} className="rounded-lg border border-white/10 px-3 py-2 text-xs">Edit</button>}
                    {["draft", "rejected"].includes(product.status) && shop.status === "approved" && <button type="button" onClick={() => runProductAction("submit", product)} className="rounded-lg border border-aqua/20 bg-aqua/10 px-3 py-2 text-xs text-aqua">Submit</button>}
                    {["draft", "rejected"].includes(product.status) && <button type="button" onClick={() => runProductAction("delete", product)} className="rounded-lg border border-rose-400/20 px-3 py-2 text-xs text-rose-300">Delete</button>}
                    {product.status === "approved" && <button type="button" onClick={() => runProductAction("availability", product)} className="rounded-lg border border-white/10 px-3 py-2 text-xs">{product.is_available ? "Mark unavailable" : "Mark available"}</button>}
                    {product.status === "approved" && <button type="button" onClick={() => startProductEdit(product)} className="rounded-lg border border-white/10 px-3 py-2 text-xs">Edit (review required)</button>}
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
