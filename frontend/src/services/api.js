import axios from "axios";

export const apiBaseUrl = import.meta.env.VITE_API_URL ?? "/api/v1";

export const api = axios.create({
  baseURL: apiBaseUrl,
  withCredentials: true,
});

export const resolveApiUrl = (path) => {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;

  if (/^https?:\/\//i.test(apiBaseUrl)) {
    return new URL(normalizedPath, `${apiBaseUrl.replace(/\/$/, "")}/`).toString();
  }

  return `${apiBaseUrl.replace(/\/$/, "")}${normalizedPath}`;
};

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
