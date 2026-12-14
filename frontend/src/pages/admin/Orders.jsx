import { useEffect, useState } from "react";
import AdminLayout from "../../layouts/AdminLayout";
import Loader from "../../components/common/Loader";
import Modal from "../../components/common/Modal";
import { adminService } from "../../services/adminService";
import { getApiErrorMessage } from "../../services/api";
import { useToast } from "../../hooks/useToast";
import { formatDate, formatINR } from "../../utils/formatters";

function AdminOrders() {
  const { showToast } = useToast();
  const [tab, setTab] = useState("orders");
  const [orders, setOrders] = useState([]);
  const [returns, setReturns] = useState([]);
  const [statusFilter, setStatusFilter] = useState("all");
  const [loading, setLoading] = useState(true);

  const [editingOrder, setEditingOrder] = useState(null);
  const [nextOrderStatus, setNextOrderStatus] = useState("");
  const [nextPaymentStatus, setNextPaymentStatus] = useState("");

  const [reviewingReturn, setReviewingReturn] = useState(null);
  const [retStatus, setRetStatus] = useState("approved");
  const [retNotes, setRetNotes] = useState("");
  const [refundTxId, setRefundTxId] = useState("");

  const loadData = async () => {
    setLoading(true);
    try {
      const [ordersRes, returnsRes] = await Promise.all([
        adminService.getOrders({ status: statusFilter !== "all" ? statusFilter : undefined }),
        adminService.getReturns(),
      ]);
      setOrders(ordersRes.data || []);
      setReturns(returnsRes.data || []);
    } catch (err) {
      showToast(getApiErrorMessage(err), "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusFilter]);

  const handleUpdateOrder = async (e) => {
    e.preventDefault();
    try {
      await adminService.updateOrder(editingOrder._id, {
        orderStatus: nextOrderStatus,
        paymentStatus: nextPaymentStatus,
      });
      showToast("Order updated successfully.");
      setEditingOrder(null);
      await loadData();
    } catch (err) {
      showToast(getApiErrorMessage(err), "error");
    }
  };

  const handleReviewReturn = async (e) => {
    e.preventDefault();
    try {
      await adminService.reviewReturn(reviewingReturn._id, {
        status: retStatus,
        adminNotes: retNotes,
        refundTransactionId: refundTxId,
      });
      showToast("Return request updated.");
      setReviewingReturn(null);
      await loadData();
    } catch (err) {
      showToast(getApiErrorMessage(err), "error");
    }
  };

  return (
    <AdminLayout
      title="Orders & Returns Management"
      subtitle="Monitor platform fulfillment, cancellations, return requests, and refund statuses."
    >
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setTab("orders")}
              className={`px-4 py-2 rounded-xl text-sm font-semibold ${
                tab === "orders" ? "bg-[#164C3A] text-white" : "bg-white border border-[#E8E5DC]"
              }`}
            >
              All Orders ({orders.length})
            </button>
            <button
              type="button"
              onClick={() => setTab("returns")}
              className={`px-4 py-2 rounded-xl text-sm font-semibold ${
                tab === "returns" ? "bg-[#164C3A] text-white" : "bg-white border border-[#E8E5DC]"
              }`}
            >
              Return Requests ({returns.length})
            </button>
          </div>

          {tab === "orders" && (
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-xl border border-[#E8E5DC] px-3.5 py-2 text-sm bg-white"
            >
              <option value="all">All Statuses</option>
              <option value="Pending">Pending</option>
              <option value="Confirmed">Confirmed</option>
              <option value="Processing">Processing</option>
              <option value="Shipped">Shipped</option>
              <option value="Delivered">Delivered</option>
              <option value="Cancelled">Cancelled</option>
              <option value="Return Requested">Return Requested</option>
              <option value="Refunded">Refunded</option>
            </select>
          )}
        </div>

        {loading ? (
          <Loader />
        ) : tab === "orders" ? (
          <div className="bg-white rounded-2xl border border-[#E8E5DC] overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead>
                  <tr className="border-b border-[#E8E5DC] bg-[#F8F6F0] text-xs uppercase text-[#73796F]">
                    <th className="py-3 px-4">Order</th>
                    <th className="py-3 px-4">Customer</th>
                    <th className="py-3 px-4">Total</th>
                    <th className="py-3 px-4">Payment</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F0EDE4]">
                  {orders.map((o) => (
                    <tr key={o._id}>
                      <td className="py-3 px-4 font-semibold">
                        {o.orderNumber}
                        <span className="block text-xs font-normal text-[#73796F]">
                          {formatDate(o.createdAt)}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        {o.user?.fullName || o.shippingAddressSnapshot?.fullName}
                        <span className="block text-xs text-[#73796F]">
                          {o.shippingAddressSnapshot?.state}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-semibold text-[#164C3A]">
                        {formatINR(o.totalPaise)}
                      </td>
                      <td className="py-3 px-4 uppercase text-xs">
                        {o.paymentMethod} · {o.paymentStatus}
                      </td>
                      <td className="py-3 px-4">
                        <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#E8F0EB] text-[#164C3A]">
                          {o.orderStatus}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingOrder(o);
                            setNextOrderStatus(o.orderStatus);
                            setNextPaymentStatus(o.paymentStatus);
                          }}
                          className="px-3 py-1.5 rounded-lg border border-[#E8E5DC] text-xs font-semibold"
                        >
                          Manage
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            {returns.map((r) => (
              <div
                key={r._id}
                className="bg-white rounded-2xl border border-[#E8E5DC] p-5 flex flex-wrap items-center justify-between gap-4"
              >
                <div>
                  <strong className="text-base">{r.order?.orderNumber}</strong>
                  <span className="ml-2 px-2.5 py-0.5 rounded-full text-xs font-semibold capitalize bg-[#FFF5F2] text-[#B85C38]">
                    {r.status}
                  </span>
                  <p className="text-xs text-[#73796F] mt-1">
                    {r.reason}: {r.description} · Refund Amount: {formatINR(r.requestedAmountPaise)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setReviewingReturn(r);
                    setRetStatus(r.status);
                    setRetNotes(r.adminNotes || "");
                    setRefundTxId(r.refundTransactionId || "");
                  }}
                  className="px-4 py-2 rounded-xl bg-[#164C3A] text-white text-xs font-semibold"
                >
                  Process Return
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      <Modal
        isOpen={Boolean(editingOrder)}
        onClose={() => setEditingOrder(null)}
        title={`Update Order ${editingOrder?.orderNumber || ""}`}
      >
        <form onSubmit={handleUpdateOrder} className="space-y-4">
          <select
            value={nextOrderStatus}
            onChange={(e) => setNextOrderStatus(e.target.value)}
            className="w-full rounded-xl border border-[#E8E5DC] px-3.5 py-2.5 text-sm"
          >
            {[
              "Pending",
              "Confirmed",
              "Processing",
              "Shipped",
              "Out for Delivery",
              "Delivered",
              "Cancelled",
              "Return Requested",
              "Returned",
              "Refunded",
            ].map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
          <select
            value={nextPaymentStatus}
            onChange={(e) => setNextPaymentStatus(e.target.value)}
            className="w-full rounded-xl border border-[#E8E5DC] px-3.5 py-2.5 text-sm"
          >
            {["pending", "paid", "failed", "refunded", "partially_refunded"].map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
          <button
            type="submit"
            className="w-full py-2.5 rounded-xl bg-[#164C3A] text-white text-sm font-semibold"
          >
            Save Order Update
          </button>
        </form>
      </Modal>

      <Modal
        isOpen={Boolean(reviewingReturn)}
        onClose={() => setReviewingReturn(null)}
        title="Process Return & Refund"
      >
        <form onSubmit={handleReviewReturn} className="space-y-4">
          <select
            value={retStatus}
            onChange={(e) => setRetStatus(e.target.value)}
            className="w-full rounded-xl border border-[#E8E5DC] px-3.5 py-2.5 text-sm"
          >
            {["approved", "rejected", "pickup_scheduled", "received", "refunded"].map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
          <input
            value={refundTxId}
            onChange={(e) => setRefundTxId(e.target.value)}
            placeholder="Refund Transaction Reference (if refunded)"
            className="w-full rounded-xl border border-[#E8E5DC] px-3.5 py-2.5 text-sm"
          />
          <textarea
            rows={3}
            value={retNotes}
            onChange={(e) => setRetNotes(e.target.value)}
            placeholder="Admin resolution notes..."
            className="w-full rounded-xl border border-[#E8E5DC] px-3.5 py-2.5 text-sm"
          />
          <button
            type="submit"
            className="w-full py-2.5 rounded-xl bg-[#164C3A] text-white text-sm font-semibold"
          >
            Save Return Decision
          </button>
        </form>
      </Modal>
    </AdminLayout>
  );
}

export default AdminOrders;
