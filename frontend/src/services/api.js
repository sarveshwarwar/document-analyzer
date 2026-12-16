import axios from "axios";

// Empty string = same origin (works when frontend is served by FastAPI on Vercel)
const BASE_URL = import.meta.env.VITE_API_URL || "";

const api = axios.create({ baseURL: BASE_URL, timeout: 120000 }); // 2 min for AI calls

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      window.location.href = "/login";
    }
    return Promise.reject(err);
  }
);

// Auth
export const authAPI = {
  register: (data) => api.post("/api/auth/register", data),
  login: (data) => api.post("/api/auth/login", data),
  me: () => api.get("/api/auth/me"),
};

// Documents
export const documentsAPI = {
  upload: (formData) =>
    api.post("/api/documents/upload", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    }),
  list: () => api.get("/api/documents"),
  get: (id) => api.get(`/api/documents/${id}`),
  delete: (id) => api.delete(`/api/documents/${id}`),
  download: (id) => `${BASE_URL}/api/documents/${id}/download`,
};

// AI
export const aiAPI = {
  chat: (data) => api.post("/api/ai/chat", data),
  summarize: (documentId, length = "medium") =>
    api.post("/api/ai/summarize", { document_id: documentId, length }),
  keyPoints: (documentId) =>
    api.post("/api/ai/key-points", { document_id: documentId }),
  generateQuestions: (documentId) =>
    api.post("/api/ai/generate-questions", { document_id: documentId }),
  compare: (documentId1, documentId2) =>
    api.post("/api/ai/compare", { document_id_1: documentId1, document_id_2: documentId2 }),
  explain: (documentId, text = null) =>
    api.post("/api/ai/explain", { document_id: documentId, text }),
};

// Conversations
export const conversationsAPI = {
  list: () => api.get("/api/conversations"),
  get: (id) => api.get(`/api/conversations/${id}`),
  delete: (id) => api.delete(`/api/conversations/${id}`),
};

export default api;
