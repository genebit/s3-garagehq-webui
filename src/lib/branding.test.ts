import { describe, expect, it } from "vitest";
import { accentVars, assetUrl, hasBrandPanel, luminance, readableOn } from "./branding";

describe("hasBrandPanel", () => {
  it("needs a title, organization, description or logo", () => {
    expect(hasBrandPanel(null)).toBe(false);
    expect(hasBrandPanel({})).toBe(false);
    expect(hasBrandPanel({ notice: "x", accent: "#000" })).toBe(false);
    expect(hasBrandPanel({ title: "Build Server" })).toBe(true);
    expect(hasBrandPanel({ logo: "/seal.png" })).toBe(true);
  });
});

describe("assetUrl", () => {
  it("prefixes folder files with the base path and keeps URLs", () => {
    expect(assetUrl("/seal.png", "/garage")).toBe("/garage/seal.png");
    expect(assetUrl("/seal.png", "")).toBe("/seal.png");
    expect(assetUrl("https://cdn.example/x.png", "/garage")).toBe("https://cdn.example/x.png");
    expect(assetUrl(undefined)).toBeUndefined();
  });
});

describe("readableOn", () => {
  it("picks dark text on light colors and white on dark ones", () => {
    expect(readableOn("#ffffff")).toBe("#0a0a0a");
    expect(readableOn("#ffd400")).toBe("#0a0a0a");
    expect(readableOn("#2b3a8c")).toBe("#ffffff");
    expect(readableOn("#000")).toBe("#ffffff");
  });
  it("falls back to white when the color can't be read", () => {
    expect(luminance("oklch(40% 0.1 260)")).toBeNull();
    expect(readableOn("oklch(90% 0 0)")).toBe("#ffffff");
  });
});

describe("accentVars", () => {
  it("derives the button shades from the accent", () => {
    const vars = accentVars("#2b3a8c");
    expect(vars["--ui-accent-bottom"]).toBe("#2b3a8c");
    expect(vars["--ui-accent-fg"]).toBe("#ffffff");
    expect(vars["--ui-accent-edge"]).toContain("#2b3a8c");
  });
});
