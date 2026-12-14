import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Package,
  ClipboardList,
  IndianRupee,
  AlertTriangle,
  PlusCircle,
  ShieldCheck,
  Clock,
  CheckCircle2,
} from "lucide-react";

import ArtisanLayout from "../../layouts/ArtisanLayout";
import Loader from "../../components/common/Loader";
import { ErrorState } from "../../components/common/StateViews";
import { artisanService } from "../../services/artisanService";
import { getApiErrorMessage } from "../../services/api";
import { formatDate, formatINR } from "../../utils/formatters";

function ArtisanDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadDashboard = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await artisanService.getDashboard();
      setData(res);
    } catch (err) {
      setError(getApiErrorMessage(err, "Unable to load artisan dashboard."));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  if (loading) {
    return (
      <ArtisanLayout title="Artisan Dashboard">
        <Loader label="Loading your studio metrics..." />
      </ArtisanLayout>
    );
  }

  if (error || !data) {
    return (
      <ArtisanLayout title="Artisan Dashboard">
        <ErrorState message={error} onRetry={loadDashboard} />
      </ArtisanLayout>
    );
  }

  const { artisan, verification, stats, monthlySales = [], recentOrders = [], lowStockAlerts = [] } = data;
  const maxMonthlyRev = Math.max(1, ...monthlySales.map((m) => m.revenuePaise || 0));

  return (
    <ArtisanLayout
      title={`Welcome, ${artisan.businessName}`}
      subtitle={`${artisan.craftSpecialization} · ${artisan.state}`}
      actions={
        <Link
          to="/artisan/products/new"
          className="px-4 py-2.5 rounded-xl bg-[#164C3A] text-white text-sm font-semibold inline-flex items-center gap-2 hover:bg-[#103A2C]"
        >
          <PlusCircle size={17} /> Add Product
        </Link>
      }
    >
      <div className="space-y-8">
        {/* Verification Banner */}
        <div
          className={`rounded-2xl border p-4 flex flex-wrap items-center justify-between gap-4 ${
            artisan.verificationStatus === "approved"
              ? "bg-[#E8F0EB] border-[#164C3A]/20 text-[#164C3A]"
              : "bg-[#FFFDF5] border-[#D9A441]/40 text-[#5C440F]"
          }`}
        >
          <div className="flex items-center gap-3">
            {artisan.verificationStatus === "approved" ? (
              <CheckCircle2 size={22} />
            ) : (
              <ShieldCheck size={22} />
            )}
            <div className="text-sm">
              <strong className="capitalize">
                Verification Status: {(artisan.verificationStatus || "pending").replace(/_/g, " ")}
              </strong>
              <p className="text-xs opacity-85">
                {verification?.adminNotes ||
                  (artisan.verificationStatus === "approved"
                    ? "Your studio carries the Verified Artisan badge across Swadeshi."
                    : "Upload your identity or craft documents so an admin can verify your studio.")}
              </p>
            </div>
          </div>
          <Link
            to="/artisan/profile"
            className="px-4 py-2 rounded-xl bg-white border border-current/20 text-xs font-semibold"
          >
            Manage Studio & Docs
          </Link>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          <div className="bg-white rounded-2xl border border-[#E8E5DC] p-5 space-y-1">
            <div className="flex items-center justify-between text-[#73796F] text-xs font-semibold uppercase">
              <span>Products</span>
              <Package size={18} className="text-[#164C3A]" />
            </div>
            <strong className="font-serif text-3xl text-[#242A25] block">{stats.totalProducts}</strong>
            <p className="text-xs text-[#73796F]">
              {stats.activeProducts} live · {stats.pendingProducts} pending
            </p>
          </div>

          <div className="bg-white rounded-2xl border border-[#E8E5DC] p-5 space-y-1">
            <div className="flex items-center justify-between text-[#73796F] text-xs font-semibold uppercase">
              <span>Orders</span>
              <ClipboardList size={18} className="text-[#B85C38]" />
            </div>
            <strong className="font-serif text-3xl text-[#242A25] block">{stats.totalOrders}</strong>
            <p className="text-xs text-[#73796F]">
              {stats.pendingOrders} active · {stats.completedOrders} completed
            </p>
          </div>

          <div className="bg-white rounded-2xl border border-[#E8E5DC] p-5 space-y-1">
            <div className="flex items-center justify-between text-[#73796F] text-xs font-semibold uppercase">
              <span>Gross Sales</span>
              <IndianRupee size={18} className="text-[#164C3A]" />
            </div>
            <strong className="font-serif text-3xl text-[#164C3A] block">
              {formatINR(stats.grossRevenuePaise)}
            </strong>
            <p className="text-xs text-[#73796F]">Before platform commission</p>
          </div>

          <div className="bg-white rounded-2xl border border-[#E8E5DC] p-5 space-y-1">
            <div className="flex items-center justify-between text-[#73796F] text-xs font-semibold uppercase">
              <span>Net Earnings</span>
              <IndianRupee size={18} className="text-[#D9A441]" />
            </div>
            <strong className="font-serif text-3xl text-[#242A25] block">
              {formatINR(stats.netEarningsPaise)}
            </strong>
            <Link to="/artisan/earnings" className="text-xs font-semibold text-[#164C3A] hover:underline">
              View settlements →
            </Link>
          </div>
        </div>

        {/* Monthly Sales Chart + Low Stock Alerts */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 bg-white rounded-2xl border border-[#E8E5DC] p-6">
            <h2 className="font-serif text-xl font-semibold mb-4">Monthly Sales Overview</h2>
            {monthlySales.length === 0 ? (
              <p className="text-sm text-[#73796F] py-10 text-center">
                Monthly sales bars will populate as orders arrive.
              </p>
            ) : (
              <div className="flex items-end gap-4 h-52 pt-4">
                {monthlySales.map((m) => {
                  const pct = Math.max(8, Math.round((m.revenuePaise / maxMonthlyRev) * 100));
                  return (
                    <div key={m.label} className="flex-1 flex flex-col items-center gap-2 h-full justify-end">
                      <span className="text-[11px] font-semibold text-[#164C3A]">
                        {formatINR(m.revenuePaise)}
                      </span>
                      <div
                        className="w-full max-w-[44px] rounded-t-xl bg-[#164C3A] transition-all"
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
            <h2 className="font-serif text-xl font-semibold mb-4 flex items-center gap-2">
              <AlertTriangle size={18} className="text-[#B85C38]" /> Low Stock Alerts
            </h2>
            {lowStockAlerts.length === 0 ? (
              <p className="text-sm text-[#73796F]">All active products have healthy stock levels.</p>
            ) : (
              <ul className="space-y-3">
                {lowStockAlerts.map((p) => (
                  <li
                    key={p._id}
                    className="flex items-center justify-between p-3 rounded-xl bg-[#FFF5F2] text-sm"
                  >
                    <span className="font-medium truncate pr-3">{p.title}</span>
                    <span className="font-bold text-[#B85C38] shrink-0">{p.stock} left</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        {/* Recent Orders */}
        <div className="bg-white rounded-2xl border border-[#E8E5DC] p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-serif text-xl font-semibold">Recent Orders</h2>
            <Link to="/artisan/orders" className="text-xs font-semibold text-[#164C3A] hover:underline">
              Manage All Orders →
            </Link>
          </div>
          {recentOrders.length === 0 ? (
            <p className="text-sm text-[#73796F] flex items-center gap-2">
              <Clock size={16} /> No orders received yet.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead>
                  <tr className="border-b border-[#E8E5DC] text-xs uppercase text-[#73796F]">
                    <th className="py-2.5 pr-4">Order</th>
                    <th className="py-2.5 pr-4">Customer / State</th>
                    <th className="py-2.5 pr-4">Items</th>
                    <th className="py-2.5 pr-4">Status</th>
                    <th className="py-2.5 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F0EDE4]">
                  {recentOrders.map((o) => (
                    <tr key={o._id}>
                      <td className="py-3 pr-4 font-semibold">
                        {o.orderNumber}
                        <span className="block text-xs font-normal text-[#73796F]">
                          {formatDate(o.createdAt)}
                        </span>
                      </td>
                      <td className="py-3 pr-4">
                        {o.customerName}
                        <span className="block text-xs text-[#73796F]">{o.destinationState}</span>
                      </td>
                      <td className="py-3 pr-4">{o.items.length} item(s)</td>
                      <td className="py-3 pr-4">
                        <span className="px-2.5 py-1 rounded-full bg-[#E8F0EB] text-[#164C3A] text-xs font-semibold">
                          {o.items[0]?.fulfillmentStatus || "Pending"}
                        </span>
                      </td>
                      <td className="py-3 text-right font-semibold text-[#164C3A]">
                        {formatINR(o.artisanSubtotalPaise)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </ArtisanLayout>
  );
}

export default ArtisanDashboard;
