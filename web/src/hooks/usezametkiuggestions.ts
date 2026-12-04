import { useMemo } from "react";
import { useMemoFilterContext } from "@/contexts/zamFilterContext";
import { getMemoSuggestions, type MemoSuggestion } from "@/lib/zam-suggestions";
import { useSelectedMemoViewFilter } from "./usezamFilters";

/** The same browsing context supplies both inline and full-screen composers. */
export function useMemoSuggestions(): MemoSuggestion[] {
  const { filters } = useMemoFilterContext();
  const viewFilter = useSelectedMemoViewFilter();
  return useMemo(() => getMemoSuggestions(filters, viewFilter), [filters, viewFilter]);
}
