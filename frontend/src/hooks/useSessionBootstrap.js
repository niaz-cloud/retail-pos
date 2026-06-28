import { useQuery } from "@tanstack/react-query";
import { api } from "../services/api.js";

export function useSessionBootstrap(enabled) {
  return useQuery({
    queryKey: ["session", "me"],
    queryFn: async () => {
      const response = await api.get("/auth/me");
      return response.data.data;
    },
    enabled,
    retry: false,
    staleTime: 60_000,
  });
}
