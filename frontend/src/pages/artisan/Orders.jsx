import { useEffect, useState } from "react";
import { Truck, CheckCircle2 } from "lucide-react";

import ArtisanLayout from "../../layouts/ArtisanLayout";
import Loader from "../../components/common/Loader";
import Modal from "../../components/common/Modal";
import { EmptyState, ErrorState } from "../../components/common/StateViews";
import { artisanService } from "../../services/artisanService";
import { getApiErrorMessage } from "../../services/api";
import { useToast } from "../../hooks/useToast";
import { formatDate, formatINR } from "../../utils/formatters";

const NEXT_STATUS_OPTIONS = {
  Pending: ["Confirmed", "Processing"],
  Confirmed: ["Processing", "Shipped"],
  Processing: ["Shipped"],
  Shipped: ["Out for Delivery", "Delivered"],
  "Out for Delivery": ["Delivered"],
};

function ArtisanOrders() {
  const { showToast } = useToast();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [editingItem, setEditingItem] = useState(null);
  const [fulfillmentStatus, setFulfillmentStatus] = useState("");
  const [trackingNumber, setTrackingNumber] = useState("");
  const [carrier, setCarrier] = useState("");
  const [updating, setUpdating] = useState(false);

  const loadOrders = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await artisanService.getMyOrders();
      setOrders(res.data || []);
    } catch (err) {
      setError(getApiErrorMessage(err, "Unable to fetch orders."));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOrders();
  }, []);

  const openModal = (orderId, item) => {
    setEditingItem({ orderId, item });
    const nextOpts = NEXT_STATUS_OPTIONS[item.fulfillmentStatus] || [];
    setFulfillmentStatus(nextOpts[0] || item.fulfillmentStatus);
    setTrackingNumber(item.trackingNumber || "");
    setCarrier(item.carrier || "");
  };

  const handleUpdateFulfillment = async (e) => {
    e.preventDefault();
    setUpdating(true);
    try {
      await artisanService.updateOrderItemFulfillment(
        editingItem.orderId,
        editingItem.item._id,
        { fulfillmentStatus, trackingNumber, carrier }
      );
      showToast("Fulfillment status updated!");
      setEditingItem(null);
      await loadOrders();
    } catch (err) {
      showToast(getApiErrorMessage(err, "Unable to update fulfillment."), "error");
    } finally {
      setUpdating(false);
    }
  };

  return (
    <ArtisanLayout
      title="Artisan Order Fulfillment"
      subtitle="View only your studio's order items, prepare packages, and add shipment tracking."
    >
      {loading ? (
        <Loader label="Loading artisan orders..." />
      ) : error ? (
        <ErrorState message={error} onRetry={loadOrders} />
      ) : orders.length === 0 ? (
        <EmptyState
          title="No orders yet"
          description="Orders containing your products will appear here for preparation and dispatch."
        />
      ) : (
        <div className="space-y-4">
          {orders.map((order) => (
            <div
              key={order._id}
              className="bg-white rounded-2xl border border-[#E8E5DC] p-5 space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#F0EDE4]">
                <div>
                  <strong className="font-serif text-lg">{order.orderNumber}</strong>
                  <p className="text-xs text-[#73796F]">
                    {formatDate(order.createdAt)} · Ship to {order.shippingAddressSnapshot?.fullName},{" "}
                    {order.shippingAddressSnapshot?.city}, {order.shippingAddressSnapshot?.state} -{" "}
                    {order.shippingAddressSnapshot?.pincode}
                  </p>
                </div>
                <div className="text-right">
                  <strong className="text-base text-[#164C3A]">
                    {formatINR(order.artisanSubtotalPaise)}
                  </strong>
                  <span className="block text-xs text-[#73796F] uppercase">
                    {order.paymentMethod} · {order.paymentStatus}
                  </span>
                </div>
              </div>

              <div className="space-y-3">
                {order.items.map((item) => {
                  const canAdvance = Boolean(NEXT_STATUS_OPTIONS[item.fulfillmentStatus]?.length);
                  return (
                    <div
                      key={item._id}
                      className="p-3.5 rounded-xl bg-[#F8F6F0] flex flex-wrap items-center justify-between gap-4"
                    >
                      <div>
                        <strong className="text-sm block">{item.titleSnapshot}</strong>
                        <span className="text-xs text-[#73796F]">
                          Qty {item.quantity} · {formatINR(item.lineTotalPaise)}
                          {item.trackingNumber && ` · ${item.carrier || "Courier"} #${item.trackingNumber}`}
                        </span>
                      </div>

                      <div className="flex items-center gap-3">
                        <span className="px-3 py-1 rounded-full bg-white border border-[#E8E5DC] text-xs font-semibold text-[#164C3A]">
                          {item.fulfillmentStatus}
                        </span>
                        {canAdvance ? (
                          <button
                            type="button"
                            onClick={() => openModal(order._id, item)}
                            className="px-3.5 py-1.5 rounded-xl bg-[#164C3A] text-white text-xs font-semibold inline-flex items-center gap-1.5"
                          >
                            <Truck size={14} /> Update Status
                          </button>
                        ) : (
                          <span className="text-xs text-[#164C3A] inline-flex items-center gap-1">
                            <CheckCircle2 size={14} /> Complete
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        isOpen={Boolean(editingItem)}
        onClose={() => setEditingItem(null)}
        title={`Update Fulfillment · ${editingItem?.item?.titleSnapshot || ""}`}
      >
        <form onSubmit={handleUpdateFulfillment} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase text-[#73796F] mb-1">
              Next Fulfillment Status
            </label>
            <select
              value={fulfillmentStatus}
              onChange={(e) => setFulfillmentStatus(e.target.value)}
              className="w-full rounded-xl border border-[#E8E5DC] px-3.5 py-2.5 text-sm"
            >
              {(NEXT_STATUS_OPTIONS[editingItem?.item?.fulfillmentStatus] || []).map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase text-[#73796F] mb-1">
              Courier / Carrier Name
            </label>
            <input
              value={carrier}
              onChange={(e) => setCarrier(e.target.value)}
              placeholder="e.g. India Post, Delhivery, BlueDart"
              className="w-full rounded-xl border border-[#E8E5DC] px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase text-[#73796F] mb-1">
              Tracking Number
            </label>
            <input
              value={trackingNumber}
              onChange={(e) => setTrackingNumber(e.target.value)}
              placeholder="Tracking AWB / consignment number"
              className="w-full rounded-xl border border-[#E8E5DC] px-3.5 py-2.5 text-sm"
            />
          </div>
          <button
            type="submit"
            disabled={updating}
            className="w-full py-2.5 rounded-xl bg-[#164C3A] text-white text-sm font-semibold"
          >
            {updating ? "Updating..." : "Save Fulfillment Update"}
          </button>
        </form>
      </Modal>
    </ArtisanLayout>
  );
}

export default ArtisanOrders;
