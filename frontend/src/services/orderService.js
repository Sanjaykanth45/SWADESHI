// Orders, Addresses, and Razorpay/COD Payment API service.

import api from "./api";

export const orderService = {
  getAddresses: async () => {
    const { data } = await api.get("/addresses");
    return data.data;
  },
  createAddress: async (payload) => {
    const { data } = await api.post("/addresses", payload);
    return data.data;
  },
  updateAddress: async (id, payload) => {
    const { data } = await api.put(`/addresses/${id}`, payload);
    return data.data;
  },
  setDefaultAddress: async (id) => {
    const { data } = await api.patch(`/addresses/${id}/default`);
    return data.data;
  },
  deleteAddress: async (id) => {
    const { data } = await api.delete(`/addresses/${id}`);
    return data.data;
  },
  createOrder: async (payload) => {
    const { data } = await api.post("/orders", payload);
    return data.data;
  },
  getMyOrders: async (params = {}) => {
    const { data } = await api.get("/orders", { params });
    return data;
  },
  getOrderById: async (id) => {
    const { data } = await api.get(`/orders/${id}`);
    return data.data;
  },
  cancelOrder: async (id, reason) => {
    const { data } = await api.post(`/orders/${id}/cancel`, { reason });
    return data.data;
  },
  requestReturn: async (id, payload) => {
    const { data } = await api.post(`/orders/${id}/return`, payload);
    return data.data;
  },
  getPaymentConfig: async () => {
    const { data } = await api.get("/payments/config");
    return data.data;
  },
  createRazorpayOrder: async (orderId) => {
    const { data } = await api.post("/payments/razorpay/create-order", { orderId });
    return data.data;
  },
  verifyRazorpayPayment: async (payload) => {
    const { data } = await api.post("/payments/razorpay/verify", payload);
    return data.data;
  },
  recordRazorpayFailure: async (payload) => {
    const { data } = await api.post("/payments/razorpay/failed", payload);
    return data.data;
  },
};
