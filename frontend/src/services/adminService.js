// Admin Control Panel API service.

import api from "./api";

export const adminService = {
  getDashboard: async () => {
    const { data } = await api.get("/admin/dashboard");
    return data.data;
  },
  getUsers: async (params = {}) => {
    const { data } = await api.get("/admin/users", { params });
    return data;
  },
  updateUserStatus: async (id, payload) => {
    const { data } = await api.patch(`/admin/users/${id}/status`, payload);
    return data.data;
  },
  getArtisans: async (params = {}) => {
    const { data } = await api.get("/admin/artisans", { params });
    return data;
  },
  updateArtisanSettings: async (id, payload) => {
    const { data } = await api.patch(`/admin/artisans/${id}/featured`, payload);
    return data.data;
  },
  getVerifications: async (params = {}) => {
    const { data } = await api.get("/admin/verifications", { params });
    return data;
  },
  reviewVerification: async (id, payload) => {
    const { data } = await api.patch(`/admin/verifications/${id}`, payload);
    return data.data;
  },
  getProducts: async (params = {}) => {
    const { data } = await api.get("/admin/products", { params });
    return data;
  },
  moderateProduct: async (id, payload) => {
    const { data } = await api.patch(`/admin/products/${id}/moderate`, payload);
    return data.data;
  },
  getOrders: async (params = {}) => {
    const { data } = await api.get("/admin/orders", { params });
    return data;
  },
  updateOrder: async (id, payload) => {
    const { data } = await api.patch(`/admin/orders/${id}`, payload);
    return data.data;
  },
  getReturns: async (params = {}) => {
    const { data } = await api.get("/admin/returns", { params });
    return data;
  },
  reviewReturn: async (id, payload) => {
    const { data } = await api.patch(`/admin/returns/${id}`, payload);
    return data.data;
  },
  getPayouts: async (params = {}) => {
    const { data } = await api.get("/admin/payouts", { params });
    return data.data;
  },
  createPayout: async (payload) => {
    const { data } = await api.post("/admin/payouts", payload);
    return data.data;
  },
  updatePayoutStatus: async (id, payload) => {
    const { data } = await api.patch(`/admin/payouts/${id}`, payload);
    return data.data;
  },
  getReports: async (granularity = "monthly") => {
    const { data } = await api.get("/admin/reports", { params: { granularity } });
    return data.data;
  },
  exportOrdersCsv: async () => {
    const response = await api.get("/admin/reports/export", { responseType: "blob" });
    return response.data;
  },
  getAuditLogs: async (params = {}) => {
    const { data } = await api.get("/admin/audit-logs", { params });
    return data;
  },
  createCategory: async (payload) => {
    const { data } = await api.post("/categories", payload);
    return data.data;
  },
  updateCategory: async (id, payload) => {
    const { data } = await api.put(`/categories/${id}`, payload);
    return data.data;
  },
  toggleCategoryStatus: async (id, isActive) => {
    const { data } = await api.patch(`/categories/${id}/status`, { isActive });
    return data.data;
  },
  getAllBanners: async () => {
    const { data } = await api.get("/banners", { params: { all: "true" } });
    return data.data;
  },
  createBanner: async (payload) => {
    const { data } = await api.post("/banners", payload);
    return data.data;
  },
  deleteBanner: async (id) => {
    const { data } = await api.delete(`/banners/${id}`);
    return data.data;
  },
  getCoupons: async () => {
    const { data } = await api.get("/coupons");
    return data.data;
  },
  createCoupon: async (payload) => {
    const { data } = await api.post("/coupons", payload);
    return data.data;
  },
  deleteCoupon: async (id) => {
    const { data } = await api.delete(`/coupons/${id}`);
    return data.data;
  },
};
