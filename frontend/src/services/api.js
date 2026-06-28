import axios from "axios";

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? "http://localhost:5000/api/v1",
});

api.interceptors.request.use((config) => {
  const token = window.localStorage.getItem("retail-pos-token");

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error?.response?.status === 401) {
      window.localStorage.removeItem("retail-pos-token");
      window.localStorage.removeItem("retail-pos-user");
    }

    return Promise.reject(error);
  },
);
