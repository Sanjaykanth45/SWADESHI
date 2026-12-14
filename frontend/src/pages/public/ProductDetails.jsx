// Complete Product Details page with gallery + zoom, variants, stock checks, artisan badge, reviews & related products.

import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  Heart,
  ShoppingBag,
  Star,
  BadgeCheck,
  MapPin,
  Truck,
  ShieldCheck,
  Minus,
  Plus,
  ZoomIn,
  Flag,
} from "lucide-react";

import MainLayout from "../../layouts/MainLayout";
import Breadcrumbs from "../../components/common/Breadcrumbs";
import Loader from "../../components/common/Loader";
import Modal from "../../components/common/Modal";
import ProductCard from "../../components/product/ProductCard";
import { ErrorState } from "../../components/common/StateViews";
import { productService } from "../../services/productService";
import { getApiErrorMessage } from "../../services/api";
import { useCart } from "../../hooks/useCart";
import { useWishlist } from "../../hooks/useWishlist";
import { useAuth } from "../../hooks/useAuth";
import { useToast } from "../../hooks/useToast";
import { formatDate, formatINR, resolveMediaUrl } from "../../utils/formatters";

function ProductDetails() {
  const { id } = useParams();
  const { addToCart } = useCart();
  const { isInWishlist, addToWishlist, removeFromWishlist } = useWishlist();
  const { isLoggedIn } = useAuth();
  const { showToast } = useToast();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [zoomOpen, setZoomOpen] = useState(false);
  const [selectedVariantId, setSelectedVariantId] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [adding, setAdding] = useState(false);

  // Review form
  const [rating, setRating] = useState(5);
  const [reviewTitle, setReviewTitle] = useState("");
  const [reviewComment, setReviewComment] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);

  const loadProduct = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await productService.getProductByIdOrSlug(id);
      setData(res);
      setActiveImageIdx(0);
      setQuantity(1);
      const firstVariant = res.product?.variants?.find((v) => v.isActive !== false);
      setSelectedVariantId(firstVariant?._id || null);
    } catch (err) {
      setError(getApiErrorMessage(err, "Product not found."));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProduct();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  if (loading) {
    return (
      <MainLayout>
        <Loader label="Loading craft details..." />
      </MainLayout>
    );
  }

  if (error || !data?.product) {
    return (
      <MainLayout>
        <div className="max-w-4xl mx-auto px-5 py-14">
          <ErrorState message={error || "Product not found."} onRetry={loadProduct} />
        </div>
      </MainLayout>
    );
  }

  const { product, relatedProducts = [], reviews = [] } = data;
  const images =
    product.images?.length > 0
      ? product.images
      : [{ url: resolveMediaUrl(""), alt: product.title }];

  const selectedVariant = product.variants?.find(
    (v) => String(v._id) === String(selectedVariantId)
  );
  const availableStock = selectedVariant ? selectedVariant.stock : product.stock;
  const outOfStock = !product.madeToOrder && availableStock <= 0;

  const baseEffectivePaise =
    product.discountPricePaise &&
    product.discountPricePaise > 0 &&
    product.discountPricePaise < product.pricePaise
      ? product.discountPricePaise
      : product.pricePaise;

  const displayPricePaise =
    selectedVariant?.pricePaise > 0 ? selectedVariant.pricePaise : baseEffectivePaise;

  const saved = isInWishlist(product._id);

  const handleAddToCart = async () => {
    if (outOfStock || adding) return;
    setAdding(true);
    try {
      await addToCart({
        productId: product._id,
        variantId: selectedVariant?._id || null,
        quantity,
      });
      showToast(`Added ${quantity} × ${product.title} to your cart!`);
    } catch (err) {
      showToast(getApiErrorMessage(err, "Unable to add to cart."), "error");
    } finally {
      setAdding(false);
    }
  };

  const handleToggleWishlist = async () => {
    try {
      if (saved) {
        await removeFromWishlist(product._id);
        showToast("Removed from wishlist.", "info");
      } else {
        await addToWishlist(product);
        showToast("Saved to wishlist!");
      }
    } catch (err) {
      showToast(getApiErrorMessage(err), "error");
    }
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!isLoggedIn) {
      showToast("Please sign in to post a review.", "info");
      return;
    }
    setSubmittingReview(true);
    try {
      await productService.createReview({
        productId: product._id,
        rating,
        title: reviewTitle,
        comment: reviewComment,
      });
      showToast("Thank you! Your review has been published.");
      setReviewTitle("");
      setReviewComment("");
      await loadProduct();
    } catch (err) {
      showToast(getApiErrorMessage(err, "Unable to submit review."), "error");
    } finally {
      setSubmittingReview(false);
    }
  };

  const handleReport = async () => {
    if (!isLoggedIn) {
      showToast("Please sign in to report a listing.", "info");
      return;
    }
    try {
      await productService.reportProduct(product._id, "Customer flagged listing for review");
      showToast("Listing reported for moderation review.", "info");
    } catch (err) {
      showToast(getApiErrorMessage(err), "error");
    }
  };

  return (
    <MainLayout>
      <div className="max-w-7xl mx-auto px-5 sm:px-8 py-8">
        <Breadcrumbs
          items={[
            { label: "Discover", to: "/discover" },
            ...(product.category
              ? [{ label: product.category.name, to: `/discover?category=${product.category.slug}` }]
              : []),
            { label: product.title },
          ]}
        />

        {/* Top Product Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 bg-white rounded-3xl border border-[#E8E5DC] p-5 sm:p-8">
          {/* Image Gallery */}
          <div className="lg:col-span-6 space-y-4">
            <div className="relative aspect-[4/3] rounded-2xl overflow-hidden bg-[#F8F6F0] group">
              <img
                src={resolveMediaUrl(images[activeImageIdx]?.url)}
                alt={images[activeImageIdx]?.alt || product.title}
                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105 cursor-zoom-in"
                onClick={() => setZoomOpen(true)}
              />
              <button
                type="button"
                onClick={() => setZoomOpen(true)}
                aria-label="Zoom image"
                className="absolute bottom-3 right-3 px-3 py-2 rounded-xl bg-white/95 text-[#242A25] text-xs font-semibold shadow flex items-center gap-1.5"
              >
                <ZoomIn size={15} /> Zoom
              </button>
              {product.badge && (
                <span className="absolute top-3 left-3 px-3 py-1 rounded-full bg-[#164C3A] text-white text-xs font-bold uppercase tracking-wider">
                  {product.badge}
                </span>
              )}
            </div>

            {images.length > 1 && (
              <div className="flex gap-3 overflow-x-auto pb-1">
                {images.map((img, idx) => (
                  <button
                    type="button"
                    key={idx}
                    onClick={() => setActiveImageIdx(idx)}
                    className={`w-20 h-20 rounded-xl overflow-hidden border-2 shrink-0 ${
                      idx === activeImageIdx ? "border-[#164C3A]" : "border-transparent"
                    }`}
                  >
                    <img
                      src={resolveMediaUrl(img.url)}
                      alt={`${product.title} view ${idx + 1}`}
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Purchase & Craft Details */}
          <div className="lg:col-span-6 flex flex-col gap-5">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[#B85C38] mb-2">
                <span>{product.category?.name}</span>
                <span>•</span>
                <span className="inline-flex items-center gap-1 text-[#73796F]">
                  <MapPin size={13} /> {product.originDistrict ? `${product.originDistrict}, ` : ""}
                  {product.originState}
                </span>
              </div>

              <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#242A25]">
                {product.title}
              </h1>

              <div className="mt-3 flex items-center gap-4">
                <div className="flex items-center gap-1 text-sm font-semibold text-[#242A25]">
                  <Star size={16} className="text-[#D9A441]" fill="#D9A441" />
                  <span>{Number(product.ratingAverage || 0).toFixed(1)}</span>
                  <span className="text-[#73796F] font-normal">
                    ({product.ratingCount || 0} reviews)
                  </span>
                </div>

                <span
                  className={`text-xs font-semibold px-2.5 py-1 rounded-full ${
                    outOfStock
                      ? "bg-[#FFF5F2] text-[#B85C38]"
                      : "bg-[#E8F0EB] text-[#164C3A]"
                  }`}
                >
                  {product.madeToOrder
                    ? `Made to Order (${product.manufacturingTimeDays || 5} days)`
                    : outOfStock
                    ? "Out of Stock"
                    : `${availableStock} in stock`}
                </span>
              </div>
            </div>

            <div className="py-4 border-y border-[#F0EDE4] flex items-baseline gap-3">
              <span className="text-3xl font-bold text-[#164C3A]">
                {formatINR(displayPricePaise)}
              </span>
              {displayPricePaise < product.pricePaise && (
                <>
                  <del className="text-lg text-[#73796F]">{formatINR(product.pricePaise)}</del>
                  <span className="text-xs font-bold text-[#B85C38] bg-[#FFF5F2] px-2.5 py-1 rounded-full">
                    {Math.round(((product.pricePaise - displayPricePaise) / product.pricePaise) * 100)}% OFF
                  </span>
                </>
              )}
            </div>

            <p className="text-sm sm:text-base text-[#73796F] leading-relaxed">
              {product.description}
            </p>

            {/* Variants */}
            {product.variants?.length > 0 && (
              <div>
                <span className="block text-xs font-semibold uppercase tracking-wider text-[#73796F] mb-2">
                  Select Option
                </span>
                <div className="flex flex-wrap gap-2">
                  {product.variants
                    .filter((v) => v.isActive !== false)
                    .map((v) => (
                      <button
                        type="button"
                        key={v._id}
                        onClick={() => {
                          setSelectedVariantId(v._id);
                          setQuantity(1);
                        }}
                        className={`px-4 py-2 rounded-xl text-sm font-medium border transition-colors ${
                          String(selectedVariantId) === String(v._id)
                            ? "border-[#164C3A] bg-[#E8F0EB] text-[#164C3A]"
                            : "border-[#E8E5DC] text-[#242A25] hover:border-[#164C3A]"
                        }`}
                      >
                        {v.name}: {v.option}
                      </button>
                    ))}
                </div>
              </div>
            )}

            {/* Quantity & Action Buttons */}
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <div className="inline-flex items-center rounded-xl border border-[#E8E5DC] bg-[#F8F6F0]">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  aria-label="Decrease quantity"
                  className="p-3 text-[#242A25] hover:text-[#164C3A]"
                >
                  <Minus size={16} />
                </button>
                <span className="px-4 text-sm font-semibold">{quantity}</span>
                <button
                  type="button"
                  onClick={() =>
                    setQuantity((q) =>
                      product.madeToOrder ? Math.min(20, q + 1) : Math.min(Math.max(1, availableStock), q + 1)
                    )
                  }
                  aria-label="Increase quantity"
                  className="p-3 text-[#242A25] hover:text-[#164C3A]"
                >
                  <Plus size={16} />
                </button>
              </div>

              <button
                type="button"
                disabled={outOfStock || adding}
                onClick={handleAddToCart}
                className="flex-1 min-w-[200px] py-3.5 px-6 rounded-xl bg-[#164C3A] text-white font-semibold hover:bg-[#103A2C] transition-colors inline-flex items-center justify-center gap-2 disabled:opacity-50"
              >
                <ShoppingBag size={18} />
                {outOfStock ? "Out of Stock" : adding ? "Adding..." : "Add to Cart"}
              </button>

              <button
                type="button"
                onClick={handleToggleWishlist}
                aria-label="Toggle wishlist"
                className={`p-3.5 rounded-xl border transition-colors ${
                  saved
                    ? "border-[#B85C38] bg-[#FFF5F2] text-[#B85C38]"
                    : "border-[#E8E5DC] text-[#242A25] hover:border-[#164C3A]"
                }`}
              >
                <Heart size={20} fill={saved ? "currentColor" : "none"} />
              </button>
            </div>

            {/* Delivery & Authenticity */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
              <div className="p-3.5 rounded-xl bg-[#F8F6F0] flex items-start gap-3">
                <Truck size={18} className="text-[#164C3A] mt-0.5 shrink-0" />
                <div className="text-xs">
                  <strong className="text-[#242A25] block">Estimated Delivery</strong>
                  <span className="text-[#73796F]">
                    Dispatch in {product.manufacturingTimeDays || 3} days · Pan-India shipping
                  </span>
                </div>
              </div>
              <div className="p-3.5 rounded-xl bg-[#F8F6F0] flex items-start gap-3">
                <ShieldCheck size={18} className="text-[#164C3A] mt-0.5 shrink-0" />
                <div className="text-xs">
                  <strong className="text-[#242A25] block">Artisan Direct</strong>
                  <span className="text-[#73796F]">Crafted by verified Indian maker</span>
                </div>
              </div>
            </div>

            {/* Craft Specifications */}
            <div className="rounded-2xl border border-[#E8E5DC] p-4 space-y-2.5 text-sm">
              {product.craftingTechnique && (
                <div className="flex justify-between gap-4">
                  <span className="text-[#73796F]">Technique</span>
                  <span className="font-medium text-right">{product.craftingTechnique}</span>
                </div>
              )}
              {product.materials?.length > 0 && (
                <div className="flex justify-between gap-4">
                  <span className="text-[#73796F]">Materials</span>
                  <span className="font-medium text-right">{product.materials.join(", ")}</span>
                </div>
              )}
              {product.dimensions && (
                <div className="flex justify-between gap-4">
                  <span className="text-[#73796F]">Dimensions</span>
                  <span className="font-medium text-right">{product.dimensions}</span>
                </div>
              )}
              {product.careInstructions && (
                <div className="flex justify-between gap-4">
                  <span className="text-[#73796F]">Care</span>
                  <span className="font-medium text-right">{product.careInstructions}</span>
                </div>
              )}
            </div>

            {/* Artisan Card */}
            {product.artisan && (
              <div className="rounded-2xl bg-[#E8F0EB]/60 border border-[#164C3A]/15 p-4 flex items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-[#164C3A]">
                    <BadgeCheck size={15} />
                    {product.artisan.verificationStatus === "approved"
                      ? "Verified Artisan Studio"
                      : "Artisan Studio"}
                  </div>
                  <h3 className="font-serif text-lg font-semibold text-[#242A25]">
                    {product.artisan.businessName}
                  </h3>
                  <p className="text-xs text-[#73796F]">
                    {product.artisan.district ? `${product.artisan.district}, ` : ""}
                    {product.artisan.state}
                  </p>
                </div>
                <Link
                  to={`/artisan-profile/${product.artisan.slug || product.artisan._id}`}
                  className="px-4 py-2 rounded-xl bg-white border border-[#164C3A]/20 text-xs font-semibold text-[#164C3A] hover:bg-[#164C3A] hover:text-white transition-colors shrink-0"
                >
                  View Studio
                </Link>
              </div>
            )}

            <button
              type="button"
              onClick={handleReport}
              className="self-start inline-flex items-center gap-1.5 text-xs text-[#73796F] hover:text-[#B85C38]"
            >
              <Flag size={13} /> Report an issue with this listing
            </button>
          </div>
        </div>

        {/* Reviews Section */}
        <section className="mt-12 grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-5 bg-white rounded-2xl border border-[#E8E5DC] p-6 h-fit">
            <h2 className="font-serif text-2xl font-semibold text-[#242A25] mb-1">
              Customer Reviews
            </h2>
            <p className="text-sm text-[#73796F] mb-5">
              Share your experience with this handcrafted piece.
            </p>

            <form onSubmit={handleReviewSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#73796F] mb-1.5">
                  Rating
                </label>
                <div className="flex gap-1.5">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      type="button"
                      key={star}
                      onClick={() => setRating(star)}
                      aria-label={`Rate ${star} stars`}
                      className="p-1"
                    >
                      <Star
                        size={22}
                        className={star <= rating ? "text-[#D9A441]" : "text-[#D5D1C8]"}
                        fill={star <= rating ? "currentColor" : "none"}
                      />
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label htmlFor="review-title" className="block text-xs font-semibold uppercase tracking-wider text-[#73796F] mb-1">
                  Title
                </label>
                <input
                  id="review-title"
                  type="text"
                  value={reviewTitle}
                  onChange={(e) => setReviewTitle(e.target.value)}
                  placeholder="Summarize your impression"
                  className="w-full rounded-xl border border-[#E8E5DC] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#164C3A]"
                />
              </div>

              <div>
                <label htmlFor="review-comment" className="block text-xs font-semibold uppercase tracking-wider text-[#73796F] mb-1">
                  Review *
                </label>
                <textarea
                  id="review-comment"
                  required
                  rows={3}
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  placeholder="Describe the craftsmanship, finish, and packaging..."
                  className="w-full rounded-xl border border-[#E8E5DC] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#164C3A]"
                />
              </div>

              <button
                type="submit"
                disabled={submittingReview}
                className="w-full py-2.5 rounded-xl bg-[#164C3A] text-white text-sm font-semibold hover:bg-[#103A2C] disabled:opacity-50"
              >
                {submittingReview ? "Submitting..." : "Publish Review"}
              </button>
            </form>
          </div>

          <div className="lg:col-span-7 space-y-4">
            {reviews.length === 0 ? (
              <div className="bg-white rounded-2xl border border-[#E8E5DC] p-8 text-center text-sm text-[#73796F]">
                No reviews yet. Be the first to review this creation!
              </div>
            ) : (
              reviews.map((rev) => (
                <article
                  key={rev._id}
                  className="bg-white rounded-2xl border border-[#E8E5DC] p-5 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-sm text-[#242A25]">
                        {rev.user?.fullName || "Customer"}
                      </span>
                      {rev.isVerifiedPurchase && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#164C3A] bg-[#E8F0EB] px-2 py-0.5 rounded-full">
                          <BadgeCheck size={12} /> Verified Purchase
                        </span>
                      )}
                    </div>
                    <span className="text-xs text-[#73796F]">{formatDate(rev.createdAt)}</span>
                  </div>
                  <div className="flex gap-0.5 text-[#D9A441]">
                    {Array.from({ length: rev.rating }).map((_, idx) => (
                      <Star key={idx} size={14} fill="currentColor" />
                    ))}
                  </div>
                  {rev.title && <h4 className="font-semibold text-sm">{rev.title}</h4>}
                  <p className="text-sm text-[#73796F]">{rev.comment}</p>
                </article>
              ))
            )}
          </div>
        </section>

        {/* Related Products */}
        {relatedProducts.length > 0 && (
          <section className="mt-14">
            <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#242A25] mb-6">
              You May Also Appreciate
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {relatedProducts.map((item) => (
                <ProductCard key={item._id} product={item} />
              ))}
            </div>
          </section>
        )}
      </div>

      <Modal isOpen={zoomOpen} onClose={() => setZoomOpen(false)} title={product.title} maxWidth="max-w-3xl">
        <img
          src={resolveMediaUrl(images[activeImageIdx]?.url)}
          alt={product.title}
          className="w-full max-h-[75vh] object-contain rounded-xl bg-[#F8F6F0]"
        />
      </Modal>
    </MainLayout>
  );
}

export default ProductDetails;
