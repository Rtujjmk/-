import { afterEach, describe, expect, it, vi } from "vitest";
import { searchLocations } from "@/components/map/useReverseGeocoding";

describe("searchLocations", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("requests address matches and returns only valid coordinates", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => [
        { lat: "55.7558", lon: "37.6173", display_name: "Moscow, Russia" },
        { lat: "invalid", lon: "37.6173", display_name: "Invalid location" },
        { lat: "40.7", lon: "-74", display_name: 100 },
      ],
    });
    vi.stubGlobal("fetch", fetchMock);

    await expect(searchLocations("Moscow, Russia")).resolves.toEqual([
      { position: { lat: 55.7558, lng: 37.6173 }, displayName: "Moscow, Russia" },
    ]);

    const [url] = fetchMock.mock.calls[0];
    expect(new URL(url).searchParams.get("q")).toBe("Moscow, Russia");
    expect(new URL(url).searchParams.get("limit")).toBe("5");
  });

  it("rejects unsuccessful geocoding responses", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: false, status: 503 }));

    await expect(searchLocations("Moscow")).rejects.toThrow("HTTP error! status: 503");
  });
});
