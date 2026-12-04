export const DEFAULT_PRODUCT_NAME = "Заметки";
export const DEFAULT_ICON = "/notebook-icon.png?v=ivory-plum";
export const DEFAULT_FAVICON = "/favicon.svg?v=ivory-plum";

// Earlier versions persisted /logo.webp when restoring the default profile.
// Treat built-in URLs as defaults so those instances use the built-in icon.
export const getCustomLogoUrl = (logoUrl?: string): string | undefined =>
  !logoUrl ||
  logoUrl === "/logo.webp" ||
  logoUrl === "/logo.svg" ||
  logoUrl === "/cat-icon.png" ||
  logoUrl === "/cat-icon.png?v=cat-silhouette" ||
  logoUrl === "/notebook-icon.png" ||
  logoUrl === DEFAULT_ICON
    ? undefined
    : logoUrl;
