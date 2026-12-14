import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Upload, Plus, Trash2, Save } from "lucide-react";

import ArtisanLayout from "../../layouts/ArtisanLayout";
import Loader from "../../components/common/Loader";
import { productService } from "../../services/productService";
import { getApiErrorMessage } from "../../services/api";
import { useToast } from "../../hooks/useToast";
import { INDIAN_STATES, resolveMediaUrl } from "../../utils/formatters";

function AddProduct() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);

  const [files, setFiles] = useState([]);
  const [existingImages, setExistingImages] = useState([]);
  const [variants, setVariants] = useState([]);

  const [form, setForm] = useState({
    title: "",
    category: "",
    price: "",
    discountPrice: "",
    stock: "10",
    shortDescription: "",
    description: "",
    materials: "",
    dimensions: "",
    craftingTechnique: "",
    originState: "",
    originDistrict: "",
    careInstructions: "",
    manufacturingTimeDays: "3",
    madeToOrder: false,
    badge: "HANDCRAFTED",
    tags: "",
    saveAsDraft: false,
  });

  useEffect(() => {
    productService.getCategories().then((cats) => setCategories(cats || [])).catch(() => {});

    if (isEdit) {
      productService
        .getProductByIdOrSlug(id)
        .then((res) => {
          const p = res.product;
          setForm({
            title: p.title || "",
            category: p.category?._id || "",
            price: p.pricePaise ? String(p.pricePaise / 100) : "",
            discountPrice: p.discountPricePaise ? String(p.discountPricePaise / 100) : "",
            stock: String(p.stock ?? 0),
            shortDescription: p.shortDescription || "",
            description: p.description || "",
            materials: (p.materials || []).join(", "),
            dimensions: p.dimensions || "",
            craftingTechnique: p.craftingTechnique || "",
            originState: p.originState || "",
            originDistrict: p.originDistrict || "",
            careInstructions: p.careInstructions || "",
            manufacturingTimeDays: String(p.manufacturingTimeDays ?? 3),
            madeToOrder: Boolean(p.madeToOrder),
            badge: p.badge || "HANDCRAFTED",
            tags: (p.tags || []).join(", "),
            saveAsDraft: p.status === "draft",
          });
          setExistingImages(p.images || []);
          setVariants(
            (p.variants || []).map((v) => ({
              name: v.name,
              option: v.option,
              pricePaise: v.pricePaise ? String(v.pricePaise / 100) : "",
              stock: String(v.stock ?? 0),
            }))
          );
        })
        .catch((err) => showToast(getApiErrorMessage(err), "error"))
        .finally(() => setLoading(false));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const addVariantRow = () => {
    setVariants((prev) => [...prev, { name: "Color", option: "", pricePaise: "", stock: "5" }]);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => {
        fd.append(k, String(v));
      });

      const formattedVariants = variants
        .filter((v) => v.name && v.option)
        .map((v) => ({
          name: v.name,
          option: v.option,
          pricePaise: v.pricePaise ? Math.round(Number(v.pricePaise) * 100) : undefined,
          stock: Number.parseInt(v.stock || "0", 10) || 0,
        }));
      fd.append("variants", JSON.stringify(formattedVariants));

      if (isEdit) {
        fd.append("images", JSON.stringify(existingImages));
      }
      files.forEach((f) => fd.append("images", f));

      if (isEdit) {
        await productService.updateProduct(id, fd);
        showToast("Product updated successfully!");
      } else {
        await productService.createProduct(fd);
        showToast(
          form.saveAsDraft
            ? "Saved as draft."
            : "Product submitted for admin approval!"
        );
      }
      navigate("/artisan/products");
    } catch (err) {
      showToast(getApiErrorMessage(err, "Unable to save product."), "error");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <ArtisanLayout title="Loading Product">
        <Loader />
      </ArtisanLayout>
    );
  }

  return (
    <ArtisanLayout
      title={isEdit ? "Edit Craft Listing" : "Add New Craft Product"}
      subtitle="Provide authentic craft origin, materials, variants, and high-resolution images."
    >
      <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-[#E8E5DC] p-6 sm:p-8 space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold uppercase text-[#73796F] mb-1">
              Product Title *
            </label>
            <input
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="e.g. Handwoven Kanchipuram Silk Saree"
              className="w-full rounded-xl border border-[#E8E5DC] px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase text-[#73796F] mb-1">
              Category *
            </label>
            <select
              required
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              className="w-full rounded-xl border border-[#E8E5DC] px-3.5 py-2.5 text-sm bg-white"
            >
              <option value="">Select category</option>
              {categories.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold uppercase text-[#73796F] mb-1">
              Regular Price (₹) *
            </label>
            <input
              required
              type="number"
              min="1"
              step="0.01"
              value={form.price}
              onChange={(e) => setForm({ ...form, price: e.target.value })}
              className="w-full rounded-xl border border-[#E8E5DC] px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase text-[#73796F] mb-1">
              Discount Price (₹)
            </label>
            <input
              type="number"
              min="0"
              step="0.01"
              value={form.discountPrice}
              onChange={(e) => setForm({ ...form, discountPrice: e.target.value })}
              className="w-full rounded-xl border border-[#E8E5DC] px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase text-[#73796F] mb-1">
              Stock Quantity *
            </label>
            <input
              required
              type="number"
              min="0"
              value={form.stock}
              onChange={(e) => setForm({ ...form, stock: e.target.value })}
              className="w-full rounded-xl border border-[#E8E5DC] px-3.5 py-2.5 text-sm"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase text-[#73796F] mb-1">
            Full Description *
          </label>
          <textarea
            required
            rows={4}
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            placeholder="Describe the craftsmanship, motifs, and story behind this piece..."
            className="w-full rounded-xl border border-[#E8E5DC] px-3.5 py-2.5 text-sm"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold uppercase text-[#73796F] mb-1">
              Origin State *
            </label>
            <select
              required
              value={form.originState}
              onChange={(e) => setForm({ ...form, originState: e.target.value })}
              className="w-full rounded-xl border border-[#E8E5DC] px-3.5 py-2.5 text-sm bg-white"
            >
              <option value="">Select state</option>
              {INDIAN_STATES.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase text-[#73796F] mb-1">
              Origin District
            </label>
            <input
              value={form.originDistrict}
              onChange={(e) => setForm({ ...form, originDistrict: e.target.value })}
              placeholder="e.g. Jaipur"
              className="w-full rounded-xl border border-[#E8E5DC] px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase text-[#73796F] mb-1">
              Crafting Technique
            </label>
            <input
              value={form.craftingTechnique}
              onChange={(e) => setForm({ ...form, craftingTechnique: e.target.value })}
              placeholder="e.g. Lost-wax Dokra casting"
              className="w-full rounded-xl border border-[#E8E5DC] px-3.5 py-2.5 text-sm"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold uppercase text-[#73796F] mb-1">
              Materials (comma separated)
            </label>
            <input
              value={form.materials}
              onChange={(e) => setForm({ ...form, materials: e.target.value })}
              placeholder="Mulberry Silk, Zari"
              className="w-full rounded-xl border border-[#E8E5DC] px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase text-[#73796F] mb-1">
              Dimensions
            </label>
            <input
              value={form.dimensions}
              onChange={(e) => setForm({ ...form, dimensions: e.target.value })}
              placeholder="e.g. 24 cm × 14 cm"
              className="w-full rounded-xl border border-[#E8E5DC] px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase text-[#73796F] mb-1">
              Prep Time (Days)
            </label>
            <input
              type="number"
              min="0"
              value={form.manufacturingTimeDays}
              onChange={(e) => setForm({ ...form, manufacturingTimeDays: e.target.value })}
              className="w-full rounded-xl border border-[#E8E5DC] px-3.5 py-2.5 text-sm"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold uppercase text-[#73796F] mb-1">
              Care Instructions
            </label>
            <input
              value={form.careInstructions}
              onChange={(e) => setForm({ ...form, careInstructions: e.target.value })}
              placeholder="Dry clean only / Wipe with soft cloth"
              className="w-full rounded-xl border border-[#E8E5DC] px-3.5 py-2.5 text-sm"
            />
          </div>
          <div className="flex items-end gap-6 pb-2">
            <label className="flex items-center gap-2 text-sm font-medium">
              <input
                type="checkbox"
                checked={form.madeToOrder}
                onChange={(e) => setForm({ ...form, madeToOrder: e.target.checked })}
                className="accent-[#164C3A]"
              />
              Made-to-order available
            </label>
            <label className="flex items-center gap-2 text-sm font-medium">
              <input
                type="checkbox"
                checked={form.saveAsDraft}
                onChange={(e) => setForm({ ...form, saveAsDraft: e.target.checked })}
                className="accent-[#164C3A]"
              />
              Save as Draft
            </label>
          </div>
        </div>

        {/* Variants */}
        <div className="space-y-3 border-t border-[#F0EDE4] pt-4">
          <div className="flex items-center justify-between">
            <h3 className="font-serif text-lg font-semibold">Variants (Optional)</h3>
            <button
              type="button"
              onClick={addVariantRow}
              className="text-xs font-semibold text-[#164C3A] inline-flex items-center gap-1"
            >
              <Plus size={14} /> Add Variant
            </button>
          </div>
          {variants.map((v, idx) => (
            <div key={idx} className="grid grid-cols-2 sm:grid-cols-5 gap-2 items-center">
              <input
                placeholder="Type (e.g. Color)"
                value={v.name}
                onChange={(e) => {
                  const next = [...variants];
                  next[idx].name = e.target.value;
                  setVariants(next);
                }}
                className="rounded-xl border border-[#E8E5DC] px-3 py-2 text-sm"
              />
              <input
                placeholder="Option (e.g. Maroon)"
                value={v.option}
                onChange={(e) => {
                  const next = [...variants];
                  next[idx].option = e.target.value;
                  setVariants(next);
                }}
                className="rounded-xl border border-[#E8E5DC] px-3 py-2 text-sm"
              />
              <input
                type="number"
                placeholder="Price ₹ (opt)"
                value={v.pricePaise}
                onChange={(e) => {
                  const next = [...variants];
                  next[idx].pricePaise = e.target.value;
                  setVariants(next);
                }}
                className="rounded-xl border border-[#E8E5DC] px-3 py-2 text-sm"
              />
              <input
                type="number"
                placeholder="Stock"
                value={v.stock}
                onChange={(e) => {
                  const next = [...variants];
                  next[idx].stock = e.target.value;
                  setVariants(next);
                }}
                className="rounded-xl border border-[#E8E5DC] px-3 py-2 text-sm"
              />
              <button
                type="button"
                onClick={() => setVariants((prev) => prev.filter((_, i) => i !== idx))}
                className="text-[#B85C38] p-2 justify-self-start"
              >
                <Trash2 size={16} />
              </button>
            </div>
          ))}
        </div>

        {/* Images */}
        <div className="space-y-3 border-t border-[#F0EDE4] pt-4">
          <label className="block text-xs font-semibold uppercase text-[#73796F]">
            Product Images (up to 6, JPG/PNG/WEBP)
          </label>
          {existingImages.length > 0 && (
            <div className="flex flex-wrap gap-3">
              {existingImages.map((img, idx) => (
                <div key={idx} className="relative w-20 h-20 rounded-xl overflow-hidden border border-[#E8E5DC]">
                  <img src={resolveMediaUrl(img.url)} alt="Product" className="w-full h-full object-cover" />
                  <button
                    type="button"
                    onClick={() => setExistingImages((prev) => prev.filter((_, i) => i !== idx))}
                    className="absolute top-1 right-1 bg-white/90 text-[#B85C38] rounded-full p-0.5"
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
              ))}
            </div>
          )}

          <label className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-dashed border-[#164C3A] text-sm font-medium text-[#164C3A] cursor-pointer hover:bg-[#E8F0EB]/40">
            <Upload size={16} /> Choose Product Photos ({files.length} selected)
            <input
              type="file"
              multiple
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              onChange={(e) => setFiles(Array.from(e.target.files || []))}
            />
          </label>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="px-6 py-3 rounded-xl bg-[#164C3A] text-white text-sm font-semibold inline-flex items-center gap-2 hover:bg-[#103A2C]"
        >
          <Save size={16} />
          {saving ? "Saving..." : isEdit ? "Update Product" : "Save & Submit Product"}
        </button>
      </form>
    </ArtisanLayout>
  );
}

export default AddProduct;
