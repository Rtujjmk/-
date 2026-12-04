import { Button, Dialog, Field, Input, Spinner, Textarea } from "@usememos/ui";
import { type FormEvent, useEffect, useState } from "react";
import { SearchIcon } from "@/components/icons";
import type { LocationState } from "@/components/MemoEditor/edit/types/insertMenu";
import { LazyLocationPicker } from "@/components/map/LazyLocationPicker";
import type { MapPoint } from "@/components/map/types";
import { type LocationSearchResult, searchLocations } from "@/components/map/useReverseGeocoding";
import { showErrorToast } from "@/lib/toast";
import { useTranslate } from "@/utils/i18n";

interface LocationDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  state: LocationState;
  onPositionChange: (position: MapPoint) => void;
  onUpdateCoordinate: (type: "lat" | "lng", value: string) => void;
  onPlaceholderChange: (placeholder: string) => void;
  onCancel: () => void;
  onConfirm: () => void;
}

export const LocationDialog = ({
  open,
  onOpenChange,
  state,
  onPositionChange,
  onUpdateCoordinate,
  onPlaceholderChange,
  onCancel,
  onConfirm,
}: LocationDialogProps) => {
  const t = useTranslate();
  const { placeholder, position, latInput, lngInput } = state;
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<LocationSearchResult[]>([]);
  const [searchedQuery, setSearchedQuery] = useState("");
  const [isSearching, setIsSearching] = useState(false);
  const [searchFailed, setSearchFailed] = useState(false);

  useEffect(() => {
    if (!open) {
      setSearchQuery("");
      setSearchResults([]);
      setSearchedQuery("");
      setSearchFailed(false);
    }
  }, [open]);

  const handleSearch = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const query = searchQuery.trim();
    if (!query || isSearching) return;

    setIsSearching(true);
    setSearchedQuery(query);
    setSearchResults([]);
    setSearchFailed(false);
    try {
      setSearchResults(await searchLocations(query));
    } catch (error) {
      console.error("Failed to search locations:", error);
      setSearchFailed(true);
      showErrorToast(t("common.error-occurred"));
    } finally {
      setIsSearching(false);
    }
  };

  const handleResultSelect = (result: LocationSearchResult) => {
    onPositionChange(result.position);
    onPlaceholderChange(result.displayName);
    setSearchResults([]);
    setSearchedQuery("");
  };

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Popup variant="bare" sheet={false} className="w-md">
        <Dialog.Title className="mu-visually-hidden">{t("tooltip.select-location")}</Dialog.Title>
        <Dialog.Description className="mu-visually-hidden">{t("map.location-description")}</Dialog.Description>
        <div className="flex flex-col">
          <div className="w-full p-3 pb-0">
            <form className="flex items-end gap-2" onSubmit={handleSearch}>
              <Field.Root className="min-w-0 flex-1">
                <Field.Label>{t("common.search")}</Field.Label>
                <Input
                  id="memo-location-search"
                  value={searchQuery}
                  onChange={(event) => setSearchQuery(event.target.value)}
                  autoComplete="street-address"
                  prefix={<SearchIcon />}
                  suffix={isSearching ? <Spinner size="sm" aria-hidden /> : undefined}
                />
              </Field.Root>
              <Button type="submit" variant="neutral" disabled={!searchQuery.trim() || isSearching}>
                {t("common.search")}
              </Button>
            </form>
            {searchedQuery === searchQuery.trim() && searchResults.length > 0 && (
              <ul className="mt-2 max-h-36 overflow-y-auto rounded-mu-md border border-mu-line">
                {searchResults.map((result) => (
                  <li key={`${result.position.lat},${result.position.lng},${result.displayName}`}>
                    <button
                      type="button"
                      onClick={() => handleResultSelect(result)}
                      className="w-full border border-transparent px-3 py-2 text-left mu-body text-mu-text-secondary hover:bg-mu-hover mu-focus focus-visible:border-mu-focus"
                    >
                      {result.displayName}
                    </button>
                  </li>
                ))}
              </ul>
            )}
            {searchedQuery === searchQuery.trim() && !isSearching && !searchFailed && searchResults.length === 0 && searchedQuery && (
              <p className="mt-2 mu-caption text-mu-text-secondary">{t("common.no-content")}</p>
            )}
          </div>
          <div className="w-full h-64 overflow-hidden rounded-t-mu-md bg-mu-well/30">
            {open && <LazyLocationPicker className="h-full" latlng={position} onChange={onPositionChange} />}
          </div>
          <div className="w-full flex flex-col p-3 gap-3">
            <div className="grid grid-cols-2 gap-3">
              <Field.Root>
                <Field.Label>{t("map.latitude")}</Field.Label>
                <Input
                  id="memo-location-lat"
                  type="number"
                  step="any"
                  min="-90"
                  max="90"
                  value={latInput}
                  onChange={(e) => onUpdateCoordinate("lat", e.target.value)}
                />
              </Field.Root>
              <Field.Root>
                <Field.Label>{t("map.longitude")}</Field.Label>
                <Input
                  id="memo-location-lng"
                  type="number"
                  step="any"
                  min="-180"
                  max="180"
                  value={lngInput}
                  onChange={(e) => onUpdateCoordinate("lng", e.target.value)}
                />
              </Field.Root>
            </div>
            <Field.Root>
              <Field.Label>{t("tooltip.select-location")}</Field.Label>
              <Textarea
                id="memo-location-placeholder"
                placeholder={t("map.place-placeholder")}
                value={placeholder}
                disabled={!position}
                onChange={(e) => onPlaceholderChange(e.target.value)}
                className="min-h-16"
              />
            </Field.Root>
            <div className="w-full flex items-center justify-end gap-2">
              <Button variant="ghost" onClick={onCancel}>
                {t("common.close")}
              </Button>
              <Button variant="primary" onClick={onConfirm} disabled={!position || placeholder.trim().length === 0}>
                {t("common.confirm")}
              </Button>
            </div>
          </div>
        </div>
      </Dialog.Popup>
    </Dialog.Root>
  );
};
