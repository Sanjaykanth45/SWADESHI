import { useEffect, useState } from "react";
import { ShieldCheck, FileText, CheckCircle2, XCircle, AlertCircle } from "lucide-react";

import AdminLayout from "../../layouts/AdminLayout";
import Loader from "../../components/common/Loader";
import Modal from "../../components/common/Modal";
import { adminService } from "../../services/adminService";
import api, { getApiErrorMessage } from "../../services/api";
import { useToast } from "../../hooks/useToast";
import { formatDate } from "../../utils/formatters";

function AdminVerifications() {
  const { showToast } = useToast();
  const [requests, setRequests] = useState([]);
  const [statusFilter, setStatusFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);
  const [notes, setNotes] = useState("");
  const [reviewing, setReviewing] = useState(false);

  const loadRequests = async () => {
    setLoading(true);
    try {
      const res = await adminService.getVerifications({
        status: statusFilter !== "all" ? statusFilter : undefined,
      });
      setRequests(res.data || []);
    } catch (err) {
      showToast(getApiErrorMessage(err), "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    adminService
      .getVerifications({
        status: statusFilter !== "all" ? statusFilter : undefined,
      })
      .then((res) => {
        if (active) setRequests(res.data || []);
      })
      .catch((err) => {
        if (active) showToast(getApiErrorMessage(err), "error");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusFilter]);

  const handleReview = async (status) => {
    if (!selected) return;
    setReviewing(true);
    try {
      await adminService.reviewVerification(selected._id, { status, notes });
      showToast(`Verification marked as ${status.replace(/_/g, " ")}.`);
      setSelected(null);
      setNotes("");
      await loadRequests();
    } catch (err) {
      showToast(getApiErrorMessage(err), "error");
    } finally {
      setReviewing(false);
    }
  };

  const openPrivateDoc = async (doc) => {
    try {
      const response = await api.get(
        `/verifications/files/${encodeURIComponent(doc.publicId)}`,
        { responseType: "blob" }
      );
      const blobUrl = URL.createObjectURL(response.data);
      window.open(blobUrl, "_blank", "noopener,noreferrer");
    } catch (err) {
      showToast(getApiErrorMessage(err, "Unable to open document."), "error");
    }
  };

  return (
    <AdminLayout
      title="Artisan Verification Queue"
      subtitle="Inspect private onboarding documents and maintain verification history."
    >
      <div className="space-y-5">
        <div className="bg-white rounded-2xl border border-[#E8E5DC] p-4 flex items-center justify-between">
          <span className="text-sm text-[#73796F]">{requests.length} verification record(s)</span>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-xl border border-[#E8E5DC] px-3.5 py-2 text-sm bg-white"
          >
            <option value="all">All Statuses</option>
            <option value="pending">Pending</option>
            <option value="under_review">Under Review</option>
            <option value="more_info_required">More Info Required</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
          </select>
        </div>

        {loading ? (
          <Loader />
        ) : (
          <div className="space-y-4">
            {requests.map((reqItem) => (
              <div
                key={reqItem._id}
                className="bg-white rounded-2xl border border-[#E8E5DC] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <strong className="font-serif text-lg">
                      {reqItem.artisan?.businessName || "Artisan Studio"}
                    </strong>
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold capitalize bg-[#E8F0EB] text-[#164C3A]">
                      {reqItem.status.replace(/_/g, " ")}
                    </span>
                  </div>
                  <p className="text-xs text-[#73796F]">
                    Owner: {reqItem.user?.fullName} ({reqItem.user?.email}) ·{" "}
                    {reqItem.artisan?.craftSpecialization} · {reqItem.artisan?.state}
                  </p>
                  <p className="text-xs text-[#73796F]">
                    Submitted documents: {(reqItem.documents || []).length}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setSelected(reqItem);
                    setNotes(reqItem.adminNotes || "");
                  }}
                  className="px-4 py-2 rounded-xl bg-[#164C3A] text-white text-xs font-semibold inline-flex items-center gap-1.5 shrink-0"
                >
                  <ShieldCheck size={15} /> Inspect & Review
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      <Modal
        isOpen={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={`Verification: ${selected?.artisan?.businessName || ""}`}
        maxWidth="max-w-2xl"
      >
        {selected && (
          <div className="space-y-5">
            <div>
              <h4 className="text-xs font-semibold uppercase text-[#73796F] mb-2">
                Private Submitted Documents
              </h4>
              {(selected.documents || []).length === 0 ? (
                <p className="text-sm text-[#73796F]">No documents uploaded yet.</p>
              ) : (
                <div className="space-y-2">
                  {selected.documents.map((doc) => (
                    <div
                      key={doc._id}
                      className="flex items-center justify-between p-3 rounded-xl bg-[#F8F6F0] text-sm"
                    >
                      <div>
                        <strong className="capitalize">{doc.documentType.replace(/_/g, " ")}</strong>
                        <span className="block text-xs text-[#73796F]">
                          {doc.fileName} {doc.documentNumberMasked ? `· ${doc.documentNumberMasked}` : ""}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => openPrivateDoc(doc)}
                        className="px-3 py-1.5 rounded-lg border border-[#164C3A] text-[#164C3A] text-xs font-semibold inline-flex items-center gap-1"
                      >
                        <FileText size={14} /> View Securely
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase text-[#73796F] mb-1">
                Admin Verification Notes
              </label>
              <textarea
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Add approval remarks or document requests..."
                className="w-full rounded-xl border border-[#E8E5DC] px-3.5 py-2.5 text-sm"
              />
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={reviewing}
                onClick={() => handleReview("approved")}
                className="px-4 py-2.5 rounded-xl bg-[#164C3A] text-white text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <CheckCircle2 size={15} /> Approve Artisan
              </button>
              <button
                type="button"
                disabled={reviewing}
                onClick={() => handleReview("more_info_required")}
                className="px-4 py-2.5 rounded-xl bg-[#D9A441] text-[#242A25] text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <AlertCircle size={15} /> Request Additional Docs
              </button>
              <button
                type="button"
                disabled={reviewing}
                onClick={() => handleReview("rejected")}
                className="px-4 py-2.5 rounded-xl bg-[#B85C38] text-white text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <XCircle size={15} /> Reject
              </button>
            </div>

            {(selected.history || []).length > 0 && (
              <div className="border-t border-[#F0EDE4] pt-4">
                <h4 className="text-xs font-semibold uppercase text-[#73796F] mb-2">History</h4>
                <ul className="space-y-1.5 text-xs text-[#73796F]">
                  {selected.history.map((h, i) => (
                    <li key={i}>
                      <strong className="capitalize text-[#242A25]">{h.status}:</strong> {h.notes} ({formatDate(h.at)})
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </Modal>
    </AdminLayout>
  );
}

export default AdminVerifications;
