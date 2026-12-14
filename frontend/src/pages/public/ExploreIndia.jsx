// Explore India by craft region & state, combining interactive map with live MongoDB state metrics.

import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { MapPin, ArrowUpRight } from "lucide-react";

import MainLayout from "../../layouts/MainLayout";
import PageHeader from "../../components/common/PageHeader";
import SwadeshiMap from "../../components/map/SwadeshiMap";
import Loader from "../../components/common/Loader";
import { artisanService } from "../../services/artisanService";
import { resolveMediaUrl } from "../../utils/formatters";

function ExploreIndia() {
  const [regions, setRegions] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    artisanService
      .getRegionalSummary()
      .then((res) => setRegions(res || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <MainLayout>
      <PageHeader
        eyebrow="REGIONAL HERITAGE"
        title="Explore Crafts Across India"
        subtitle="Discover living craft clusters from Kanchipuram silks to Jaipur blue pottery, Kutch embroidery, and Bankura Dokra."
        breadcrumbs={[{ label: "Explore India" }]}
      />

      <section className="max-w-7xl mx-auto px-5 sm:px-8 py-10">
        <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#242A25] mb-6">
          Active Craft Regions in Our Marketplace
        </h2>

        {loading ? (
          <Loader label="Loading craft regions..." />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 mb-12">
            {regions.map((region) => (
              <Link
                key={region.state}
                to={`/discover?state=${encodeURIComponent(region.state)}`}
                className="group bg-white rounded-2xl border border-[#E8E5DC] overflow-hidden hover:shadow-lg transition-all flex flex-col"
              >
                <div className="h-44 bg-[#F8F6F0] overflow-hidden relative">
                  <img
                    src={resolveMediaUrl(region.sampleImage)}
                    alt={`${region.state} crafts`}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                  <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between text-white">
                    <span className="font-serif text-xl font-semibold flex items-center gap-1.5">
                      <MapPin size={16} className="text-[#D9A441]" /> {region.state}
                    </span>
                    <ArrowUpRight size={18} />
                  </div>
                </div>
                <div className="p-4 flex items-center justify-between text-sm text-[#73796F]">
                  <span>{region.productCount} crafts available</span>
                  <span>{region.artisanCount} verified studio(s)</span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      <SwadeshiMap />
    </MainLayout>
  );
}

export default ExploreIndia;
