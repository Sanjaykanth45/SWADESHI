import { useEffect, useState } from "react";
import { Star, IndianRupee } from "lucide-react";

import AdminLayout from "../../layouts/AdminLayout";
import Loader from "../../components/common/Loader";
import Modal from "../../components/common/Modal";
import { adminService } from "../../services/adminService";
import { getApiErrorMessage } from "../../services/api";
import { useToast } from "../../hooks/useToast";
import { formatDate, formatINR } from "../../utils/formatters";

function AdminArtisans() {
  const { showToast } = useToast();
  const [artisans, setArtisans] = useState([]);
  const [payouts, setPayouts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedPayout, setSelectedPayout] = useState(null);
  const [payoutRef, setPayoutRef] = useState("");
  const [payoutStatus, setPayoutStatus] = useState("completed");

  const loadData = async () => {
    setLoading(true);
    try {
      const [artRes, payRes] = await Promise.all([
        adminService.getArtisans(),
        adminService.getPayouts(),
      ]);
      setArtisans(artRes.data || []);
      setPayouts(payRes || []);
    } catch (err) {
      showToast(getApiErrorMessage(err), "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleToggleFeatured = async (art) => {
    try {
      await adminService.updateArtisanSettings(art._id, { isFeatured: !art.isFeatured });
      showToast("Artisan spotlight updated.");
      await loadData();
    } catch (err) {
      showToast(getApiErrorMessage(err), "error");
    }
  };

  const handleCreatePayout = async (artisanId) => {
    try {
      await adminService.createPayout({ artisanId });
      showToast("Payout batch created for delivered orders!");
      await loadData();
    } catch (err) {
      showToast(getApiErrorMessage(err, "No unsettled delivered earnings found."), "error");
    }
  };

  const handleUpdatePayout = async (e) => {
    e.preventDefault();
    try {
      await adminService.updatePayoutStatus(selectedPayout._id, {
        status: payoutStatus,
        payoutReference: payoutRef,
      });
      showToast("Payout status updated.");
      setSelectedPayout(null);
      setPayoutRef("");
      await loadData();
    } catch (err) {
      showToast(getApiErrorMessage(err), "error");
    }
  };

  return (
    <AdminLayout
      title="Artisans & Payout Settlements"
      subtitle="Manage featured studios, commission rates, and manual payout settlements."
    >
      {loading ? (
        <Loader />
      ) : (
        <div className="space-y-8">
          <div className="bg-white rounded-2xl border border-[#E8E5DC] overflow-hidden">
            <div className="p-5 border-b border-[#E8E5DC]">
              <h2 className="font-serif text-xl font-semibold">Registered Artisan Studios</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead>
                  <tr className="border-b border-[#E8E5DC] bg-[#F8F6F0] text-xs uppercase text-[#73796F]">
                    <th className="py-3 px-4">Studio</th>
                    <th className="py-3 px-4">State & Craft</th>
                    <th className="py-3 px-4">Verification</th>
                    <th className="py-3 px-4">Commission</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F0EDE4]">
                  {artisans.map((art) => (
                    <tr key={art._id}>
                      <td className="py-3 px-4 font-semibold">
                        {art.businessName}
                        <span className="block text-xs font-normal text-[#73796F]">
                          {art.user?.email}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-xs">
                        {art.craftSpecialization} · {art.state}
                      </td>
                      <td className="py-3 px-4 capitalize text-xs font-semibold text-[#164C3A]">
                        {art.verificationStatus.replace(/_/g, " ")}
                      </td>
                      <td className="py-3 px-4 text-xs">
                        {(art.commissionRateBps || 1000) / 100}%
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex gap-2">
                          <button
                            type="button"
                            onClick={() => handleToggleFeatured(art)}
                            className={`px-3 py-1.5 rounded-lg border text-xs font-semibold inline-flex items-center gap-1 ${
                              art.isFeatured
                                ? "border-[#D9A441] bg-[#FFFDF5] text-[#5C440F]"
                                : "border-[#E8E5DC]"
                            }`}
                          >
                            <Star size={12} /> {art.isFeatured ? "Featured" : "Feature"}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleCreatePayout(art._id)}
                            className="px-3 py-1.5 rounded-lg bg-[#164C3A] text-white text-xs font-semibold inline-flex items-center gap-1"
                          >
                            <IndianRupee size={12} /> Generate Payout
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-[#E8E5DC] p-6 space-y-4">
            <h2 className="font-serif text-xl font-semibold">Payout Batches</h2>
            {payouts.length === 0 ? (
              <p className="text-sm text-[#73796F]">No payout batches generated yet.</p>
            ) : (
              <div className="space-y-3">
                {payouts.map((p) => (
                  <div
                    key={p._id}
                    className="p-4 rounded-xl bg-[#F8F6F0] flex flex-wrap items-center justify-between gap-4 text-sm"
                  >
                    <div>
                      <strong>{p.payoutNumber}</strong> — {p.artisan?.businessName}
                      <span className="block text-xs text-[#73796F]">
                        Net: {formatINR(p.netEarningsPaise)} (Commission: {formatINR(p.platformCommissionPaise)}) ·{" "}
                        {formatDate(p.createdAt)}
                      </span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="px-2.5 py-1 rounded-full bg-white text-xs font-semibold capitalize">
                        {p.status}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedPayout(p);
                          setPayoutStatus(p.status === "pending" ? "completed" : p.status);
                          setPayoutRef(p.payoutReference || "");
                        }}
                        className="px-3 py-1.5 rounded-lg border border-[#164C3A] text-[#164C3A] text-xs font-semibold"
                      >
                        Settle / Update
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      <Modal
        isOpen={Boolean(selectedPayout)}
        onClose={() => setSelectedPayout(null)}
        title={`Settle Payout ${selectedPayout?.payoutNumber || ""}`}
      >
        <form onSubmit={handleUpdatePayout} className="space-y-4">
          <select
            value={payoutStatus}
            onChange={(e) => setPayoutStatus(e.target.value)}
            className="w-full rounded-xl border border-[#E8E5DC] px-3.5 py-2.5 text-sm"
          >
            {["pending", "approved", "processing", "completed", "failed"].map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
          <input
            value={payoutRef}
            onChange={(e) => setPayoutRef(e.target.value)}
            placeholder="NEFT / UPI Settlement Reference ID"
            className="w-full rounded-xl border border-[#E8E5DC] px-3.5 py-2.5 text-sm"
          />
          <button
            type="submit"
            className="w-full py-2.5 rounded-xl bg-[#164C3A] text-white text-sm font-semibold"
          >
            Update Payout Status
          </button>
        </form>
      </Modal>
    </AdminLayout>
  );
}

export default AdminArtisans;
