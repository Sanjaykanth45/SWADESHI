// Customer profile, saved artisans, and notifications API service.

import api from "./api";

export const userService = {
  getProfile: async () => {
    const { data } = await api.get("/users/profile");
    return data.data;
  },
  updateProfile: async (payload) => {
    const { data } = await api.put("/users/profile", payload);
    return data.data;
  },
  uploadAvatar: async (file) => {
    const fd = new FormData();
    fd.append("avatar", file);
    const { data } = await api.post("/users/avatar", fd);
    return data.data;
  },
  getSavedArtisans: async () => {
    const { data } = await api.get("/users/saved-artisans");
    return data.data;
  },
  toggleSavedArtisan: async (artisanId) => {
    const { data } = await api.post(`/users/saved-artisans/${artisanId}`);
    return data.data;
  },
  requestDeletion: async () => {
    const { data } = await api.post("/users/deletion-request");
    return data.data;
  },
  getNotifications: async () => {
    const { data } = await api.get("/notifications");
    return data.data;
  },
  markNotificationRead: async (id) => {
    const { data } = await api.patch(`/notifications/${id}/read`);
    return data.data;
  },
  markAllNotificationsRead: async () => {
    const { data } = await api.patch("/notifications/read-all");
    return data.data;
  },
};
