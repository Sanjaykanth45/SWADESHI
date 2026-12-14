// Artisan identity & craft verification document service.

import api from "./api";

export const verificationService = {
  getMyVerification: async () => {
    const { data } = await api.get("/verifications/me");
    return data.data;
  },
  uploadDocument: async (formData) => {
    const { data } = await api.post("/verifications/me/documents", formData);
    return data.data;
  },
  deleteDocument: async (docId) => {
    const { data } = await api.delete(`/verifications/me/documents/${docId}`);
    return data.data;
  },
};
