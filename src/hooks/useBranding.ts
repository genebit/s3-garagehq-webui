import { useQuery } from "@tanstack/react-query";
import api from "@/lib/api";
import { Branding } from "@/lib/branding";

/** The sign-in page customization; null while loading or when unavailable,
 * which means the default look. */
export const useBranding = () => {
  const { data } = useQuery({
    queryKey: ["branding"],
    queryFn: () => api.get<Branding>("/branding"),
    retry: false,
    staleTime: Infinity,
  });
  return data ?? null;
};
