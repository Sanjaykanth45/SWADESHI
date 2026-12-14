import { useEffect, useState } from "react";
import { Plus, Trash2 } from "lucide-react";

import AdminLayout from "../../layouts/AdminLayout";
import Loader from "../../components/common/Loader";
import { adminService } from "../../services/adminService";
import { productService } from "../../services/productService";
import { getApiErrorMessage } from "../../services/api";
import { useToast } from "../../hooks/useToast";

function AdminContent() {
  const { showToast } = useToast();
  const [categories, setCategories] = useState([]);
  const [banners, setBanners] = useState([]);
  const [coupons, setCoupons] = useState([]);
  const [loading, setLoading] = useState(true);

  const [newCategory, setNewCategory] = useState({ name: "", subtitle: "", description: "" });
  const [newCoupon, setNewCoupon] = useState({
    code: "",
    description: "",
    discountType: "percentage",
    discountValue: "10",
    minOrderInr: "500",
    validUntil: "",
  });
  const [newBanner, setNewBanner] = useState({
    title: "",
    subtitle: "",
    eyebrow: "CURATED EDIT",
    imageUrl: "",
    ctaLink: "/discover",
  });

  const loadAll = async () => {
    setLoading(true);
    try {
      const [cats, bans, coups] = await Promise.all([
        productService.getCategories({ includeInactive: "true" }),
        adminService.getAllBanners(),
        adminService.getCoupons(),
      ]);
      setCategories(cats || []);
      setBanners(bans || []);
      setCoupons(coups || []);
    } catch (err) {
      showToast(getApiErrorMessage(err), "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleCreateCategory = async (e) => {
    e.preventDefault();
    try {
      await adminService.createCategory(newCategory);
      setNewCategory({ name: "", subtitle: "", description: "" });
      showToast("Category created!");
      await loadAll();
    } catch (err) {
      showToast(getApiErrorMessage(err), "error");
    }
  };

  const handleCreateCoupon = async (e) => {
    e.preventDefault();
    try {
      await adminService.createCoupon({
        code: newCoupon.code,
        description: newCoupon.description,
        discountType: newCoupon.discountType,
        discountValue:
          newCoupon.discountType === "flat_paise"
            ? Math.round(Number(newCoupon.discountValue) * 100)
            : Math.round(Number(newCoupon.discountValue)),
        minOrderPaise: Math.round(Number(newCoupon.minOrderInr || 0) * 100),
        validUntil: newCoupon.validUntil,
      });
      setNewCoupon({
        code: "",
        description: "",
        discountType: "percentage",
        discountValue: "10",
        minOrderInr: "500",
        validUntil: "",
      });
      showToast("Coupon created!");
      await loadAll();
    } catch (err) {
      showToast(getApiErrorMessage(err), "error");
    }
  };

  const handleCreateBanner = async (e) => {
    e.preventDefault();
    try {
      await adminService.createBanner(newBanner);
      setNewBanner({ title: "", subtitle: "", eyebrow: "CURATED EDIT", imageUrl: "", ctaLink: "/discover" });
      showToast("Homepage banner added!");
      await loadAll();
    } catch (err) {
      showToast(getApiErrorMessage(err), "error");
    }
  };

  if (loading) {
    return (
      <AdminLayout title="Categories, Banners & Coupons">
        <Loader />
      </AdminLayout>
    );
  }

  return (
    <AdminLayout
      title="Categories, Banners & Coupons"
      subtitle="Manage database-driven categories, homepage editorial banners, and promotional campaigns."
    >
      <div className="space-y-8">
        {/* Categories */}
        <section className="bg-white rounded-2xl border border-[#E8E5DC] p-6 space-y-4">
          <h2 className="font-serif text-xl font-semibold">Craft Categories</h2>
          <form onSubmit={handleCreateCategory} className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <input
              required
              placeholder="Category Name *"
              value={newCategory.name}
              onChange={(e) => setNewCategory({ ...newCategory, name: e.target.value })}
              className="rounded-xl border border-[#E8E5DC] px-3 py-2 text-sm"
            />
            <input
              placeholder="Subtitle"
              value={newCategory.subtitle}
              onChange={(e) => setNewCategory({ ...newCategory, subtitle: e.target.value })}
              className="rounded-xl border border-[#E8E5DC] px-3 py-2 text-sm"
            />
            <input
              placeholder="Short description"
              value={newCategory.description}
              onChange={(e) => setNewCategory({ ...newCategory, description: e.target.value })}
              className="rounded-xl border border-[#E8E5DC] px-3 py-2 text-sm"
            />
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-[#164C3A] text-white text-sm font-semibold inline-flex items-center justify-center gap-1.5"
            >
              <Plus size={15} /> Add Category
            </button>
          </form>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {categories.map((cat) => (
              <div
                key={cat._id}
                className="p-3.5 rounded-xl bg-[#F8F6F0] flex items-center justify-between gap-3 text-sm"
              >
                <div>
                  <strong className="block">{cat.name}</strong>
                  <span className="text-xs text-[#73796F]">{cat.productCount || 0} products</span>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    await adminService.toggleCategoryStatus(cat._id, !cat.isActive);
                    await loadAll();
                  }}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold ${
                    cat.isActive
                      ? "bg-[#E8F0EB] text-[#164C3A]"
                      : "bg-gray-200 text-gray-600"
                  }`}
                >
                  {cat.isActive ? "Active" : "Inactive"}
                </button>
              </div>
            ))}
          </div>
        </section>

        {/* Coupons */}
        <section className="bg-white rounded-2xl border border-[#E8E5DC] p-6 space-y-4">
          <h2 className="font-serif text-xl font-semibold">Promotional Coupons</h2>
          <form onSubmit={handleCreateCoupon} className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            <input
              required
              placeholder="CODE *"
              value={newCoupon.code}
              onChange={(e) => setNewCoupon({ ...newCoupon, code: e.target.value.toUpperCase() })}
              className="rounded-xl border border-[#E8E5DC] px-3 py-2 text-sm uppercase"
            />
            <select
              value={newCoupon.discountType}
              onChange={(e) => setNewCoupon({ ...newCoupon, discountType: e.target.value })}
              className="rounded-xl border border-[#E8E5DC] px-3 py-2 text-sm bg-white"
            >
              <option value="percentage">% Off</option>
              <option value="flat_paise">Flat ₹ Off</option>
            </select>
            <input
              required
              type="number"
              placeholder="Value"
              value={newCoupon.discountValue}
              onChange={(e) => setNewCoupon({ ...newCoupon, discountValue: e.target.value })}
              className="rounded-xl border border-[#E8E5DC] px-3 py-2 text-sm"
            />
            <input
              type="number"
              placeholder="Min Order ₹"
              value={newCoupon.minOrderInr}
              onChange={(e) => setNewCoupon({ ...newCoupon, minOrderInr: e.target.value })}
              className="rounded-xl border border-[#E8E5DC] px-3 py-2 text-sm"
            />
            <input
              required
              type="date"
              value={newCoupon.validUntil}
              onChange={(e) => setNewCoupon({ ...newCoupon, validUntil: e.target.value })}
              className="rounded-xl border border-[#E8E5DC] px-3 py-2 text-sm"
            />
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-[#164C3A] text-white text-sm font-semibold"
            >
              Create Coupon
            </button>
          </form>

          <div className="space-y-2">
            {coupons.map((c) => (
              <div
                key={c._id}
                className="flex items-center justify-between p-3 rounded-xl bg-[#F8F6F0] text-sm"
              >
                <div>
                  <strong className="text-[#164C3A]">{c.code}</strong>
                  <span className="ml-2 text-xs text-[#73796F]">
                    {c.discountType === "percentage"
                      ? `${c.discountValue}% off`
                      : `₹${c.discountValue / 100} off`}{" "}
                    · Used {c.usedCount || 0} time(s)
                  </span>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    await adminService.deleteCoupon(c._id);
                    await loadAll();
                  }}
                  className="text-[#B85C38] p-1"
                  aria-label="Delete coupon"
                >
                  <Trash2 size={15} />
                </button>
              </div>
            ))}
          </div>
        </section>

        {/* Banners */}
        <section className="bg-white rounded-2xl border border-[#E8E5DC] p-6 space-y-4">
          <h2 className="font-serif text-xl font-semibold">Homepage Editorial Banners</h2>
          <form onSubmit={handleCreateBanner} className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <input
              required
              placeholder="Banner Title *"
              value={newBanner.title}
              onChange={(e) => setNewBanner({ ...newBanner, title: e.target.value })}
              className="rounded-xl border border-[#E8E5DC] px-3 py-2 text-sm"
            />
            <input
              placeholder="Subtitle"
              value={newBanner.subtitle}
              onChange={(e) => setNewBanner({ ...newBanner, subtitle: e.target.value })}
              className="rounded-xl border border-[#E8E5DC] px-3 py-2 text-sm"
            />
            <input
              required
              placeholder="Image URL *"
              value={newBanner.imageUrl}
              onChange={(e) => setNewBanner({ ...newBanner, imageUrl: e.target.value })}
              className="rounded-xl border border-[#E8E5DC] px-3 py-2 text-sm"
            />
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-[#164C3A] text-white text-sm font-semibold"
            >
              Add Banner
            </button>
          </form>

          <div className="space-y-2">
            {banners.map((b) => (
              <div
                key={b._id}
                className="flex items-center justify-between p-3 rounded-xl bg-[#F8F6F0] text-sm"
              >
                <div>
                  <strong>{b.title}</strong>
                  <span className="block text-xs text-[#73796F]">{b.subtitle}</span>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    await adminService.deleteBanner(b._id);
                    await loadAll();
                  }}
                  className="text-[#B85C38] p-1"
                  aria-label="Delete banner"
                >
                  <Trash2 size={15} />
                </button>
              </div>
            ))}
          </div>
        </section>
      </div>
    </AdminLayout>
  );
}

export default AdminContent;
