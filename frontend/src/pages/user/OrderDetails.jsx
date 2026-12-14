import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { Printer, Truck, XCircle, RotateCcw } from "lucide-react";

import UserLayout from "../../layouts/UserLayout";
import Loader from "../../components/common/Loader";
import Modal from "../../components/common/Modal";
import { ErrorState } from "../../components/common/StateViews";
import { orderService } from "../../services/orderService";
import { getApiErrorMessage } from "../../services/api";
import { useToast } from "../../hooks/useToast";
import { formatDate, formatINR, resolveMediaUrl } from "../../utils/formatters";

function OrderDetails() {
  const { id } = useParams();
  const { showToast } = useToast();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [cancelReason, setCancelReason] = useState("");
  const [cancelling, setCancelling] = useState(false);

  const [returnItem, setReturnItem] = useState(null);
  const [returnReason, setReturnReason] = useState("Quality not as expected");
  const [returnDesc, setReturnDesc] = useState("");
  const [submittingReturn, setSubmittingReturn] = useState(false);

  const loadOrder = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await orderService.getOrderById(id);
      setData(res);
    } catch (err) {
      setError(getApiErrorMessage(err, "Unable to load order details."));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOrder();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const handleCancelOrder = async () => {
    setCancelling(true);
    try {
      await orderService.cancelOrder(id, cancelReason || "Cancelled by customer");
      showToast("Order cancelled successfully.");
      await loadOrder();
    } catch (err) {
      showToast(getApiErrorMessage(err, "Unable to cancel order."), "error");
    } finally {
      setCancelling(false);
    }
  };

  const handleRequestReturn = async (e) => {
    e.preventDefault();
    setSubmittingReturn(true);
    try {
      await orderService.requestReturn(id, {
        orderItemId: returnItem._id,
        reason: returnReason,
        description: returnDesc,
      });
      showToast("Return request submitted!");
      setReturnItem(null);
      setReturnDesc("");
      await loadOrder();
    } catch (err) {
      showToast(getApiErrorMessage(err, "Unable to request return."), "error");
    } finally {
      setSubmittingReturn(false);
    }
  };

  if (loading) {
    return (
      <UserLayout title="Order Details" breadcrumbs={[{ label: "Orders", to: "/orders" }, { label: "Details" }]}>
        <Loader label="Loading order details..." />
      </UserLayout>
    );
  }

  if (error || !data?.order) {
    return (
      <UserLayout title="Order Details" breadcrumbs={[{ label: "Orders", to: "/orders" }, { label: "Details" }]}>
        <ErrorState message={error} onRetry={loadOrder} />
      </UserLayout>
    );
  }

  const { order, returnRequests = [] } = data;
  const canCancel = ["Pending", "Confirmed"].includes(order.orderStatus);

  return (
    <UserLayout
      title={`Order ${order.orderNumber}`}
      subtitle={`Invoice ${order.invoiceNumber || ""} · Placed on ${formatDate(order.createdAt)}`}
      breadcrumbs={[{ label: "Orders", to: "/orders" }, { label: order.orderNumber }]}
    >
      <div className="space-y-6">
        {/* Actions & Status */}
        <div className="bg-white rounded-2xl border border-[#E8E5DC] p-5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <span className="px-3.5 py-1.5 rounded-full bg-[#E8F0EB] text-[#164C3A] text-xs font-bold">
              Order: {order.orderStatus}
            </span>
            <span className="px-3.5 py-1.5 rounded-full bg-[#F8F6F0] text-[#242A25] text-xs font-semibold capitalize">
              Payment: {order.paymentMethod.toUpperCase()} ({order.paymentStatus})
            </span>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="px-4 py-2 rounded-xl border border-[#E8E5DC] text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-[#F8F6F0]"
            >
              <Printer size={15} /> Print Invoice
            </button>
            {canCancel && (
              <button
                type="button"
                disabled={cancelling}
                onClick={handleCancelOrder}
                className="px-4 py-2 rounded-xl bg-[#FFF5F2] border border-[#B85C38]/30 text-[#B85C38] text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <XCircle size={15} /> {cancelling ? "Cancelling..." : "Cancel Order"}
              </button>
            )}
          </div>
        </div>

        {/* Items & Tracking */}
        <div className="bg-white rounded-2xl border border-[#E8E5DC] p-6 space-y-4">
          <h2 className="font-serif text-xl font-semibold">Items & Artisan Fulfillment</h2>
          {order.items.map((item) => {
            const existingReturn = returnRequests.find(
              (r) => String(r.orderItemId) === String(item._id)
            );
            return (
              <div
                key={item._id}
                className="p-4 rounded-xl bg-[#F8F6F0]/70 border border-[#E8E5DC] flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="flex items-start gap-4">
                  <img
                    src={resolveMediaUrl(item.imageSnapshot)}
                    alt={item.titleSnapshot}
                    className="w-16 h-16 rounded-xl object-cover bg-white"
                  />
                  <div className="space-y-1">
                    <h4 className="font-serif font-semibold text-[#242A25]">{item.titleSnapshot}</h4>
                    <p className="text-xs text-[#73796F]">
                      Studio: {item.artisanNameSnapshot} · Qty: {item.quantity} ·{" "}
                      {formatINR(item.unitPricePaiseSnapshot)} each
                    </p>
                    <p className="text-xs font-semibold text-[#164C3A] inline-flex items-center gap-1">
                      <Truck size={13} /> Status: {item.fulfillmentStatus}
                      {item.trackingNumber && ` · ${item.carrier || "Courier"} #${item.trackingNumber}`}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3 self-end sm:self-center">
                  <strong className="text-sm text-[#242A25]">{formatINR(item.lineTotalPaise)}</strong>
                  {(item.fulfillmentStatus === "Delivered" || order.orderStatus === "Delivered") &&
                    !existingReturn && (
                      <button
                        type="button"
                        onClick={() => setReturnItem(item)}
                        className="px-3 py-1.5 rounded-lg border border-[#B85C38] text-[#B85C38] text-xs font-semibold inline-flex items-center gap-1"
                      >
                        <RotateCcw size={13} /> Return
                      </button>
                    )}
                  {existingReturn && (
                    <span className="text-xs font-semibold text-[#B85C38] capitalize">
                      Return: {existingReturn.status}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Invoice Breakdown & Shipping Snapshot */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white rounded-2xl border border-[#E8E5DC] p-6 space-y-2 text-sm">
            <h3 className="font-serif text-lg font-semibold mb-2">Delivery Address Snapshot</h3>
            <p className="font-semibold">{order.shippingAddressSnapshot?.fullName}</p>
            <p className="text-[#73796F]">
              {order.shippingAddressSnapshot?.line1}
              {order.shippingAddressSnapshot?.line2 ? `, ${order.shippingAddressSnapshot.line2}` : ""}
            </p>
            <p className="text-[#73796F]">
              {order.shippingAddressSnapshot?.city}, {order.shippingAddressSnapshot?.state} -{" "}
              {order.shippingAddressSnapshot?.pincode}
            </p>
            <p className="text-[#73796F]">Phone: {order.shippingAddressSnapshot?.phone}</p>
          </div>

          <div className="bg-white rounded-2xl border border-[#E8E5DC] p-6 space-y-2 text-sm">
            <h3 className="font-serif text-lg font-semibold mb-2">Tax Invoice Summary</h3>
            <div className="flex justify-between">
              <span className="text-[#73796F]">Subtotal</span>
              <span>{formatINR(order.subtotalPaise, { showDecimals: true })}</span>
            </div>
            {order.discountPaise > 0 && (
              <div className="flex justify-between text-[#164C3A]">
                <span>Discount ({order.couponCode})</span>
                <span>-{formatINR(order.discountPaise, { showDecimals: true })}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-[#73796F]">Shipping ({order.shippingMethod})</span>
              <span>{formatINR(order.shippingPaise, { showDecimals: true })}</span>
            </div>
            {order.codFeePaise > 0 && (
              <div className="flex justify-between">
                <span className="text-[#73796F]">COD Fee</span>
                <span>{formatINR(order.codFeePaise, { showDecimals: true })}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-[#73796F]">GST ({(order.taxRateBps || 500) / 100}%)</span>
              <span>{formatINR(order.taxPaise, { showDecimals: true })}</span>
            </div>
            <div className="flex justify-between font-bold text-base pt-2 border-t border-[#F0EDE4]">
              <span>Grand Total</span>
              <span className="text-[#164C3A]">{formatINR(order.totalPaise, { showDecimals: true })}</span>
            </div>
          </div>
        </div>

        {/* Timeline */}
        <div className="bg-white rounded-2xl border border-[#E8E5DC] p-6">
          <h3 className="font-serif text-lg font-semibold mb-4">Order Timeline</h3>
          <ol className="space-y-3 border-l-2 border-[#E8F0EB] pl-4">
            {(order.timeline || []).map((entry, idx) => (
              <li key={idx} className="text-sm">
                <span className="font-semibold text-[#164C3A]">{entry.status}</span>
                <span className="text-xs text-[#73796F] ml-2">{formatDate(entry.at)}</span>
                <p className="text-xs text-[#73796F]">{entry.note}</p>
              </li>
            ))}
          </ol>
        </div>

        {canCancel && (
          <div className="bg-white rounded-2xl border border-[#E8E5DC] p-5 space-y-2">
            <label className="text-xs font-semibold text-[#73796F] uppercase">
              Optional Cancellation Reason
            </label>
            <input
              type="text"
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              placeholder="Reason if cancelling order..."
              className="w-full rounded-xl border border-[#E8E5DC] px-3.5 py-2 text-sm"
            />
          </div>
        )}
      </div>

      <Modal
        isOpen={Boolean(returnItem)}
        onClose={() => setReturnItem(null)}
        title={`Return: ${returnItem?.titleSnapshot || ""}`}
      >
        <form onSubmit={handleRequestReturn} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase text-[#73796F] mb-1">
              Reason
            </label>
            <select
              value={returnReason}
              onChange={(e) => setReturnReason(e.target.value)}
              className="w-full rounded-xl border border-[#E8E5DC] px-3 py-2.5 text-sm"
            >
              <option value="Damaged during transit">Damaged during transit</option>
              <option value="Wrong item received">Wrong item received</option>
              <option value="Quality not as expected">Quality not as expected</option>
              <option value="Size or variant mismatch">Size or variant mismatch</option>
              <option value="Craft defect">Craft defect</option>
              <option value="Other">Other</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase text-[#73796F] mb-1">
              Details *
            </label>
            <textarea
              required
              rows={3}
              value={returnDesc}
              onChange={(e) => setReturnDesc(e.target.value)}
              placeholder="Describe the issue..."
              className="w-full rounded-xl border border-[#E8E5DC] px-3 py-2.5 text-sm"
            />
          </div>
          <button
            type="submit"
            disabled={submittingReturn}
            className="w-full py-2.5 rounded-xl bg-[#B85C38] text-white text-sm font-semibold"
          >
            {submittingReturn ? "Submitting..." : "Submit Return Request"}
          </button>
        </form>
      </Modal>
    </UserLayout>
  );
}

export default OrderDetails;
