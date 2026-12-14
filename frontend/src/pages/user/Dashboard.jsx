import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Package, Heart, MapPin, ShoppingBag, ArrowRight } from "lucide-react";

import UserLayout from "../../layouts/UserLayout";
import Loader from "../../components/common/Loader";
import { useAuth } from "../../hooks/useAuth";
import { useWishlist } from "../../hooks/useWishlist";
import { useCart } from "../../hooks/useCart";
import { orderService } from "../../services/orderService";
import { formatDate, formatINR } from "../../utils/formatters";

function UserDashboard() {
  const { user } = useAuth();
  const { wishlistCount } = useWishlist();
  const { cartCount } = useCart();
  const [recentOrders, setRecentOrders] = useState([]);
  const [addressCount, setAddressCount] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([orderService.getMyOrders({ limit: 5 }), orderService.getAddresses()])
      .then(([ordersRes, addresses]) => {
        setRecentOrders(ordersRes.data || []);
        setAddressCount((addresses || []).length);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <UserLayout
      title={`Namaste, ${user?.fullName || "Customer"}`}
      subtitle="Manage your orders, wishlist, saved artisans, and account settings."
      breadcrumbs={[{ label: "Overview" }]}
    >
      {loading ? (
        <Loader label="Loading account overview..." />
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <Link to="/orders" className="bg-white rounded-2xl border border-[#E8E5DC] p-5 hover:shadow-md transition-shadow">
              <Package size={20} className="text-[#164C3A] mb-2" />
              <strong className="text-2xl font-serif block">{recentOrders.length}</strong>
              <span className="text-xs text-[#73796F]">Recent Orders</span>
            </Link>
            <Link to="/wishlist" className="bg-white rounded-2xl border border-[#E8E5DC] p-5 hover:shadow-md transition-shadow">
              <Heart size={20} className="text-[#B85C38] mb-2" />
              <strong className="text-2xl font-serif block">{wishlistCount}</strong>
              <span className="text-xs text-[#73796F]">Saved in Wishlist</span>
            </Link>
            <Link to="/cart" className="bg-white rounded-2xl border border-[#E8E5DC] p-5 hover:shadow-md transition-shadow">
              <ShoppingBag size={20} className="text-[#D9A441] mb-2" />
              <strong className="text-2xl font-serif block">{cartCount}</strong>
              <span className="text-xs text-[#73796F]">Items in Cart</span>
            </Link>
            <Link to="/addresses" className="bg-white rounded-2xl border border-[#E8E5DC] p-5 hover:shadow-md transition-shadow">
              <MapPin size={20} className="text-[#164C3A] mb-2" />
              <strong className="text-2xl font-serif block">{addressCount}</strong>
              <span className="text-xs text-[#73796F]">Saved Addresses</span>
            </Link>
          </div>

          <div className="bg-white rounded-2xl border border-[#E8E5DC] p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-serif text-xl font-semibold">Recent Orders</h2>
              <Link to="/orders" className="text-xs font-semibold text-[#164C3A] inline-flex items-center gap-1">
                View All <ArrowRight size={14} />
              </Link>
            </div>
            {recentOrders.length === 0 ? (
              <p className="text-sm text-[#73796F]">You haven&apos;t placed an order yet.</p>
            ) : (
              <div className="divide-y divide-[#F0EDE4]">
                {recentOrders.map((order) => (
                  <Link
                    key={order._id}
                    to={`/orders/${order._id}`}
                    className="py-3 flex items-center justify-between gap-4 hover:bg-[#F8F6F0]/60 px-2 rounded-lg"
                  >
                    <div>
                      <strong className="text-sm block">{order.orderNumber}</strong>
                      <span className="text-xs text-[#73796F]">{formatDate(order.createdAt)}</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-[#E8F0EB] text-[#164C3A]">
                        {order.orderStatus}
                      </span>
                      <strong className="text-sm">{formatINR(order.totalPaise)}</strong>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </UserLayout>
  );
}

export default UserDashboard;
