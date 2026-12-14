// Persistent CartContext backed by MongoDB for authenticated users and guest storage + merge on login.

import { useCallback, useEffect, useState } from "react";
import { CartContext } from "./cart-context";
import { useAuth } from "../hooks/useAuth";
import { cartService } from "../services/cartService";

const GUEST_CART_KEY = "swadeshi_guest_cart";

const EMPTY_SUMMARY = {
  itemCount: 0,
  subtotalPaise: 0,
  discountPaise: 0,
  couponCode: "",
  couponValid: false,
  couponMessage: "",
  shippingMethod: "standard",
  shippingPaise: 0,
  freeShippingThresholdPaise: 99900,
  codFeePaise: 0,
  codEligible: true,
  taxRateBps: 500,
  gstRatePercent: 5,
  taxPaise: 0,
  totalPaise: 0,
};

function readGuestCart() {
  try {
    const raw = localStorage.getItem(GUEST_CART_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function CartProvider({ children }) {
  const { user, isLoggedIn } = useAuth();
  const [items, setItems] = useState([]);
  const [summary, setSummary] = useState(EMPTY_SUMMARY);
  const [stockIssues, setStockIssues] = useState([]);
  const [loading, setLoading] = useState(false);

  const loadGuestCart = useCallback(async () => {
    const guestRaw = readGuestCart();
    if (guestRaw.length === 0) {
      setItems([]);
      setSummary(EMPTY_SUMMARY);
      setStockIssues([]);
      return;
    }

    setLoading(true);
    try {
      const preview = await cartService.previewTotals({ items: guestRaw });
      const mapped = (preview.items || []).map((item) => ({
        _id: `${item.productId}_${item.variantId || "default"}`,
        product: item.product,
        variantId: item.variantId,
        variantLabel: item.variantLabel,
        quantity: item.quantity,
        unitPricePaise: item.unitPricePaise,
        lineTotalPaise: item.lineTotalPaise,
        availableStock: item.availableStock,
        madeToOrder: item.madeToOrder,
      }));
      setItems(mapped);
      setSummary(preview.summary || EMPTY_SUMMARY);
      setStockIssues(preview.stockIssues || []);
    } catch {
      setItems([]);
      setSummary(EMPTY_SUMMARY);
    } finally {
      setLoading(false);
    }
  }, []);

  const syncCart = useCallback(async () => {
    if (!isLoggedIn) {
      await loadGuestCart();
      return;
    }

    setLoading(true);
    try {
      const guestRaw = readGuestCart();
      let data;
      if (guestRaw.length > 0) {
        data = await cartService.mergeGuestCart(guestRaw);
        localStorage.removeItem(GUEST_CART_KEY);
      } else {
        data = await cartService.getCart();
      }
      setItems(data?.items || []);
      setSummary(data?.summary || EMPTY_SUMMARY);
      setStockIssues(data?.stockIssues || []);
    } catch (error) {
      console.error("Cart sync error:", error);
    } finally {
      setLoading(false);
    }
  }, [isLoggedIn, loadGuestCart]);

  useEffect(() => {
    syncCart();
  }, [syncCart, user?.id]);

  const applyServerCart = (data) => {
    setItems(data?.items || []);
    setSummary(data?.summary || EMPTY_SUMMARY);
    setStockIssues(data?.stockIssues || []);
  };

  const addToCart = async ({ productId, variantId = null, quantity = 1 }) => {
    if (!isLoggedIn) {
      const guest = readGuestCart();
      const idx = guest.findIndex(
        (g) => String(g.productId) === String(productId) && String(g.variantId || "") === String(variantId || "")
      );
      if (idx >= 0) {
        guest[idx].quantity += quantity;
      } else {
        guest.push({ productId, variantId, quantity });
      }
      localStorage.setItem(GUEST_CART_KEY, JSON.stringify(guest));
      await loadGuestCart();
      return;
    }

    const data = await cartService.addItem({ productId, variantId, quantity });
    applyServerCart(data);
  };

  const updateCartItem = async (itemId, payload) => {
    if (!isLoggedIn) {
      const guest = readGuestCart();
      const next = guest
        .map((g) => {
          const gKey = `${g.productId}_${g.variantId || "default"}`;
          if (gKey !== itemId) return g;
          return { ...g, ...payload };
        })
        .filter((g) => g.quantity > 0);
      localStorage.setItem(GUEST_CART_KEY, JSON.stringify(next));
      await loadGuestCart();
      return;
    }

    const data = await cartService.updateItem(itemId, payload);
    applyServerCart(data);
  };

  const removeCartItem = async (itemId) => {
    if (!isLoggedIn) {
      const guest = readGuestCart().filter(
        (g) => `${g.productId}_${g.variantId || "default"}` !== itemId
      );
      localStorage.setItem(GUEST_CART_KEY, JSON.stringify(guest));
      await loadGuestCart();
      return;
    }

    const data = await cartService.removeItem(itemId);
    applyServerCart(data);
  };

  const clearCart = async () => {
    if (!isLoggedIn) {
      localStorage.removeItem(GUEST_CART_KEY);
      setItems([]);
      setSummary(EMPTY_SUMMARY);
      return;
    }

    const data = await cartService.clearCart();
    applyServerCart(data);
  };

  const applyCoupon = async (couponCode) => {
    const data = await cartService.applyCoupon(couponCode);
    applyServerCart(data);
    return data;
  };

  return (
    <CartContext.Provider
      value={{
        items,
        summary,
        stockIssues,
        cartCount: summary.itemCount || items.reduce((s, i) => s + (i.quantity || 0), 0),
        loading,
        addToCart,
        updateCartItem,
        removeCartItem,
        clearCart,
        applyCoupon,
        refreshCart: syncCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}
