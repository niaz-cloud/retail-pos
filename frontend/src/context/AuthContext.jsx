import { createContext, useEffect, useMemo, useState } from "react";
import { api } from "../services/api.js";
import { useSessionBootstrap } from "../hooks/useSessionBootstrap.js";
import { getApiErrorMessage } from "../utils/apiError.js";

const normalizeUser = (sessionUser) => ({
  id: sessionUser.id,
  fullName: sessionUser.fullName,
  email: sessionUser.email,
  role:
    typeof sessionUser.role === "string" ? sessionUser.role : sessionUser.role?.name ?? "User",
  outletId: sessionUser.outletId ?? sessionUser.outlet?.id ?? null,
  permissions:
    sessionUser.role?.permissions?.map((item) => item.permission.code) ?? sessionUser.permissions ?? [],
});

export const AuthContext = createContext({
  user: null,
  token: null,
  theme: "light",
  isAuthenticated: false,
  isBootstrapping: false,
  authError: "",
  login: async () => {},
  logout: () => {},
  toggleTheme: () => {},
});

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [theme, setTheme] = useState("light");
  const [authError, setAuthError] = useState("");

  useEffect(() => {
    const savedToken = window.localStorage.getItem("retail-pos-token");
    const savedUser = window.localStorage.getItem("retail-pos-user");

    if (savedToken && savedUser) {
      try {
        setToken(savedToken);
        setUser(JSON.parse(savedUser));
      } catch (error) {
        window.localStorage.removeItem("retail-pos-token");
        window.localStorage.removeItem("retail-pos-user");
        setToken(null);
        setUser(null);
      }
    }
  }, []);

  const sessionQuery = useSessionBootstrap(Boolean(token));

  useEffect(() => {
    if (sessionQuery.data) {
      const normalizedUser = normalizeUser(sessionQuery.data);

      setUser(normalizedUser);
      window.localStorage.setItem("retail-pos-user", JSON.stringify(normalizedUser));
    }
  }, [sessionQuery.data]);

  useEffect(() => {
    if (sessionQuery.error) {
      window.localStorage.removeItem("retail-pos-token");
      window.localStorage.removeItem("retail-pos-user");
      setToken(null);
      setUser(null);
      setAuthError(getApiErrorMessage(sessionQuery.error, "Session expired. Please sign in again."));
    }
  }, [sessionQuery.error]);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
  }, [theme]);

  const login = async ({ email, password }) => {
    setAuthError("");
    const response = await api.post("/auth/login", {
      email,
      password,
    });

    const nextToken = response.data.data.token;
    const nextUser = normalizeUser(response.data.data.user);

    window.localStorage.setItem("retail-pos-token", nextToken);
    window.localStorage.setItem("retail-pos-user", JSON.stringify(nextUser));
    setToken(nextToken);
    setUser(nextUser);
    return nextUser;
  };

  const logout = () => {
    window.localStorage.removeItem("retail-pos-token");
    window.localStorage.removeItem("retail-pos-user");
    setUser(null);
    setToken(null);
    setAuthError("");
  };

  const value = useMemo(
    () => ({
      user,
      token,
      theme,
      isAuthenticated: Boolean(token),
      isBootstrapping: sessionQuery.isLoading,
      authError,
      login,
      logout,
      toggleTheme: () => setTheme((current) => (current === "light" ? "dark" : "light")),
    }),
    [authError, sessionQuery.isLoading, theme, token, user],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
