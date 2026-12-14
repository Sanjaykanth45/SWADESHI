import { useEffect, useState } from "react";
import { Download } from "lucide-react";

import AdminLayout from "../../layouts/AdminLayout";
import Loader from "../../components/common/Loader";
import { adminService } from "../../services/adminService";
import { getApiErrorMessage } from "../../services/api";
import { useToast } from "../../hooks/useToast";
import { formatINR } from "../../utils/formatters";

function AdminReports() {
  const { showToast } = useToast();
  const [granularity, setGranularity] = useState("monthly");
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadReports = async () => {
    setLoading(true);
    try {
      const res = await adminService.getReports(granularity);
      setReport(res);
    } catch (err) {
      showToast(getApiErrorMessage(err), "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReports();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [granularity]);

  const handleExportCsv = async () => {
    try {
      const blob = await adminService.exportOrdersCsv();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "swadeshi-orders-report.csv";
      a.click();
      URL.revokeObjectURL(url);
      showToast("Orders CSV exported!");
    } catch (err) {
      showToast(getApiErrorMessage(err), "error");
    }
  };

  return (
    <AdminLayout
      title="Reports & Analytics"
      subtitle="Aggregated sales trends, top artisans, top products, and CSV exports."
      actions={
        <div className="flex items-center gap-3">
          <select
            value={granularity}
            onChange={(e) => setGranularity(e.target.value)}
            className="rounded-xl border border-[#E8E5DC] px-3.5 py-2 text-sm bg-white"
          >
            <option value="daily">Daily Sales</option>
            <option value="monthly">Monthly Sales</option>
            <option value="yearly">Yearly Sales</option>
          </select>
          <button
            type="button"
            onClick={handleExportCsv}
            className="px-4 py-2 rounded-xl bg-[#164C3A] text-white text-sm font-semibold inline-flex items-center gap-2"
          >
            <Download size={15} /> Export Orders CSV
          </button>
        </div>
      }
    >
      {loading || !report ? (
        <Loader />
      ) : (
        <div className="space-y-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white rounded-2xl border border-[#E8E5DC] p-6">
              <h2 className="font-serif text-xl font-semibold mb-4 capitalize">
                {granularity} Sales Breakdown
              </h2>
              <div className="space-y-2.5 text-sm">
                {report.salesSeries.map((row) => (
                  <div key={row.period} className="flex justify-between border-b border-[#F0EDE4] pb-2">
                    <span className="font-medium">{row.period}</span>
                    <span>
                      {row.ordersCount} order(s) ·{" "}
                      <strong className="text-[#164C3A]">{formatINR(row.revenuePaise)}</strong>
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-[#E8E5DC] p-6">
              <h2 className="font-serif text-xl font-semibold mb-4">Order Status Distribution</h2>
              <div className="space-y-2.5 text-sm">
                {report.orderStatusDistribution.map((s) => (
                  <div key={s.status} className="flex justify-between border-b border-[#F0EDE4] pb-2">
                    <span>{s.status}</span>
                    <strong className="text-[#164C3A]">{s.count}</strong>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white rounded-2xl border border-[#E8E5DC] p-6">
              <h2 className="font-serif text-xl font-semibold mb-4">Top-Selling Products</h2>
              <div className="space-y-2.5 text-sm">
                {report.topProducts.map((p) => (
                  <div key={p._id} className="flex justify-between border-b border-[#F0EDE4] pb-2">
                    <span className="truncate pr-3">{p.title}</span>
                    <strong className="shrink-0 text-[#164C3A]">{p.soldCount} sold</strong>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-[#E8E5DC] p-6">
              <h2 className="font-serif text-xl font-semibold mb-4">Top-Performing Artisans</h2>
              <div className="space-y-2.5 text-sm">
                {report.topArtisans.map((a) => (
                  <div key={a._id} className="flex justify-between border-b border-[#F0EDE4] pb-2">
                    <span className="truncate pr-3">{a.artisanName}</span>
                    <strong className="shrink-0 text-[#164C3A]">
                      {formatINR(a.grossSalesPaise)} ({a.unitsSold} units)
                    </strong>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}

export default AdminReports;
