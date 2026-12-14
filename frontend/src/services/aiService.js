// Swadeshi Assistant & Newsletter/Enquiry API service.

import api from "./api";

export const aiService = {
  askAssistant: async (message) => {
    const { data } = await api.post("/ai/assistant", { message });
    return data.data;
  },
  subscribeNewsletter: async (email, name = "", source = "homepage") => {
    const { data } = await api.post("/newsletter/subscribe", { email, name, source });
    return data;
  },
  submitEnquiry: async (payload) => {
    const { data } = await api.post("/enquiries", payload);
    return data;
  },
};
