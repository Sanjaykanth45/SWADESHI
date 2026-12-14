
import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { cartService } from "../../services/cartService";
import { useAuth } from "../../context/AuthContext";
import MainLayout from "../../layouts/MainLayout";
import { Button } from "../../components/common/Button";
import { formatINR } from "../../utils/formatters";

function Cart() {
  const navigate = useNavigate();
  const { user } = useAuth();

  const [cart, setCart] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyItem, setBusyItem] = useState(null);
  const [clearing, setClearing] = useState(false);

  // Normalize API response
  const normalizeCart = (response) => {
    let result = response;

    if (result?.data?.data) {
      result = result.data.data;
    } else if (result?.data) {
      result = result.data;
    }

    return result?.cart || result;
  };

  // Fetch cart
  const fetchCart = useCallback(async () => {
    if (!user) {
      setCart(null);
      setLoading(false);
      return;
    }

    try {
      setError("");
      const response = await cartService.getCart();
      setCart(normalizeCart(response));
    } catch (err) {
      setError(
        err?.response?.data?.message ||
        err?.message ||
        "Unable to load your cart. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    fetchCart();
  }, [fetchCart]);

  // Update quantity
  const updateQuantity = async (item, change) => {
    if (!item?._id || busyItem) return;

    const currentQuantity = Number(item.quantity) || 1;
    const newQuantity = currentQuantity + change;

    if (newQuantity < 1) return;

    const product = item.product || {};
    const madeToOrder =
      item.madeToOrder ?? product.madeToOrder ?? false;

    const availableStock = Number(
      item.availableStock ?? product.stock ?? 0
    );

    const maxQuantity = madeToOrder
      ? 50
      : Math.min(50, availableStock);

    if (newQuantity > maxQuantity) {
      setError(
        madeToOrder
          ? "Maximum quantity of 50 reached."
          : "Cannot increase quantity beyond available stock."
      );
      return;
    }

    try {
      setError("");
      setBusyItem(item._id);

      await cartService.updateItem(item._id, {
        quantity: newQuantity,
      });

      await fetchCart();
    } catch (err) {
      setError(
        err?.response?.data?.message ||
        "Failed to update quantity. Please try again."
      );
    } finally {
      setBusyItem(null);
    }
  };

  // Remove item
  const removeItem = async (itemId) => {
    if (!itemId || busyItem) return;

    try {
      setError("");
      setBusyItem(itemId);

      await cartService.removeItem(itemId);
      await fetchCart();
    } catch (err) {
      setError(
        err?.response?.data?.message ||
        "Failed to remove item. Please try again."
      );
    } finally {
      setBusyItem(null);
    }
  };

  // Clear entire cart (only if service supports it)
  const clearCart = async () => {
    if (clearing || busyItem || !cartService.clearCart) return;

    try {
      setError("");
      setClearing(true);
      await cartService.clearCart();
      await fetchCart();
    } catch (err) {
      setError(
        err?.response?.data?.message ||
        "Unable to clear your cart."
      );
    } finally {
      setClearing(false);
    }
  };

  const items = Array.isArray(cart?.items) ? cart.items : [];

  const itemCount = items.reduce(
    (total, item) => total + (Number(item.quantity) || 0),
    0
  );

  const subtotalPaise =
    cart?.summary?.subtotalPaise ??
    items.reduce(
      (total, item) =>
        total + (Number(item.lineTotalPaise) || 0),
      0
    );

  const getProductName = (product) =>
    product?.name || product?.title || "Handcrafted Product";

  const getProductImage = (product) => {
    const image = product?.images?.[0];

    if (typeof image === "string") return image;

    return (
      image?.url ||
      image?.secure_url ||
      product?.image ||
      product?.thumbnail ||
      ""
    );
  };

  // Loading
  if (loading) {
    return (
      <MainLayout>
        <div className="min-h-[60vh] flex items-center justify-center">
          <div className="text-center">
            <div className="w-10 h-10 border-4 border-[#164C3A]/20 border-t-[#164C3A] rounded-full animate-spin mx-auto mb-4" />
            <p className="text-[#73796F]">Loading your cart...</p>
          </div>
        </div>
      </MainLayout>
    );
  }

  // Login required
  if (!user) {
    return (
      <MainLayout>
        <div className="min-h-[60vh] flex flex-col items-center justify-center text-center px-4">
          <h2 className="font-serif text-3xl font-semibold text-[#242A25] mb-3">
            Login Required
          </h2>
          <p className="text-[#73796F] max-w-md mb-6">
            Please sign in to access your saved shopping cart.
          </p>

          <Button
            variant="primary"
            onClick={() => navigate("/login")}
          >
            Sign In
          </Button>
        </div>
      </MainLayout>
    );
  }

  return (
    <MainLayout>
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 md:py-16">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
          <div>
            <p className="text-sm uppercase tracking-[0.2em] text-[#B85C38] mb-2">
              Your Collection
            </p>

            <h1 className="font-serif text-3xl md:text-4xl font-bold text-[#164C3A]">
              Shopping Cart
            </h1>

            <p className="text-[#73796F] mt-2">
              {itemCount} {itemCount === 1 ? "item" : "items"} in your cart
            </p>
          </div>

          {items.length > 0 && (
            <button
              type="button"
              onClick={clearCart}
              disabled={clearing || !!busyItem}
              className="text-sm text-[#B85C38] hover:underline disabled:opacity-50"
            >
              {clearing ? "Clearing..." : "Clear Cart"}
            </button>
          )}
        </div>

        {/* Error */}
        {error && (
          <div
            role="alert"
            className="mb-6 rounded-xl border border-[#B85C38]/30 bg-[#B85C38]/5 p-4 text-sm text-[#8E3518] flex items-center justify-between gap-3"
          >
            <span>{error}</span>
            <button
              type="button"
              onClick={() => setError("")}
              className="font-semibold"
              aria-label="Dismiss error"
            >
              ✕
            </button>
          </div>
        )}

        {/* Empty Cart */}
        {items.length === 0 ? (
          <div className="min-h-[40vh] flex flex-col items-center justify-center text-center border border-[#164C3A]/10 rounded-2xl p-8">
            <div className="text-6xl mb-5">🛍️</div>

            <h2 className="font-serif text-2xl font-semibold text-[#242A25] mb-3">
              Your Cart is Empty
            </h2>

            <p className="text-[#73796F] max-w-md mb-7">
              Discover beautiful Indian handicrafts made by talented artisans.
            </p>

            <Button
              variant="primary"
              onClick={() => navigate("/discover")}
            >
              Continue Shopping
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Cart Items */}
            <div className="lg:col-span-2 space-y-4">
              {items.map((item) => {
                const product = item.product || {};
                const image = getProductImage(product);
                const isBusy = busyItem === item._id;

                return (
                  <div
                    key={item._id}
                    className="bg-white border border-[#164C3A]/10 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row gap-5"
                  >
                    {/* Product Image */}
                    <div className="w-full sm:w-32 h-40 sm:h-32 bg-[#F8F6F0] rounded-xl overflow-hidden flex-shrink-0">
                      {image ? (
                        <img
                          src={image}
                          alt={getProductName(product)}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-4xl">
                          🎨
                        </div>
                      )}
                    </div>

                    {/* Product Details */}
                    <div className="flex-1 min-w-0">
                      <div className="flex justify-between items-start gap-3">
                        <div>
                          <h3 className="font-serif text-lg font-semibold text-[#164C3A]">
                            {getProductName(product)}
                          </h3>

                          {item.variantLabel && (
                            <p className="text-sm text-[#73796F] mt-1">
                              Variant: {item.variantLabel}
                            </p>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={() => removeItem(item._id)}
                          disabled={isBusy || !!busyItem}
                          className="text-sm text-[#B85C38] hover:underline disabled:opacity-50"
                        >
                          {isBusy ? "Please wait..." : "Remove"}
                        </button>
                      </div>

                      <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
                        <div className="flex items-center border border-[#164C3A]/20 rounded-lg overflow-hidden">
                          <button
                            type="button"
                            onClick={() => updateQuantity(item, -1)}
                            disabled={isBusy || !!busyItem || item.quantity <= 1}
                            className="px-3 py-2 hover:bg-[#F8F6F0] disabled:opacity-40"
                            aria-label="Decrease quantity"
                          >
                            −
                          </button>

                          <span className="px-4 py-2 min-w-10 text-center">
                            {item.quantity}
                          </span>

                          <button
                            type="button"
                            onClick={() => updateQuantity(item, 1)}
                            disabled={isBusy || !!busyItem}
                            className="px-3 py-2 hover:bg-[#F8F6F0] disabled:opacity-40"
                            aria-label="Increase quantity"
                          >
                            +
                          </button>
                        </div>

                        <p className="font-semibold text-[#164C3A]">
                          {formatINR(
                            item.lineTotalPaise ??
                            (Number(item.unitPricePaise || 0) *
                              Number(item.quantity || 1))
                          )}
                        </p>
                      </div>

                      {item.madeToOrder && (
                        <p className="text-xs text-[#B85C38] mt-3">
                          Made to order
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}

              <button
                type="button"
                onClick={() => navigate("/discover")}
                className="text-sm text-[#164C3A] font-medium hover:underline"
              >
                ← Continue Shopping
              </button>
            </div>

            {/* Order Summary */}
            <aside className="lg:col-span-1">
              <div className="bg-[#F8F6F0] rounded-2xl p-6 sticky top-24">
                <h2 className="font-serif text-2xl font-semibold text-[#164C3A] mb-6">
                  Order Summary
                </h2>

                <div className="space-y-4 text-sm">
                  <div className="flex justify-between text-[#73796F]">
                    <span>Items ({itemCount})</span>
                    <span>{formatINR(subtotalPaise)}</span>
                  </div>

                  <div className="flex justify-between text-[#73796F]">
                    <span>Shipping</span>
                    <span>Calculated at checkout</span>
                  </div>

                  <div className="border-t border-[#164C3A]/15 pt-4 flex justify-between items-center">
                    <span className="font-semibold text-[#242A25]">
                      Subtotal
                    </span>

                    <span className="font-bold text-xl text-[#164C3A]">
                      {formatINR(subtotalPaise)}
                    </span>
                  </div>
                </div>

                <Button
                  variant="primary"
                  onClick={() => navigate("/checkout")}
                  className="w-full mt-7"
                  disabled={!!busyItem || clearing}
                >
                  Proceed to Checkout
                </Button>

                <p className="text-xs text-center text-[#73796F] mt-4">
                  Shipping and final charges are calculated at checkout.
                </p>
              </div>
            </aside>
          </div>
        )}
      </section>
    </MainLayout>
  );
}

export default Cart;
