// Public Artisan Studio Profile page with biography, story, products, reviews, save artisan & enquiry form.

import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { BadgeCheck, Bookmark, MapPin, Star, Send } from "lucide-react";

import MainLayout from "../../layouts/MainLayout";
import Breadcrumbs from "../../components/common/Breadcrumbs";
import Loader from "../../components/common/Loader";
import ProductCard from "../../components/product/ProductCard";
import { ErrorState } from "../../components/common/StateViews";
import { artisanService } from "../../services/artisanService";
import { userService } from "../../services/userService";
import { aiService } from "../../services/aiService";
import { getApiErrorMessage } from "../../services/api";
import { useAuth } from "../../hooks/useAuth";
import { useToast } from "../../hooks/useToast";
import { formatDate, resolveMediaUrl } from "../../utils/formatters";

function ArtisanDetails() {
  const { id } = useParams();
  const { isLoggedIn, user } = useAuth();
  const { showToast } = useToast();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [isSaved, setIsSaved] = useState(false);

  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [sendingEnquiry, setSendingEnquiry] = useState(false);

  const loadArtisan = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await artisanService.getArtisanByIdOrSlug(id);
      setData(res);
      if (isLoggedIn && user?.savedArtisans && res.artisan) {
        setIsSaved(
          user.savedArtisans.some((a) => String(a._id || a) === String(res.artisan._id))
        );
      }
    } catch (err) {
      setError(getApiErrorMessage(err, "Artisan studio not found."));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadArtisan();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const handleToggleSave = async () => {
    if (!isLoggedIn) {
      showToast("Please sign in to save your favourite artisans.", "info");
      return;
    }
    try {
      const res = await userService.toggleSavedArtisan(data.artisan._id);
      setIsSaved(Boolean(res.saved));
      showToast(res.saved ? "Artisan saved to your profile!" : "Removed from saved artisans.", "info");
    } catch (err) {
      showToast(getApiErrorMessage(err), "error");
    }
  };

  const handleEnquiry = async (e) => {
    e.preventDefault();
    setSendingEnquiry(true);
    try {
      await aiService.submitEnquiry({
        artisanId: data.artisan._id,
        name: user?.fullName || "Marketplace Visitor",
        email: user?.email || "visitor@swadeshi.in",
        subject,
        message,
      });
      showToast("Enquiry sent to the artisan studio!");
      setSubject("");
      setMessage("");
    } catch (err) {
      showToast(getApiErrorMessage(err, "Unable to send enquiry."), "error");
    } finally {
      setSendingEnquiry(false);
    }
  };

  if (loading) {
    return (
      <MainLayout>
        <Loader label="Opening artisan studio..." />
      </MainLayout>
    );
  }

  if (error || !data?.artisan) {
    return (
      <MainLayout>
        <div className="max-w-4xl mx-auto px-5 py-14">
          <ErrorState message={error || "Artisan not found."} onRetry={loadArtisan} />
        </div>
      </MainLayout>
    );
  }

  const { artisan, products = [], reviews = [] } = data;

  return (
    <MainLayout>
      <div className="max-w-7xl mx-auto px-5 sm:px-8 py-8">
        <Breadcrumbs
          items={[
            { label: "Artisans", to: "/artisans" },
            { label: artisan.businessName },
          ]}
        />

        {/* Cover & Header */}
        <div className="bg-white rounded-3xl border border-[#E8E5DC] overflow-hidden mb-10">
          <div className="h-56 sm:h-72 bg-[#164C3A] relative">
            <img
              src={resolveMediaUrl(artisan.coverImage?.url || artisan.profileImage?.url)}
              alt={`${artisan.businessName} studio`}
              className="w-full h-full object-cover opacity-85"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/20 to-transparent" />
          </div>

          <div className="p-6 sm:p-8 flex flex-col md:flex-row md:items-end justify-between gap-6 -mt-12 relative z-10">
            <div className="flex flex-col sm:flex-row sm:items-end gap-5">
              <img
                src={resolveMediaUrl(artisan.profileImage?.url)}
                alt={artisan.businessName}
                className="w-24 h-24 sm:w-28 sm:h-28 rounded-2xl object-cover border-4 border-white shadow-lg bg-white"
              />
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  {artisan.verificationStatus === "approved" && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#E8F0EB] text-[#164C3A] text-xs font-semibold">
                      <BadgeCheck size={14} /> Verified Artisan
                    </span>
                  )}
                  <span className="text-xs font-semibold uppercase tracking-wider text-[#B85C38]">
                    {artisan.craftSpecialization}
                  </span>
                </div>
                <h1 className="font-serif text-3xl font-semibold text-[#242A25]">
                  {artisan.businessName}
                </h1>
                <div className="flex flex-wrap items-center gap-4 text-sm text-[#73796F]">
                  <span className="inline-flex items-center gap-1">
                    <MapPin size={15} /> {artisan.district ? `${artisan.district}, ` : ""}
                    {artisan.state}
                  </span>
                  <span>{artisan.experienceYears || 5}+ years experience</span>
                  <span className="inline-flex items-center gap-1 text-[#242A25] font-medium">
                    <Star size={15} className="text-[#D9A441]" fill="#D9A441" />
                    {Number(artisan.ratingAverage || 0).toFixed(1)} ({artisan.ratingCount || 0})
                  </span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={handleToggleSave}
              className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold border transition-colors ${
                isSaved
                  ? "bg-[#164C3A] text-white border-[#164C3A]"
                  : "bg-white text-[#164C3A] border-[#164C3A] hover:bg-[#E8F0EB]"
              }`}
            >
              <Bookmark size={16} fill={isSaved ? "currentColor" : "none"} />
              {isSaved ? "Saved Artisan" : "Save Artisan"}
            </button>
          </div>

          <div className="px-6 sm:px-8 pb-8 pt-2 grid grid-cols-1 lg:grid-cols-12 gap-8 border-t border-[#F0EDE4]">
            <div className="lg:col-span-7 space-y-3 pt-4">
              <h2 className="font-serif text-xl font-semibold text-[#242A25]">
                Craft Story & Heritage
              </h2>
              <p className="text-sm sm:text-base text-[#73796F] leading-relaxed">
                {artisan.story || artisan.bio || "Preserving India's living craft traditions."}
              </p>
            </div>

            <form onSubmit={handleEnquiry} className="lg:col-span-5 bg-[#F8F6F0] rounded-2xl p-5 space-y-3 mt-4">
              <h3 className="font-serif text-lg font-semibold text-[#242A25]">
                Send Studio Enquiry
              </h3>
              <input
                type="text"
                required
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Subject (e.g. Custom sizing or bulk craft order)"
                className="w-full rounded-xl border border-[#E8E5DC] bg-white px-3.5 py-2.5 text-sm"
              />
              <textarea
                rows={3}
                required
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Write your message to this artisan..."
                className="w-full rounded-xl border border-[#E8E5DC] bg-white px-3.5 py-2.5 text-sm"
              />
              <button
                type="submit"
                disabled={sendingEnquiry}
                className="w-full py-2.5 rounded-xl bg-[#164C3A] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 hover:bg-[#103A2C]"
              >
                <Send size={15} />
                {sendingEnquiry ? "Sending..." : "Send Enquiry"}
              </button>
            </form>
          </div>
        </div>

        {/* Artisan Products */}
        <section className="mb-12">
          <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#242A25] mb-6">
            Creations by {artisan.businessName} ({products.length})
          </h2>
          {products.length === 0 ? (
            <p className="text-sm text-[#73796F]">No approved products listed yet.</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {products.map((p) => (
                <ProductCard key={p._id} product={p} />
              ))}
            </div>
          )}
        </section>

        {/* Artisan Reviews */}
        {reviews.length > 0 && (
          <section>
            <h2 className="font-serif text-2xl font-semibold text-[#242A25] mb-4">
              Customer Feedback
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {reviews.map((rev) => (
                <div key={rev._id} className="bg-white rounded-2xl border border-[#E8E5DC] p-5 space-y-2">
                  <div className="flex items-center justify-between text-xs text-[#73796F]">
                    <span className="font-semibold text-[#242A25]">{rev.user?.fullName}</span>
                    <span>{formatDate(rev.createdAt)}</span>
                  </div>
                  <div className="flex gap-0.5 text-[#D9A441]">
                    {Array.from({ length: rev.rating }).map((_, i) => (
                      <Star key={i} size={13} fill="currentColor" />
                    ))}
                  </div>
                  <p className="text-sm text-[#73796F]">{rev.comment}</p>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </MainLayout>
  );
}

export default ArtisanDetails;
