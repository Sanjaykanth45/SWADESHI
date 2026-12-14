import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { MapPin, ArrowUpRight } from "lucide-react";
import MainLayout from "../../layouts/MainLayout";
import PageHeader from "../../components/common/PageHeader";
import Loader from "../../components/common/Loader";
import { artisanService } from "../../services/artisanService";
import { resolveMediaUrl } from "../../utils/formatters";

function Stories() {
  const [artisans, setArtisans] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    artisanService
      .getArtisans({ limit: 12 })
      .then((res) => setArtisans(res.data || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <MainLayout>
      <PageHeader
        eyebrow="CHRONICLES OF INDIAN CRAFT"
        title="Artisan Stories"
        subtitle="Read the personal journeys, workshop traditions, and living heritage of India's craftspeople."
        breadcrumbs={[{ label: "Stories" }]}
      />

      <main className="max-w-6xl mx-auto px-5 sm:px-8 py-10">
        {loading ? (
          <Loader label="Loading artisan stories..." />
        ) : (
          <div className="space-y-8">
            {artisans.map((artisan) => (
              <article
                key={artisan._id}
                className="bg-white rounded-3xl border border-[#E8E5DC] overflow-hidden grid grid-cols-1 md:grid-cols-12"
              >
                <div className="md:col-span-4 h-64 md:h-auto bg-[#F8F6F0]">
                  <img
                    src={resolveMediaUrl(artisan.profileImage?.url || artisan.coverImage?.url)}
                    alt={artisan.businessName}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="md:col-span-8 p-6 sm:p-8 flex flex-col justify-between gap-4">
                  <div className="space-y-2">
                    <div className="flex items-center gap-3 text-xs font-semibold uppercase tracking-wider text-[#B85C38]">
                      <span>{artisan.craftSpecialization}</span>
                      <span>•</span>
                      <span className="inline-flex items-center gap-1 text-[#73796F]">
                        <MapPin size={13} /> {artisan.state}
                      </span>
                    </div>
                    <h2 className="font-serif text-2xl font-semibold text-[#242A25]">
                      {artisan.businessName}
                    </h2>
                    <p className="text-sm sm:text-base text-[#73796F] leading-relaxed">
                      {artisan.story || artisan.bio}
                    </p>
                  </div>
                  <div className="flex items-center justify-between pt-3 border-t border-[#F0EDE4]">
                    <span className="text-xs text-[#73796F]">
                      {artisan.experienceYears || 5}+ years of craftsmanship
                    </span>
                    <Link
                      to={`/artisan-profile/${artisan.slug || artisan._id}`}
                      className="inline-flex items-center gap-1 text-sm font-semibold text-[#164C3A] hover:text-[#B85C38]"
                    >
                      Visit Studio <ArrowUpRight size={16} />
                    </Link>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </main>
    </MainLayout>
  );
}

export default Stories;
