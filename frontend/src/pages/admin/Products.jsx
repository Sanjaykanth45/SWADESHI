import { useEffect, useState } from "react";
import { CheckCircle2, XCircle, Star } from "lucide-react";

import AdminLayout from "../../layouts/AdminLayout";
import Loader from "../../components/common/Loader";
import Modal from "../../components/common/Modal";
import { adminService } from "../../services/adminService";
import { getApiErrorMessage } from "../../services/api";
import { useToast } from "../../hooks/useToast";
import { formatINR, resolveMediaUrl } from "../../utils/formatters";

function AdminProducts() {
  const { showToast } = useToast();
  const [products, setProducts] = useState([]);
  const [status, setStatus] = useState("all");
  const [reportedOnly, setReportedOnly] = useState(false);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);
  const [notes, setNotes] = useState("");

  const loadProducts = async () => {
    setLoading(true);
    try {
      const res = await adminService.getProducts({
        status: status !== "all" ? status : undefined,
        reportedOnly: reportedOnly ? "true" : undefined,
      });
      setProducts(res.data || []);
    } catch (err) {
      showToast(getApiErrorMessage(err), "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProducts();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, reportedOnly]);

  const handleModerate = async (prodId, payload) => {
    try {
      await adminService.moderateProduct(prodId, payload);
      showToast("Product moderation updated.");
      setSelected(null);
      setNotes("");
      await loadProducts();
    } catch (err) {
      showToast(getApiErrorMessage(err), "error");
    }
  };

  return (
    <AdminLayout
      title="Product Moderation"
      subtitle="Approve new crafts, handle reported items, and curate featured & trending sections."
    >
      <div className="space-y-5">
        <div className="bg-white rounded-2xl border border-[#E8E5DC] p-4 flex flex-wrap items-center justify-between gap-3">
          <label className="flex items-center gap-2 text-sm font-medium">
            <input
              type="checkbox"
              checked={reportedOnly}
              onChange={(e) => setReportedOnly(e.target.checked)}
              className="accent-[#B85C38]"
            />
            Show Reported Listings Only
          </label>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="rounded-xl border border-[#E8E5DC] px-3.5 py-2 text-sm bg-white"
          >
            <option value="all">All Statuses</option>
            <option value="pending">Pending Approval</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
            <option value="archived">Archived</option>
          </select>
        </div>

        {loading ? (
          <Loader />
        ) : (
          <div className="bg-white rounded-2xl border border-[#E8E5DC] overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead>
                  <tr className="border-b border-[#E8E5DC] bg-[#F8F6F0] text-xs uppercase text-[#73796F]">
                    <th className="py-3 px-4">Product</th>
                    <th className="py-3 px-4">Artisan</th>
                    <th className="py-3 px-4">Price</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4">Spotlight</th>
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
                            className="w-11 h-11 rounded-lg object-cover bg-[#F8F6F0]"
                          />
                          <div>
                            <strong className="block">{p.title}</strong>
                            <span className="text-xs text-[#73796F]">
                              {p.category?.name} · Reports: {p.reportedCount || 0}
                            </span>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-xs">{p.artisan?.businessName}</td>
                      <td className="py-3 px-4 font-semibold text-[#164C3A]">
                        {formatINR(p.discountPricePaise || p.pricePaise)}
                      </td>
                      <td className="py-3 px-4">
                        <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold capitalize bg-[#E8F0EB] text-[#164C3A]">
                          {p.status}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <button
                          type="button"
                          onClick={() => handleModerate(p._id, { isFeatured: !p.isFeatured })}
                          className={`text-xs font-semibold px-2.5 py-1 rounded-lg border ${
                            p.isFeatured
                              ? "border-[#D9A441] bg-[#FFFDF5] text-[#5C440F]"
                              : "border-[#E8E5DC] text-[#73796F]"
                          }`}
                        >
                          <Star size={12} className="inline mr-1" />
                          {p.isFeatured ? "Featured" : "Feature"}
                        </button>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex gap-2">
                          {p.status !== "approved" && (
                            <button
                              type="button"
                              onClick={() => handleModerate(p._id, { status: "approved", notes: "Approved by admin" })}
                              className="px-3 py-1.5 rounded-lg bg-[#164C3A] text-white text-xs font-semibold inline-flex items-center gap-1"
                            >
                              <CheckCircle2 size={13} /> Approve
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              setSelected(p);
                              setNotes(p.moderationNotes || "");
                            }}
                            className="px-3 py-1.5 rounded-lg border border-[#E8E5DC] text-xs font-semibold"
                          >
                            Moderate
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

      <Modal
        isOpen={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={`Moderate: ${selected?.title || ""}`}
      >
        {selected && (
          <div className="space-y-4">
            <textarea
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Moderation note or correction instructions..."
              className="w-full rounded-xl border border-[#E8E5DC] px-3.5 py-2.5 text-sm"
            />
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => handleModerate(selected._id, { status: "approved", notes })}
                className="px-4 py-2 rounded-xl bg-[#164C3A] text-white text-xs font-semibold inline-flex items-center gap-1"
              >
                <CheckCircle2 size={14} /> Approve
              </button>
              <button
                type="button"
                onClick={() => handleModerate(selected._id, { status: "rejected", notes })}
                className="px-4 py-2 rounded-xl bg-[#B85C38] text-white text-xs font-semibold inline-flex items-center gap-1"
              >
                <XCircle size={14} /> Reject
              </button>
              <button
                type="button"
                onClick={() => handleModerate(selected._id, { status: "archived", notes })}
                className="px-4 py-2 rounded-xl border border-[#E8E5DC] text-xs font-semibold"
              >
                Deactivate / Archive
              </button>
            </div>
          </div>
        )}
      </Modal>
    </AdminLayout>
  );
}

export default AdminProducts;
