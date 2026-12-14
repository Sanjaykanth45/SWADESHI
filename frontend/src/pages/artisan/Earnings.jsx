import { useEffect, useState } from "react";
import { IndianRupee } from "lucide-react";
import ArtisanLayout from "../../layouts/ArtisanLayout";
import Loader from "../../components/common/Loader";
import { ErrorState } from "../../components/common/StateViews";
import { artisanService } from "../../services/artisanService";
import { getApiErrorMessage } from "../../services/api";
import { formatDate, formatINR } from "../../utils/formatters";

function ArtisanEarnings() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    artisanService
      .getMyEarnings()
      .then((res) => setData(res))
      .catch((err) => setError(getApiErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <ArtisanLayout title="Earnings & Settlements">
        <Loader label="Calculating studio earnings..." />
      </ArtisanLayout>
    );
  }

  if (error || !data) {
    return (
      <ArtisanLayout title="Earnings & Settlements">
        <ErrorState message={error} />
      </ArtisanLayout>
    );
  }

  return (
    <ArtisanLayout
      title="Earnings & Payouts"
      subtitle={`Platform commission rate: ${data.commissionRatePercent}% · Admin-managed settlements`}
    >
      <div className="space-y-8">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          <div className="bg-white rounded-2xl border border-[#E8E5DC] p-5">
            <span className="text-xs uppercase font-semibold text-[#73796F]">Gross Sales</span>
            <strong className="font-serif text-2xl text-[#242A25] block mt-1">
              {formatINR(data.grossSalesPaise)}
            </strong>
          </div>
          <div className="bg-white rounded-2xl border border-[#E8E5DC] p-5">
            <span className="text-xs uppercase font-semibold text-[#73796F]">
              Platform Commission
            </span>
            <strong className="font-serif text-2xl text-[#B85C38] block mt-1">
              -{formatINR(data.platformCommissionPaise)}
            </strong>
          </div>
          <div className="bg-white rounded-2xl border border-[#E8E5DC] p-5">
            <span className="text-xs uppercase font-semibold text-[#73796F]">
              Refund Adjustments
            </span>
            <strong className="font-serif text-2xl text-[#B85C38] block mt-1">
              -{formatINR(data.refundAdjustmentsPaise)}
            </strong>
          </div>
          <div className="bg-white rounded-2xl border border-[#E8E5DC] p-5">
            <span className="text-xs uppercase font-semibold text-[#73796F]">Net Earnings</span>
            <strong className="font-serif text-2xl text-[#164C3A] block mt-1">
              {formatINR(data.netEarningsPaise)}
            </strong>
          </div>
          <div className="bg-white rounded-2xl border border-[#E8E5DC] p-5">
            <span className="text-xs uppercase font-semibold text-[#73796F]">
              Pending Settlement
            </span>
            <strong className="font-serif text-2xl text-[#D9A441] block mt-1">
              {formatINR(data.pendingSettlementPaise)}
            </strong>
          </div>
          <div className="bg-white rounded-2xl border border-[#E8E5DC] p-5">
            <span className="text-xs uppercase font-semibold text-[#73796F]">
              Completed Settlements
            </span>
            <strong className="font-serif text-2xl text-[#164C3A] block mt-1">
              {formatINR(data.completedSettlementPaise)}
            </strong>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-[#E8E5DC] p-6">
          <h2 className="font-serif text-xl font-semibold mb-4 flex items-center gap-2">
            <IndianRupee size={18} className="text-[#164C3A]" /> Payout History
          </h2>
          {data.payoutHistory.length === 0 ? (
            <p className="text-sm text-[#73796F]">
              No payout batches have been initiated by administration yet. Payouts are scheduled after order delivery verification.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead>
                  <tr className="border-b border-[#E8E5DC] text-xs uppercase text-[#73796F]">
                    <th className="py-2.5 pr-4">Payout #</th>
                    <th className="py-2.5 pr-4">Date</th>
                    <th className="py-2.5 pr-4">Net Amount</th>
                    <th className="py-2.5 pr-4">Status</th>
                    <th className="py-2.5">Reference</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F0EDE4]">
                  {data.payoutHistory.map((p) => (
                    <tr key={p._id}>
                      <td className="py-3 pr-4 font-semibold">{p.payoutNumber}</td>
                      <td className="py-3 pr-4 text-[#73796F]">{formatDate(p.createdAt)}</td>
                      <td className="py-3 pr-4 font-semibold text-[#164C3A]">
                        {formatINR(p.netEarningsPaise)}
                      </td>
                      <td className="py-3 pr-4 capitalize">{p.status}</td>
                      <td className="py-3 text-xs text-[#73796F]">
                        {p.payoutReference || "Pending settlement reference"}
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

export default ArtisanEarnings;
