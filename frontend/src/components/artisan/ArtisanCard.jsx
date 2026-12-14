// Reusable ArtisanCard for showcasing verified Indian makers.

import { Link } from "react-router-dom";
import { ArrowUpRight, BadgeCheck, MapPin, Star } from "lucide-react";
import { resolveMediaUrl } from "../../utils/formatters";

function ArtisanCard({ artisan }) {
  if (!artisan) return null;
  const slugOrId = artisan.slug || artisan._id;
  const imageUrl = resolveMediaUrl(artisan.profileImage?.url || artisan.coverImage?.url);

  return (
    <article className="group bg-white rounded-2xl border border-[#E8E5DC] overflow-hidden flex flex-col transition-all duration-300 hover:-translate-y-1 hover:shadow-xl">
      <div className="relative h-56 bg-[#F8F6F0] overflow-hidden">
        <img
          src={imageUrl}
          alt={artisan.businessName}
          loading="lazy"
          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
        {artisan.verificationStatus === "approved" && (
          <span className="absolute top-3 left-3 inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-white/95 text-[#164C3A]">
            <BadgeCheck size={14} /> Verified Artisan
          </span>
        )}
        <div className="absolute bottom-3 left-3 right-3 text-white flex items-center justify-between text-xs">
          <span className="inline-flex items-center gap-1 font-medium">
            <MapPin size={13} className="text-[#D9A441]" />
            {artisan.district ? `${artisan.district}, ` : ""}
            {artisan.state}
          </span>
          <span>{artisan.experienceYears || 5}+ yrs craft</span>
        </div>
      </div>

      <div className="p-5 flex-1 flex flex-col gap-2">
        <span className="text-xs font-semibold uppercase tracking-wider text-[#B85C38]">
          {artisan.craftSpecialization}
        </span>
        <h3 className="font-serif text-xl font-semibold text-[#242A25]">
          {artisan.businessName}
        </h3>
        <p className="text-sm text-[#73796F] line-clamp-2">
          {artisan.tagline || artisan.bio || "Preserving traditional Indian craftsmanship."}
        </p>

        <div className="mt-auto pt-4 flex items-center justify-between border-t border-[#F0EDE4]">
          <div className="flex items-center gap-1 text-xs font-medium text-[#242A25]">
            <Star size={14} className="text-[#D9A441]" fill="#D9A441" />
            <span>{Number(artisan.ratingAverage || 0).toFixed(1)}</span>
            <span className="text-[#73796F]">({artisan.ratingCount || 0} reviews)</span>
          </div>

          <Link
            to={`/artisan-profile/${slugOrId}`}
            className="inline-flex items-center gap-1 text-sm font-semibold text-[#164C3A] hover:text-[#B85C38] transition-colors"
          >
            View Studio <ArrowUpRight size={16} />
          </Link>
        </div>
      </div>
    </article>
  );
}

export default ArtisanCard;
