// Complete Swadeshi Homepage connected to live /api/v1/public/homepage & regional APIs.

import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { BadgeCheck, ShieldCheck, Star, ArrowRight, Sparkles } from "lucide-react";

import MainLayout from "../../layouts/MainLayout";
import Hero from "../../components/home/Hero";
import Categories from "../../components/category/Categories";
import FeaturedProducts from "../../components/product/FeaturedProducts";
import SwadeshiPromise from "../../components/promise/SwadeshiPromise";
import MeetArtisans from "../../components/artisan/MeetArtisans";
import SwadeshiImpact from "../../components/impact/SwadeshiImpact";
import SwadeshiMap from "../../components/map/SwadeshiMap";
import SwadeshiAssistant from "../../components/ai/SwadeshiAssistant";
import ProductCard from "../../components/product/ProductCard";
import { ErrorState } from "../../components/common/StateViews";
import { productService } from "../../services/productService";
import { getApiErrorMessage } from "../../services/api";
import { resolveMediaUrl } from "../../utils/formatters";

function Home() {
  const [homepageData, setHomepageData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadHomepage = async () => {
    setLoading(true);
    setError("");
    try {
      const data = await productService.getHomepageData();
      setHomepageData(data);
    } catch (err) {
      setError(getApiErrorMessage(err, "Unable to load live marketplace collections."));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadHomepage();
  }, []);

  const stats = homepageData?.stats || {};
  const categories = homepageData?.categories || [];
  const featuredProducts = homepageData?.featuredProducts || [];
  const trendingProducts = homepageData?.trendingProducts || [];
  const featuredArtisans = homepageData?.featuredArtisans || [];
  const testimonials = homepageData?.testimonials || [];
  const promoBanner = homepageData?.banners?.[0] || null;

  return (
    <MainLayout>
      <main className="flex-1 bg-[var(--background)]">
        <Hero stats={stats} />

        {error && (
          <div className="max-w-7xl mx-auto px-5 sm:px-8 pt-6 bg-[var(--background)]">
            <ErrorState message={error} onRetry={loadHomepage} />
          </div>
        )}

        <Categories categories={categories} loading={loading} />

        <FeaturedProducts
          products={featuredProducts}
          categories={categories}
          loading={loading}
          eyebrow="FEATURED COLLECTIONS"
          title="Made here."
          highlight="Loved everywhere."
          subtitle="Handpicked masterpieces directly from verified Indian craft workshops."
        />

        {/* Editorial Craft Spotlight Banner */}
        {promoBanner && (
          <section className="max-w-7xl mx-auto px-5 sm:px-8 py-12 bg-[var(--primary)] text-white">
            <div className="relative rounded-3xl overflow-hidden bg-[#164C3A] text-white grid grid-cols-1 lg:grid-cols-12 items-center">
              <div className="lg:col-span-7 p-8 sm:p-12 space-y-4">
                <span className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-[var(--gold)]">
                  <Sparkles size={14} /> {promoBanner.eyebrow || "DISCOVER INDIAN CRAFTSMANSHIP"}
                </span>
                <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-[var(--primary)]">
                  {promoBanner.title}
                </h2>
                <p className="text-sm sm:text-base text-[var(--primary-light)] max-w-xl">
                  {promoBanner.subtitle}
                </p>
                <div className="pt-2">
                  <Link
                    to={promoBanner.ctaLink || "/discover"}
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[var(--gold)] text-[var(--primary)] font-semibold text-sm hover:bg-[#e7b556] transition-colors"
                  >
                    {promoBanner.ctaText || "Explore Collection"} <ArrowRight size={17} />
                  </Link>
                </div>
              </div>
              <div className="lg:col-span-5 h-64 lg:h-full">
                <img
                  src={resolveMediaUrl(promoBanner.imageUrl)}
                  alt={promoBanner.title}
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </section>
        )}

        {/* Trending Products */}
        {trendingProducts.length > 0 && (
          <section className="max-w-7xl mx-auto px-5 sm:px-8 py-14">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
              <div>
                <span className="text-xs font-semibold uppercase tracking-[0.2em] text-[var(--secondary)]">
                  TRENDING ACROSS INDIA
                </span>
                <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-[var(--text-primary)] mt-1">
                  Most Loved Creations
                </h2>
              </div>
              <Link
                to="/discover?sort=popularity"
                className="text-sm font-semibold text-[#164C3A] hover:text-[#B85C38] inline-flex items-center gap-1"
              >
                Explore Trending <ArrowRight size={16} />
              </Link>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {trendingProducts.slice(0, 4).map((product) => (
                <ProductCard key={product._id} product={product} />
              ))}
            </div>
          </section>
        )}

        <SwadeshiPromise />
        <MeetArtisans artisans={featuredArtisans} loading={loading} />
        <SwadeshiImpact />
        <SwadeshiMap />

        {/* Verified Artisan Assurance Section */}
        <section className="bg-white border-y border-[#E8E5DC] py-16">
          <div className="max-w-7xl mx-auto px-5 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-7 space-y-4">
              <span className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-[#164C3A]">
                <BadgeCheck size={16} /> SWADESHI VERIFIED ARTISAN PROGRAM
              </span>
              <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-[#242A25]">
                Every Verified Badge is Reviewed by Our Curation Team
              </h2>
              <p className="text-sm sm:text-base text-[#73796F] leading-relaxed">
                Artisans submit identity and craft-cluster credentials privately during onboarding. Our administrative team reviews submitted documents before awarding the Verified Artisan badge and approving catalog listings.
              </p>
              <div className="flex flex-wrap gap-3 pt-2">
                <Link
                  to="/verify-product"
                  className="px-5 py-3 rounded-xl bg-[#164C3A] text-white text-sm font-semibold hover:bg-[#103A2C] inline-flex items-center gap-2"
                >
                  <ShieldCheck size={17} /> View Verification Standards
                </Link>
                <Link
                  to="/artisan/register"
                  className="px-5 py-3 rounded-xl border border-[#164C3A] text-[#164C3A] text-sm font-semibold hover:bg-[#E8F0EB]"
                >
                  Apply as an Artisan
                </Link>
              </div>
            </div>

            <div className="lg:col-span-5 grid grid-cols-2 gap-4">
              <div className="p-5 rounded-2xl bg-[#F8F6F0] border border-[#E8E5DC]">
                <strong className="font-serif text-2xl text-[#164C3A] block">
                  {stats.verifiedArtisansCount ?? 0}
                </strong>
                <span className="text-xs text-[#73796F]">Verified Artisans</span>
              </div>
              <div className="p-5 rounded-2xl bg-[#F8F6F0] border border-[#E8E5DC]">
                <strong className="font-serif text-2xl text-[#164C3A] block">
                  {stats.approvedProductsCount ?? 0}
                </strong>
                <span className="text-xs text-[#73796F]">Approved Crafts</span>
              </div>
              <div className="p-5 rounded-2xl bg-[#F8F6F0] border border-[#E8E5DC]">
                <strong className="font-serif text-2xl text-[#164C3A] block">
                  {stats.statesCount ?? 0}
                </strong>
                <span className="text-xs text-[#73796F]">Craft Regions</span>
              </div>
              <div className="p-5 rounded-2xl bg-[#F8F6F0] border border-[#E8E5DC]">
                <strong className="font-serif text-2xl text-[#164C3A] block">
                  {stats.categoriesCount ?? 0}
                </strong>
                <span className="text-xs text-[#73796F]">Craft Categories</span>
              </div>
            </div>
          </div>
        </section>

        {/* Customer Testimonials from Verified Database Reviews */}
        {testimonials.length > 0 && (
          <section className="max-w-7xl mx-auto px-5 sm:px-8 py-16">
            <div className="text-center max-w-2xl mx-auto mb-10">
              <span className="text-xs font-semibold uppercase tracking-[0.2em] text-[#B85C38]">
                CUSTOMER VOICES
              </span>
              <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-[#242A25] mt-1">
                Stories from Swadeshi Homes
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {testimonials.slice(0, 3).map((review) => (
                <article
                  key={review._id}
                  className="bg-white rounded-2xl border border-[#E8E5DC] p-6 flex flex-col gap-3 shadow-sm"
                >
                  <div className="flex items-center gap-1 text-[#D9A441]">
                    {Array.from({ length: review.rating }).map((_, i) => (
                      <Star key={i} size={15} fill="currentColor" />
                    ))}
                  </div>
                  {review.title && (
                    <h3 className="font-serif text-lg font-semibold text-[#242A25]">
                      {review.title}
                    </h3>
                  )}
                  <p className="text-sm text-[#73796F] leading-relaxed flex-1">
                    &ldquo;{review.comment}&rdquo;
                  </p>
                  <div className="pt-3 border-t border-[#F0EDE4] flex items-center justify-between text-xs">
                    <span className="font-semibold text-[#242A25]">
                      {review.user?.fullName || "Swadeshi Customer"}
                    </span>
                    {review.isVerifiedPurchase && (
                      <span className="text-[#164C3A] font-medium inline-flex items-center gap-1">
                        <BadgeCheck size={13} /> Verified Buyer
                      </span>
                    )}
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}

        <SwadeshiAssistant />
      </main>
    </MainLayout>
  );
}

export default Home;
