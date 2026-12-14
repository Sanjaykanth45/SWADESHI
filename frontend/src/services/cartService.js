// Cart, Wishlist, and Coupon API service.

import api from "./api";

export const cartService = {
  getCart: async (params = {}) => {
    const { data } = await api.get("/cart", { params });
    return data.data;
  },
  addItem: async (payload) => {
    const { data } = await api.post("/cart/items", payload);
    return data.data;
  },
  updateItem: async (itemId, payload) => {
    const { data } = await api.put(`/cart/items/${itemId}`, payload);
    return data.data;
  },
  removeItem: async (itemId) => {
    const { data } = await api.delete(`/cart/items/${itemId}`);
    return data.data;
  },
  clearCart: async () => {
    const { data } = await api.delete("/cart");
    return data.data;
  },
  mergeGuestCart: async (items) => {
    const { data } = await api.post("/cart/merge", { items });
    return data.data;
  },
  applyCoupon: async (couponCode) => {
    const { data } = await api.post("/cart/coupon", { couponCode });
    return data.data;
  },
  previewTotals: async (payload) => {
    const { data } = await api.post("/cart/preview", payload);
    return data.data;
  },
  getWishlist: async () => {
    const { data } = await api.get("/wishlist");
    return data.data;
  },
  addToWishlist: async (productId) => {
    const { data } = await api.post(`/wishlist/${productId}`);
    return data.data;
  },
  removeFromWishlist: async (productId) => {
    const { data } = await api.delete(`/wishlist/${productId}`);
    return data.data;
  },
  clearWishlist: async () => {
    const { data } = await api.delete("/wishlist");
    return data.data;
  },
  mergeWishlist: async (productIds) => {
    const { data } = await api.post("/wishlist/merge", { productIds });
    return data.data;
  },
  moveWishlistToCart: async (productId) => {
    const { data } = await api.post(`/wishlist/${productId}/move-to-cart`);
    return data.data;
  },
  getActiveCoupons: async () => {
    const { data } = await api.get("/coupons/active");
    return data.data;
  },
};
