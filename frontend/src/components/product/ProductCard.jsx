// Reusable editorial ProductCard connected to real Cart & Wishlist contexts.

import { useState } from "react";
import { Link } from "react-router-dom";
import { Heart, ShoppingBag, Star, BadgeCheck, MapPin } from "lucide-react";
import { useWishlist } from "../../hooks/useWishlist";
import { useCart } from "../../hooks/useCart";
import { useToast } from "../../hooks/useToast";
import { formatINR, resolveMediaUrl, getEffectivePricePaise } from "../../utils/formatters";
import { getApiErrorMessage } from "../../services/api";

function ProductCard({ product }) {
  const [adding, setAdding] = useState(false);
  const { isInWishlist, addToWishlist, removeFromWishlist } = useWishlist();
  const { addToCart } = useCart();
  const { showToast } = useToast();

  if (!product) return null;

  const productId = product._id || product.id;
  const slugOrId = product.slug || productId;
  const saved = isInWishlist(productId);
  const effectivePaise = getEffectivePricePaise(product);
  const hasDiscount =
    product.discountPricePaise &&
    product.discountPricePaise > 0 &&
    product.discountPricePaise < product.pricePaise;
  const outOfStock = !product.madeToOrder && Number(product.stock ?? 0) <= 0;
  const fallbackImg = "https://images.unsplash.com/photo-1610701596007-11502861dcfa?w=400&auto=format&fit=crop";
  const [hasError, setHasError] = useState(false);
  const imgUrl = resolveMediaUrl(product.images?.[0]?.url || product.image);

  const handleToggleWishlist = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    try {
      if (saved) {
        await removeFromWishlist(productId);
        showToast("Removed from wishlist.", "info");
      } else {
        await addToWishlist(product);
        showToast("Saved to your wishlist!");
      }
    } catch (err) {
      showToast(getApiErrorMessage(err), "error");
    }
  };

  const handleAddToCart = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (outOfStock || adding) return;
    setAdding(true);
    try {
      await addToCart({ productId, quantity: 1 });
      showToast(`${product.title || product.name} added to cart!`);
    } catch (err) {
      showToast(getApiErrorMessage(err, "Unable to add item to cart."), "error");
    } finally {
      setAdding(false);
    }
  };

  return (
    <article className="group bg-white rounded-2xl border border-[#E8E5DC] overflow-hidden flex flex-col transition-all duration-300 hover:-translate-y-1 hover:shadow-xl">
      <div className="relative aspect-[4/3] bg-[#F8F6F0] overflow-hidden">
        <Link to={`/product/${slugOrId}`} className="block w-full h-full">
          <img
            src={hasError ? fallbackImg : imgUrl}
            alt={product.title || product.name || "Handcrafted Indian product"}
            loading="lazy"
            onError={e => setHasError(true)}
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        </Link>

        {product.badge && (
          <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full text-[10px] font-bold tracking-wider uppercase bg-[#164C3A] text-white">
            {product.badge}
          </span>
        )}

        {outOfStock && (
          <span className="absolute bottom-3 left-3 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-[#242A25]/85 text-white">
            Out of Stock
          </span>
        )}

        <button
          type="button"
          onClick={handleToggleWishlist}
          aria-label={saved ? "Remove from wishlist" : "Add to wishlist"}
          className={`absolute top-3 right-3 w-9 h-9 rounded-full flex items-center justify-center shadow-sm transition-colors ${
            saved
              ? "bg-[#B85C38] text-white"
              : "bg-white/95 text-[#242A25] hover:bg-[#164C3A] hover:text-white"
          }`}
        >
          <Heart size={16} fill={saved ? "currentColor" : "none"} />
        </button>
      </div>

      <div className="p-4 flex-1 flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2 text-xs text-[#73796F]">
          <span className="inline-flex items-center gap-1 truncate font-medium text-[#B85C38]">
            {product.artisan?.businessName || product.maker || "Swadeshi Artisan"}
            {product.artisan?.verificationStatus === "approved" && (
              <BadgeCheck size={14} className="text-[#164C3A] shrink-0" title="Verified Artisan" />
            )}
          </span>
          {product.originState && (
            <span className="inline-flex items-center gap-0.5 shrink-0">
              <MapPin size={12} />
              {product.originState}
            </span>
          )}
        </div>

        <Link
          to={`/product/${slugOrId}`}
          className="font-serif text-lg font-semibold text-[#242A25] leading-snug line-clamp-2 hover:text-[#164C3A] transition-colors"
        >
          {product.title || product.name}
        </Link>

        {product.category?.name && (
          <span className="text-xs text-[#73796F]">{product.category.name}</span>
        )}

        <div className="mt-auto pt-3 border-t border-[#F0EDE4] flex items-center justify-between gap-2">
          <div>
            <span className="text-base font-bold text-[#164C3A]">
              {formatINR(effectivePaise)}
            </span>
            {hasDiscount && (
              <del className="ml-2 text-xs text-[#73796F]">
                {formatINR(product.pricePaise)}
              </del>
            )}
          </div>

          <div className="flex items-center gap-1 text-xs font-medium text-[#242A25]">
            <Star size={13} className="text-[#D9A441]" fill="#D9A441" />
            <span>{Number(product.ratingAverage || 0).toFixed(1)}</span>
            <span className="text-[#73796F]">({product.ratingCount || 0})</span>
          </div>
        </div>

        <button
          type="button"
          disabled={outOfStock || adding}
          onClick={handleAddToCart}
          className="mt-2 w-full py-2.5 px-4 rounded-xl bg-[#164C3A] text-white text-sm font-semibold hover:bg-[#103A2C] transition-colors inline-flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <ShoppingBag size={15} />
          {outOfStock ? "Out of Stock" : adding ? "Adding..." : "Add to Cart"}
        </button>
      </div>
    </article>
  );
}

export default ProductCard;
