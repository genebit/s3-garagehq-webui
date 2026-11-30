import { describe, expect, it } from "vitest";
import { bulkOutcome, formatRetention, originalFolder } from "./trash-utils";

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

describe("bulkOutcome", () => {
  it("reports a full success", () => {
    expect(bulkOutcome("restore", [{ ok: true }, { ok: true }])).toEqual({
      kind: "success",
      title: "Restored 2 items",
    });
    expect(bulkOutcome("delete", [{ ok: true }]).title).toBe("Permanently deleted 1 item");
  });

  it("names partial failures with each reason once", () => {
    const out = bulkOutcome("restore", [
      { ok: true },
      { ok: false, error: "already exists" },
      { ok: false, error: "already exists" },
      { ok: false, error: "gone" },
    ]);
    expect(out).toEqual({
      kind: "error",
      title: "Restored 1 item, but 3 items couldn't be restored",
      description: "already exists; gone",
    });
  });

  it("reports when nothing worked", () => {
    expect(bulkOutcome("delete", [{ ok: false, error: "boom" }]).title).toBe("Couldn't delete 1 item");
  });
});
