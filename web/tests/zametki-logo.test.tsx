import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import MemosLogo from "@/components/zametkiLogo";
import { MemosMark } from "@/components/zametkiMark";

const mockInstance = {
  generalSetting: {} as { customProfile?: { title?: string; logoUrl?: string } },
};

vi.mock("@/contexts/InstanceContext", () => ({
  useInstance: () => mockInstance,
}));

describe("<MemosLogo>", () => {
  beforeEach(() => {
    mockInstance.generalSetting = {};
  });

  it.each([undefined, "", "/logo.webp", "/logo.svg"])("uses the built-in logo for URL %s", (logoUrl) => {
    mockInstance.generalSetting = { customProfile: { logoUrl } };
    const { container } = render(<MemosLogo />);

    expect(container.querySelector("img")).toBeNull();
    expect(container.querySelector("svg image")).toHaveAttribute("href", "/notebook-icon.png?v=ivory-plum");
    expect(container.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
    expect(screen.getByText("Заметки")).toBeInTheDocument();
  });

  it.each(["/custom-logo.png", "/custom-logo.svg", "https://example.com/logo.webp"])("preserves custom branding at %s", (logoUrl) => {
    mockInstance.generalSetting = { customProfile: { title: "Team Notes", logoUrl } };
    const { container } = render(<MemosLogo />);

    expect(container.querySelector("img")).toHaveAttribute("src", logoUrl);
    expect(container.querySelector(".memos-mark")).toBeNull();
    expect(screen.getByText("Team Notes")).toBeInTheDocument();
  });

  it("names the standalone mark when the title is collapsed", () => {
    render(<MemosLogo collapsed />);

    expect(screen.getByRole("img", { name: "Заметки" })).toBeInTheDocument();
  });

  it("names a custom standalone logo when the title is collapsed", () => {
    mockInstance.generalSetting = { customProfile: { title: "Team Notes", logoUrl: "/custom-logo.svg" } };
    render(<MemosLogo collapsed />);

    expect(screen.getByRole("img", { name: "Team Notes" })).toHaveAttribute("src", "/custom-logo.svg");
  });
});

describe("<MemosMark>", () => {
  it.each([20, 24, 28, 32, 33, 48, 64])("renders the new icon at %ipx", (size) => {
    const { container } = render(<MemosMark size={size} />);

    expect(container.querySelector("svg")).toHaveAttribute("width", String(size));
    expect(container.querySelector("svg")).toHaveAttribute("height", String(size));
    expect(container.querySelector("image")).toHaveAttribute("href", "/notebook-icon.png");
    expect(container.querySelector("rect")).toHaveAttribute("fill", "#fff");
  });
});
