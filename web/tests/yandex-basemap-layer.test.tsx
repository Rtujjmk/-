import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { getYandexTileUrl, YandexBasemapLayer } from "@/components/map/YandexBasemapLayer";

const mocks = vi.hoisted(() => ({
  map: {},
  control: {
    addTo: vi.fn(),
    onAdd: undefined as (() => HTMLElement) | undefined,
    remove: vi.fn(),
  },
}));

vi.mock("leaflet", () => ({
  default: {
    Control: class {
      onAdd?: () => HTMLElement;

      addTo(map: unknown) {
        mocks.control.addTo(map);
        mocks.control.onAdd = this.onAdd;
        return this;
      }

      remove() {
        mocks.control.remove();
      }
    },
    DomUtil: {
      create: (tag: string, className: string) => {
        const element = document.createElement(tag);
        element.className = className;
        return element;
      },
    },
    DomEvent: { disableClickPropagation: vi.fn() },
  },
}));

vi.mock("react-leaflet", () => ({
  TileLayer: ({ url, attribution, eventHandlers }: { url: string; attribution: string; eventHandlers: { tileerror: () => void } }) => (
    <div data-testid="yandex-tiles" data-url={url} data-attribution={attribution}>
      <button type="button" onClick={eventHandlers.tileerror}>
        simulate tile error
      </button>
    </div>
  ),
  useMap: () => mocks.map,
}));

afterEach(() => {
  mocks.control.onAdd = undefined;
  mocks.control.addTo.mockClear();
  mocks.control.remove.mockClear();
  vi.restoreAllMocks();
});

describe("Yandex basemap", () => {
  it("uses the documented tile endpoint, browser key, and Web Mercator projection", () => {
    const url = new URL(getYandexTileUrl("browser-key", "ru_RU"));

    expect(url.origin + url.pathname).toBe("https://tiles.api-maps.yandex.net/v1/tiles/");
    expect(url.searchParams.get("apikey")).toBe("browser-key");
    expect(url.searchParams.get("lang")).toBe("ru_RU");
    expect(url.searchParams.get("l")).toBe("map");
    expect(url.searchParams.get("maptype")).toBe("future_map");
    expect(url.searchParams.get("projection")).toBe("web_mercator");
    expect(url.searchParams.get("x")).toBe("{x}");
    expect(url.searchParams.get("y")).toBe("{y}");
    expect(url.searchParams.get("z")).toBe("{z}");
  });

  it("renders Yandex tiles and a linked attribution logo, and removes the control on unmount", () => {
    const onTileError = vi.fn();
    const view = render(<YandexBasemapLayer apiKey="browser-key" onTileError={onTileError} />);
    const tiles = screen.getByTestId("yandex-tiles");

    expect(tiles.getAttribute("data-url")).toContain("apikey=browser-key");
    expect(tiles.getAttribute("data-attribution")).toContain("yandex.com/maps");
    expect(mocks.control.addTo).toHaveBeenCalledWith(mocks.map);
    fireEvent.click(screen.getByRole("button", { name: "simulate tile error" }));
    expect(onTileError).toHaveBeenCalledOnce();

    const logo = mocks.control.onAdd?.();
    expect(logo).toHaveAttribute("href", "https://yandex.com/maps/");
    expect(logo).toHaveAttribute("target", "_blank");
    expect(logo?.querySelector("img")).toHaveAttribute("src", "/yandex-map-logo-ru.svg");
    expect(logo?.querySelector("img")).toHaveAttribute("alt", "Яндекс Карты");

    view.unmount();
    expect(mocks.control.remove).toHaveBeenCalledOnce();
  });
});
