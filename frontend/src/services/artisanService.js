// Artisan discovery and private artisan seller portal API service.

import api from "./api";

export const artisanService = {
  getArtisans: async (params = {}) => {
    const { data } = await api.get("/artisans", { params });
    return data;
  },
  getRegionalSummary: async () => {
    const { data } = await api.get("/artisans/regions");
    return data.data;
  },
  getArtisanByIdOrSlug: async (idOrSlug) => {
    const { data } = await api.get(`/artisans/${idOrSlug}`);
    return data.data;
  },
  getDashboard: async () => {
    const { data } = await api.get("/artisans/me/dashboard");
    return data.data;
  },
  getMyProfile: async () => {
    const { data } = await api.get("/artisans/me/profile");
    return data.data;
  },
  updateMyProfile: async (formDataOrJson) => {
    const { data } = await api.put("/artisans/me/profile", formDataOrJson);
    return data.data;
  },
  getMyOrders: async (params = {}) => {
    const { data } = await api.get("/artisans/me/orders", { params });
    return data;
  },
  updateOrderItemFulfillment: async (orderId, itemId, payload) => {
    const { data } = await api.patch(`/artisans/me/orders/${orderId}/items/${itemId}`, payload);
    return data.data;
  },
  getMyEarnings: async () => {
    const { data } = await api.get("/artisans/me/earnings");
    return data.data;
  },
  getEnquiries: async () => {
    const { data } = await api.get("/enquiries");
    return data.data;
  },
  replyEnquiry: async (id, payload) => {
    const { data } = await api.patch(`/enquiries/${id}/reply`, payload);
    return data.data;
  },
};
