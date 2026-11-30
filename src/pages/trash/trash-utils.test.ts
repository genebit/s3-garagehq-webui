import { describe, expect, it } from "vitest";
import { formatRetention, originalFolder } from "./trash-utils";

describe("formatRetention", () => {
  it("uses the largest whole unit", () => {
    expect(formatRetention(30 * 86400)).toBe("30 days");
    expect(formatRetention(86400)).toBe("1 day");
    expect(formatRetention(7200)).toBe("2 hours");
    expect(formatRetention(90)).toBe("2 minutes");
    expect(formatRetention(5)).toBe("5 seconds");
    expect(formatRetention(0)).toBe("0 seconds");
  });
});

describe("originalFolder", () => {
  it("returns the folder a file or folder was in", () => {
    expect(originalFolder("docs/2024/a.txt")).toBe("/docs/2024/");
    expect(originalFolder("docs/2024/")).toBe("/docs/");
    expect(originalFolder("a.txt")).toBe("/");
  });
});
