import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ShoppingBag,
  Trash2,
  Minus,
  Plus,
  ArrowRight,
  Tag,
  AlertTriangle,
} from "lucide-react";

import MainLayout from "../../layouts/MainLayout";
import PageHeader from "../../components/common/PageHeader";
import { EmptyState } from "../../components/common/StateViews";
import Loader from "../../components/common/Loader";
import { useCart } from "../../hooks/useCart";
import { useAuth } from "../../hooks/useAuth";
import { useToast } from "../../hooks/useToast";
import { formatINR, resolveMediaUrl } from "../../utils/formatters";
import { getApiErrorMessage } from "../../services/api";

function Cart() {
  const navigate = useNavigate();
  const { isLoggedIn } = useAuth();
  const { showToast } = useToast();
  const {
    items,
    summary,
    stockIssues,
    loading,
    updateCartItem,
    removeCartItem,
    clearCart,
    applyCoupon,
  } = useCart();

  const [couponInput, setCouponInput] = useState(summary.couponCode || "");
  const [applyingCoupon, setApplyingCoupon] = useState(false);

  const handleQtyChange = async (item, delta) => {
    const nextQty = item.quantity + delta;
    try {
      await updateCartItem(item._id, { quantity: nextQty });
    } catch (err) {
      showToast(getApiErrorMessage(err, "Unable to update quantity."), "error");
    }
  };

  const handleApplyCoupon = async (e) => {
    e.preventDefault();
    if (!isLoggedIn) {
      showToast("Please sign in to apply promotional coupons.", "info");
      return;
    }
    setApplyingCoupon(true);
    try {
      await applyCoupon(couponInput.trim());
      showToast(couponInput.trim() ? "Coupon applied!" : "Coupon removed.");
    } catch (err) {
      showToast(getApiErrorMessage(err, "Invalid coupon code."), "error");
    } finally {
      setApplyingCoupon(false);
    }
  };

  const handleProceedToCheckout = () => {
    if (!isLoggedIn) {
      navigate("/login", { state: { from: "/checkout" } });
      return;
    }
    navigate("/checkout");
  };

  return (
    <MainLayout>
      <PageHeader
        eyebrow="YOUR SHOPPING BAG"
        title="Shopping Cart"
        subtitle="All totals, shipping charges, and applicable GST are calculated securely on our server."
        breadcrumbs={[{ label: "Shopping Cart" }]}
      />

      <main className="max-w-7xl mx-auto px-5 sm:px-8 py-10">
        {loading && items.length === 0 ? (
          <Loader label="Loading your cart..." />
        ) : items.length === 0 ? (
          <EmptyState
            icon={ShoppingBag}
            title="Your Swadeshi cart is empty"
            description="Explore handloom textiles, blue pottery, and artisanal treasures crafted across India."
            action={
              <Link
                to="/discover"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#164C3A] text-white text-sm font-semibold"
              >
                Explore Crafts <ArrowRight size={16} />
              </Link>
            }
          />
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            {/* Cart Items */}
            <div className="lg:col-span-8 space-y-4">
              {stockIssues.length > 0 && (
                <div className="rounded-2xl bg-[#FFF5F2] border border-[#B85C38]/30 p-4 flex items-start gap-3 text-sm text-[#8E3518]">
                  <AlertTriangle size={18} className="shrink-0 mt-0.5" />
                  <div>
                    <strong className="block">Stock Notice</strong>
                    {stockIssues.map((issue, idx) => (
                      <p key={idx}>{issue.reason}</p>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-[#73796F]">
                  {summary.itemCount} item(s) in your bag
                </span>
                <button
                  type="button"
                  onClick={() => clearCart()}
                  className="text-xs font-semibold text-[#B85C38] hover:underline"
                >
                  Clear Cart
                </button>
              </div>

              {items.map((item) => {
                const p = item.product;
                const imgUrl = resolveMediaUrl(p?.images?.[0]?.url);
                return (
                  <article
                    key={item._id}
                    className="bg-white rounded-2xl border border-[#E8E5DC] p-4 sm:p-5 flex flex-col sm:flex-row gap-4 items-start sm:items-center"
                  >
                    <Link
                      to={`/product/${p?.slug || p?._id}`}
                      className="w-24 h-24 rounded-xl overflow-hidden bg-[#F8F6F0] shrink-0"
                    >
                      <img src={imgUrl} alt={p?.title} className="w-full h-full object-cover" />
                    </Link>

                    <div className="flex-1 min-w-0 space-y-1">
                      <span className="text-xs font-semibold text-[#B85C38]">
                        {p?.artisan?.businessName || "Swadeshi Artisan"}
                      </span>
                      <Link
                        to={`/product/${p?.slug || p?._id}`}
                        className="block font-serif text-lg font-semibold text-[#242A25] hover:text-[#164C3A] truncate"
                      >
                        {p?.title}
                      </Link>
                      {item.variantLabel && (
                        <p className="text-xs text-[#73796F]">{item.variantLabel}</p>
                      )}
                      <p className="text-sm font-semibold text-[#164C3A]">
                        {formatINR(item.unitPricePaise)} each
                      </p>
                    </div>

                    <div className="flex items-center gap-4 self-end sm:self-center">
                      <div className="inline-flex items-center rounded-xl border border-[#E8E5DC] bg-[#F8F6F0]">
                        <button
                          type="button"
                          onClick={() => handleQtyChange(item, -1)}
                          aria-label="Decrease quantity"
                          className="p-2 text-[#242A25]"
                        >
                          <Minus size={14} />
                        </button>
                        <span className="px-3 text-sm font-semibold">{item.quantity}</span>
                        <button
                          type="button"
                          onClick={() => handleQtyChange(item, 1)}
                          aria-label="Increase quantity"
                          className="p-2 text-[#242A25]"
                        >
                          <Plus size={14} />
                        </button>
                      </div>

                      <div className="text-right min-w-[80px]">
                        <strong className="text-base text-[#242A25]">
                          {formatINR(item.lineTotalPaise)}
                        </strong>
                      </div>

                      <button
                        type="button"
                        onClick={() => removeCartItem(item._id)}
                        aria-label={`Remove ${p?.title}`}
                        className="p-2 text-[#73796F] hover:text-[#B85C38]"
                      >
                        <Trash2 size={17} />
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>

            {/* Order Summary */}
            <aside className="lg:col-span-4 bg-white rounded-2xl border border-[#E8E5DC] p-6 h-fit space-y-5">
              <h2 className="font-serif text-2xl font-semibold text-[#242A25]">Order Summary</h2>

              <form onSubmit={handleApplyCoupon} className="flex gap-2">
                <div className="relative flex-1">
                  <Tag size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#73796F]" />
                  <input
                    type="text"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                    placeholder="Coupon (e.g. SWADESHI10)"
                    className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-[#E8E5DC] text-sm uppercase"
                  />
                </div>
                <button
                  type="submit"
                  disabled={applyingCoupon}
                  className="px-4 py-2.5 rounded-xl border border-[#164C3A] text-[#164C3A] text-sm font-semibold hover:bg-[#E8F0EB]"
                >
                  {applyingCoupon ? "..." : "Apply"}
                </button>
              </form>

              <div className="space-y-2.5 text-sm border-t border-[#F0EDE4] pt-4">
                <div className="flex justify-between">
                  <span className="text-[#73796F]">Subtotal</span>
                  <span className="font-medium">{formatINR(summary.subtotalPaise)}</span>
                </div>
                {summary.discountPaise > 0 && (
                  <div className="flex justify-between text-[#164C3A]">
                    <span>Discount ({summary.couponCode})</span>
                    <span>-{formatINR(summary.discountPaise)}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-[#73796F]">Estimated Shipping</span>
                  <span className="font-medium">
                    {summary.shippingPaise === 0 ? "FREE" : formatINR(summary.shippingPaise)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#73796F]">GST ({summary.gstRatePercent || 5}%)</span>
                  <span className="font-medium">{formatINR(summary.taxPaise)}</span>
                </div>
                <div className="flex justify-between text-base font-bold text-[#242A25] pt-3 border-t border-[#F0EDE4]">
                  <span>Total</span>
                  <span className="text-[#164C3A]">{formatINR(summary.totalPaise)}</span>
                </div>
              </div>

              <button
                type="button"
                disabled={stockIssues.length > 0}
                onClick={handleProceedToCheckout}
                className="w-full py-3.5 rounded-xl bg-[#164C3A] text-white font-semibold text-sm hover:bg-[#103A2C] inline-flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {isLoggedIn ? "Proceed to Checkout" : "Sign In to Checkout"}
                <ArrowRight size={17} />
              </button>
            </aside>
          </div>
        )}
      </main>
    </MainLayout>
  );
}

export default Cart;
