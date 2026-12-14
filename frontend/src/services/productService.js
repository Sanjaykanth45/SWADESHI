// Products, categories, reviews, and public homepage API service.

import api from "./api";

export const productService = {
  getHomepageData: async () => {
    const { data } = await api.get("/public/homepage");
    return data.data;
  },
  getCategories: async (params = {}) => {
    const { data } = await api.get("/categories", { params });
    return data.data;
  },
  getProducts: async (params = {}) => {
    const { data } = await api.get("/products", { params });
    return data;
  },
  getProductByIdOrSlug: async (idOrSlug) => {
    const { data } = await api.get(`/products/${idOrSlug}`);
    return data.data;
  },
  getMyArtisanProducts: async (params = {}) => {
    const { data } = await api.get("/products/artisan/mine", { params });
    return data;
  },
  createProduct: async (formDataOrJson) => {
    const { data } = await api.post("/products", formDataOrJson);
    return data;
  },
  updateProduct: async (id, formDataOrJson) => {
    const { data } = await api.put(`/products/${id}`, formDataOrJson);
    return data;
  },
  deleteProduct: async (id) => {
    const { data } = await api.delete(`/products/${id}`);
    return data;
  },
  reportProduct: async (id, reason) => {
    const { data } = await api.post(`/products/${id}/report`, { reason });
    return data;
  },
  getProductReviews: async (productId, params = {}) => {
    const { data } = await api.get(`/reviews/product/${productId}`, { params });
    return data;
  },
  createReview: async (payload) => {
    const { data } = await api.post("/reviews", payload);
    return data;
  },
  getMyReviews: async () => {
    const { data } = await api.get("/reviews/my");
    return data.data;
  },
  deleteReview: async (id) => {
    const { data } = await api.delete(`/reviews/${id}`);
    return data;
  },
};
