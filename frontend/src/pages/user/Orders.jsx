import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Package, ArrowRight } from "lucide-react";

import UserLayout from "../../layouts/UserLayout";
import Loader from "../../components/common/Loader";
import { EmptyState, ErrorState } from "../../components/common/StateViews";
import { orderService } from "../../services/orderService";
import { getApiErrorMessage } from "../../services/api";
import { formatDate, formatINR, resolveMediaUrl } from "../../utils/formatters";

function Orders() {
  const [orders, setOrders] = useState([]);
  const [statusFilter, setStatusFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadOrders = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await orderService.getMyOrders({
        status: statusFilter !== "all" ? statusFilter : undefined,
        limit: 20,
      });
      setOrders(res.data || []);
    } catch (err) {
      setError(getApiErrorMessage(err, "Unable to fetch order history."));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOrders();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusFilter]);

  return (
    <UserLayout
      title="My Orders"
      subtitle="Track shipments, view invoices, and manage cancellations or returns."
      breadcrumbs={[{ label: "Orders" }]}
    >
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 bg-white rounded-2xl border border-[#E8E5DC] p-4">
          <span className="text-sm font-medium text-[#73796F]">
            {orders.length} order(s)
          </span>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter orders by status"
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
        </div>

        {loading ? (
          <Loader label="Loading your orders..." />
        ) : error ? (
          <ErrorState message={error} onRetry={loadOrders} />
        ) : orders.length === 0 ? (
          <EmptyState
            icon={Package}
            title="No orders found"
            description="Once you place an order on Swadeshi, you can track its artisan journey here."
            action={
              <Link
                to="/discover"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#164C3A] text-white text-sm font-semibold"
              >
                Start Shopping <ArrowRight size={16} />
              </Link>
            }
          />
        ) : (
          <div className="space-y-4">
            {orders.map((order) => (
              <article
                key={order._id}
                className="bg-white rounded-2xl border border-[#E8E5DC] p-5 space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#F0EDE4]">
                  <div>
                    <span className="text-xs text-[#73796F] block">
                      Ordered {formatDate(order.createdAt)}
                    </span>
                    <strong className="font-serif text-lg text-[#242A25]">
                      {order.orderNumber}
                    </strong>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="px-3 py-1 rounded-full text-xs font-semibold bg-[#E8F0EB] text-[#164C3A]">
                      {order.orderStatus}
                    </span>
                    <strong className="text-base text-[#164C3A]">
                      {formatINR(order.totalPaise)}
                    </strong>
                  </div>
                </div>

                <div className="space-y-2.5">
                  {order.items.map((item) => (
                    <div key={item._id} className="flex items-center gap-3 text-sm">
                      <img
                        src={resolveMediaUrl(item.imageSnapshot)}
                        alt={item.titleSnapshot}
                        className="w-12 h-12 rounded-lg object-cover bg-[#F8F6F0]"
                      />
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-[#242A25] truncate">{item.titleSnapshot}</p>
                        <p className="text-xs text-[#73796F]">
                          {item.artisanNameSnapshot} · Qty {item.quantity} · {item.fulfillmentStatus}
                        </p>
                      </div>
                      <span className="font-medium">{formatINR(item.lineTotalPaise)}</span>
                    </div>
                  ))}
                </div>

                <div className="pt-2 flex justify-end">
                  <Link
                    to={`/orders/${order._id}`}
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#164C3A] hover:text-[#B85C38]"
                  >
                    View Details, Tracking & Invoice <ArrowRight size={15} />
                  </Link>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </UserLayout>
  );
}

export default Orders;
