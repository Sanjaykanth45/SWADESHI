// Public Artisan Directory page backed by /api/v1/artisans.

import { useEffect, useState } from "react";
import { Search } from "lucide-react";

import MainLayout from "../../layouts/MainLayout";
import PageHeader from "../../components/common/PageHeader";
import ArtisanCard from "../../components/artisan/ArtisanCard";
import { ProductGridSkeleton, EmptyState, ErrorState } from "../../components/common/StateViews";
import { artisanService } from "../../services/artisanService";
import { getApiErrorMessage } from "../../services/api";
import { INDIAN_STATES } from "../../utils/formatters";

function MeetTheMaker() {
  const [artisans, setArtisans] = useState([]);
  const [q, setQ] = useState("");
  const [stateFilter, setStateFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadArtisans = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await artisanService.getArtisans({
        q: q.trim() || undefined,
        state: stateFilter !== "all" ? stateFilter : undefined,
        limit: 24,
      });
      setArtisans(res.data || []);
    } catch (err) {
      setError(getApiErrorMessage(err, "Unable to load artisans."));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(loadArtisans, 250);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q, stateFilter]);

  return (
    <MainLayout>
      <PageHeader
        eyebrow="VERIFIED ARTISAN NETWORK"
        title="Meet the Makers"
        subtitle="Explore independent craftspeople, master weavers, potters, and workshops across India."
        breadcrumbs={[{ label: "Artisans" }]}
      />

      <main className="max-w-7xl mx-auto px-5 sm:px-8 py-8">
        <div className="bg-white rounded-2xl border border-[#E8E5DC] p-4 mb-8 flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#73796F]" />
            <input
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search by artisan name or craft specialization..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#F8F6F0] text-sm focus:outline-none focus:ring-1 focus:ring-[#164C3A]"
            />
          </div>
          <select
            value={stateFilter}
            onChange={(e) => setStateFilter(e.target.value)}
            aria-label="Filter artisans by state"
            className="rounded-xl border border-[#E8E5DC] px-4 py-2.5 text-sm bg-white"
          >
            <option value="all">All States</option>
            {INDIAN_STATES.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
        </div>

        {loading ? (
          <ProductGridSkeleton count={3} />
        ) : error ? (
          <ErrorState message={error} onRetry={loadArtisans} />
        ) : artisans.length === 0 ? (
          <EmptyState
            title="No matching artisans found"
            description="Try clearing your search or selecting another Indian state."
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {artisans.map((artisan) => (
              <ArtisanCard key={artisan._id} artisan={artisan} />
            ))}
          </div>
        )}
      </main>
    </MainLayout>
  );
}

export default MeetTheMaker;
