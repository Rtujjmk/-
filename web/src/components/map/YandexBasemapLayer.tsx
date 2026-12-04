import L from "leaflet";
import { useEffect } from "react";
import { TileLayer, useMap } from "react-leaflet";
import i18n from "@/i18n";

interface Props {
  apiKey: string;
  onTileError?: () => void;
}

const getMapLanguage = () => {
  const language = i18n.language.split(/[-_]/, 1)[0].toLowerCase();
  if (language === "ru") return "ru_RU";
  if (language === "uk") return "uk_UA";
  if (language === "tr") return "tr_TR";
  return "en_US";
};

export const getYandexTileUrl = (apiKey: string, language = getMapLanguage()) => {
  const params = new URLSearchParams({
    apikey: apiKey,
    lang: language,
    l: "map",
    maptype: "future_map",
    projection: "web_mercator",
  });
  return `https://tiles.api-maps.yandex.net/v1/tiles/?${params}&x={x}&y={y}&z={z}`;
};

function YandexLogo() {
  const map = useMap();

  useEffect(() => {
    const control = new L.Control({ position: "topright" });
    control.onAdd = () => {
      const link = L.DomUtil.create("a", "yandex-map-logo") as HTMLAnchorElement;
      link.href = "https://yandex.com/maps/";
      link.target = "_blank";
      link.rel = "noreferrer";
      link.setAttribute("aria-label", "Яндекс Карты");

      const image = document.createElement("img");
      image.src = "/yandex-map-logo-ru.svg";
      image.alt = "Яндекс Карты";
      image.width = 88;
      image.height = 48;
      link.append(image);

      L.DomEvent.disableClickPropagation(link);
      return link;
    };
    control.addTo(map);
    return () => {
      control.remove();
    };
  }, [map]);

  return null;
}

export function YandexBasemapLayer({ apiKey, onTileError }: Props) {
  return (
    <>
      <TileLayer
        url={getYandexTileUrl(apiKey)}
        attribution='&copy; <a href="https://yandex.com/maps/">Yandex</a>'
        maxZoom={20}
        eventHandlers={{ tileerror: () => onTileError?.() }}
      />
      <YandexLogo />
    </>
  );
}
