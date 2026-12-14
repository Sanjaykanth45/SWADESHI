import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Users, Store, Package, ClipboardList, IndianRupee, ShieldAlert, ArrowRight } from "lucide-react";

import AdminLayout from "../../layouts/AdminLayout";
import Loader from "../../components/common/Loader";
import { ErrorState } from "../../components/common/StateViews";
import { adminService } from "../../services/adminService";
import { getApiErrorMessage } from "../../services/api";
import { formatDate, formatINR } from "../../utils/formatters";

function AdminDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadDashboard = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await adminService.getDashboard();
      setData(res);
    } catch (err) {
      setError(getApiErrorMessage(err, "Unable to load admin dashboard."));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  if (loading) {
    return (
      <AdminLayout title="Admin Control Panel">
        <Loader label="Aggregating live marketplace metrics..." />
      </AdminLayout>
    );
  }

  if (error || !data) {
    return (
      <AdminLayout title="Admin Control Panel">
        <ErrorState message={error} onRetry={loadDashboard} />
      </AdminLayout>
    );
  }

  const { stats, monthlyRevenue = [], recentOrders = [], recentRegistrations = [], recentActivity = [] } = data;
  const maxSales = Math.max(1, ...monthlyRevenue.map((m) => m.salesPaise || 0));

  return (
    <AdminLayout
      title="Marketplace Overview"
      subtitle="Live MongoDB operational telemetry across customers, artisans, products, and orders."
    >
      <div className="space-y-8">
        {/* Pending Moderation Alerts */}
        {(stats.pendingArtisanApprovals > 0 || stats.pendingProducts > 0) && (
          <div className="bg-[#FFFDF5] border border-[#D9A441]/50 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3 text-sm text-[#5C440F]">
              <ShieldAlert size={20} className="text-[#B85C38]" />
              <span>
                Action needed: <strong>{stats.pendingArtisanApprovals}</strong> artisan verification(s) and{" "}
                <strong>{stats.pendingProducts}</strong> product(s) awaiting moderation.
              </span>
            </div>
            <div className="flex gap-2">
              <Link to="/admin/verifications" className="px-3.5 py-2 rounded-xl bg-[#164C3A] text-white text-xs font-semibold">
                Review Verifications
              </Link>
              <Link to="/admin/products" className="px-3.5 py-2 rounded-xl border border-[#164C3A] text-[#164C3A] text-xs font-semibold">
                Moderate Products
              </Link>
            </div>
          </div>
        )}

        {/* KPI Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          <div className="bg-white rounded-2xl border border-[#E8E5DC] p-5">
            <div className="flex justify-between text-xs uppercase text-[#73796F] font-semibold">
              <span>Customers & Artisans</span>
              <Users size={18} className="text-[#164C3A]" />
            </div>
            <strong className="font-serif text-3xl block mt-1">
              {stats.totalCustomers} / {stats.totalArtisans}
            </strong>
            <span className="text-xs text-[#73796F]">
              {stats.pendingArtisanApprovals} artisan approvals pending
            </span>
          </div>

          <div className="bg-white rounded-2xl border border-[#E8E5DC] p-5">
            <div className="flex justify-between text-xs uppercase text-[#73796F] font-semibold">
              <span>Products Catalog</span>
              <Package size={18} className="text-[#B85C38]" />
            </div>
            <strong className="font-serif text-3xl block mt-1">{stats.totalProducts}</strong>
            <span className="text-xs text-[#73796F]">{stats.pendingProducts} pending review</span>
          </div>

          <div className="bg-white rounded-2xl border border-[#E8E5DC] p-5">
            <div className="flex justify-between text-xs uppercase text-[#73796F] font-semibold">
              <span>Total Sales (GMV)</span>
              <ClipboardList size={18} className="text-[#164C3A]" />
            </div>
            <strong className="font-serif text-3xl text-[#164C3A] block mt-1">
              {formatINR(stats.totalSalesPaise)}
            </strong>
            <span className="text-xs text-[#73796F]">{stats.totalOrders} total orders</span>
          </div>

          <div className="bg-white rounded-2xl border border-[#E8E5DC] p-5">
            <div className="flex justify-between text-xs uppercase text-[#73796F] font-semibold">
              <span>Platform Revenue</span>
              <IndianRupee size={18} className="text-[#D9A441]" />
            </div>
            <strong className="font-serif text-3xl block mt-1">
              {formatINR(stats.platformRevenuePaise)}
            </strong>
            <span className="text-xs text-[#B85C38]">
              Refunds: {formatINR(stats.totalRefundsPaise)}
            </span>
          </div>
        </div>

        {/* Monthly Revenue Chart + Recent Activity */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 bg-white rounded-2xl border border-[#E8E5DC] p-6">
            <h2 className="font-serif text-xl font-semibold mb-4">Monthly Sales Revenue</h2>
            {monthlyRevenue.length === 0 ? (
              <p className="text-sm text-[#73796F] py-10 text-center">No order revenue recorded yet.</p>
            ) : (
              <div className="flex items-end gap-4 h-52 pt-4">
                {monthlyRevenue.map((m) => {
                  const pct = Math.max(8, Math.round((m.salesPaise / maxSales) * 100));
                  return (
                    <div key={m.label} className="flex-1 flex flex-col items-center gap-2 h-full justify-end">
                      <span className="text-[11px] font-semibold text-[#164C3A]">
                        {formatINR(m.salesPaise)}
                      </span>
                      <div
                        className="w-full max-w-[44px] rounded-t-xl bg-[#164C3A]"
                        style={{ height: `${pct}%` }}
                      />
                      <span className="text-xs text-[#73796F]">{m.label}</span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="lg:col-span-5 bg-white rounded-2xl border border-[#E8E5DC] p-6">
            <h2 className="font-serif text-xl font-semibold mb-4">Recent Audit Activity</h2>
            <ul className="space-y-3 max-h-60 overflow-y-auto pr-1">
              {recentActivity.map((log) => (
                <li key={log._id} className="text-xs border-b border-[#F0EDE4] pb-2">
                  <strong className="text-[#164C3A] block">{log.action}</strong>
                  <span className="text-[#242A25]">{log.summary}</span>
                  <span className="text-[#73796F] block">{formatDate(log.createdAt)}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Recent Orders & Registrations */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-2xl border border-[#E8E5DC] p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-serif text-xl font-semibold">Recent Orders</h2>
              <Link to="/admin/orders" className="text-xs font-semibold text-[#164C3A] inline-flex items-center gap-1">
                All Orders <ArrowRight size={13} />
              </Link>
            </div>
            <div className="space-y-3">
              {recentOrders.map((o) => (
                <div key={o._id} className="flex items-center justify-between text-sm border-b border-[#F0EDE4] pb-2.5">
                  <div>
                    <strong className="block">{o.orderNumber}</strong>
                    <span className="text-xs text-[#73796F]">{o.user?.fullName || "Customer"}</span>
                  </div>
                  <div className="text-right">
                    <strong className="text-[#164C3A] block">{formatINR(o.totalPaise)}</strong>
                    <span className="text-xs text-[#73796F]">{o.orderStatus}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-[#E8E5DC] p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-serif text-xl font-semibold">Recent Registrations</h2>
              <Link to="/admin/users" className="text-xs font-semibold text-[#164C3A] inline-flex items-center gap-1">
                All Users <ArrowRight size={13} />
              </Link>
            </div>
            <div className="space-y-3">
              {recentRegistrations.map((u) => (
                <div key={u._id} className="flex items-center justify-between text-sm border-b border-[#F0EDE4] pb-2.5">
                  <div>
                    <strong className="block">{u.fullName}</strong>
                    <span className="text-xs text-[#73796F]">{u.email}</span>
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold capitalize bg-[#E8F0EB] text-[#164C3A]">
                    {u.accountType}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}

export default AdminDashboard;
