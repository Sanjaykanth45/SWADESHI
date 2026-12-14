import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { PlusCircle, Edit, Trash2, Search } from "lucide-react";

import ArtisanLayout from "../../layouts/ArtisanLayout";
import Loader from "../../components/common/Loader";
import { EmptyState, ErrorState } from "../../components/common/StateViews";
import { productService } from "../../services/productService";
import { getApiErrorMessage } from "../../services/api";
import { useToast } from "../../hooks/useToast";
import { formatINR, resolveMediaUrl } from "../../utils/formatters";

function MyProducts() {
  const { showToast } = useToast();
  const [products, setProducts] = useState([]);
  const [status, setStatus] = useState("all");
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadProducts = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await productService.getMyArtisanProducts({
        status: status !== "all" ? status : undefined,
        q: q.trim() || undefined,
      });
      setProducts(res.data || []);
    } catch (err) {
      setError(getApiErrorMessage(err, "Unable to fetch your products."));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProducts();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status]);

  const handleDelete = async (id, title) => {
    try {
      const res = await productService.deleteProduct(id);
      showToast(res.message || `Removed "${title}".`);
      await loadProducts();
    } catch (err) {
      showToast(getApiErrorMessage(err), "error");
    }
  };

  return (
    <ArtisanLayout
      title="My Products"
      subtitle="Manage pricing, stock, craft details, and admin approval status."
      actions={
        <Link
          to="/artisan/products/new"
          className="px-4 py-2.5 rounded-xl bg-[#164C3A] text-white text-sm font-semibold inline-flex items-center gap-2"
        >
          <PlusCircle size={17} /> Add Product
        </Link>
      }
    >
      <div className="space-y-5">
        <div className="bg-white rounded-2xl border border-[#E8E5DC] p-4 flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#73796F]" />
            <input
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && loadProducts()}
              placeholder="Search your products..."
              className="w-full pl-10 pr-4 py-2 rounded-xl bg-[#F8F6F0] text-sm"
            />
          </div>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="rounded-xl border border-[#E8E5DC] px-3.5 py-2 text-sm bg-white"
          >
            <option value="all">All Statuses</option>
            <option value="approved">Approved</option>
            <option value="pending">Pending Moderation</option>
            <option value="draft">Drafts</option>
            <option value="rejected">Rejected</option>
            <option value="archived">Archived</option>
          </select>
        </div>

        {loading ? (
          <Loader label="Loading your catalog..." />
        ) : error ? (
          <ErrorState message={error} onRetry={loadProducts} />
        ) : products.length === 0 ? (
          <EmptyState
            title="No products in your studio yet"
            description="Create your first handcrafted listing to submit for marketplace approval."
            action={
              <Link
                to="/artisan/products/new"
                className="px-5 py-2.5 rounded-xl bg-[#164C3A] text-white text-sm font-semibold"
              >
                Create Product
              </Link>
            }
          />
        ) : (
          <div className="bg-white rounded-2xl border border-[#E8E5DC] overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead>
                  <tr className="border-b border-[#E8E5DC] bg-[#F8F6F0] text-xs uppercase text-[#73796F]">
                    <th className="py-3 px-4">Product</th>
                    <th className="py-3 px-4">Category</th>
                    <th className="py-3 px-4">Price</th>
                    <th className="py-3 px-4">Stock</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F0EDE4]">
                  {products.map((p) => (
                    <tr key={p._id}>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          <img
                            src={resolveMediaUrl(p.images?.[0]?.url)}
                            alt={p.title}
                            className="w-12 h-12 rounded-lg object-cover bg-[#F8F6F0]"
                          />
                          <div>
                            <strong className="block">{p.title}</strong>
                            {p.moderationNotes && (
                              <span className="text-xs text-[#B85C38]">{p.moderationNotes}</span>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-[#73796F]">{p.category?.name}</td>
                      <td className="py-3 px-4 font-semibold text-[#164C3A]">
                        {formatINR(p.discountPricePaise || p.pricePaise)}
                      </td>
                      <td className="py-3 px-4">
                        {p.madeToOrder ? "Made to order" : p.stock}
                      </td>
                      <td className="py-3 px-4">
                        <span className="px-2.5 py-1 rounded-full text-xs font-semibold capitalize bg-[#E8F0EB] text-[#164C3A]">
                          {p.status}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex items-center gap-2">
                          <Link
                            to={`/artisan/products/${p._id}/edit`}
                            className="p-2 rounded-lg border border-[#E8E5DC] hover:bg-[#F8F6F0]"
                            aria-label={`Edit ${p.title}`}
                          >
                            <Edit size={15} />
                          </Link>
                          <button
                            type="button"
                            onClick={() => handleDelete(p._id, p.title)}
                            className="p-2 rounded-lg border border-[#E8E5DC] text-[#B85C38] hover:bg-[#FFF5F2]"
                            aria-label={`Delete ${p.title}`}
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </ArtisanLayout>
  );
}

export default MyProducts;
