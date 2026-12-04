import { useQuery } from "@tanstack/react-query";
import type { MapPoint } from "./types";

const GEOCODING = {
  endpoint: "https://nominatim.openstreetmap.org/reverse",
  searchEndpoint: "https://nominatim.openstreetmap.org/search",
  userAgent: "Memos/1.0 (https://github.com/usememos/memos)",
  format: "json",
} as const;

export interface LocationSearchResult {
  position: MapPoint;
  displayName: string;
}

const isLocationSearchResult = (value: unknown): value is { lat: string; lon: string; display_name: string } => {
  if (typeof value !== "object" || value === null) return false;
  const result = value as Record<string, unknown>;
  return typeof result.lat === "string" && typeof result.lon === "string" && typeof result.display_name === "string";
};

export const searchLocations = async (query: string): Promise<LocationSearchResult[]> => {
  const url = new URL(GEOCODING.searchEndpoint);
  url.searchParams.set("q", query);
  url.searchParams.set("format", GEOCODING.format);
  url.searchParams.set("limit", "5");

  const response = await fetch(url.toString(), {
    headers: {
      "User-Agent": GEOCODING.userAgent,
      Accept: "application/json",
    },
  });
  if (!response.ok) {
    throw new Error(`HTTP error! status: ${response.status}`);
  }

  const data: unknown = await response.json();
  if (!Array.isArray(data)) {
    throw new Error("Invalid location search response");
  }

  return data.filter(isLocationSearchResult).flatMap(({ lat, lon, display_name }) => {
    const latitude = Number(lat);
    const longitude = Number(lon);
    if (
      !Number.isFinite(latitude) ||
      latitude < -90 ||
      latitude > 90 ||
      !Number.isFinite(longitude) ||
      longitude < -180 ||
      longitude > 180
    ) {
      return [];
    }
    return [{ position: { lat: latitude, lng: longitude }, displayName: display_name }];
  });
};

export const useReverseGeocoding = (lat: number | undefined, lng: number | undefined) => {
  return useQuery({
    queryKey: ["geocoding", lat, lng],
    queryFn: async () => {
      const coordString = `${lat?.toFixed(6)}, ${lng?.toFixed(6)}`;
      if (lat === undefined || lng === undefined) return "";

      try {
        const url = `${GEOCODING.endpoint}?lat=${lat}&lon=${lng}&format=${GEOCODING.format}`;
        const response = await fetch(url, {
          headers: {
            "User-Agent": GEOCODING.userAgent,
            Accept: "application/json",
          },
        });

        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }

        const data = await response.json();
        return (data?.display_name as string) || coordString;
      } catch (error) {
        console.error("Failed to fetch reverse geocoding data:", error);
        return coordString;
      }
    },
    enabled: lat !== undefined && lng !== undefined,
    staleTime: Infinity,
  });
};
