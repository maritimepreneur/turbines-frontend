import { useQuery } from "@tanstack/react-query";
import { getGoogleFormResponses } from "@/services/googleFormResponseService";

export const googleFormResponsesQueryKey = ["google-form-responses"] as const;

export function useGoogleFormResponses() {
  return useQuery({
    queryKey: googleFormResponsesQueryKey,
    queryFn: getGoogleFormResponses,
    staleTime: 0,
    refetchInterval: 30_000,
    refetchOnWindowFocus: true,
  });
}
