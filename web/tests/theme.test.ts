import { beforeEach, describe, expect, it } from "vitest";
import { getInitialTheme, getThemeWithFallback, loadTheme } from "@/utils/theme";

describe("theme-color meta tags update", () => {
  beforeEach(() => {
    document.head.innerHTML = `
      <meta name="theme-color" media="(prefers-color-scheme: light)" content="#eef6fc" />
      <meta name="theme-color" media="(prefers-color-scheme: dark)" content="#101d29" />
    `;
    localStorage.clear();
  });

  it("updates meta tags to specific theme color when a non-system theme is loaded", () => {
    loadTheme("default-dark");

    const lightMeta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"][media*="light"]');
    const darkMeta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"][media*="dark"]');

    expect(lightMeta?.content).toBe("#101d29");
    expect(darkMeta?.content).toBe("#101d29");
  });

  it("restores adaptive meta tags when system theme is loaded", () => {
    loadTheme("paper");
    loadTheme("system");

    const lightMeta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"][media*="light"]');
    const darkMeta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"][media*="dark"]');

    expect(lightMeta?.content).toBe("#eef6fc");
    expect(darkMeta?.content).toBe("#101d29");
  });

  it("defaults new users to the system appearance while keeping saved theme preferences", () => {
    expect(getInitialTheme()).toBe("system");
    expect(getThemeWithFallback()).toBe("system");
    expect(getThemeWithFallback("paper")).toBe("paper");
    expect(getThemeWithFallback("unknown")).toBe("system");

    localStorage.setItem("memos-theme", "default-dark");
    expect(getInitialTheme()).toBe("default-dark");
    expect(getThemeWithFallback()).toBe("default-dark");

    loadTheme("sage");
    expect(document.documentElement).toHaveAttribute("data-theme", "sage");
    expect(localStorage.getItem("memos-theme")).toBe("sage");

    loadTheme("ivory-plum");
    expect(document.documentElement).toHaveAttribute("data-theme", "ivory-plum");
    expect(localStorage.getItem("memos-theme")).toBe("ivory-plum");
  });
});
