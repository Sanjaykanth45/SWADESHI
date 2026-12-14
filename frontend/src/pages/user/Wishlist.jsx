import { Link, useNavigate } from "react-router-dom";
import { Heart, ShoppingBag, Trash2, ArrowRight } from "lucide-react";

import UserLayout from "../../layouts/UserLayout";
import { EmptyState } from "../../components/common/StateViews";
import Loader from "../../components/common/Loader";
import { useWishlist } from "../../hooks/useWishlist";
import { useCart } from "../../hooks/useCart";
import { useToast } from "../../hooks/useToast";
import { formatINR, getEffectivePricePaise, resolveMediaUrl } from "../../utils/formatters";
import { getApiErrorMessage } from "../../services/api";

function Wishlist() {
  const navigate = useNavigate();
  const { wishlist = [], loading, removeFromWishlist, moveToCart, clearWishlist } = useWishlist();
  const { refreshCart } = useCart();
  const { showToast } = useToast();

  const handleMoveToCart = async (productId, title) => {
    try {
      await moveToCart(productId);
      await refreshCart();
      showToast(`Moved "${title}" to your cart!`);
    } catch (err) {
      showToast(getApiErrorMessage(err, "Unable to move to cart."), "error");
    }
  };

  return (
    <UserLayout
      title="My Wishlist"
      subtitle="Handcrafted pieces saved to your personal Swadeshi collection."
      breadcrumbs={[{ label: "Wishlist" }]}
    >
      {loading ? (
        <Loader label="Syncing your wishlist..." />
      ) : wishlist.length === 0 ? (
        <EmptyState
          icon={Heart}
          title="Your wishlist is waiting"
          description="Explore authentic Indian handicrafts and save the creations you love."
          action={
            <Link
              to="/discover"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#164C3A] text-white text-sm font-semibold"
            >
              Explore Products <ArrowRight size={16} />
            </Link>
          }
        />
      ) : (
        <div className="space-y-5">
          <div className="flex items-center justify-between bg-white rounded-2xl border border-[#E8E5DC] px-5 py-3">
            <span className="text-sm font-medium text-[#73796F]">
              {wishlist.length} saved product(s)
            </span>
            <button
              type="button"
              onClick={() => clearWishlist()}
              className="text-xs font-semibold text-[#B85C38] hover:underline"
            >
              Clear Wishlist
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {wishlist.map((product) => {
              const id = product._id || product.id;
              const imgUrl = resolveMediaUrl(product.images?.[0]?.url || product.image);
              const pricePaise = getEffectivePricePaise(product);

              return (
                <article
                  key={id}
                  className="bg-white rounded-2xl border border-[#E8E5DC] overflow-hidden flex flex-col"
                >
                  <div className="relative aspect-[4/3] bg-[#F8F6F0]">
                    <img
                      src={imgUrl}
                      alt={product.title || product.name}
                      className="w-full h-full object-cover cursor-pointer"
                      onClick={() => navigate(`/product/${product.slug || id}`)}
                    />
                    <button
                      type="button"
                      onClick={() => removeFromWishlist(id)}
                      aria-label="Remove from wishlist"
                      className="absolute top-3 right-3 w-9 h-9 rounded-full bg-white/95 text-[#B85C38] flex items-center justify-center shadow"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>

                  <div className="p-4 flex-1 flex flex-col gap-2">
                    <span className="text-xs font-semibold text-[#B85C38]">
                      {product.artisan?.businessName || "Swadeshi Artisan"}
                    </span>
                    <Link
                      to={`/product/${product.slug || id}`}
                      className="font-serif text-lg font-semibold text-[#242A25] hover:text-[#164C3A]"
                    >
                      {product.title || product.name}
                    </Link>
                    <p className="text-base font-bold text-[#164C3A] mt-auto">
                      {formatINR(pricePaise)}
                    </p>
                    <button
                      type="button"
                      onClick={() => handleMoveToCart(id, product.title || product.name)}
                      className="mt-2 w-full py-2.5 rounded-xl bg-[#164C3A] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 hover:bg-[#103A2C]"
                    >
                      <ShoppingBag size={15} /> Move to Cart
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}
    </UserLayout>
  );
}

export default Wishlist;
