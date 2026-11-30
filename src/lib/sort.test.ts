import { describe, expect, it } from "vitest";
import { compareValues, nextSort, sortRows } from "./sort";

describe("compareValues", () => {
  it("orders numbers numerically", () => {
    expect(compareValues(2, 10)).toBeLessThan(0);
    expect(compareValues(10, 2)).toBeGreaterThan(0);
  });

  it("orders strings naturally and ignoring case", () => {
    expect(compareValues("file2", "file10")).toBeLessThan(0);
    expect(compareValues("alpha", "Beta")).toBeLessThan(0);
    expect(compareValues("Same", "same")).toBe(0);
  });

  it("orders dates by time", () => {
    expect(compareValues(new Date("2024-01-01"), new Date("2025-01-01"))).toBeLessThan(0);
  });

  it("orders false before true", () => {
    expect(compareValues(false, true)).toBeLessThan(0);
  });
});

describe("sortRows", () => {
  const rows = [
    { name: "b", size: 3 },
    { name: "a", size: null },
    { name: "c", size: 1 },
    { name: "d", size: 3 },
  ];

  it("sorts ascending", () => {
    expect(sortRows(rows, (r) => r.name, "asc").map((r) => r.name)).toEqual(["a", "b", "c", "d"]);
  });

  it("sorts descending", () => {
    expect(sortRows(rows, (r) => r.name, "desc").map((r) => r.name)).toEqual(["d", "c", "b", "a"]);
  });

  it("keeps empty values last in both directions", () => {
    expect(sortRows(rows, (r) => r.size, "asc").map((r) => r.name)).toEqual(["c", "b", "d", "a"]);
    expect(sortRows(rows, (r) => r.size, "desc").map((r) => r.name)).toEqual(["b", "d", "c", "a"]);
  });

  it("keeps ties in their original order", () => {
    expect(sortRows(rows, (r) => r.size, "desc").slice(0, 2).map((r) => r.name)).toEqual(["b", "d"]);
  });

  it("does not modify the input", () => {
    const copy = [...rows];
    sortRows(rows, (r) => r.name, "desc");
    expect(rows).toEqual(copy);
  });
});

describe("nextSort", () => {
  it("starts a new column ascending", () => {
    expect(nextSort(null, "name")).toEqual({ key: "name", direction: "asc" });
    expect(nextSort({ key: "size", direction: "desc" }, "name")).toEqual({ key: "name", direction: "asc" });
  });

  it("flips the direction of the sorted column", () => {
    expect(nextSort({ key: "name", direction: "asc" }, "name")).toEqual({ key: "name", direction: "desc" });
    expect(nextSort({ key: "name", direction: "desc" }, "name")).toEqual({ key: "name", direction: "asc" });
  });
});
