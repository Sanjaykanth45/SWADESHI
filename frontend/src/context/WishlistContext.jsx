// Database-backed WishlistContext with automatic guest-to-MongoDB migration upon login.

import { useCallback, useEffect, useState } from "react";
import { useAuth } from "../hooks/useAuth";
import { WishlistContext } from "./wishlist-context";
import { cartService } from "../services/cartService";

const GUEST_WISHLIST_KEY = "swadeshi_wishlist_guest";

function readGuestWishlist() {
  try {
    const saved = localStorage.getItem(GUEST_WISHLIST_KEY);
    const parsed = saved ? JSON.parse(saved) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function WishlistProvider({ children }) {
  const { user, isLoggedIn } = useAuth();
  const [wishlist, setWishlist] = useState(() => (isLoggedIn ? [] : readGuestWishlist()));
  const [loading, setLoading] = useState(false);

  const syncAuthenticatedWishlist = useCallback(async () => {
    if (!isLoggedIn) {
      setWishlist(readGuestWishlist());
      return;
    }

    setLoading(true);
    try {
      const guestItems = readGuestWishlist();
      const guestIds = guestItems
        .map((item) => item._id || item.id)
        .filter((id) => typeof id === "string" && id.length === 24);

      let products;
      if (guestIds.length > 0) {
        products = await cartService.mergeWishlist(guestIds);
        localStorage.removeItem(GUEST_WISHLIST_KEY);
      } else {
        products = await cartService.getWishlist();
      }
      setWishlist(Array.isArray(products) ? products : []);
    } catch (error) {
      console.error("Failed to sync wishlist:", error);
    } finally {
      setLoading(false);
    }
  }, [isLoggedIn]);

  useEffect(() => {
    syncAuthenticatedWishlist();
  }, [syncAuthenticatedWishlist, user?.id]);

  const addToWishlist = async (product) => {
    const productId = product?._id || product?.id;
    if (!productId) return;

    if (!isLoggedIn) {
      setWishlist((prev) => {
        if (prev.some((i) => String(i._id || i.id) === String(productId))) return prev;
        const next = [...prev, product];
        localStorage.setItem(GUEST_WISHLIST_KEY, JSON.stringify(next));
        return next;
      });
      return;
    }

    const updated = await cartService.addToWishlist(productId);
    setWishlist(Array.isArray(updated) ? updated : []);
  };

  const removeFromWishlist = async (productId) => {
    if (!isLoggedIn) {
      setWishlist((prev) => {
        const next = prev.filter((i) => String(i._id || i.id) !== String(productId));
        localStorage.setItem(GUEST_WISHLIST_KEY, JSON.stringify(next));
        return next;
      });
      return;
    }

    const updated = await cartService.removeFromWishlist(productId);
    setWishlist(Array.isArray(updated) ? updated : []);
  };

  const moveToCart = async (productId) => {
    if (!isLoggedIn) return;
    const updated = await cartService.moveWishlistToCart(productId);
    setWishlist(Array.isArray(updated) ? updated : []);
  };

  const clearWishlist = async () => {
    if (!isLoggedIn) {
      localStorage.removeItem(GUEST_WISHLIST_KEY);
      setWishlist([]);
      return;
    }

    const updated = await cartService.clearWishlist();
    setWishlist(Array.isArray(updated) ? updated : []);
  };

  const isInWishlist = (productId) => {
    return wishlist.some((item) => String(item._id || item.id) === String(productId));
  };

  return (
    <WishlistContext.Provider
      value={{
        wishlist,
        wishlistCount: wishlist.length,
        loading,
        addToWishlist,
        removeFromWishlist,
        moveToCart,
        isInWishlist,
        clearWishlist,
        refreshWishlist: syncAuthenticatedWishlist,
      }}
    >
      {children}
    </WishlistContext.Provider>
  );
}
